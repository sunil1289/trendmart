// import { startApp } from '../app.js'
// import { buildApp } from './build-app.js'

// const { app, paymentService } = buildApp()

// try {
//   await startApp(app)

//   // Give stock back for orders that were never paid (default: after 120 minutes).
//   const sweep = () => paymentService.expireUnpaidOrders()
//     .then((n) => n && console.log(`[orders] auto-cancelled ${n} unpaid order(s)`))
//     .catch((e) => console.error('[orders] expiry sweep failed:', e.message))
//   setInterval(sweep, 10 * 60 * 1000).unref()
//   sweep()
// } catch (error) {
//   console.error('Error starting the server', error)
// }

import { startApp } from "../app.js";
import { buildApp } from "./build-app.js";

const { app, paymentService, passwordResetModel, mailer } = buildApp();

try {
  await startApp(app);

  // Give stock back for orders that were never paid (default: after 120 minutes).
  const sweep = () =>
    paymentService
      .expireUnpaidOrders()
      .then(
        (n) => n && console.log(`[orders] auto-cancelled ${n} unpaid order(s)`),
      )
      .catch((e) => console.error("[orders] expiry sweep failed:", e.message));
  setInterval(sweep, 10 * 60 * 1000).unref();
  sweep();
  setInterval(
    () => passwordResetModel.purgeOld().catch(() => {}),
    60 * 60 * 1000,
  ).unref();

  console.log(
    mailer.isConfigured()
      ? "[mail] SMTP configured: password reset emails are enabled"
      : '[mail] EMAIL_USER / EMAIL_APP_PASSWORD are not set: "Forgot password" emails are disabled (see .env.example)',
  );
} catch (error) {
  console.error("Error starting the server", error);
}
