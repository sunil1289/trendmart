import { z } from "zod";
import { booleanLike, paginationSchema } from "./common.schema.js";
import { SECTIONS } from "../lib/sections.js";

const imageUrl = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    (value) => value.startsWith("/uploads/") || /^https?:\/\//i.test(value),
    {
      message:
        "Image must be an uploaded file (/uploads/...) or an http(s) URL",
    },
  );

export const variantSchema = z.object({
  size: z
    .string({ required_error: "Size is required" })
    .trim()
    .min(1, "Size is required")
    .max(20),
  color: z
    .string({ required_error: "Color is required" })
    .trim()
    .min(1, "Color is required")
    .max(30)
    .transform((value) => value.toLowerCase()),
  stock: z.coerce
    .number({ invalid_type_error: "Stock must be a number" })
    .int("Stock must be a whole number")
    .min(0, "Stock cannot be negative")
    .max(1000000),
});

const uniqueVariants = (variants) => {
  const keys = variants.map((v) => `${v.size.toLowerCase()}|${v.color}`);
  return new Set(keys).size === keys.length;
};

const productBase = z.object({
  title: z
    .string({ required_error: "Title is required" })
    .trim()
    .min(2, "Title is too short")
    .max(200),
  description: z
    .string()
    .trim()
    .max(5000)
    .optional()
    .nullable()
    .transform((v) => v || null),
  brand: z
    .string()
    .trim()
    .max(100)
    .optional()
    .nullable()
    .transform((v) => v || null),
  material: z
    .string()
    .trim()
    .max(100)
    .optional()
    .nullable()
    .transform((v) => v || null),
  price: z.coerce
    .number({ invalid_type_error: "Price must be a number" })
    .min(0, "Price cannot be negative")
    .max(99999999, "Price is too large")
    .refine(
      (v) => Math.round(v * 100) === Number((v * 100).toFixed(0)),
      "Price can have at most 2 decimals",
    ),
  subcategoryId: z.coerce
    .number({ required_error: "Subcategory is required" })
    .int()
    .positive("Subcategory is required"),
  isNew: booleanLike.optional().default(false),
  isActive: booleanLike.optional().default(true),
  images: z.array(imageUrl).max(10, "At most 10 images").default([]),
  variants: z
    .array(variantSchema)
    .min(1, "Add at least one size / color variant")
    .max(100)
    .refine(uniqueVariants, "Duplicate size + color combination"),
});

export const createProductSchema = productBase;
export const updateProductSchema = productBase;

export const adminProductQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  gender: z.enum(SECTIONS).optional(),
  subcategoryId: z.coerce.number().int().positive().optional(),
  status: z
    .enum(["active", "inactive", "out_of_stock", "low_stock"])
    .optional(),
});

const csvList = ({ lower = false } = {}) =>
  z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((value) => {
      if (!value) return undefined;
      const items = value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => (lower ? item.toLowerCase() : item))
        .slice(0, 20);
      return items.length ? items : undefined;
    });

export const publicProductQuerySchema = z.object({
  gender: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.enum(SECTIONS))
    .optional(),
  subcategory: z.string().trim().toLowerCase().max(120).optional(),
  subcategoryId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(100).optional(),
  new: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.enum(["true", "false"]))
    .optional(),
  minPrice: z.coerce.number().min(0).max(99999999).optional(),
  maxPrice: z.coerce.number().min(0).max(99999999).optional(),
  category: z.string().trim().toLowerCase().max(120).optional(),
  brands: csvList(),
  materials: csvList(),
  sizes: csvList(),
  colors: csvList({ lower: true }),
  inStock: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.enum(["true", "false"]))
    .optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "name"]).default("newest"),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const productFilterOptionsQuerySchema = z.object({
  gender: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.enum(SECTIONS))
    .optional(),
  subcategory: z.string().trim().toLowerCase().max(120).optional(),
  category: z.string().trim().toLowerCase().max(120).optional(),
  search: z.string().trim().max(100).optional(),
});

export const stockUpdateSchema = z.object({
  stock: z.coerce.number().int().min(0).max(1000000),
});

export const activeUpdateSchema = z.object({ isActive: booleanLike });