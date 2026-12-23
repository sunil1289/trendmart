import { adminLoginSchema, changePasswordSchema } from '../../schemas/admin.schema.js'
import { parseOrReply } from '../../lib/http.js'
import { signAdminToken } from '../../utils.js'

export class AdminAuthController {
  constructor ({ adminModel }) {
    this.adminModel = adminModel
  }

  login = async (req, res, next) => {
    try {
      const data = parseOrReply(adminLoginSchema, req.body, res)
      if (!data) return
      const admin = await this.adminModel.verifyLogin(data)
      if (!admin) return res.status(401).json({ message: 'Invalid administrator credentials' })
      return res.json({ message: 'Login successful', token: signAdminToken(admin), admin })
    } catch (error) {
      next(error)
    }
  }

  me = async (req, res, next) => {
    try {
      const admin = await this.adminModel.getById(req.admin.adminId)
      if (!admin) return res.status(401).json({ message: 'Administrator no longer exists' })
      return res.json({ admin })
    } catch (error) {
      next(error)
    }
  }

  changePassword = async (req, res, next) => {
    try {
      const data = parseOrReply(changePasswordSchema, req.body, res)
      if (!data) return
      const changed = await this.adminModel.changePassword({ adminId: req.admin.adminId, ...data })
      if (!changed) return res.status(400).json({ message: 'Current password is incorrect' })
      return res.json({ message: 'Password changed successfully' })
    } catch (error) {
      next(error)
    }
  }
}
