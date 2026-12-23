-- =============================================================================
-- OPTIONAL demo catalogue (14 products, prices in NPR). Import AFTER trendmart.sql:
--     mysql -u root -p trendmart< database/sample_products.sql
-- Images are placeholder SVGs shipped in projects/api/uploads/sample/ and served by the API.
-- Admins can delete these products from the admin panel at any time.
-- =============================================================================
USE trendmart;
SET @now = NOW();

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Classic Cotton T-Shirt', 'Everyday crew-neck tee in soft combed cotton.', 'TRENDMART', '100% Cotton', 1299.00, c.id, s.id, 1, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'men' AND s.slug = 't-shirts';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/classic-cotton-t-shirt-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/classic-cotton-t-shirt-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'black', 3),
  (@pid, 'M', 'black', 8),
  (@pid, 'L', 'black', 10),
  (@pid, 'XL', 'black', 5),
  (@pid, 'S', 'white', 3),
  (@pid, 'M', 'white', 8),
  (@pid, 'L', 'white', 10),
  (@pid, 'XL', 'white', 5),
  (@pid, 'S', 'navy', 3),
  (@pid, 'M', 'navy', 8),
  (@pid, 'L', 'navy', 10),
  (@pid, 'XL', 'navy', 5);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Oxford Button-Down Shirt', 'Smart-casual oxford shirt with a relaxed fit.', 'TRENDMART', 'Cotton', 2499.00, c.id, s.id, 1, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'men' AND s.slug = 'shirts';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/oxford-button-down-shirt-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/oxford-button-down-shirt-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'blue', 3),
  (@pid, 'M', 'blue', 8),
  (@pid, 'L', 'blue', 10),
  (@pid, 'XL', 'blue', 5),
  (@pid, 'S', 'white', 3),
  (@pid, 'M', 'white', 8),
  (@pid, 'L', 'white', 10),
  (@pid, 'XL', 'white', 5);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Fleece Pullover Hoodie', 'Warm fleece hoodie with kangaroo pocket.', 'TRENDMART', 'Cotton Fleece', 3499.00, c.id, s.id, 1, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'men' AND s.slug = 'hoodies-and-sweatshirts';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/fleece-pullover-hoodie-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/fleece-pullover-hoodie-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'grey', 3),
  (@pid, 'M', 'grey', 8),
  (@pid, 'L', 'grey', 10),
  (@pid, 'XL', 'grey', 5),
  (@pid, 'S', 'black', 3),
  (@pid, 'M', 'black', 8),
  (@pid, 'L', 'black', 10),
  (@pid, 'XL', 'black', 5);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Slim Fit Denim Jeans', 'Stretch denim in a modern slim fit.', 'TRENDMART', 'Denim', 3999.00, c.id, s.id, 0, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'men' AND s.slug = 'jeans';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/slim-fit-denim-jeans-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/slim-fit-denim-jeans-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'blue', 3),
  (@pid, 'M', 'blue', 8),
  (@pid, 'L', 'blue', 10),
  (@pid, 'XL', 'blue', 0),
  (@pid, 'S', 'black', 3),
  (@pid, 'M', 'black', 8),
  (@pid, 'L', 'black', 10),
  (@pid, 'XL', 'black', 0);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Padded Winter Jacket', 'Insulated jacket for cold Kathmandu mornings.', 'TRENDMART', 'Polyester', 7999.00, c.id, s.id, 1, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'men' AND s.slug = 'jackets-and-coats';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/padded-winter-jacket-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/padded-winter-jacket-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'black', 3),
  (@pid, 'M', 'black', 8),
  (@pid, 'L', 'black', 0),
  (@pid, 'XL', 'black', 5),
  (@pid, 'S', 'olive', 3),
  (@pid, 'M', 'olive', 8),
  (@pid, 'L', 'olive', 0),
  (@pid, 'XL', 'olive', 5);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Dhaka Topi Daura Suruwal Set', 'Classic daura suruwal set for festivals and ceremonies.', 'TRENDMART', 'Cotton Blend', 6500.00, c.id, s.id, 0, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'men' AND s.slug = 'traditional-wear';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/dhaka-topi-daura-suruwal-set-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/dhaka-topi-daura-suruwal-set-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'white', 3),
  (@pid, 'M', 'white', 0),
  (@pid, 'L', 'white', 10),
  (@pid, 'XL', 'white', 5),
  (@pid, 'S', 'grey', 3),
  (@pid, 'M', 'grey', 0),
  (@pid, 'L', 'grey', 10),
  (@pid, 'XL', 'grey', 5);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Quick-Dry Training Shorts', 'Lightweight shorts for the gym or a trek.', 'TRENDMART', 'Polyester', 1499.00, c.id, s.id, 0, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'men' AND s.slug = 'sportswear';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/quick-dry-training-shorts-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/quick-dry-training-shorts-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'black', 0),
  (@pid, 'M', 'black', 8),
  (@pid, 'L', 'black', 10),
  (@pid, 'XL', 'black', 5),
  (@pid, 'S', 'navy', 0),
  (@pid, 'M', 'navy', 8),
  (@pid, 'L', 'navy', 10),
  (@pid, 'XL', 'navy', 5);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Floral Wrap Dress', 'Flowing wrap dress with a flattering waistline.', 'TRENDMART', 'Viscose', 3799.00, c.id, s.id, 1, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'women' AND s.slug = 'dresses';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/floral-wrap-dress-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/floral-wrap-dress-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'red', 3),
  (@pid, 'M', 'red', 8),
  (@pid, 'L', 'red', 10),
  (@pid, 'XL', 'red', 5),
  (@pid, 'S', 'green', 3),
  (@pid, 'M', 'green', 8),
  (@pid, 'L', 'green', 10),
  (@pid, 'XL', 'green', 5);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Ribbed Knit Top', 'Stretch ribbed top, easy to layer.', 'TRENDMART', 'Cotton', 1599.00, c.id, s.id, 1, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'women' AND s.slug = 'tops-and-t-shirts';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/ribbed-knit-top-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/ribbed-knit-top-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'white', 3),
  (@pid, 'M', 'white', 8),
  (@pid, 'L', 'white', 10),
  (@pid, 'XL', 'white', 5),
  (@pid, 'S', 'pink', 3),
  (@pid, 'M', 'pink', 8),
  (@pid, 'L', 'pink', 10),
  (@pid, 'XL', 'pink', 5),
  (@pid, 'S', 'black', 3),
  (@pid, 'M', 'black', 8),
  (@pid, 'L', 'black', 10),
  (@pid, 'XL', 'black', 5);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Kurta Surwal Set', 'Embroidered kurta surwal set in breathable cotton.', 'TRENDMART', 'Cotton', 4999.00, c.id, s.id, 1, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'women' AND s.slug = 'traditional-wear';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/kurta-surwal-set-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/kurta-surwal-set-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'maroon', 3),
  (@pid, 'M', 'maroon', 8),
  (@pid, 'L', 'maroon', 10),
  (@pid, 'XL', 'maroon', 5),
  (@pid, 'S', 'teal', 3),
  (@pid, 'M', 'teal', 8),
  (@pid, 'L', 'teal', 10),
  (@pid, 'XL', 'teal', 5);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'High-Rise Straight Jeans', 'High-rise straight-leg jeans.', 'TRENDMART', 'Denim', 3799.00, c.id, s.id, 0, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'women' AND s.slug = 'jeans';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/high-rise-straight-jeans-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/high-rise-straight-jeans-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'blue', 3),
  (@pid, 'M', 'blue', 8),
  (@pid, 'L', 'blue', 10),
  (@pid, 'XL', 'blue', 0);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Pleated Midi Skirt', 'Pleated midi skirt that moves with you.', 'TRENDMART', 'Polyester', 2299.00, c.id, s.id, 0, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'women' AND s.slug = 'skirts';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/pleated-midi-skirt-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/pleated-midi-skirt-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'black', 3),
  (@pid, 'M', 'black', 8),
  (@pid, 'L', 'black', 0),
  (@pid, 'XL', 'black', 5),
  (@pid, 'S', 'beige', 3),
  (@pid, 'M', 'beige', 8),
  (@pid, 'L', 'beige', 0),
  (@pid, 'XL', 'beige', 5);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Chunky Wool Sweater', 'Cosy chunky knit sweater.', 'TRENDMART', 'Wool Blend', 4299.00, c.id, s.id, 1, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'women' AND s.slug = 'sweaters';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/chunky-wool-sweater-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/chunky-wool-sweater-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'cream', 3),
  (@pid, 'M', 'cream', 0),
  (@pid, 'L', 'cream', 10),
  (@pid, 'XL', 'cream', 5),
  (@pid, 'S', 'grey', 3),
  (@pid, 'M', 'grey', 0),
  (@pid, 'L', 'grey', 10),
  (@pid, 'XL', 'grey', 5);

INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
SELECT 'Satin Blouse', 'Soft satin blouse for work or evenings out.', 'TRENDMART', 'Satin', 2799.00, c.id, s.id, 0, 1
  FROM subcategories s JOIN categories c ON c.id = s.category_id WHERE c.gender = 'women' AND s.slug = 'shirts-and-blouses';
SET @pid = LAST_INSERT_ID();
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/satin-blouse-1.svg', 0);
INSERT INTO product_images (product_id, url, sort_order) VALUES (@pid, '/uploads/sample/satin-blouse-2.svg', 1);
INSERT INTO product_inventory (product_id, size, color, stock) VALUES
  (@pid, 'S', 'ivory', 0),
  (@pid, 'M', 'ivory', 8),
  (@pid, 'L', 'ivory', 10),
  (@pid, 'XL', 'ivory', 5),
  (@pid, 'S', 'wine', 0),
  (@pid, 'M', 'wine', 8),
  (@pid, 'L', 'wine', 10),
  (@pid, 'XL', 'wine', 5);
