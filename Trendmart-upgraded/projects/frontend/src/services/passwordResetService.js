import { publicApi } from './apiConfig'

// These routes need no login. Every response carries the real timings decided by the server
// (OTP lifetime, resend cooldown), which the page uses for its countdowns.
export const passwordResetService = {
  async requestOtp(email) {
    const { data } = await publicApi.post('/users/forgot-password', { email })
    return data
  },

  async resendOtp(email) {
    const { data } = await publicApi.post('/users/forgot-password/resend', {
      email,
    })
    return data
  },

  async verifyOtp({ email, otp }) {
    const { data } = await publicApi.post('/users/forgot-password/verify', {
      email,
      otp,
    })
    return data
  },

  async resetPassword({ email, resetToken, newPassword }) {
    const { data } = await publicApi.post('/users/reset-password', {
      email,
      resetToken,
      newPassword,
    })
    return data
  },
}
