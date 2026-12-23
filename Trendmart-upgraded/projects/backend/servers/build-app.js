// import { pool } from '../config/database.js'
// import { getConfig } from '../config/env.js'
// import { ProductModel } from '../models/database/products.js'
// import { CategoryModel } from '../models/database/categories.js'
// import { UserModel } from '../models/database/users.js'
// import { CartModel } from '../models/database/carts.js'
// import { OrderModel } from '../models/database/orders.js'
// import { PaymentModel } from '../models/database/payments.js'
// import { AdminModel } from '../models/database/admin.js'
// import { PaymentService } from '../services/paymentService.js'
// import { createApp } from '../app.js'

// /** Wires every model and service to the MySQL pool. `fetchImpl` lets tests stub the payment gateways. */
// export const buildApp = ({ fetchImpl } = {}) => {
//   const config = getConfig()
//   const productModel = new ProductModel(pool)
//   const categoryModel = new CategoryModel(pool)
//   const userModel = new UserModel(pool)
//   const cartModel = new CartModel(pool, { shippingFee: config.shippingFee })
//   const orderModel = new OrderModel(pool, { shippingFee: config.shippingFee })
//   const paymentModel = new PaymentModel(pool)
//   const adminModel = new AdminModel(pool)
//   const paymentService = new PaymentService({ paymentModel, orderModel, config, fetchImpl })

//   const app = createApp({
//     productModel, categoryModel, userModel, cartModel, orderModel, paymentModel, adminModel, paymentService
//   })
//   return { app, paymentService, pool }
// }

import { pool } from "../config/database.js";
import { getConfig } from "../config/env.js";
import { ProductModel } from "../models/database/products.js";
import { CategoryModel } from "../models/database/categories.js";
import { UserModel } from "../models/database/users.js";
import { CartModel } from "../models/database/carts.js";
import { OrderModel } from "../models/database/orders.js";
import { PaymentModel } from "../models/database/payments.js";
import { AdminModel } from "../models/database/admin.js";
import { PaymentService } from "../services/paymentService.js";
import { PasswordResetModel } from "../models/database/passwordResets.js";
import { PasswordResetService } from "../services/passwordResetService.js";
import { Mailer } from "../services/mailer.js";
import { createApp } from "../app.js";

/** Wires every model and service to the MySQL pool. `fetchImpl` lets tests stub the payment gateways. */
export const buildApp = ({ fetchImpl, transporter } = {}) => {
  const config = getConfig();
  const productModel = new ProductModel(pool);
  const categoryModel = new CategoryModel(pool);
  const userModel = new UserModel(pool);
  const cartModel = new CartModel(pool, { shippingFee: config.shippingFee });
  const orderModel = new OrderModel(pool, { shippingFee: config.shippingFee });
  const paymentModel = new PaymentModel(pool);
  const adminModel = new AdminModel(pool);
  const paymentService = new PaymentService({
    paymentModel,
    orderModel,
    config,
    fetchImpl,
  });

  const mailer = new Mailer({ config: config.mail, transporter });
  const passwordResetModel = new PasswordResetModel(pool);
  const passwordResetService = new PasswordResetService({
    passwordResetModel,
    mailer,
    config,
  });

  const app = createApp({
    productModel,
    categoryModel,
    userModel,
    cartModel,
    orderModel,
    paymentModel,
    adminModel,
    paymentService,
    passwordResetService,
  });
  return {
    app,
    paymentService,
    passwordResetService,
    passwordResetModel,
    mailer,
    pool,
  };
};
