import {
  forgotPasswordSchema,
  verifyOtpSchema,
  resetPasswordSchema,
} from "../schemas/passwordReset.schema.js";
import { parseOrReply } from "../lib/http.js";

export class PasswordResetController {
  constructor({ passwordResetService }) {
    this.service = passwordResetService;
  }

  requestOtp = async (req, res, next) => {
    try {
      const data = parseOrReply(forgotPasswordSchema, req.body, res);
      if (!data) return;
      return res.json(await this.service.requestOtp(data));
    } catch (error) {
      next(error);
    }
  };

  verifyOtp = async (req, res, next) => {
    try {
      const data = parseOrReply(verifyOtpSchema, req.body, res);
      if (!data) return;
      return res.json(await this.service.verifyOtp(data));
    } catch (error) {
      next(error);
    }
  };

  resetPassword = async (req, res, next) => {
    try {
      const data = parseOrReply(resetPasswordSchema, req.body, res);
      if (!data) return;
      return res.json(await this.service.resetPassword(data));
    } catch (error) {
      next(error);
    }
  };
}
