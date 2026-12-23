import dotenv from "dotenv";

const envFile = process.env.NODE_ENV === "test" ? ".env.test" : ".env";
dotenv.config({ path: envFile });

const positive = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/** SMTP settings. Gmail needs an "App Password" (Google account > Security > 2-Step Verification > App passwords). */
const getMailConfig = () => {
  const user = (process.env.EMAIL_USER || "").trim();
  // Google shows app passwords as "abcd efgh ijkl mnop": spaces are removed automatically.
  const pass = (process.env.EMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  const port = Number(process.env.SMTP_PORT ?? 587);
  const secureEnv = process.env.SMTP_SECURE;
  return {
    host: (process.env.SMTP_HOST || "smtp.gmail.com").trim(),
    port,
    secure:
      secureEnv === undefined || secureEnv === ""
        ? port === 465
        : String(secureEnv).toLowerCase() === "true",
    user,
    pass,
    fromName: (process.env.EMAIL_FROM_NAME || "Trendmart").trim(),
    from: (process.env.EMAIL_FROM || "").trim() || user,
    configured: Boolean(user && pass),
  };
};

const isLive = (value) => String(value ?? "").toLowerCase() === "live";

/**
 * Central place for every environment-driven setting.
 * It is a function (not a constant) so values are always read lazily.
 */
export const getConfig = () => {
  const port = Number(process.env.PORT ?? 3000);
  const frontendUrl = (
    process.env.FRONTEND_URL ?? "http://localhost:5173"
  ).replace(/\/+$/, "");
  const apiPublicUrl = (
    process.env.API_PUBLIC_URL ?? `http://localhost:${port}`
  ).replace(/\/+$/, "");

  const esewaLive = isLive(process.env.ESEWA_ENV);
  const khaltiLive = isLive(process.env.KHALTI_ENV);

  return {
    port,
    jwtSecret: process.env.JWT_SECRET,
    frontendUrl,
    apiPublicUrl,
    corsOrigins: (process.env.CORS_ORIGINS ?? frontendUrl)
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean),
    currency: "NPR",
    shippingFee: Number(process.env.SHIPPING_FEE_NPR ?? 0) || 0,
    paymentExpiryMinutes:
      Number(process.env.PAYMENT_EXPIRY_MINUTES ?? 120) || 120,
    esewa: {
      live: esewaLive,
      // eSewa's publicly documented SANDBOX credentials are used only when ESEWA_ENV is not "live".
      productCode:
        process.env.ESEWA_PRODUCT_CODE || (esewaLive ? "" : "EPAYTEST"),
      secretKey:
        process.env.ESEWA_SECRET_KEY || (esewaLive ? "" : "8gBm/:&EnhH.1/q"),
      formUrl:
        process.env.ESEWA_FORM_URL ||
        (esewaLive
          ? "https://epay.esewa.com.np/api/epay/main/v2/form"
          : "https://rc-epay.esewa.com.np/api/epay/main/v2/form"),
      statusUrl:
        process.env.ESEWA_STATUS_URL ||
        (esewaLive
          ? "https://esewa.com.np/api/epay/transaction/status/"
          : "https://rc.esewa.com.np/api/epay/transaction/status/"),
    },
    khalti: {
      live: khaltiLive,
      secretKey: process.env.KHALTI_SECRET_KEY || "", // NO default: create a Khalti merchant account
      baseUrl: (
        process.env.KHALTI_BASE_URL ||
        (khaltiLive ? "https://khalti.com" : "https://dev.khalti.com")
      ).replace(/\/+$/, ""),
    },
    uploadsDir: process.env.UPLOADS_DIR,
    mail: getMailConfig(),
    passwordReset: {
      otpExpirySeconds: Math.round(
        positive(process.env.OTP_EXPIRY_MINUTES, 5) * 60,
      ),
      resendCooldownSeconds: Math.round(
        positive(process.env.OTP_RESEND_COOLDOWN_SECONDS, 60),
      ),
      maxVerifyAttempts: Math.round(positive(process.env.OTP_MAX_ATTEMPTS, 5)),
      maxSendsPerHour: Math.round(
        positive(process.env.OTP_MAX_SENDS_PER_HOUR, 5),
      ),
      resetTokenSeconds: Math.round(
        positive(process.env.RESET_TOKEN_MINUTES, 10) * 60,
      ),
      // true = never tell the caller whether an e-mail has an account (anti user-enumeration)
      hideUnknownEmails:
        String(
          process.env.PASSWORD_RESET_HIDE_UNKNOWN_EMAILS ?? "",
        ).toLowerCase() === "true",
    },
  };
};
