// import express, { json } from "express";
// import logger from "morgan";
// import cors from "cors";
// import { createProductsRouter } from "./routes/products.js";
// import { createCategoriesRouter } from "./routes/categories.js";
// import { createUsersRouter } from "./routes/users.js";
// import { createCartsRouter } from "./routes/carts.js";
// import { createOrdersRouter } from "./routes/orders.js";
// import { createPaymentsRouter } from "./routes/payments.js";
// import { createAdminRouter } from "./routes/admin.js";
// import { mainRouter } from "./routes/main.js";
// import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
// import { getConfig } from "./config/env.js";
// import { getUploadsRoot } from "./middlewares/upload.js";

// export const createApp = ({
//   productModel,
//   categoryModel,
//   userModel,
//   cartModel,
//   orderModel,
//   paymentModel,
//   adminModel,
//   paymentService,
// }) => {
//   const config = getConfig();
//   if (!config.jwtSecret) {
//     throw new Error(
//       "JWT_SECRET is not set. Copy .env.example to .env and set it.",
//     );
//   }

//   const app = express();
//   app.disable("x-powered-by");
//   if (process.env.TRUST_PROXY) app.set("trust proxy", process.env.TRUST_PROXY);
//   if (process.env.NODE_ENV !== "test") app.use(logger("dev"));

//   app.use(
//     cors({
//       origin: (origin, cb) => {
//         // no Origin header = curl / server-to-server / same-origin
//         if (
//           !origin ||
//           config.corsOrigins.includes("*") ||
//           config.corsOrigins.includes(origin)
//         )
//           return cb(null, true);
//         return cb(null, false);
//       },
//     }),
//   );
//   app.use(json({ limit: "1mb" }));

//   app.use(
//     "/uploads",
//     express.static(getUploadsRoot(), {
//       maxAge: "7d",
//       setHeaders: (res) => {
//         res.set("X-Content-Type-Options", "nosniff");
//         res.set("Cross-Origin-Resource-Policy", "cross-origin");
//       },
//     }),
//   );

//   app.use("/", mainRouter);
//   app.use("/products", createProductsRouter({ productModel }));
//   app.use("/categories", createCategoriesRouter({ categoryModel }));
//   app.use("/users", createUsersRouter({ userModel }));
//   app.use("/carts", createCartsRouter({ cartModel, userModel }));
//   app.use("/orders", createOrdersRouter({ orderModel, userModel }));
//   app.use("/payments", createPaymentsRouter({ paymentService, userModel }));
//   app.use(
//     "/admin",
//     createAdminRouter({
//       adminModel,
//       productModel,
//       categoryModel,
//       orderModel,
//       paymentModel,
//       paymentService,
//     }),
//   );

//   app.use(notFoundHandler);
//   app.use(errorHandler); // must come AFTER the routes to catch their errors

//   return app;
// };

// export const startApp = async (app, port = getConfig().port) => {
//   return new Promise((resolve) => {
//     const server = app.listen(port, () => {
//       console.log(`Server running on http://localhost:${port}`);
//       resolve(server);
//     });
//   });
// };

import express, { json } from "express";
import logger from "morgan";
import cors from "cors";
import { createProductsRouter } from "./routes/products.js";
import { createCategoriesRouter } from "./routes/categories.js";
import { createUsersRouter } from "./routes/users.js";
import { createCartsRouter } from "./routes/carts.js";
import { createOrdersRouter } from "./routes/orders.js";
import { createPaymentsRouter } from "./routes/payments.js";
import { createAdminRouter } from "./routes/admin.js";
import { mainRouter } from "./routes/main.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import { getConfig } from "./config/env.js";
import { getUploadsRoot } from "./middlewares/upload.js";

export const createApp = ({
  productModel,
  categoryModel,
  userModel,
  cartModel,
  orderModel,
  paymentModel,
  adminModel,
  paymentService,
  passwordResetService,
}) => {
  const config = getConfig();
  if (!config.jwtSecret) {
    throw new Error(
      "JWT_SECRET is not set. Copy .env.example to .env and set it.",
    );
  }

  const app = express();
  app.disable("x-powered-by");
  if (process.env.TRUST_PROXY) app.set("trust proxy", process.env.TRUST_PROXY);
  if (process.env.NODE_ENV !== "test") app.use(logger("dev"));

  app.use(
    cors({
      origin: (origin, cb) => {
        // no Origin header = curl / server-to-server / same-origin
        if (
          !origin ||
          config.corsOrigins.includes("*") ||
          config.corsOrigins.includes(origin)
        )
          return cb(null, true);
        return cb(null, false);
      },
    }),
  );
  app.use(json({ limit: "1mb" }));

  app.use(
    "/uploads",
    express.static(getUploadsRoot(), {
      maxAge: "7d",
      setHeaders: (res) => {
        res.set("X-Content-Type-Options", "nosniff");
        res.set("Cross-Origin-Resource-Policy", "cross-origin");
      },
    }),
  );

  app.use("/", mainRouter);
  app.use("/products", createProductsRouter({ productModel }));
  app.use("/categories", createCategoriesRouter({ categoryModel }));
  app.use("/users", createUsersRouter({ userModel, passwordResetService }));
  app.use("/carts", createCartsRouter({ cartModel, userModel }));
  app.use("/orders", createOrdersRouter({ orderModel, userModel }));
  app.use("/payments", createPaymentsRouter({ paymentService, userModel }));
  app.use(
    "/admin",
    createAdminRouter({
      adminModel,
      productModel,
      categoryModel,
      orderModel,
      paymentModel,
      paymentService,
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler); // must come AFTER the routes to catch their errors

  return app;
};

export const startApp = async (app, port = getConfig().port) => {
  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
      resolve(server);
    });
  });
};
