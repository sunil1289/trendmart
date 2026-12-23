import bcrypt from 'bcrypt'
import { HttpError } from '../lib/http.js'
import { generateOtp } from '../models/database/passwordResets.js'

const saltRounds = () => parseInt(process.env.SALT_ROUNDS, 10) || 10

/**
 * Forgot-password flow:
 *   1. requestOtp  -> OTP e-mailed (also used by "Resend": it invalidates the old code and restarts the timer)
 *   2. verifyOtp   -> right code (before it expires) returns a one-time reset token
 *   3. resetPassword -> needs that token; updates the bcrypt hash
 * Every rule is enforced here on the server, so calling the endpoints directly cannot skip a step.
 */
export class PasswordResetService {
  constructor ({ passwordResetModel, mailer, config }) {
    this.model = passwordResetModel
    this.mailer = mailer
    this.cfg = config.passwordReset
  }

  #timing () {
    return { expiresInSeconds: this.cfg.otpExpirySeconds, resendInSeconds: this.cfg.resendCooldownSeconds }
  }

  async requestOtp ({ email }) {
    if (!this.mailer.isConfigured()) {
      throw new HttpError(503, 'Password reset by email is not available: the server has no email account configured.')
    }

    const user = await this.model.findUserByEmail(email)
    if (!user || !user.is_active) {
      if (this.cfg.hideUnknownEmails) {
        return { message: 'If this email is registered, a verification code has been sent.', ...this.#timing() }
      }
      throw new HttpError(404, 'No account is registered with this email address.', { code: 'EMAIL_NOT_FOUND' })
    }

    const stats = await this.model.sendStats(user.id)
    if (stats.secondsSinceLast !== null && stats.secondsSinceLast < this.cfg.resendCooldownSeconds) {
      const wait = this.cfg.resendCooldownSeconds - stats.secondsSinceLast
      throw new HttpError(429, `Please wait ${wait} second${wait === 1 ? '' : 's'} before requesting another code.`, {
        code: 'RESEND_COOLDOWN', retryAfterSeconds: wait
      })
    }
    if (stats.sentLastHour >= this.cfg.maxSendsPerHour) {
      throw new HttpError(429, 'Too many codes requested. Please try again in an hour.', { code: 'TOO_MANY_REQUESTS' })
    }

    const otp = generateOtp()
    const id = await this.model.issue({ userId: user.id, otp, expirySeconds: this.cfg.otpExpirySeconds })
    try {
      await this.mailer.sendOtp({
        to: user.email, otp, username: user.username, expiresInMinutes: this.cfg.otpExpirySeconds / 60
      })
    } catch (error) {
      await this.model.discard(id) // the customer never received it, so it must not stay valid
      throw error
    }
    return { message: 'A verification code has been sent to your email.', ...this.#timing() }
  }

  async verifyOtp ({ email, otp }) {
    const user = await this.model.findUserByEmail(email)
    if (!user || !user.is_active) {
      throw new HttpError(400, 'Incorrect code. Please check the email and try again.', { code: 'OTP_INCORRECT' })
    }
    const { resetToken, expiresInSeconds } = await this.model.verifyOtp({
      userId: user.id,
      otp,
      maxAttempts: this.cfg.maxVerifyAttempts,
      resetTokenSeconds: this.cfg.resetTokenSeconds
    })
    return { message: 'Code verified. You can now choose a new password.', resetToken, expiresInSeconds }
  }

  async resetPassword ({ email, resetToken, newPassword }) {
    const user = await this.model.findUserByEmail(email)
    if (!user || !user.is_active) {
      throw new HttpError(400, 'Your reset session is invalid or has expired. Please start again.', { code: 'RESET_SESSION_INVALID' })
    }
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds())
    await this.model.completeReset({ userId: user.id, resetToken, newPasswordHash })

    // Best effort: a failure to send this notice must not undo a successful reset.
    this.mailer.sendPasswordChanged({ to: user.email, username: user.username }).catch(() => {})
    return { message: 'Your password has been changed. You can now log in with the new password.' }
  }
}
