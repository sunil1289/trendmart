-- =============================================================================
-- TRENDMART STORE - Complete MySQL / MariaDB schema + initial data
-- -----------------------------------------------------------------------------
-- Import with phpMyAdmin (Import tab) or from the command line:
--     mysql -u root -p < database/trendmart.sql
-- Compatible with MySQL 8.0+ and MariaDB 10.4+ (XAMPP / WAMP / Laragon).
--
-- WARNING: this script DROPS and re-creates every TRENDMART table. Do not run it
-- against a database that already contains data you want to keep.
--
-- Default administrator (CHANGE THE PASSWORD after the first login):
--     username: admin      password: admin123
-- All money columns are in Nepalese Rupees (NPR).
-- =============================================================================

CREATE DATABASE IF NOT EXISTS trendmart
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE trendmart;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS order_status_history;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS cart_items;
DROP TABLE IF EXISTS carts;
DROP TABLE IF EXISTS product_inventory;
DROP TABLE IF EXISTS product_images;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS subcategories;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS admins;
SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- Administrators (no public registration: rows are created only by this script)
-- -----------------------------------------------------------------------------
CREATE TABLE admins (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username      VARCHAR(50)  NOT NULL,
  password      VARCHAR(255) NOT NULL,            -- bcrypt hash, never plain text
  full_name     VARCHAR(100) NULL,
  last_login_at TIMESTAMP    NULL DEFAULT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_username (username)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- Customers
-- -----------------------------------------------------------------------------
CREATE TABLE users (
  id            CHAR(36)     NOT NULL,            -- UUID
  username      VARCHAR(30)  NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password      VARCHAR(255) NULL,                -- NULL for Google-only accounts
  full_name     VARCHAR(100) NULL,
  phone         VARCHAR(20)  NULL,
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  last_login_at TIMESTAMP    NULL DEFAULT NULL,
  password_changed_at DATETIME NULL DEFAULT NULL,   -- set by "Forgot password"; older login tokens stop working
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- Catalogue: categories (Men's / Women's Clothing) and sub-categories
-- -----------------------------------------------------------------------------
CREATE TABLE categories (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  slug        VARCHAR(120) NOT NULL,
  gender      ENUM('men','women') NOT NULL,
  description VARCHAR(255) NULL,
  sort_order  INT          NOT NULL DEFAULT 0,
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_slug (slug),
  KEY idx_categories_gender (gender)
) ENGINE=InnoDB;

CREATE TABLE subcategories (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id INT UNSIGNED NOT NULL,
  name        VARCHAR(100) NOT NULL,
  slug        VARCHAR(120) NOT NULL,
  image_url   VARCHAR(500) NULL,
  sort_order  INT          NOT NULL DEFAULT 0,
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_subcategories_cat_slug (category_id, slug),
  KEY idx_subcategories_category (category_id),
  CONSTRAINT fk_subcategories_category FOREIGN KEY (category_id)
    REFERENCES categories (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- Products, images and size/colour inventory
-- -----------------------------------------------------------------------------
CREATE TABLE products (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title          VARCHAR(200) NOT NULL,
  description    TEXT         NULL,
  brand          VARCHAR(100) NULL,
  material       VARCHAR(100) NULL,
  price          DECIMAL(10,2) NOT NULL,          -- NPR
  category_id    INT UNSIGNED NOT NULL,
  subcategory_id INT UNSIGNED NOT NULL,
  is_new         TINYINT(1)   NOT NULL DEFAULT 0,
  is_active      TINYINT(1)   NOT NULL DEFAULT 1, -- availability switch
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_products_category (category_id),
  KEY idx_products_subcategory (subcategory_id),
  KEY idx_products_active_new (is_active, is_new),
  KEY idx_products_title (title),
  CONSTRAINT chk_products_price CHECK (price >= 0),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id)
    REFERENCES categories (id) ON DELETE RESTRICT,
  CONSTRAINT fk_products_subcategory FOREIGN KEY (subcategory_id)
    REFERENCES subcategories (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE product_images (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id INT UNSIGNED NOT NULL,
  url        VARCHAR(500) NOT NULL,               -- '/uploads/...' or full https URL
  sort_order INT          NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_product_images_product (product_id, sort_order),
  CONSTRAINT fk_product_images_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE product_inventory (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id INT UNSIGNED NOT NULL,
  size       VARCHAR(20)  NOT NULL,
  color      VARCHAR(30)  NOT NULL,
  stock      INT          NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_inventory_variant (product_id, size, color),
  CONSTRAINT chk_inventory_stock CHECK (stock >= 0),
  CONSTRAINT fk_inventory_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- Shopping carts (one per user)
-- -----------------------------------------------------------------------------
CREATE TABLE carts (
  id         CHAR(36)  NOT NULL,                  -- UUID
  user_id    CHAR(36)  NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_carts_user (user_id),
  CONSTRAINT fk_carts_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE cart_items (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  cart_id      CHAR(36)     NOT NULL,
  product_id   INT UNSIGNED NOT NULL,
  inventory_id INT UNSIGNED NOT NULL,
  quantity     INT          NOT NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cart_variant (cart_id, inventory_id),
  KEY idx_cart_items_product (product_id),
  CONSTRAINT chk_cart_items_quantity CHECK (quantity > 0),
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id)
    REFERENCES carts (id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_items_inventory FOREIGN KEY (inventory_id)
    REFERENCES product_inventory (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- Orders. Order items keep a SNAPSHOT of title/price/size/colour/image so that
-- order history stays correct even if the product is edited or deleted later.
-- -----------------------------------------------------------------------------
CREATE TABLE orders (
  id                   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_number         VARCHAR(40)  NOT NULL,
  user_id              CHAR(36)     NOT NULL,
  subtotal             DECIMAL(12,2) NOT NULL,
  shipping_fee         DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  total_amount         DECIMAL(12,2) NOT NULL,
  currency             CHAR(3)      NOT NULL DEFAULT 'NPR',
  status               ENUM('pending','processing','shipped','delivered','cancelled')
                         NOT NULL DEFAULT 'pending',
  payment_status       ENUM('pending','paid','failed','cancelled')
                         NOT NULL DEFAULT 'pending',
  payment_method       ENUM('esewa','khalti') NULL,
  shipping_full_name   VARCHAR(100) NOT NULL,
  shipping_phone       VARCHAR(20)  NOT NULL,
  shipping_email       VARCHAR(255) NOT NULL,
  shipping_address     VARCHAR(255) NOT NULL,
  shipping_city        VARCHAR(100) NOT NULL,
  shipping_province    VARCHAR(50)  NOT NULL,
  shipping_postal_code VARCHAR(20)  NULL,
  notes                VARCHAR(500) NULL,
  created_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_number (order_number),
  KEY idx_orders_user (user_id, created_at),
  KEY idx_orders_status (status),
  KEY idx_orders_payment_status (payment_status, created_at),
  CONSTRAINT chk_orders_currency CHECK (currency = 'NPR'),
  CONSTRAINT chk_orders_total CHECK (total_amount >= 0),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE order_items (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id     INT UNSIGNED NOT NULL,
  product_id   INT UNSIGNED NULL,                 -- NULL if the product was deleted later
  inventory_id INT UNSIGNED NULL,
  title        VARCHAR(200) NOT NULL,
  brand        VARCHAR(100) NULL,
  size         VARCHAR(20)  NOT NULL,
  color        VARCHAR(30)  NOT NULL,
  image_url    VARCHAR(500) NULL,
  quantity     INT          NOT NULL,
  unit_price   DECIMAL(10,2) NOT NULL,            -- NPR at time of purchase
  PRIMARY KEY (id),
  KEY idx_order_items_order (order_id),
  CONSTRAINT chk_order_items_quantity CHECK (quantity > 0),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id)
    REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE SET NULL,
  CONSTRAINT fk_order_items_inventory FOREIGN KEY (inventory_id)
    REFERENCES product_inventory (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE order_status_history (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id   INT UNSIGNED NOT NULL,
  status     VARCHAR(30)  NOT NULL,
  note       VARCHAR(255) NULL,
  changed_by VARCHAR(60)  NOT NULL DEFAULT 'system',
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_order_history_order (order_id, created_at),
  CONSTRAINT fk_order_history_order FOREIGN KEY (order_id)
    REFERENCES orders (id) ON DELETE CASCADE
) ENGINE=InnoDB;
-- -----------------------------------------------------------------------------
-- Forgot-password OTPs. One row per OTP that was e-mailed.
--   otp_hash          = HMAC-SHA256 of the 6-digit code (the code itself is never stored)
--   attempts          = wrong guesses so far (the OTP dies after the configured maximum)
--   verified_at       = set when the right OTP was entered; reset_token_hash then allows ONE password change
--   consumed_at       = row is finished/invalidated (resend, success, too many attempts, expiry)
-- -----------------------------------------------------------------------------
CREATE TABLE password_resets (
  id                     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id                CHAR(36)     NOT NULL,
  otp_hash               CHAR(64)     NOT NULL,
  expires_at             DATETIME     NOT NULL,
  attempts               INT          NOT NULL DEFAULT 0,
  verified_at            DATETIME     NULL DEFAULT NULL,
  reset_token_hash       CHAR(64)     NULL DEFAULT NULL,
  reset_token_expires_at DATETIME     NULL DEFAULT NULL,
  consumed_at            DATETIME     NULL DEFAULT NULL,
  created_at             DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_password_resets_user (user_id, created_at),
  CONSTRAINT fk_password_resets_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- Payment attempts (one row per attempt; an order may have several)
-- transaction_uuid = eSewa transaction_uuid / Khalti purchase_order_id
-- gateway_reference = Khalti pidx
-- gateway_transaction_id = eSewa transaction_code (ref id) / Khalti transaction_id
-- -----------------------------------------------------------------------------
CREATE TABLE payments (
  id                     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id               INT UNSIGNED NOT NULL,
  method                 ENUM('esewa','khalti') NOT NULL,
  status                 ENUM('pending','paid','failed','cancelled') NOT NULL DEFAULT 'pending',
  amount                 DECIMAL(12,2) NOT NULL,
  currency               CHAR(3)      NOT NULL DEFAULT 'NPR',
  transaction_uuid       VARCHAR(80)  NOT NULL,
  gateway_reference      VARCHAR(100) NULL,
  gateway_transaction_id VARCHAR(100) NULL,
  gateway_status         VARCHAR(50)  NULL,
  failure_reason         VARCHAR(255) NULL,
  raw_response           TEXT         NULL,
  verified_at            TIMESTAMP    NULL DEFAULT NULL,
  created_at             TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payments_txn (transaction_uuid),
  KEY idx_payments_order (order_id),
  KEY idx_payments_pidx (gateway_reference),
  KEY idx_payments_status (status, created_at),
  CONSTRAINT chk_payments_currency CHECK (currency = 'NPR'),
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id)
    REFERENCES orders (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =============================================================================
-- INITIAL DATA
-- =============================================================================

-- Default admin: username "admin", password "admin123" (bcrypt, cost 10)
INSERT INTO admins (username, password, full_name) VALUES
  ('admin', '$2b$10$h87uX.3vbury5pFviTkRS.KpGTKcW77fvXw56tl2q.iUfxk7D7Kq6', 'Store Administrator');

INSERT INTO categories (id, name, slug, gender, description, sort_order) VALUES
  (1, 'Men''s Clothing',   'mens-clothing',   'men',   'Clothing for men',   1),
  (2, 'Women''s Clothing', 'womens-clothing', 'women', 'Clothing for women', 2);

INSERT INTO subcategories (category_id, name, slug, sort_order) VALUES
  -- Men's Clothing
  (1, 'T-Shirts',               't-shirts',               1),
  (1, 'Shirts',                 'shirts',                 2),
  (1, 'Hoodies and Sweatshirts','hoodies-and-sweatshirts',3),
  (1, 'Jackets and Coats',      'jackets-and-coats',      4),
  (1, 'Sweaters',               'sweaters',               5),
  (1, 'Jeans',                  'jeans',                  6),
  (1, 'Trousers and Pants',     'trousers-and-pants',     7),
  (1, 'Shorts',                 'shorts',                 8),
  (1, 'Sportswear',             'sportswear',             9),
  (1, 'Formal Wear',            'formal-wear',           10),
  (1, 'Traditional Wear',       'traditional-wear',      11),
  -- Women's Clothing
  (2, 'Tops and T-Shirts',      'tops-and-t-shirts',      1),
  (2, 'Shirts and Blouses',     'shirts-and-blouses',     2),
  (2, 'Dresses',                'dresses',                3),
  (2, 'Hoodies and Sweatshirts','hoodies-and-sweatshirts',4),
  (2, 'Jackets and Coats',      'jackets-and-coats',      5),
  (2, 'Sweaters',               'sweaters',               6),
  (2, 'Jeans',                  'jeans',                  7),
  (2, 'Trousers and Pants',     'trousers-and-pants',     8),
  (2, 'Skirts',                 'skirts',                 9),
  (2, 'Shorts',                 'shorts',                10),
  (2, 'Sportswear',             'sportswear',            11),
  (2, 'Traditional Wear',       'traditional-wear',      12);
