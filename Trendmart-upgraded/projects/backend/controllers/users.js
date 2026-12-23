import { validateUser, validateLogin } from '../schemas/user.schema.js'
import { signToken } from '../utils.js'
import { OAuth2Client } from 'google-auth-library'

export class UserController {
  constructor ({ userModel }) {
    this.userModel = userModel
    this.googleClient = process.env.GOOGLE_CLIENT_ID ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID) : null
  }

  register = async (req, res, next) => {
    try {
      const result = await validateUser(req.body)
      if (!result.success) {
        return res.status(422).json({ message: 'Validation failed', errors: JSON.parse(result.error.message) })
      }
      const data = { ...result.data, email: result.data.email.trim().toLowerCase() }
      if (await this.userModel.usernameExists(data)) {
        return res.status(409).json({ message: 'Username already exists' })
      }
      if (await this.userModel.emailExists(data)) {
        return res.status(409).json({ message: 'Email already exists' })
      }
      const newUser = await this.userModel.create(data)
      const token = signToken(newUser)
      return res.status(201).json({ message: 'User created successfully', token })
    } catch (error) {
      next(error)
    }
  }

  login = async (req, res, next) => {
    try {
      const result = await validateLogin(req.body)
      if (!result.success) {
        return res.status(422).json({ message: 'Validation failed', errors: JSON.parse(result.error.message) })
      }

      const credential = result.data.credential.includes('@')
        ? result.data.credential.trim().toLowerCase()
        : result.data.credential.trim()
      const user = await this.userModel.verifyCredentials({ ...result.data, credential })
      if (!user) return res.status(401).json({ message: 'Invalid credentials' })
      if (user.disabled) return res.status(403).json({ message: 'This account has been disabled. Please contact support.' })

      const token = signToken(user)
      return res.json({ message: 'Login successful', token })
    } catch (error) {
      next(error)
    }
  }

  googleAuth = async (req, res, next) => {
    try {
      if (!this.googleClient) {
        return res.status(503).json({ message: 'Google sign-in is not configured on this server' })
      }
      const { token: googleToken } = req.body ?? {}
      if (!googleToken || typeof googleToken !== 'string') {
        return res.status(422).json({ message: 'Google token is required' })
      }

      let payload
      try {
        const ticket = await this.googleClient.verifyIdToken({
          idToken: googleToken,
          audience: process.env.GOOGLE_CLIENT_ID
        })
        payload = ticket.getPayload()
      } catch {
        return res.status(401).json({ message: 'Invalid Google token' })
      }

      if (!payload?.email || !payload.email_verified) {
        return res.status(401).json({ message: 'Google account email is not verified' })
      }
      const email = payload.email.trim().toLowerCase()

      let user = await this.userModel.verifyGoogleCredential({ email })
      if (user?.disabled) {
        return res.status(403).json({ message: 'This account has been disabled. Please contact support.' })
      }
      if (!user) {
        const username = await this.userModel.generateUniqueUsername(payload.name || email.split('@')[0])
        user = await this.userModel.create({ username, email, password: null, fullName: payload.name ?? null })
      }

      return res.json({ message: 'Google login successful', token: signToken(user) })
    } catch (error) {
      next(error)
    }
  }
}
