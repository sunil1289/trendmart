import { z } from "zod";
import { userSchema } from "./user.schema.js";

const email = z
  .string({
    required_error: "Email is required",
    invalid_type_error: "Email must be a string",
  })
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .max(255)
  .email("Invalid email format");

export const forgotPasswordSchema = z.object({ email });

export const verifyOtpSchema = z.object({
  email,
  otp: z
    .string({ required_error: "The code is required" })
    .trim()
    .regex(/^\d{6}$/, "The code must be exactly 6 digits"),
});

export const resetPasswordSchema = z.object({
  email,
  resetToken: z
    .string({ required_error: "Reset token is required" })
    .regex(/^[a-f0-9]{64}$/, "Invalid reset token"),
  // exactly the same rules as registration (8-20 chars, one uppercase letter, one number)
  newPassword: userSchema.shape.password,
});
