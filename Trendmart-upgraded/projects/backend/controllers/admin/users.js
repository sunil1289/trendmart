import { adminUserQuerySchema, adminUpdateUserSchema } from '../../schemas/admin.schema.js'
import { parseOrReply } from '../../lib/http.js'

export class AdminUserController {
  constructor ({ adminModel }) {
    this.adminModel = adminModel
  }

  list = async (req, res, next) => {
    try {
      const query = parseOrReply(adminUserQuerySchema, req.query, res)
      if (!query) return
      return res.json(await this.adminModel.listUsers(query))
    } catch (error) {
      next(error)
    }
  }

  get = async (req, res, next) => {
    try {
      const user = await this.adminModel.getUser(req.params.id)
      if (!user) return res.status(404).json({ message: 'User not found' })
      return res.json({ user })
    } catch (error) {
      next(error)
    }
  }

  update = async (req, res, next) => {
    try {
      const data = parseOrReply(adminUpdateUserSchema, req.body, res)
      if (!data) return
      const user = await this.adminModel.updateUser(req.params.id, data)
      if (!user) return res.status(404).json({ message: 'User not found' })
      return res.json({ message: 'User updated', user })
    } catch (error) {
      next(error)
    }
  }
}
