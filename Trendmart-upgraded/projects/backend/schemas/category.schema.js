import { z } from 'zod'
import { booleanLike } from './common.schema.js'
import { SECTIONS } from '../lib/sections.js'

const slug = z.string().trim().toLowerCase().max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may only contain lowercase letters, numbers and hyphens')

export const categorySchema = z.object({
  name: z.string({ required_error: 'Name is required' }).trim().min(2).max(100),
  slug: slug.optional(),
  gender: z.enum(SECTIONS, { errorMap: () => ({ message: 'Section must be men, women or other' }) }),
  description: z.string().trim().max(255).optional().nullable().transform((v) => v || null),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional().default(0),
  isActive: booleanLike.optional().default(true)
})

export const subcategorySchema = z.object({
  categoryId: z.coerce.number({ required_error: 'Category is required' }).int().positive(),
  name: z.string({ required_error: 'Name is required' }).trim().min(2).max(100),
  slug: slug.optional(),
  imageUrl: z.string().trim().max(500).optional().nullable().transform((v) => v || null)
    .refine((v) => v === null || v.startsWith('/uploads/') || /^https?:\/\//i.test(v), 'Invalid image URL'),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional().default(0),
  isActive: booleanLike.optional().default(true)
})