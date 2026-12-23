import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import { HttpError } from "../../lib/http.js";

const safeEqualHex = (a, b) => {
  const x = Buffer.from(String(a), "utf8");
  const y = Buffer.from(String(b), "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
};

/** A cryptographically secure 6-digit code (000000-999999). */
export const generateOtp = () =>
  String(randomInt(0, 1_000_000)).padStart(6, "0");

/** HMAC keyed with the server secret and bound to the user: a stolen DB dump cannot be brute-forced offline. */
export const hashOtp = (userId, otp) =>
  createHmac("sha256", process.env.JWT_SECRET)
    .update(`${userId}:${otp}`)
    .digest("hex");

const hashToken = (token) => createHash("sha256").update(token).digest("hex");

export class PasswordResetModel {
  constructor(db) {
    this.db = db;
  }

  async findUserByEmail(email) {
    const [rows] = await this.db.query(
      "SELECT id, username, email, is_active FROM users WHERE email = ?",
      [email],
    );
    return rows[0] ?? null;
  }

  /** Seconds since the last OTP was issued for the user (null when none) and OTPs issued in the last hour. */
  async sendStats(userId) {
    const [[last]] = await this.db.query(
      "SELECT TIMESTAMPDIFF(SECOND, MAX(created_at), NOW()) AS since FROM password_resets WHERE user_id = ?",
      [userId],
    );
    const [[hour]] = await this.db.query(
      "SELECT COUNT(*) AS n FROM password_resets WHERE user_id = ? AND created_at > (NOW() - INTERVAL 1 HOUR)",
      [userId],
    );
    return { secondsSinceLast: last.since, sentLastHour: hour.n };
  }

  /** Invalidates every earlier OTP / reset session of the user and stores the new OTP. Returns the row id. */
  async issue({ userId, otp, expirySeconds }) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        "UPDATE password_resets SET consumed_at = NOW() WHERE user_id = ? AND consumed_at IS NULL",
        [userId],
      );
      const [result] = await conn.query(
        "INSERT INTO password_resets (user_id, otp_hash, expires_at) VALUES (?, ?, NOW() + INTERVAL ? SECOND)",
        [userId, hashOtp(userId, otp), expirySeconds],
      );
      await conn.commit();
      return result.insertId;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async discard(id) {
    await this.db.query(
      "UPDATE password_resets SET consumed_at = NOW() WHERE id = ?",
      [id],
    );
  }

  /**
   * Checks an OTP. Throws HttpError for every failure; on success returns a one-time reset token.
   * Wrong guesses are counted and committed BEFORE the error is thrown, so they cannot be rolled back.
   */
  async verifyOtp({ userId, otp, maxAttempts, resetTokenSeconds }) {
    let failure = null;
    let success = null;
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query(
        `SELECT id, otp_hash, attempts, verified_at, (expires_at <= NOW()) AS expired
           FROM password_resets
          WHERE user_id = ? AND consumed_at IS NULL
          ORDER BY id DESC LIMIT 1 FOR UPDATE`,
        [userId],
      );
      const row = rows[0];
      if (!row || row.verified_at) {
        failure = new HttpError(
          400,
          "There is no active code. Please request a new one.",
          { code: "NO_ACTIVE_OTP" },
        );
      } else if (row.expired) {
        await conn.query(
          "UPDATE password_resets SET consumed_at = NOW() WHERE id = ?",
          [row.id],
        );
        failure = new HttpError(
          410,
          "This code has expired. Please request a new one.",
          { code: "OTP_EXPIRED" },
        );
      } else if (!safeEqualHex(hashOtp(userId, otp), row.otp_hash)) {
        const attempts = row.attempts + 1;
        if (attempts >= maxAttempts) {
          await conn.query(
            "UPDATE password_resets SET attempts = ?, consumed_at = NOW() WHERE id = ?",
            [attempts, row.id],
          );
          failure = new HttpError(
            429,
            "Too many incorrect attempts. Please request a new code.",
            { code: "OTP_LOCKED" },
          );
        } else {
          await conn.query(
            "UPDATE password_resets SET attempts = ? WHERE id = ?",
            [attempts, row.id],
          );
          failure = new HttpError(
            400,
            "Incorrect code. Please check the email and try again.",
            {
              code: "OTP_INCORRECT",
              details: undefined,
              attemptsLeft: maxAttempts - attempts,
            },
          );
        }
      } else {
        const resetToken = randomBytes(32).toString("hex");
        await conn.query(
          `UPDATE password_resets
              SET verified_at = NOW(), reset_token_hash = ?, reset_token_expires_at = NOW() + INTERVAL ? SECOND
            WHERE id = ?`,
          [hashToken(resetToken), resetTokenSeconds, row.id],
        );
        success = { resetToken, expiresInSeconds: resetTokenSeconds };
      }
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
    if (failure) throw failure;
    return success;
  }

  /**
   * Final step: validates the one-time reset token and updates the password in the SAME transaction,
   * so the token can never be used twice. `newPasswordHash` is already bcrypt-hashed by the caller.
   */
  async completeReset({ userId, resetToken, newPasswordHash }) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query(
        `SELECT id, reset_token_hash FROM password_resets
          WHERE user_id = ? AND consumed_at IS NULL AND verified_at IS NOT NULL
            AND reset_token_hash IS NOT NULL AND reset_token_expires_at > NOW()
          ORDER BY id DESC LIMIT 1 FOR UPDATE`,
        [userId],
      );
      if (
        !rows.length ||
        !safeEqualHex(hashToken(resetToken), rows[0].reset_token_hash)
      ) {
        await conn.rollback();
        throw new HttpError(
          400,
          "Your reset session is invalid or has expired. Please start again.",
          { code: "RESET_SESSION_INVALID" },
        );
      }
      await conn.query(
        "UPDATE users SET password = ?, password_changed_at = NOW() WHERE id = ?",
        [newPasswordHash, userId],
      );
      await conn.query(
        "UPDATE password_resets SET consumed_at = NOW() WHERE user_id = ? AND consumed_at IS NULL",
        [userId],
      );
      await conn.commit();
    } catch (error) {
      if (!(error instanceof HttpError)) await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  /** Housekeeping: removes rows older than a day. */
  async purgeOld() {
    await this.db.query(
      "DELETE FROM password_resets WHERE created_at < (NOW() - INTERVAL 1 DAY)",
    );
  }
}
