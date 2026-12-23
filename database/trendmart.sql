-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost
-- Generation Time: Dec 15, 2026 at 06:27 AM
-- Server version: 10.11.19-MariaDB
-- PHP Version: 8.3.37

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `trendmart`
--

-- --------------------------------------------------------

--
-- Table structure for table `admins`
--

CREATE TABLE `admins` (
  `id` int(10) UNSIGNED NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `full_name` varchar(100) DEFAULT NULL,
  `last_login_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `admins`
--

INSERT INTO `admins` (`id`, `username`, `password`, `full_name`, `last_login_at`, `created_at`) VALUES
(1, 'admin', '$2b$10$h87uX.3vbury5pFviTkRS.KpGTKcW77fvXw56tl2q.iUfxk7D7Kq6', 'Store Administrator', '2026-12-12 15:36:02', '2026-11-29 14:13:51');

-- --------------------------------------------------------

--
-- Table structure for table `carts`
--

CREATE TABLE `carts` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `cart_items`
--

CREATE TABLE `cart_items` (
  `id` int(10) UNSIGNED NOT NULL,
  `cart_id` char(36) NOT NULL,
  `product_id` int(10) UNSIGNED NOT NULL,
  `inventory_id` int(10) UNSIGNED NOT NULL,
  `quantity` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ;

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) NOT NULL,
  `slug` varchar(120) NOT NULL,
  `gender` enum('men','women') NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`id`, `name`, `slug`, `gender`, `description`, `sort_order`, `is_active`, `created_at`) VALUES
(1, 'Men\'s Clothing', 'mens-clothing', 'men', 'Clothing for men', 1, 1, '2026-11-29 14:13:51'),
(2, 'Women\'s Clothing', 'womens-clothing', 'women', 'Clothing for women', 2, 1, '2026-11-29 14:13:51');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` int(10) UNSIGNED NOT NULL,
  `order_number` varchar(40) NOT NULL,
  `user_id` char(36) NOT NULL,
  `subtotal` decimal(12,2) NOT NULL,
  `shipping_fee` decimal(12,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'NPR',
  `status` enum('pending','processing','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending',
  `payment_status` enum('pending','paid','failed','cancelled') NOT NULL DEFAULT 'pending',
  `payment_method` enum('esewa','khalti','cod') DEFAULT NULL,
  `shipping_full_name` varchar(100) NOT NULL,
  `shipping_phone` varchar(20) NOT NULL,
  `shipping_email` varchar(255) NOT NULL,
  `shipping_address` varchar(255) NOT NULL,
  `shipping_city` varchar(100) NOT NULL,
  `shipping_province` varchar(50) NOT NULL,
  `shipping_postal_code` varchar(20) DEFAULT NULL,
  `notes` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ;

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE `order_items` (
  `id` int(10) UNSIGNED NOT NULL,
  `order_id` int(10) UNSIGNED NOT NULL,
  `product_id` int(10) UNSIGNED DEFAULT NULL,
  `inventory_id` int(10) UNSIGNED DEFAULT NULL,
  `title` varchar(200) NOT NULL,
  `brand` varchar(100) DEFAULT NULL,
  `size` varchar(20) NOT NULL,
  `color` varchar(30) NOT NULL,
  `image_url` varchar(500) DEFAULT NULL,
  `quantity` int(11) NOT NULL,
  `unit_price` decimal(10,2) NOT NULL
) ;

-- --------------------------------------------------------

--
-- Table structure for table `order_status_history`
--

CREATE TABLE `order_status_history` (
  `id` int(10) UNSIGNED NOT NULL,
  `order_id` int(10) UNSIGNED NOT NULL,
  `status` varchar(30) NOT NULL,
  `note` varchar(255) DEFAULT NULL,
  `changed_by` varchar(60) NOT NULL DEFAULT 'system',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `password_resets`
--

CREATE TABLE `password_resets` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` char(36) NOT NULL,
  `otp_hash` char(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `attempts` int(11) NOT NULL DEFAULT 0,
  `verified_at` datetime DEFAULT NULL,
  `reset_token_hash` char(64) DEFAULT NULL,
  `reset_token_expires_at` datetime DEFAULT NULL,
  `consumed_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` int(10) UNSIGNED NOT NULL,
  `order_id` int(10) UNSIGNED NOT NULL,
  `method` enum('esewa','khalti','cod') NOT NULL,
  `status` enum('pending','paid','failed','cancelled') NOT NULL DEFAULT 'pending',
  `amount` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'NPR',
  `transaction_uuid` varchar(80) NOT NULL,
  `gateway_reference` varchar(100) DEFAULT NULL,
  `gateway_transaction_id` varchar(100) DEFAULT NULL,
  `gateway_status` varchar(50) DEFAULT NULL,
  `failure_reason` varchar(255) DEFAULT NULL,
  `raw_response` text DEFAULT NULL,
  `verified_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ;

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `id` int(10) UNSIGNED NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` text DEFAULT NULL,
  `brand` varchar(100) DEFAULT NULL,
  `material` varchar(100) DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `category_id` int(10) UNSIGNED NOT NULL,
  `subcategory_id` int(10) UNSIGNED NOT NULL,
  `is_new` tinyint(1) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `title`, `description`, `brand`, `material`, `price`, `category_id`, `subcategory_id`, `is_new`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Classic Cotton T-Shirt', 'Everyday crew-neck tee in soft combed cotton.', 'Tricer', '100% Cotton', 1299.00, 1, 1, 1, 1, '2026-11-29 14:14:02', '2026-11-29 14:14:02'),
(2, 'Oxford Button-Down Shirt', 'Smart-casual oxford shirt with a relaxed fit.', 'Tricer', 'Cotton', 2499.00, 1, 2, 1, 1, '2026-11-29 14:14:02', '2026-11-29 14:14:02'),
(3, 'Fleece Pullover Hoodie', 'Warm fleece hoodie with kangaroo pocket.', 'Tricer', 'Cotton Fleece', 3499.00, 1, 3, 1, 1, '2026-11-29 14:14:02', '2026-11-29 14:14:02'),
(4, 'Slim Fit Denim Jeans', 'Stretch denim in a modern slim fit.', 'Tricer', 'Denim', 3999.00, 1, 6, 0, 1, '2026-11-29 14:14:02', '2026-11-29 14:14:02'),
(5, 'Padded Winter Jacket', 'Insulated jacket for cold Kathmandu mornings.', 'Tricer', 'Polyester', 7999.00, 1, 4, 1, 1, '2026-11-29 14:14:02', '2026-11-29 14:14:02'),
(6, 'Dhaka Topi Daura Suruwal Set', 'Classic daura suruwal set for festivals and ceremonies.', 'Tricer', 'Cotton Blend', 6500.00, 1, 11, 0, 1, '2026-11-29 14:14:02', '2026-11-29 14:14:02'),
(7, 'Quick-Dry Training Shorts', 'Lightweight shorts for the gym or a trek.', 'Tricer', 'Polyester', 1499.00, 1, 9, 0, 1, '2026-11-29 14:14:02', '2026-11-29 14:14:02'),
(8, 'Floral Wrap Dress', 'Flowing wrap dress with a flattering waistline.', 'Tricer', 'Viscose', 3799.00, 2, 14, 1, 1, '2026-11-29 14:14:02', '2026-11-29 14:14:02'),
(9, 'Ribbed Knit Top', 'Stretch ribbed top, easy to layer.', 'Tricer', 'Cotton', 1599.00, 2, 12, 1, 1, '2026-11-29 14:14:02', '2026-11-29 14:14:02'),
(10, 'Kurta Surwal Set', 'Embroidered kurta surwal set in breathable cotton.', 'Trendmart', 'Cotton', 4999.00, 2, 23, 1, 1, '2026-11-29 14:14:02', '2026-12-12 11:00:50'),
(11, 'High-Rise Straight Jeans', 'High-rise straight-leg jeans.', 'Trendmart', 'Denim', 3799.00, 2, 18, 0, 1, '2026-11-29 14:14:02', '2026-12-12 11:00:39'),
(12, 'Pleated Midi Skirt', 'Pleated midi skirt that moves with you.', 'Trendmart', 'Polyester', 2299.00, 2, 20, 0, 1, '2026-11-29 14:14:02', '2026-12-12 11:00:29'),
(13, 'Chunky Wool Sweater', 'Cosy chunky knit sweater.', 'Trendmart', 'Wool Blend', 4299.00, 2, 17, 1, 1, '2026-11-29 14:14:02', '2026-12-12 11:00:19'),
(14, 'Satin Blouse', 'Soft satin blouse for work or evenings out.', 'Trendmart', 'Satin', 2799.00, 2, 13, 0, 1, '2026-11-29 14:14:02', '2026-12-12 11:00:08');

-- --------------------------------------------------------

--
-- Table structure for table `product_images`
--

CREATE TABLE `product_images` (
  `id` int(10) UNSIGNED NOT NULL,
  `product_id` int(10) UNSIGNED NOT NULL,
  `url` varchar(500) NOT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `product_images`
--

INSERT INTO `product_images` (`id`, `product_id`, `url`, `sort_order`) VALUES
(30, 1, '/uploads/products/1796107919662-c5f0052b6e01.webp', 0),
(36, 9, '/uploads/products/1796108593072-94d344011d3d.jpg', 0),
(38, 7, '/uploads/products/1796108733254-443b8549315a.jpg', 0),
(39, 6, '/uploads/products/1796108804545-52ae7298eb9f.jpg', 0),
(40, 5, '/uploads/products/1796108854006-ac51811df441.jpg', 0),
(41, 4, '/uploads/products/1796108898462-d08663e9a522.jpg', 0),
(42, 3, '/uploads/products/1796108940903-e273ff631307.jpg', 0),
(43, 2, '/uploads/products/1796108975025-9744179260e8.jpg', 0),
(44, 8, '/uploads/products/1796109083821-ab38a1de0207.jpg', 0),
(45, 8, '/uploads/products/1796108682503-478739d5ea53.jpg', 1),
(46, 14, '/uploads/products/1796108260661-940f8620026c.jpg', 0),
(47, 13, '/uploads/products/1796108047922-78b905412542.jpg', 0),
(48, 12, '/uploads/products/1796108325968-7b49b15176a4.webp', 0),
(49, 11, '/uploads/products/1796108439559-1aeea0a9d1cf.jpg', 0),
(50, 10, '/uploads/products/1796108515997-e7acd09fb02b.webp', 0);

-- --------------------------------------------------------

--
-- Table structure for table `product_inventory`
--

CREATE TABLE `product_inventory` (
  `id` int(10) UNSIGNED NOT NULL,
  `product_id` int(10) UNSIGNED NOT NULL,
  `size` varchar(20) NOT NULL,
  `color` varchar(30) NOT NULL,
  `stock` int(11) NOT NULL DEFAULT 0
) ;

--
-- Dumping data for table `product_inventory`
--

INSERT INTO `product_inventory` (`id`, `product_id`, `size`, `color`, `stock`) VALUES
(1, 1, 'S', 'black', 3),
(2, 1, 'M', 'black', 8),
(3, 1, 'L', 'black', 9),
(4, 1, 'XL', 'black', 5),
(5, 1, 'S', 'white', 3),
(6, 1, 'M', 'white', 8),
(7, 1, 'L', 'white', 10),
(8, 1, 'XL', 'white', 5),
(9, 1, 'S', 'navy', 3),
(10, 1, 'M', 'navy', 8),
(11, 1, 'L', 'navy', 10),
(12, 1, 'XL', 'navy', 5),
(13, 2, 'S', 'blue', 3),
(14, 2, 'M', 'blue', 8),
(15, 2, 'L', 'blue', 10),
(16, 2, 'XL', 'blue', 5),
(17, 2, 'S', 'white', 3),
(18, 2, 'M', 'white', 8),
(19, 2, 'L', 'white', 10),
(20, 2, 'XL', 'white', 5),
(21, 3, 'S', 'grey', 3),
(22, 3, 'M', 'grey', 8),
(23, 3, 'L', 'grey', 8),
(24, 3, 'XL', 'grey', 5),
(25, 3, 'S', 'black', 3),
(26, 3, 'M', 'black', 8),
(27, 3, 'L', 'black', 10),
(28, 3, 'XL', 'black', 5),
(29, 4, 'S', 'blue', 3),
(30, 4, 'M', 'blue', 8),
(31, 4, 'L', 'blue', 10),
(32, 4, 'XL', 'blue', 0),
(33, 4, 'S', 'black', 3),
(34, 4, 'M', 'black', 8),
(35, 4, 'L', 'black', 10),
(36, 4, 'XL', 'black', 0),
(37, 5, 'S', 'black', 3),
(38, 5, 'M', 'black', 8),
(39, 5, 'L', 'black', 0),
(40, 5, 'XL', 'black', 5),
(41, 5, 'S', 'olive', 3),
(42, 5, 'M', 'olive', 8),
(43, 5, 'L', 'olive', 0),
(44, 5, 'XL', 'olive', 5),
(45, 6, 'S', 'white', 3),
(46, 6, 'M', 'white', 0),
(47, 6, 'L', 'white', 10),
(48, 6, 'XL', 'white', 5),
(49, 6, 'S', 'grey', 3),
(50, 6, 'M', 'grey', 0),
(51, 6, 'L', 'grey', 10),
(52, 6, 'XL', 'grey', 5),
(53, 7, 'S', 'black', 0),
(54, 7, 'M', 'black', 8),
(55, 7, 'L', 'black', 9),
(56, 7, 'XL', 'black', 5),
(57, 7, 'S', 'navy', 0),
(58, 7, 'M', 'navy', 8),
(59, 7, 'L', 'navy', 10),
(60, 7, 'XL', 'navy', 5),
(61, 8, 'S', 'red', 3),
(62, 8, 'M', 'red', 8),
(63, 8, 'L', 'red', 9),
(64, 8, 'XL', 'red', 5),
(65, 8, 'S', 'green', 3),
(66, 8, 'M', 'green', 8),
(67, 8, 'L', 'green', 10),
(68, 8, 'XL', 'green', 5),
(69, 9, 'S', 'white', 3),
(70, 9, 'M', 'white', 8),
(71, 9, 'L', 'white', 8),
(72, 9, 'XL', 'white', 5),
(73, 9, 'S', 'pink', 3),
(74, 9, 'M', 'pink', 8),
(75, 9, 'L', 'pink', 10),
(76, 9, 'XL', 'pink', 5),
(77, 9, 'S', 'black', 3),
(78, 9, 'M', 'black', 8),
(79, 9, 'L', 'black', 10),
(80, 9, 'XL', 'black', 6),
(81, 10, 'S', 'maroon', 3),
(82, 10, 'M', 'maroon', 8),
(83, 10, 'L', 'maroon', 7),
(84, 10, 'XL', 'maroon', 4),
(85, 10, 'S', 'teal', 3),
(86, 10, 'M', 'teal', 8),
(87, 10, 'L', 'teal', 10),
(88, 10, 'XL', 'teal', 5),
(89, 11, 'S', 'blue', 3),
(90, 11, 'M', 'blue', 8),
(91, 11, 'L', 'blue', 10),
(92, 11, 'XL', 'blue', 0),
(93, 12, 'S', 'black', 3),
(94, 12, 'M', 'black', 8),
(95, 12, 'L', 'black', 0),
(96, 12, 'XL', 'black', 5),
(97, 12, 'S', 'beige', 3),
(98, 12, 'M', 'beige', 8),
(99, 12, 'L', 'beige', 0),
(100, 12, 'XL', 'beige', 5),
(101, 13, 'S', 'cream', 3),
(102, 13, 'M', 'cream', 0),
(103, 13, 'L', 'cream', 7),
(104, 13, 'XL', 'cream', 5),
(105, 13, 'S', 'grey', 3),
(106, 13, 'M', 'grey', 0),
(107, 13, 'L', 'grey', 10),
(108, 13, 'XL', 'grey', 5),
(109, 14, 'S', 'ivory', 0),
(110, 14, 'M', 'ivory', 8),
(111, 14, 'L', 'ivory', 10),
(112, 14, 'XL', 'ivory', 5),
(113, 14, 'S', 'wine', 0),
(114, 14, 'M', 'wine', 8),
(115, 14, 'L', 'wine', 10),
(116, 14, 'XL', 'wine', 5);

-- --------------------------------------------------------

--
-- Table structure for table `subcategories`
--

CREATE TABLE `subcategories` (
  `id` int(10) UNSIGNED NOT NULL,
  `category_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) NOT NULL,
  `slug` varchar(120) NOT NULL,
  `image_url` varchar(500) DEFAULT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `subcategories`
--

INSERT INTO `subcategories` (`id`, `category_id`, `name`, `slug`, `image_url`, `sort_order`, `is_active`, `created_at`) VALUES
(1, 1, 'T-Shirts', 't-shirts', NULL, 1, 1, '2026-11-29 14:13:51'),
(2, 1, 'Shirts', 'shirts', NULL, 2, 1, '2026-11-29 14:13:51'),
(3, 1, 'Hoodies and Sweatshirts', 'hoodies-and-sweatshirts', NULL, 3, 1, '2026-11-29 14:13:51'),
(4, 1, 'Jackets and Coats', 'jackets-and-coats', NULL, 4, 1, '2026-11-29 14:13:51'),
(5, 1, 'Sweaters', 'sweaters', NULL, 5, 1, '2026-11-29 14:13:51'),
(6, 1, 'Jeans', 'jeans', NULL, 6, 1, '2026-11-29 14:13:51'),
(7, 1, 'Trousers and Pants', 'trousers-and-pants', NULL, 7, 1, '2026-11-29 14:13:51'),
(8, 1, 'Shorts', 'shorts', NULL, 8, 1, '2026-11-29 14:13:51'),
(9, 1, 'Sportswear', 'sportswear', NULL, 9, 1, '2026-11-29 14:13:51'),
(10, 1, 'Formal Wear', 'formal-wear', NULL, 10, 1, '2026-11-29 14:13:51'),
(11, 1, 'Traditional Wear', 'traditional-wear', NULL, 11, 1, '2026-11-29 14:13:51'),
(12, 2, 'Tops and T-Shirts', 'tops-and-t-shirts', NULL, 1, 1, '2026-11-29 14:13:51'),
(13, 2, 'Shirts and Blouses', 'shirts-and-blouses', NULL, 2, 1, '2026-11-29 14:13:51'),
(14, 2, 'Dresses', 'dresses', NULL, 3, 1, '2026-11-29 14:13:51'),
(15, 2, 'Hoodies and Sweatshirts', 'hoodies-and-sweatshirts', NULL, 4, 1, '2026-11-29 14:13:51'),
(17, 2, 'Sweaters', 'sweaters', NULL, 6, 1, '2026-11-29 14:13:51'),
(18, 2, 'Jeans', 'jeans', NULL, 7, 1, '2026-11-29 14:13:51'),
(20, 2, 'Skirts', 'skirts', NULL, 9, 1, '2026-11-29 14:13:51'),
(21, 2, 'Shorts', 'shorts', NULL, 10, 1, '2026-11-29 14:13:51'),
(22, 2, 'Sportswear', 'sportswear', NULL, 11, 1, '2026-11-29 14:13:51'),
(23, 2, 'Traditional Wear', 'traditional-wear', NULL, 12, 1, '2026-11-29 14:13:51');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` char(36) NOT NULL,
  `username` varchar(30) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) DEFAULT NULL,
  `full_name` varchar(100) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `last_login_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `password_changed_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admins`
--
ALTER TABLE `admins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_admins_username` (`username`);

--
-- Indexes for table `carts`
--
ALTER TABLE `carts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_carts_user` (`user_id`);

--
-- Indexes for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_cart_variant` (`cart_id`,`inventory_id`),
  ADD KEY `idx_cart_items_product` (`product_id`),
  ADD KEY `fk_cart_items_inventory` (`inventory_id`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_categories_slug` (`slug`),
  ADD KEY `idx_categories_gender` (`gender`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_orders_number` (`order_number`),
  ADD KEY `idx_orders_user` (`user_id`,`created_at`),
  ADD KEY `idx_orders_status` (`status`),
  ADD KEY `idx_orders_payment_status` (`payment_status`,`created_at`);

--
-- Indexes for table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_order_items_order` (`order_id`),
  ADD KEY `fk_order_items_product` (`product_id`),
  ADD KEY `fk_order_items_inventory` (`inventory_id`);

--
-- Indexes for table `order_status_history`
--
ALTER TABLE `order_status_history`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_order_history_order` (`order_id`,`created_at`);

--
-- Indexes for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_password_resets_user` (`user_id`,`created_at`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_payments_txn` (`transaction_uuid`),
  ADD KEY `idx_payments_order` (`order_id`),
  ADD KEY `idx_payments_pidx` (`gateway_reference`),
  ADD KEY `idx_payments_status` (`status`,`created_at`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_products_category` (`category_id`),
  ADD KEY `idx_products_subcategory` (`subcategory_id`),
  ADD KEY `idx_products_active_new` (`is_active`,`is_new`),
  ADD KEY `idx_products_title` (`title`);

--
-- Indexes for table `product_images`
--
ALTER TABLE `product_images`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_product_images_product` (`product_id`,`sort_order`);

--
-- Indexes for table `product_inventory`
--
ALTER TABLE `product_inventory`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_inventory_variant` (`product_id`,`size`,`color`);

--
-- Indexes for table `subcategories`
--
ALTER TABLE `subcategories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_subcategories_cat_slug` (`category_id`,`slug`),
  ADD KEY `idx_subcategories_category` (`category_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_users_username` (`username`),
  ADD UNIQUE KEY `uq_users_email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `admins`
--
ALTER TABLE `admins`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `cart_items`
--
ALTER TABLE `cart_items`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `order_items`
--
ALTER TABLE `order_items`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `order_status_history`
--
ALTER TABLE `order_status_history`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=45;

--
-- AUTO_INCREMENT for table `password_resets`
--
ALTER TABLE `password_resets`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `product_images`
--
ALTER TABLE `product_images`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=51;

--
-- AUTO_INCREMENT for table `product_inventory`
--
ALTER TABLE `product_inventory`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `subcategories`
--
ALTER TABLE `subcategories`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=25;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `carts`
--
ALTER TABLE `carts`
  ADD CONSTRAINT `fk_carts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD CONSTRAINT `fk_cart_items_cart` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cart_items_inventory` FOREIGN KEY (`inventory_id`) REFERENCES `product_inventory` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cart_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `fk_order_items_inventory` FOREIGN KEY (`inventory_id`) REFERENCES `product_inventory` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `order_status_history`
--
ALTER TABLE `order_status_history`
  ADD CONSTRAINT `fk_order_history_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD CONSTRAINT `fk_password_resets_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `products`
--
ALTER TABLE `products`
  ADD CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`),
  ADD CONSTRAINT `fk_products_subcategory` FOREIGN KEY (`subcategory_id`) REFERENCES `subcategories` (`id`);

--
-- Constraints for table `product_images`
--
ALTER TABLE `product_images`
  ADD CONSTRAINT `fk_product_images_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `product_inventory`
--
ALTER TABLE `product_inventory`
  ADD CONSTRAINT `fk_inventory_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `subcategories`
--
ALTER TABLE `subcategories`
  ADD CONSTRAINT `fk_subcategories_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
