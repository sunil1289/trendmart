import { createRequire } from 'node:module'
import jwt from 'jsonwebtoken'
const require = createRequire(import.meta.url)
export const readJSON = (path) => require(path)

export const signToken = (user) => {
  return jwt.sign(
    { role: 'user', userId: user.id, username: user.username, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  )
}

export const signAdminToken = (admin) => {
  return jwt.sign(
    { role: 'admin', adminId: admin.id, username: admin.username },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  )
}
