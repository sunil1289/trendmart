// import request from 'supertest'
// import bcrypt from 'bcrypt'
// import { pool } from '../config/database.js'
// import { createTestApp } from '../servers/db-test-server.js'

// export const ADMIN_HASH = '$2b$10$h87uX.3vbury5pFviTkRS.KpGTKcW77fvXw56tl2q.iUfxk7D7Kq6'

// /** Wipes all transactional/catalogue data and restores the default admin. Categories stay. */
// export const resetDb = async () => {
//   await pool.query('SET FOREIGN_KEY_CHECKS = 0')
//   for (const t of ['payments', 'order_status_history', 'order_items', 'orders', 'cart_items', 'carts',
//     'users', 'product_inventory', 'product_images', 'products']) {
//     await pool.query(`DELETE FROM ${t}`)
//   }
//   await pool.query('DELETE FROM subcategories WHERE id > 23') // keep only the seeded 23
//   await pool.query('SET FOREIGN_KEY_CHECKS = 1')
//   await pool.query('UPDATE admins SET password = ? WHERE username = ?', [ADMIN_HASH, 'admin'])
// }

// export const closeDb = () => pool.end()

// export const makeApp = (opts) => createTestApp(opts)

// export const adminToken = async (app) => {
//   const res = await request(app).post('/admin/auth/login').send({ username: 'admin', password: 'admin123' })
//   return res.body.token
// }

// export const registerUser = async (app, name = 'tester1', email = `${name}@example.com`) => {
//   const res = await request(app).post('/users/register').send({ username: name, email, password: 'Password1' })
//   return res.body.token
// }

// export const firstSubcategoryId = async (gender = 'men') => {
//   const [rows] = await pool.query(
//     'SELECT s.id FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = ? ORDER BY s.id LIMIT 1',
//     [gender]
//   )
//   return rows[0].id
// }

// export const sampleProduct = async (overrides = {}) => ({
//   title: 'Classic Cotton T-Shirt',
//   description: 'Soft cotton tee',
//   brand: 'Tricer',
//   material: 'Cotton',
//   price: 1299.5,
//   subcategoryId: await firstSubcategoryId(overrides.gender ?? 'men'),
//   isNew: true,
//   isActive: true,
//   images: ['https://example.com/a.jpg'],
//   variants: [
//     { size: 'M', color: 'Blue', stock: 5 },
//     { size: 'L', color: 'blue', stock: 2 }
//   ],
//   ...overrides.data
// })

// export const createProduct = async (app, token, overrides) => {
//   const res = await request(app).post('/admin/products').set('Authorization', `Bearer ${token}`)
//     .send(await sampleProduct(overrides))
//   if (res.status !== 201) throw new Error(`createProduct failed: ${res.status} ${JSON.stringify(res.body)}`)
//   return res.body.product
// }

// export const bearer = (token) => ({ Authorization: `Bearer ${token}` })

// export const shipping = {
//   fullName: 'Sita Sharma',
//   phone: '9812345678',
//   email: 'sita@example.com',
//   address: 'Baneshwor, House 12',
//   city: 'Kathmandu',
//   province: 'Bagmati',
//   postalCode: '44600'
// }

// export { request, bcrypt, pool }

import request from "supertest";
import bcrypt from "bcrypt";
import { pool } from "../config/database.js";
import { createTestApp } from "../servers/db-test-server.js";

export const ADMIN_HASH =
  "$2b$10$h87uX.3vbury5pFviTkRS.KpGTKcW77fvXw56tl2q.iUfxk7D7Kq6";

/** Wipes all transactional/catalogue data and restores the default admin. Categories stay. */
export const resetDb = async () => {
  await pool.query("SET FOREIGN_KEY_CHECKS = 0");
  for (const t of [
    "password_resets",
    "payments",
    "order_status_history",
    "order_items",
    "orders",
    "cart_items",
    "carts",
    "users",
    "product_inventory",
    "product_images",
    "products",
  ]) {
    await pool.query(`DELETE FROM ${t}`);
  }
  await pool.query("DELETE FROM subcategories WHERE id > 23"); // keep only the seeded 23
  await pool.query("SET FOREIGN_KEY_CHECKS = 1");
  await pool.query("UPDATE admins SET password = ? WHERE username = ?", [
    ADMIN_HASH,
    "admin",
  ]);
};

export const closeDb = () => pool.end();

export const makeApp = (opts) => createTestApp(opts);

/** A fake SMTP transport: records every e-mail instead of sending it. */
export const makeInbox = ({ failWith } = {}) => {
  const sent = [];
  return {
    sent,
    transporter: {
      sendMail: async (message) => {
        if (failWith) throw failWith;
        sent.push(message);
        return { messageId: `test-${sent.length}` };
      },
    },
    /** The 6-digit code from the most recent e-mail. */
    lastOtp: () => (sent.at(-1)?.text.match(/code is: (\d{6})/) ?? [])[1],
  };
};

export const adminToken = async (app) => {
  const res = await request(app)
    .post("/admin/auth/login")
    .send({ username: "admin", password: "admin123" });
  return res.body.token;
};

export const registerUser = async (
  app,
  name = "tester1",
  email = `${name}@example.com`,
) => {
  const res = await request(app)
    .post("/users/register")
    .send({ username: name, email, password: "Password1" });
  return res.body.token;
};

export const firstSubcategoryId = async (gender = "men") => {
  const [rows] = await pool.query(
    "SELECT s.id FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = ? ORDER BY s.id LIMIT 1",
    [gender],
  );
  return rows[0].id;
};

export const sampleProduct = async (overrides = {}) => ({
  title: "Classic Cotton T-Shirt",
  description: "Soft cotton tee",
  brand: "Tricer",
  material: "Cotton",
  price: 1299.5,
  subcategoryId: await firstSubcategoryId(overrides.gender ?? "men"),
  isNew: true,
  isActive: true,
  images: ["https://example.com/a.jpg"],
  variants: [
    { size: "M", color: "Blue", stock: 5 },
    { size: "L", color: "blue", stock: 2 },
  ],
  ...overrides.data,
});

export const createProduct = async (app, token, overrides) => {
  const res = await request(app)
    .post("/admin/products")
    .set("Authorization", `Bearer ${token}`)
    .send(await sampleProduct(overrides));
  if (res.status !== 201)
    throw new Error(
      `createProduct failed: ${res.status} ${JSON.stringify(res.body)}`,
    );
  return res.body.product;
};

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

export const shipping = {
  fullName: "Sita Sharma",
  phone: "9812345678",
  email: "sita@example.com",
  address: "Baneshwor, House 12",
  city: "Kathmandu",
  province: "Bagmati",
  postalCode: "44600",
};

export { request, bcrypt, pool };
