// import bcrypt from 'bcrypt'
// import { randomUUID } from 'node:crypto'

// const saltRounds = () => parseInt(process.env.SALT_ROUNDS, 10) || 10

// export class UserModel {
//   constructor (db) {
//     this.db = db
//   }

//   async create ({ username, email, password, fullName = null, phone = null }) {
//     const hashedPass = password ? await bcrypt.hash(password, saltRounds()) : null
//     const id = randomUUID()
//     // A dedicated connection is required: START TRANSACTION on a pool may hit different connections.
//     const conn = await this.db.getConnection()
//     try {
//       await conn.beginTransaction()
//       await conn.query(
//         'INSERT INTO users (id, username, email, password, full_name, phone) VALUES (?, ?, ?, ?, ?, ?)',
//         [id, username, email, hashedPass, fullName, phone]
//       )
//       await conn.query('INSERT INTO carts (id, user_id) VALUES (?, ?)', [randomUUID(), id])
//       await conn.commit()
//       return { id, username, email }
//     } catch (error) {
//       await conn.rollback()
//       throw error
//     } finally {
//       conn.release()
//     }
//   }

//   async usernameExists ({ username }) {
//     const [rows] = await this.db.query('SELECT COUNT(*) AS count FROM users WHERE username = ?', [username])
//     return rows[0].count > 0
//   }

//   async emailExists ({ email }) {
//     const [rows] = await this.db.query('SELECT COUNT(*) AS count FROM users WHERE email = ?', [email])
//     return rows[0].count > 0
//   }

//   /**
//    * Returns the user, `{ disabled: true }` when the account was disabled by an admin,
//    * or null when the credentials are wrong.
//    */
//   async verifyCredentials ({ credential, password }) {
//     const [rows] = await this.db.query(
//       'SELECT id, username, email, password, is_active FROM users WHERE username = ? OR email = ?',
//       [credential, credential]
//     )
//     if (!rows.length) return null
//     const user = rows[0]
//     // Google-only accounts have no password
//     if (!user.password) return null
//     if (!(await bcrypt.compare(password, user.password))) return null
//     if (!user.is_active) return { disabled: true }

//     await this.db.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id])
//     return { id: user.id, username: user.username, email: user.email }
//   }

//   /** Google accounts are matched by verified e-mail ONLY (never by username). */
//   async verifyGoogleCredential ({ email }) {
//     const [rows] = await this.db.query(
//       'SELECT id, username, email, is_active FROM users WHERE email = ?',
//       [email.trim().toLowerCase()]
//     )
//     if (!rows.length) return null
//     if (!rows[0].is_active) return { disabled: true }
//     await this.db.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [rows[0].id])
//     return { id: rows[0].id, username: rows[0].username, email: rows[0].email }
//   }

//   /** Builds a free username (letters/digits/underscore) for accounts created through Google. */
//   async generateUniqueUsername (base) {
//     let clean = String(base ?? '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 15)
//     if (clean.length < 4) clean = (clean + 'user').slice(0, 15)
//     let candidate = clean
//     for (let i = 0; i < 20; i++) {
//       if (!(await this.usernameExists({ username: candidate }))) return candidate
//       candidate = clean.slice(0, 11) + Math.floor(1000 + Math.random() * 9000)
//     }
//     return clean.slice(0, 10) + randomUUID().replace(/-/g, '').slice(0, 5)
//   }

//   async isActive (userId) {
//     const [rows] = await this.db.query('SELECT is_active FROM users WHERE id = ?', [userId])
//     return rows.length > 0 && rows[0].is_active === 1
//   }
// }
import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";

const saltRounds = () => parseInt(process.env.SALT_ROUNDS, 10) || 10;

export class UserModel {
  constructor(db) {
    this.db = db;
  }

  async create({ username, email, password, fullName = null, phone = null }) {
    const hashedPass = password
      ? await bcrypt.hash(password, saltRounds())
      : null;
    const id = randomUUID();
    // A dedicated connection is required: START TRANSACTION on a pool may hit different connections.
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        "INSERT INTO users (id, username, email, password, full_name, phone) VALUES (?, ?, ?, ?, ?, ?)",
        [id, username, email, hashedPass, fullName, phone],
      );
      await conn.query("INSERT INTO carts (id, user_id) VALUES (?, ?)", [
        randomUUID(),
        id,
      ]);
      await conn.commit();
      return { id, username, email };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async usernameExists({ username }) {
    const [rows] = await this.db.query(
      "SELECT COUNT(*) AS count FROM users WHERE username = ?",
      [username],
    );
    return rows[0].count > 0;
  }

  async emailExists({ email }) {
    const [rows] = await this.db.query(
      "SELECT COUNT(*) AS count FROM users WHERE email = ?",
      [email],
    );
    return rows[0].count > 0;
  }

  /**
   * Returns the user, `{ disabled: true }` when the account was disabled by an admin,
   * or null when the credentials are wrong.
   */
  async verifyCredentials({ credential, password }) {
    const [rows] = await this.db.query(
      "SELECT id, username, email, password, is_active FROM users WHERE username = ? OR email = ?",
      [credential, credential],
    );
    if (!rows.length) return null;
    const user = rows[0];
    // Google-only accounts have no password
    if (!user.password) return null;
    if (!(await bcrypt.compare(password, user.password))) return null;
    if (!user.is_active) return { disabled: true };

    await this.db.query("UPDATE users SET last_login_at = NOW() WHERE id = ?", [
      user.id,
    ]);
    return { id: user.id, username: user.username, email: user.email };
  }

  /** Google accounts are matched by verified e-mail ONLY (never by username). */
  async verifyGoogleCredential({ email }) {
    const [rows] = await this.db.query(
      "SELECT id, username, email, is_active FROM users WHERE email = ?",
      [email.trim().toLowerCase()],
    );
    if (!rows.length) return null;
    if (!rows[0].is_active) return { disabled: true };
    await this.db.query("UPDATE users SET last_login_at = NOW() WHERE id = ?", [
      rows[0].id,
    ]);
    return { id: rows[0].id, username: rows[0].username, email: rows[0].email };
  }

  /** Builds a free username (letters/digits/underscore) for accounts created through Google. */
  async generateUniqueUsername(base) {
    let clean = String(base ?? "")
      .replace(/[^a-zA-Z0-9_]/g, "")
      .slice(0, 15);
    if (clean.length < 4) clean = (clean + "user").slice(0, 15);
    let candidate = clean;
    for (let i = 0; i < 20; i++) {
      if (!(await this.usernameExists({ username: candidate })))
        return candidate;
      candidate = clean.slice(0, 11) + Math.floor(1000 + Math.random() * 9000);
    }
    return clean.slice(0, 10) + randomUUID().replace(/-/g, "").slice(0, 5);
  }

  async isActive(userId) {
    const [rows] = await this.db.query(
      "SELECT is_active FROM users WHERE id = ?",
      [userId],
    );
    return rows.length > 0 && rows[0].is_active === 1;
  }

  /**
   * A login token is valid only if the account is active AND the token was issued after the last
   * password reset, so resetting a forgotten password logs every older session out.
   */
  async isTokenValid(userId, issuedAtSeconds) {
    const [rows] = await this.db.query(
      "SELECT is_active, UNIX_TIMESTAMP(password_changed_at) AS changed FROM users WHERE id = ?",
      [userId],
    );
    if (!rows.length || rows[0].is_active !== 1) return false;
    if (
      rows[0].changed !== null &&
      Number(issuedAtSeconds) < Math.floor(Number(rows[0].changed))
    )
      return false;
    return true;
  }
}
