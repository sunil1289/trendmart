import { z } from "zod";
import { paginationSchema } from "./common.schema.js";

export const NEPAL_PROVINCES = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim",
];
export const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];
export const PAYMENT_STATUSES = ["pending", "paid", "failed", "cancelled"];
export const ONLINE_PAYMENT_METHODS = ["esewa", "khalti"];
export const PAYMENT_METHODS = [...ONLINE_PAYMENT_METHODS, "cod"];

export const getOrderSchema = z.object({
  userId: z.string({
    invalid_type_error: "UserId must be a string",
    required_error: "UserId is required",
  }),
});

export const getOrderByIdSchema = getOrderSchema.extend({
  orderId: z.coerce
    .number({
      invalid_type_error: "OrderId must be a number",
      required_error: "OrderId is required",
    })
    .int()
    .positive(),
});

export const shippingSchema = z.object({
  fullName: z
    .string({ required_error: "Full name is required" })
    .trim()
    .min(2, "Full name is too short")
    .max(100),
  phone: z
    .string({ required_error: "Phone is required" })
    .trim()
    .regex(
      /^9[678]\d{8}$/,
      "Enter a valid 10-digit Nepali mobile number (e.g. 98XXXXXXXX)",
    ),
  email: z
    .string({ required_error: "Email is required" })
    .trim()
    .email("Invalid email format")
    .max(255),
  address: z
    .string({ required_error: "Address is required" })
    .trim()
    .min(3, "Address is too short")
    .max(255),
  city: z
    .string({ required_error: "City is required" })
    .trim()
    .min(2, "City is required")
    .max(100),
  province: z.enum(NEPAL_PROVINCES, {
    errorMap: () => ({ message: "Select a valid province" }),
  }),
  postalCode: z
    .string()
    .trim()
    .max(20)
    .optional()
    .nullable()
    .transform((v) => v || null),
});

export const createOrderSchema = z.object({
  shipping: shippingSchema,
  paymentMethod: z
    .enum(PAYMENT_METHODS, {
      errorMap: () => ({
        message: "Payment method must be esewa, khalti or cod",
      }),
    })
    .optional(),
  notes: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => v || null),
});

export const adminOrderQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, {
    errorMap: () => ({
      message: `Status must be one of: ${ORDER_STATUSES.join(", ")}`,
    }),
  }),
  note: z
    .string()
    .trim()
    .max(255)
    .optional()
    .nullable()
    .transform((v) => v || null),
});

export const adminPaymentQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(PAYMENT_STATUSES).optional(),
  method: z.enum(PAYMENT_METHODS).optional(),
});

export const initiatePaymentSchema = z.object({
  orderId: z.coerce.number().int().positive(),
  method: z.enum(ONLINE_PAYMENT_METHODS, {
    errorMap: () => ({ message: "Payment method must be esewa or khalti" }),
  }),
});

export async function validateGetOrder(data) {
  return getOrderSchema.safeParseAsync(data);
}

export async function validateGetOrderById(data) {
  return getOrderByIdSchema.safeParseAsync(data);
}
