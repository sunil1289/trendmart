# TRENDMART – E-Commerce Platform for Clothing

## Overview

TRENDMART is an **e-commerce website** designed for a clothing store, allowing users to browse, select, and purchase clothing items in an **intuitive and efficient manner**. This project emphasizes a **user-friendly design, best practices in web development, and scalable architecture**.

## 👥 Team Members

This project was developed as part of a team effort by:

- **Geancarlo Rivera Hernández** (<geancarlo.riverahernandez@ucr.ac.cr>)
- **Gabriel González Flores** (<gabriel.gonzalezflores@ucr.ac.cr>)
- **Julio Alejandro Rodríguez Salguera** (<julio.rodriguezsalguera@ucr.ac.cr>)
- **Sebastián Rodríguez Tencio** (<sebastian.rodrigueztencio@ucr.ac.cr>)

## ✨ Features

✅ **Single Page Application (SPA)** built with React, responsive on desktop, tablet and mobile.  
✅ **REST API built with Node.js & Express**, following a **layered architecture** (routes → controllers → models → MySQL).  
✅ **Men's and women's clothing catalogue** with categories and subcategories stored in the database.  
✅ **Prices in Nepalese Rupees (NPR)** everywhere: catalogue, cart, checkout, payments and orders.  
✅ **Cart, checkout and order history**; totals are always recalculated on the server.  
✅ **eSewa and Khalti payments**: an order is only marked _paid_ after the gateway confirms it server-side.  
✅ **Admin panel** (`/admin`): dashboard, products (images, sizes, stock), categories, orders, payments and users.  
✅ **Secure authentication** with JWT (separate customer and administrator sessions).

## 🛠️ Tech Stack

**Languages:** JavaScript, SQL  
**Frameworks & Libraries:** Node.js, Express.js, React, Zustand, React Query, React-Bootstrap, Zod  
**Database:** MySQL 8 / MariaDB 10.4+  
**Payments:** eSewa ePay v2, Khalti ePayment v2

## 🏗️ System Architecture

- The **frontend** (`projects/project-01`) is a React SPA using `react-router-dom` and Zustand.
- The **backend** (`projects/api`) is an Express REST API with Zod validation.
- The **database schema + initial data** is `projects/api/database/trendmart.sql`.

## 🚀 Getting Started

Full step-by-step instructions, environment variables and payment set-up are in **[IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md)**. Short version:

```bash
# 1. Database (MySQL/MariaDB must be running)
mysql -u root -p < projects/api/database/trendmart.sql
mysql -u root -p trendmart< projects/api/database/sample_products.sql   # optional demo products

# 2. Backend
cd projects/api
cp .env.example .env        # then edit DB_USER / DB_PASSWORD / JWT_SECRET
npm install
npm start                   # http://localhost:3000

# 3. Frontend (new terminal)
cd projects/project-01
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Store: `http://localhost:5173` · Admin panel: `http://localhost:5173/admin` (default login `admin` / `admin123`, **change it after first login**).

## 🎨 UI/UX & Design

TRENDMART's design follows a **modern urban street style**, incorporating a visually appealing and intuitive interface.  
📌 **Figma Mockups:** [TricerStoreMockups](https://www.figma.com/design/IrHRSZP4JTKU3gjFCipxq3/Proyecto-%231---Tienda-de-Ropa?node-id=0-1&p=f&t=fj3pIAQKTgKe8dCN-0)

### **📜 Code Standards & Linting**

- **ESLint** (StandardJS) is used for code linting.
- Key rules include **single quotes**, **no semicolons**, and **2-space indentation**.
