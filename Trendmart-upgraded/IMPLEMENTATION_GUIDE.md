# Trendmart – Implementation Guide

This document describes how the existing Trendmart project (React + Express + MySQL) was completed and upgraded, exactly which files changed, and the commands to run it. The original structure is kept: `projects/api` (Express, layered: routes → controllers → models), `projects/project-01` (React/Vite), same libraries (Zod, JWT, Zustand, React Query, React-Bootstrap).

---

## 1. What the analysis found in the original project

| Finding                                                                                                                                                                                                                                                           | What was done                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **No SQL schema in the repo.** The models used tables, columns and a stored procedure (`create_order_from_cart`) that existed only in the original author's database.                                                                                             | Complete schema written from scratch: `projects/api/database/trendmart.sql` (re-runnable, MySQL 8 + MariaDB). |
| Frontend pointed at a **hosted third-party API** (`web-api-trendmartatops.vercel.app`) and a hard-coded Google client id.                                                                                                                                         | Now `VITE_API_BASE_URL` / `VITE_GOOGLE_CLIENT_ID` in `.env`.                                                  |
| Costa Rica checkout, USD formatting, a card form, a fake "success" modal; **no payment gateway**.                                                                                                                                                                 | Nepal delivery form (7 provinces), NPR everywhere, real eSewa + Khalti flows.                                 |
| `npm run start:local` ran a JSON-file backend with **no orders and no admin**.                                                                                                                                                                                    | `start:local` now runs the MySQL server; the JSON backend and its mock data were removed.                     |
| Product types were only `clothing / footwear / accessories`.                                                                                                                                                                                                      | Men's/Women's categories with 11 / 12 subcategories stored in the DB, shown dynamically.                      |
| **Bugs fixed on the way** (see §8): transactions on a connection pool, cart mass-assignment, Google login username takeover, `GROUP_CONCAT` truncation, error handler placed before routes, crash on unknown product id, stock never checked when adding to cart. |                                                                                                               |

---

## 2. Prerequisites

- **Node.js 18.17+** (tested on Node 22) and npm
- **MySQL 8.0+** or **MariaDB 10.4+** (XAMPP / WAMP / Laragon / Docker all work)

---

## 3. Database: configure and import

### Option A – command line

```bash
# 1. Make sure MySQL/MariaDB is running
#    Linux:   sudo systemctl start mysql      (or: sudo systemctl start mariadb)
#    macOS:   brew services start mysql
#    XAMPP:   start "MySQL" in the XAMPP control panel

# 2. Create the database, all tables, the default admin and the categories
mysql -u root -p < projects/api/database/trendmart.sql

# 3. (optional) demo catalogue: 14 products priced in NPR with placeholder images
mysql -u root -p trendmart < projects/api/database/sample_products.sql

# 4. Create a dedicated user for the app (recommended instead of using root)
mysql -u root -p -e "CREATE USER 'trendmart'@'localhost' IDENTIFIED BY 'choose_a_password'; GRANT ALL PRIVILEGES ON trendmart.* TO 'trendmart'@'localhost'; FLUSH PRIVILEGES;"
```

### Option B – phpMyAdmin

1. Open phpMyAdmin → **Import** tab → choose `projects/api/database/trendmart.sql` → **Go** (the file creates the `trendmart database itself).
2. Select the `trendmart database → **Import** → `projects/api/database/sample_products.sql` (optional).

### Option C – no `mysql` client installed

Fill in `projects/api/.env` (next section) and run `npm run db:import` in `projects/api`.

> ⚠️ `trendmart.sql` **drops and recreates** the Trendmart tables. Never run it on a database holding data you want to keep.

### Tables

`admins`, `users`, `categories`, `subcategories`, `products`, `product_images`, `product_inventory` (size × color × stock), `carts`, `cart_items`, `orders`, `order_items` (price/title snapshot), `order_status_history`, `payments` (one row per payment attempt). All have primary keys, foreign keys, unique constraints, `CHECK` constraints (non-negative stock, positive quantity, NPR-only currency) and indexes on the columns used for lookups.

### Default administrator

| Username | Password   |
| -------- | ---------- |
| `admin`  | `admin123` |

Stored in the `admins` table as a **bcrypt hash**. There is **no admin registration page or endpoint**. Change the password at **Admin → My account** after the first login.

---

## 4. Environment variables

### `projects/api/.env` (copy from `.env.example`)

| Variable                                                  | Purpose                                                                                                                                                |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection (`DB_NAME=trendmart).                                                                                                                 |
| `JWT_SECRET`                                              | **Required.** Long random string (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`). The server refuses to start without it. |
| `FRONTEND_URL`                                            | Where the React app runs (CORS + redirects after payment). Default `http://localhost:5173`.                                                            |
| `API_PUBLIC_URL`                                          | Public URL of this API **as seen by the customer's browser**. eSewa/Khalti redirect the browser to it. Default `http://localhost:3000`.                |
| `SHIPPING_FEE_NPR`                                        | Flat shipping fee added to each order (default `0`).                                                                                                   |
| `PAYMENT_EXPIRY_MINUTES`                                  | Unpaid orders are auto-cancelled and their stock released after this time (default `120`).                                                             |
| `ESEWA_ENV`, `ESEWA_PRODUCT_CODE`, `ESEWA_SECRET_KEY`     | eSewa. See §5.                                                                                                                                         |
| `KHALTI_ENV`, `KHALTI_SECRET_KEY`                         | Khalti. See §5.                                                                                                                                        |
| `GOOGLE_CLIENT_ID`                                        | Optional Google sign-in.                                                                                                                               |

### `projects/project-01/.env` (copy from `.env.example`)

| Variable                | Purpose                                          |
| ----------------------- | ------------------------------------------------ |
| `VITE_API_BASE_URL`     | API URL, default `http://localhost:3000`.        |
| `VITE_GOOGLE_CLIENT_ID` | Optional. If empty, the Google button is hidden. |

---

## 5. Payment gateways (eSewa and Khalti)

All amounts are in **NPR**. Khalti is sent paisa (`amount × 100`) as its API requires.

### How the flow works

1. Checkout creates the order (server recomputes prices from the database, checks and reserves stock, empties the cart).
2. `POST /payments/initiate` → for **eSewa** the server returns a signed form that the browser POSTs to eSewa (HMAC-SHA256 signature); for **Khalti** the server calls Khalti's `initiate` API and returns the payment URL.
3. The customer pays on the gateway and is redirected to the **API** (`/payments/esewa/success/:txn`, `/payments/esewa/failure/:txn`, `/payments/khalti/return`).
4. **The redirect is never trusted.** The server asks the gateway itself (eSewa _status check_ API / Khalti _lookup_ API), compares amount and transaction id, and only then marks the payment and order **paid**. Failed, cancelled and pending results are stored too.
5. The browser is sent to `/orders/:id?payment=…`, which shows the verified state.
6. If the redirect is lost, **"Check payment status"** (customer) / **"Re-check payment with gateway"** (admin) re-verifies. Failed/cancelled payments can be retried (**Pay now**). Unpaid orders can be cancelled, or are auto-cancelled after `PAYMENT_EXPIRY_MINUTES`; stock is released.

### eSewa

- **Works out of the box in sandbox mode** (`ESEWA_ENV=sandbox`, the default): the server uses eSewa's **publicly documented test merchant** (`EPAYTEST`) and its test secret key – no signup needed. Test wallet ids/MPIN are listed at <https://developer.esewa.com.np/pages/Test-credentials>. No real money is charged.
- **Real payments:** register as an eSewa merchant, then set `ESEWA_ENV=live`, `ESEWA_PRODUCT_CODE` and `ESEWA_SECRET_KEY` (values eSewa gives you). In live mode the test credentials are **not** used as a fallback.

### Khalti

- There is **no default key** (none can be invented). Create a free sandbox merchant at <https://test-admin.khalti.com>, copy its secret key into `KHALTI_SECRET_KEY`. Leave it empty and Khalti is simply hidden from checkout (`GET /payments/methods` reports availability).
- **Real payments:** `KHALTI_ENV=live` and the secret key from <https://admin.khalti.com>. Khalti requires a minimum of Rs. 10.

### Going public

`API_PUBLIC_URL` and `FRONTEND_URL` must be the real public HTTPS URLs; gateways redirect customers' browsers there.

---

## 6. Install and run

```bash
# ---- Backend ----
cd projects/api
cp .env.example .env          # edit DB_* and JWT_SECRET
npm install
npm start                     # or: npm run start:local (auto-restart on changes)
# -> http://localhost:3000

# ---- Frontend (second terminal) ----
cd projects/project-01
cp .env.example .env
npm install
npm run dev
# -> http://localhost:5173
```

| URL                              | What                                     |
| -------------------------------- | ---------------------------------------- |
| `http://localhost:5173`          | Store                                    |
| `http://localhost:5173/admin`    | Admin panel (login `admin` / `admin123`) |
| `http://localhost:3000/products` | API (JSON)                               |

Production build of the frontend: `npm run build` (output in `projects/project-01/dist`).

---

## 7. Feature map

**Storefront** – responsive home page (new arrivals, category tiles) · Men / Women pages built from DB categories · product listing with subcategory chips + sort · header search (`/search?q=`) · product page (images, color, size buttons, stock message, quantity) · cart sidebar with live totals · checkout (delivery form for Nepal + payment method) · login/registration · order history (`/profile`) and order detail page (`/orders/:id`) with payment status, retry, cancel.

**Admin panel** (`/admin`) – dashboard (revenue, orders by status, 14-day chart, low stock, recent orders) · products (add/edit/delete, image upload or URL, category + subcategory, sizes/colors/stock, inline stock edit, visibility switch) · categories & subcategories · orders (filter, details, status update, payment re-check) · payment records · users (list, details, edit, disable) · change password.

**Status rules** – statuses: Pending, Processing, Shipped, Delivered, Cancelled. An order can only move to Processing/Shipped/Delivered when its payment is verified **paid**; Cancelled returns stock and is final; cancelling an already-paid order is flagged for a manual refund.

**Security** – separate customer/admin JWTs (an admin token cannot call customer routes and vice-versa) · every `/admin/*` route requires an admin token · customers can only read their own orders · disabled accounts are blocked immediately, even with a valid token · login rate limiting · input validation (Zod) on every write · uploads verified by file signature, max 5 MB · server-side price/stock authority.

### API summary

| Area              | Endpoints                                                                                                                                                                                                                                                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public            | `GET /categories`, `GET /products` (`gender`, `subcategory`, `search`, `new`, `sort`, `limit`), `GET /products/:id`, `GET /products/:id/stock`, `GET /payments/methods`                                                                                                                                                                                    |
| Customer (JWT)    | `POST /users/register`, `POST /users/login`, `POST /users/google-auth`, `GET/POST/PUT/DELETE /carts`, `GET/POST /orders`, `GET /orders/:id`, `POST /orders/:id/cancel`, `POST /payments/initiate`, `POST /payments/verify/:orderId`                                                                                                                        |
| Gateway redirects | `GET /payments/esewa/success/:txn`, `GET /payments/esewa/failure/:txn`, `GET /payments/khalti/return`                                                                                                                                                                                                                                                      |
| Admin (admin JWT) | `POST /admin/auth/login`, `GET /admin/auth/me`, `PUT /admin/auth/password`, `GET /admin/dashboard`, `/admin/products`, `PATCH /admin/inventory/:id`, `POST /admin/uploads`, `/admin/categories`, `/admin/subcategories`, `/admin/users`, `/admin/orders`, `PATCH /admin/orders/:id/status`, `POST /admin/orders/:id/verify-payment`, `GET /admin/payments` |

Ready-made requests: `projects/api/api.http`.

---

## 8. Bugs found in the original code and fixed

1. **Transactions on a pool** – `START TRANSACTION` via `pool.query` can run on different connections; models now use a dedicated connection (`getConnection`) with commit/rollback.
2. **Cart mass-assignment** – `PUT /carts/:id` wrote the raw request body into `SET ?`, allowing arbitrary column changes (e.g. `inventory_id`). Only a validated `quantity` is accepted now.
3. **Google login account takeover** – matched `username = ? OR email = ?` using the Google display name. Now matches the **verified e-mail only**; new Google users get a unique generated username.
4. **`GROUP_CONCAT`** for images/sizes truncates at 1024 chars and breaks on commas in URLs – replaced by separate queries.
5. Error handler registered **before** the routes (never caught route errors) and leaked internal messages on 500s – moved after the routes; 5xx details hidden.
6. `GET /products/:id` crashed for unknown ids (now 404); invalid `gender` returned 500 (now 422).
7. Stock was never checked when adding to the cart – now enforced, plus again (with row locks) at order creation.
8. Frontend: add-to-cart always reported success even on failure; `availableStock || 1` allowed ordering out-of-stock items; dead links (password reset, support, cookies) removed; "Sign in" link on the login page that should have said "Sign up".

---

## 9. Tests – what was actually run

| Suite                                                                                                         | Command                                                                                            | Result        |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------- |
| Backend (Jest + Supertest, real MariaDB 10.11, gateway HTTP stubbed)                                          | `cd projects/api && npm test`                                                                      | **71 passed** |
| Frontend services/store against the live API, and about 30 routes rendered in jsdom (no React runtime errors) | `cd projects/project-01 && VITE_API_BASE_URL=http://localhost:3000 npm test` (API must be running) | **34 passed** |
| Lint                                                                                                          | `npm run lint` (frontend)                                                                          | clean         |
| Production build                                                                                              | `npm run build` (frontend)                                                                         | succeeds      |

Backend tests need an empty `trendmart_test` database: `sed 's/trendmart/trendmart_test/g' projects/api/database/trendmart.sql | mysql -u root -p` and matching credentials in `projects/api/.env.test` (DB user must have access to it).

### ⚠️ Not verified – please read

- **Real eSewa/Khalti transactions were NOT executed.** The sandbox used for development cannot reach the gateways, so the payment code was tested against **stubbed gateway responses** that follow the official documentation (signature construction, status/lookup response handling, amount checks, forged-redirect rejection, retries, idempotency). Before launch, run one sandbox payment per gateway end to end (eSewa works with the built-in test merchant; Khalti needs your sandbox key), and re-check each gateway's current docs.
- **No visual/browser check.** The UI was verified by building, linting and rendering every route in jsdom against the real API – not by looking at it in Chrome. Please click through it once (especially mobile layout and the admin product form).
- Image uploads are saved to `projects/api/uploads/products` on the API server's disk. This works locally/on a VPS; **serverless hosts such as Vercel have no persistent disk** – use image URLs there or add object storage.
- The login rate limiter and the auto-cancel job run in memory in a single process.
- Refunds are not automated: refund paid-then-cancelled orders in the eSewa/Khalti merchant dashboard (the order page tells you when this is needed).

---

## 10. Files added, modified and removed

### Added (68)

- `projects/api/.env.example`
- `projects/api/.env.test`
- `projects/api/__tests__/auth.test.js`
- `projects/api/__tests__/catalog.test.js`
- `projects/api/__tests__/checkout.test.js`
- `projects/api/__tests__/helpers.js`
- `projects/api/__tests__/payments.test.js`
- `projects/api/config/env.js`
- `projects/api/controllers/admin/auth.js`
- `projects/api/controllers/admin/categories.js`
- `projects/api/controllers/admin/dashboard.js`
- `projects/api/controllers/admin/orders.js`
- `projects/api/controllers/admin/products.js`
- `projects/api/controllers/admin/users.js`
- `projects/api/controllers/categories.js`
- `projects/api/controllers/payments.js`
- `projects/api/database/sample_products.sql`
- `projects/api/database/trendmart.sql`
- `projects/api/lib/http.js`
- `projects/api/lib/money.js`
- `projects/api/lib/slug.js`
- `projects/api/middlewares/rateLimit.js`
- `projects/api/middlewares/upload.js`
- `projects/api/models/database/admin.js`
- `projects/api/models/database/categories.js`
- `projects/api/models/database/payments.js`
- `projects/api/routes/admin.js`
- `projects/api/routes/categories.js`
- `projects/api/routes/payments.js`
- `projects/api/schemas/admin.schema.js`
- `projects/api/schemas/category.schema.js`
- `projects/api/schemas/common.schema.js`
- `projects/api/schemas/product.schema.js`
- `projects/api/scripts/init-db.js`
- `projects/api/servers/build-app.js`
- `projects/api/services/paymentService.js`
- `projects/api/services/payments/esewa.js`
- `projects/api/services/payments/khalti.js`
- `projects/api/uploads/products/.gitkeep`
- `projects/project-01/.env.example`
- `projects/project-01/src/__tests__/api-integration.test.js`
- `projects/project-01/src/__tests__/render-smoke.test.jsx`
- `projects/project-01/src/components/CategoryCard.jsx`
- `projects/project-01/src/components/StatusBadge.jsx`
- `projects/project-01/src/components/admin/AdminLayout.jsx`
- `projects/project-01/src/components/admin/AdminRoute.jsx`
- `projects/project-01/src/components/admin/common.jsx`
- `projects/project-01/src/css/admin.css`
- `projects/project-01/src/css/storefront.css`
- `projects/project-01/src/hooks/useCategories.js`
- `projects/project-01/src/hooks/useDebounced.js`
- `projects/project-01/src/pages/InfoPage.jsx`
- `projects/project-01/src/pages/OrderDetailsPage.jsx`
- `projects/project-01/src/pages/SearchPage.jsx`
- `projects/project-01/src/pages/admin/AdminAccountPage.jsx`
- `projects/project-01/src/pages/admin/AdminCategoriesPage.jsx`
- `projects/project-01/src/pages/admin/AdminLoginPage.jsx`
- `projects/project-01/src/pages/admin/AdminOrderDetailPage.jsx`
- `projects/project-01/src/pages/admin/AdminOrdersPage.jsx`
- `projects/project-01/src/pages/admin/AdminPaymentsPage.jsx`
- `projects/project-01/src/pages/admin/AdminProductFormPage.jsx`
- `projects/project-01/src/pages/admin/AdminProductsPage.jsx`
- `projects/project-01/src/pages/admin/AdminUserDetailPage.jsx`
- `projects/project-01/src/pages/admin/AdminUsersPage.jsx`
- `projects/project-01/src/pages/admin/DashboardPage.jsx`
- `projects/project-01/src/services/adminService.js`
- `projects/project-01/src/services/categoryService.js`
- `projects/project-01/vitest.config.js`

### Modified (64)

- `.gitignore`
- `README.md`
- `projects/api/api.http`
- `projects/api/app.js`
- `projects/api/config/database.js`
- `projects/api/controllers/carts.js`
- `projects/api/controllers/orders.js`
- `projects/api/controllers/products.js`
- `projects/api/controllers/users.js`
- `projects/api/index.js`
- `projects/api/middlewares/errorHandler.js`
- `projects/api/middlewares/tokenValidation.js`
- `projects/api/models/database/carts.js`
- `projects/api/models/database/orders.js`
- `projects/api/models/database/products.js`
- `projects/api/models/database/users.js`
- `projects/api/package.json`
- `projects/api/routes/carts.js`
- `projects/api/routes/orders.js`
- `projects/api/routes/products.js`
- `projects/api/routes/users.js`
- `projects/api/schemas/cart.schema.js`
- `projects/api/schemas/orders.schema.js`
- `projects/api/schemas/user.schema.js`
- `projects/api/servers/db-server.js`
- `projects/api/servers/db-test-server.js`
- `projects/api/utils.js`
- `projects/project-01/package.json`
- `projects/project-01/src/assets/Images.jsx`
- `projects/project-01/src/components/CartSidebar.jsx`
- `projects/project-01/src/components/CheckoutForms.jsx`
- `projects/project-01/src/components/Footer.jsx`
- `projects/project-01/src/components/GoogleAuthButton.jsx`
- `projects/project-01/src/components/Header.jsx`
- `projects/project-01/src/components/LoginForm.jsx`
- `projects/project-01/src/components/OrderCard.jsx`
- `projects/project-01/src/components/OrderSummary.jsx`
- `projects/project-01/src/components/ProductCard.jsx`
- `projects/project-01/src/components/ProductsGrid.jsx`
- `projects/project-01/src/components/PublicOnlyRoute.jsx`
- `projects/project-01/src/components/RegistryForm.jsx`
- `projects/project-01/src/components/TitleUpdater.jsx`
- `projects/project-01/src/config.js`
- `projects/project-01/src/css/orderCard.css`
- `projects/project-01/src/hooks/useAuth.js`
- `projects/project-01/src/hooks/useOrders.js`
- `projects/project-01/src/hooks/useProducts.js`
- `projects/project-01/src/main.jsx`
- `projects/project-01/src/pages/CheckoutPage.jsx`
- `projects/project-01/src/pages/CollectionsAndArrivalsPage.jsx`
- `projects/project-01/src/pages/HomePage.jsx`
- `projects/project-01/src/pages/LoginPage.jsx`
- `projects/project-01/src/pages/ProductDetailsPage.jsx`
- `projects/project-01/src/pages/ProductsPage.jsx`
- `projects/project-01/src/pages/ProfilePage.jsx`
- `projects/project-01/src/pages/RegisterPage.jsx`
- `projects/project-01/src/routes/routes.jsx`
- `projects/project-01/src/services/apiConfig.js`
- `projects/project-01/src/services/authService.js`
- `projects/project-01/src/services/orderService.js`
- `projects/project-01/src/services/paymentService.js`
- `projects/project-01/src/services/productService.js`
- `projects/project-01/src/stores/cartStore.js`
- `projects/project-01/src/utils/utils.js`

### Removed (21)

- `projects/api/__tests__/routes/carts.test.js`
- `projects/api/__tests__/routes/orders.test.js`
- `projects/api/__tests__/routes/products.test.js`
- `projects/api/__tests__/routes/users.test.js`
- `projects/api/__tests__/schemas/cart.schema.test.js`
- `projects/api/__tests__/schemas/user.schema.test.js`
- `projects/api/__tests__/setup.js`
- `projects/api/models/local-file-system/carts.js`
- `projects/api/models/local-file-system/products.js`
- `projects/api/models/local-file-system/users.js`
- `projects/api/repositories/products.json`
- `projects/api/repositories/users.json`
- `projects/api/servers/fs-server.js`
- `projects/api/servers/fs-test-server.js`
- `projects/project-01/src/components/OrderProduct.jsx`
- `projects/project-01/src/components/SuccessModal.jsx`
- `projects/project-01/src/components/TestComponent.jsx`
- `projects/project-01/src/css/orderProduct.css`
- `projects/project-01/src/mocks/categories.json`
- `projects/project-01/src/mocks/products.json`
- `projects/project-01/src/services/cardService.js`

(`package-lock.json` files and the 28 placeholder SVGs in `projects/api/uploads/sample/` are omitted from the lists above.)
