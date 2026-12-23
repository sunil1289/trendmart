import { Router } from "express";
import { UserController } from "../controllers/users.js";
import { PasswordResetController } from "../controllers/passwordReset.js";
import { rateLimit } from "../middlewares/rateLimit.js";

export const createUsersRouter = ({ userModel, passwordResetService }) => {
  const usersRouter = Router();
  const userController = new UserController({ userModel });
  const authLimiter = rateLimit({ max: 30 });

  usersRouter.post("/register", authLimiter, userController.register);
  usersRouter.post("/login", authLimiter, userController.login);
  usersRouter.post("/google-auth", authLimiter, userController.googleAuth);

  // ---- Forgot password (e-mail OTP). Per-IP limits here; per-account limits live in the service.
  if (passwordResetService) {
    const reset = new PasswordResetController({ passwordResetService });
    const message = "Too many requests. Please try again later.";
    usersRouter.post(
      "/forgot-password",
      rateLimit({ max: 10, message }),
      reset.requestOtp,
    );
    usersRouter.post(
      "/forgot-password/resend",
      rateLimit({ max: 10, message }),
      reset.requestOtp,
    );
    usersRouter.post(
      "/forgot-password/verify",
      rateLimit({ max: 30, message }),
      reset.verifyOtp,
    );
    usersRouter.post(
      "/reset-password",
      rateLimit({ max: 10, message }),
      reset.resetPassword,
    );
  }

  return usersRouter;
};
