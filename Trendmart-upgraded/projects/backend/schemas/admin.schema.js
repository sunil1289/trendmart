import { z } from 'zod'
import { booleanLike, paginationSchema } from './common.schema.js'

export const adminLoginSchema = z.object({
  username: z.string({ required_error: 'Username is required' }).trim().min(1, 'Username is required').max(50),
  password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required').max(200)
})

export const changePasswordSchema = z.object({
  currentPassword: z.string({ required_error: 'Current password is required' }).min(1).max(200),
  newPassword: z.string({ required_error: 'New password is required' }).min(8, 'New password must be at least 8 characters').max(100)
    .regex(/[A-Za-z]/, 'New password must contain a letter')
    .regex(/[0-9]/, 'New password must contain a number')
})

export const adminUserQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(['active', 'disabled']).optional()
})

export const adminUpdateUserSchema = z.object({
  username: z.string().trim().min(4).max(30)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers and underscores'),
  email: z.string().trim().email('Invalid email format').max(255),
  fullName: z.string().trim().max(100).optional().nullable().transform((v) => v || null),
  phone: z.string().trim().max(20).optional().nullable().transform((v) => v || null),
  isActive: booleanLike
})
