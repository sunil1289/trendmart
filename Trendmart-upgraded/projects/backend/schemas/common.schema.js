import { z } from 'zod'

export const idParam = z.coerce.number({ invalid_type_error: 'Id must be a number' }).int().positive()

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20)
})

/** Accepts "true"/"false"/"1"/"0"/booleans coming from query strings or JSON. */
export const booleanLike = z.preprocess((value) => {
  if (typeof value === 'string') {
    if (['true', '1'].includes(value.toLowerCase())) return true
    if (['false', '0'].includes(value.toLowerCase())) return false
  }
  if (typeof value === 'number') return value === 1 ? true : value === 0 ? false : value
  return value
}, z.boolean())
