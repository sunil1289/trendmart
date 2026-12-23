import { num } from "../../lib/money.js";
import { HttpError } from "../../lib/http.js";

const LOW_STOCK_THRESHOLD = 5;
const SIZE_ORDER = ["xxs", "xs", "s", "m", "l", "xl", "xxl", "xxxl"];

const compareSizes = (a, b) => {
  const left = SIZE_ORDER.indexOf(a.toLowerCase());
  const right = SIZE_ORDER.indexOf(b.toLowerCase());
  if (left !== -1 && right !== -1) return left - right;
  if (left !== -1) return -1;
  if (right !== -1) return 1;
  return a.localeCompare(b, undefined, { numeric: true });
};

const escapeLike = (value) => `%${value.replace(/[%_\\]/g, "\\$&")}%`;

export class ProductModel {
  constructor(db) {
    this.db = db;
  }

  #baseSelect() {
    return `
      SELECT p.id, p.title, p.description, p.brand, p.material, p.price, p.is_new, p.is_active,
             p.created_at, p.updated_at,
             p.category_id, c.name AS category_name, c.gender,
             p.subcategory_id, s.name AS subcategory_name, s.slug AS subcategory_slug,
             (SELECT COALESCE(SUM(inv.stock), 0) FROM product_inventory inv WHERE inv.product_id = p.id) AS total_stock
        FROM products p
        JOIN categories c ON c.id = p.category_id
        JOIN subcategories s ON s.id = p.subcategory_id`;
  }

  async #hydrate(rows, { withInventory = true } = {}) {
    if (!rows.length) return [];
    const ids = rows.map((r) => r.id);

    const [images] = await this.db.query(
      "SELECT product_id, url FROM product_images WHERE product_id IN (?) ORDER BY sort_order, id",
      [ids],
    );
    const [inventory] = await this.db.query(
      "SELECT id, product_id, size, color, stock FROM product_inventory WHERE product_id IN (?) ORDER BY id",
      [ids],
    );

    const imagesByProduct = new Map();
    for (const img of images) {
      if (!imagesByProduct.has(img.product_id))
        imagesByProduct.set(img.product_id, []);
      imagesByProduct.get(img.product_id).push(img.url);
    }
    const inventoryByProduct = new Map();
    for (const inv of inventory) {
      if (!inventoryByProduct.has(inv.product_id))
        inventoryByProduct.set(inv.product_id, []);
      inventoryByProduct.get(inv.product_id).push(inv);
    }

    return rows.map((row) => {
      const variants = inventoryByProduct.get(row.id) ?? [];
      const totalStock = num(row.total_stock);
      const product = {
        id: row.id.toString(),
        title: row.title,
        description: row.description,
        brand: row.brand,
        material: row.material,
        price: num(row.price),
        currency: "NPR",
        gender: row.gender,
        categoryId: row.category_id,
        categoryName: row.category_name,
        subcategoryId: row.subcategory_id,
        subcategory: row.subcategory_name,
        subcategorySlug: row.subcategory_slug,
        category: row.subcategory_name,
        images: imagesByProduct.get(row.id) ?? [],
        colors: [...new Set(variants.map((v) => v.color))],
        sizes: [...new Set(variants.map((v) => v.size))],
        totalStock,
        inStock: row.is_active === 1 && totalStock > 0,
        new: row.is_new === 1,
        isActive: row.is_active === 1,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
      if (withInventory) {
        product.inventory = variants.map((v) => ({
          id: v.id,
          size: v.size,
          color: v.color,
          stock: v.stock,
        }));
      }
      return product;
    });
  }

  #publicConditions({
    gender,
    subcategory,
    subcategoryId,
    search,
    isNew,
    category,
  } = {}) {
    const conditions = [
      "p.is_active = 1",
      "c.is_active = 1",
      "s.is_active = 1",
    ];
    const values = [];

    if (gender) {
      conditions.push("c.gender = ?");
      values.push(gender);
    }
    if (category) {
      conditions.push("c.slug = ?");
      values.push(category);
    }
    if (subcategory) {
      conditions.push("s.slug = ?");
      values.push(subcategory);
    }
    if (subcategoryId) {
      conditions.push("p.subcategory_id = ?");
      values.push(subcategoryId);
    }
    if (isNew !== undefined) {
      conditions.push("p.is_new = ?");
      values.push(isNew ? 1 : 0);
    }
    if (search) {
      const like = escapeLike(search);
      conditions.push(
        "(p.title LIKE ? OR p.description LIKE ? OR p.brand LIKE ? OR s.name LIKE ? OR c.name LIKE ?)",
      );
      values.push(like, like, like, like, like);
    }
    return { conditions, values };
  }

  async getAll({
    gender,
    subcategory,
    subcategoryId,
    search,
    isNew,
    minPrice,
    maxPrice,
    sizes,
    colors,
    brands,
    materials,
    category,
    inStock,
    sort = "newest",
    limit,
    page = 1,
  } = {}) {
    const { conditions, values } = this.#publicConditions({
      gender,
      subcategory,
      subcategoryId,
      search,
      isNew,
      category,
    });

    if (brands?.length) {
      conditions.push("p.brand IN (?)");
      values.push(brands);
    }
    if (materials?.length) {
      conditions.push("p.material IN (?)");
      values.push(materials);
    }
    if (minPrice !== undefined) {
      conditions.push("p.price >= ?");
      values.push(minPrice);
    }
    if (maxPrice !== undefined) {
      conditions.push("p.price <= ?");
      values.push(maxPrice);
    }

    const variantParts = [];
    const variantValues = [];
    if (sizes?.length) {
      variantParts.push("inv.size IN (?)");
      variantValues.push(sizes);
    }
    if (colors?.length) {
      variantParts.push("inv.color IN (?)");
      variantValues.push(colors);
    }
    if (variantParts.length || inStock) {
      variantParts.push("inv.stock > 0");
      conditions.push(
        `EXISTS (SELECT 1 FROM product_inventory inv WHERE inv.product_id = p.id AND ${variantParts.join(" AND ")})`,
      );
      values.push(...variantValues);
    }

    const orderBy =
      {
        newest: "p.created_at DESC, p.id DESC",
        price_asc: "p.price ASC, p.id DESC",
        price_desc: "p.price DESC, p.id DESC",
        name: "p.title ASC",
      }[sort] ?? "p.created_at DESC, p.id DESC";

    let sql = `${this.#baseSelect()} WHERE ${conditions.join(" AND ")} ORDER BY ${orderBy}`;
    if (limit) {
      sql += " LIMIT ? OFFSET ?";
      values.push(limit, (page - 1) * limit);
    }

    const [rows] = await this.db.query(sql, values);
    return this.#hydrate(rows, { withInventory: false });
  }

  async getFilterOptions({ gender, category, subcategory, search } = {}) {
    const { conditions, values } = this.#publicConditions({
      gender,
      category,
      subcategory,
      search,
    });
    const where = conditions.join(" AND ");
    const from = `FROM products p
      JOIN categories c ON c.id = p.category_id
      JOIN subcategories s ON s.id = p.subcategory_id`;

    const [rangeRows] = await this.db.query(
      `SELECT MIN(p.price) AS min_price, MAX(p.price) AS max_price ${from} WHERE ${where}`,
      values,
    );
    const [variantRows] = await this.db.query(
      `SELECT DISTINCT inv.size, inv.color ${from}
         JOIN product_inventory inv ON inv.product_id = p.id
        WHERE ${where} AND inv.stock > 0`,
      values,
    );

    const [attributeRows] = await this.db.query(
      `SELECT DISTINCT p.brand, p.material ${from} WHERE ${where}`,
      values,
    );
    const distinct = (key) =>
      [...new Set(attributeRows.map((row) => row[key]).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b),
      );

    const range = rangeRows[0] ?? {};
    return {
      minPrice:
        range.min_price == null ? null : Math.floor(num(range.min_price)),
      maxPrice:
        range.max_price == null ? null : Math.ceil(num(range.max_price)),
      sizes: [...new Set(variantRows.map((row) => row.size))].sort(
        compareSizes,
      ),
      colors: [...new Set(variantRows.map((row) => row.color))].sort(),
      brands: distinct("brand"),
      materials: distinct("material"),
    };
  }

  async getById({ id, includeInactive = false }) {
    const [rows] = await this.db.query(
      `${this.#baseSelect()} WHERE p.id = ? ${includeInactive ? "" : "AND p.is_active = 1 AND c.is_active = 1 AND s.is_active = 1"}`,
      [id],
    );
    if (!rows.length) return null;
    const [product] = await this.#hydrate(rows);
    return product;
  }

  async getStock({ id }) {
    const [rows] = await this.db.query(
      `SELECT inv.size, inv.color, inv.stock, p.title, p.id AS product_id
         FROM product_inventory inv
         JOIN products p ON p.id = inv.product_id
        WHERE inv.product_id = ? AND p.is_active = 1
        ORDER BY inv.size, inv.color`,
      [id],
    );
    if (!rows.length) return null;
    return {
      product_id: rows[0].product_id.toString(),
      title: rows[0].title,
      inventory: rows.map((item) => ({
        size: item.size,
        color: item.color,
        stock: item.stock,
      })),
      total_stock: rows.reduce((sum, item) => sum + item.stock, 0),
    };
  }

  async adminList({
    search,
    gender,
    subcategoryId,
    status,
    page = 1,
    pageSize = 20,
  } = {}) {
    const conditions = ["1 = 1"];
    const values = [];
    if (gender) {
      conditions.push("c.gender = ?");
      values.push(gender);
    }
    if (subcategoryId) {
      conditions.push("p.subcategory_id = ?");
      values.push(subcategoryId);
    }
    if (search) {
      const like = escapeLike(search);
      conditions.push(
        "(p.title LIKE ? OR p.brand LIKE ? OR CAST(p.id AS CHAR) = ?)",
      );
      values.push(like, like, search);
    }
    const having = [];
    if (status === "active") conditions.push("p.is_active = 1");
    if (status === "inactive") conditions.push("p.is_active = 0");
    if (status === "out_of_stock") having.push("total_stock = 0");
    if (status === "low_stock")
      having.push(`total_stock > 0 AND total_stock <= ${LOW_STOCK_THRESHOLD}`);

    const where = conditions.join(" AND ");
    const havingSql = having.length ? `HAVING ${having.join(" AND ")}` : "";

    const [countRows] = await this.db.query(
      `SELECT COUNT(*) AS total FROM (
         SELECT p.id, (SELECT COALESCE(SUM(inv.stock), 0) FROM product_inventory inv WHERE inv.product_id = p.id) AS total_stock
           FROM products p
           JOIN categories c ON c.id = p.category_id
           JOIN subcategories s ON s.id = p.subcategory_id
          WHERE ${where} ${havingSql}) t`,
      values,
    );

    const [rows] = await this.db.query(
      `${this.#baseSelect()} WHERE ${where} ${havingSql} ORDER BY p.id DESC LIMIT ? OFFSET ?`,
      [...values, pageSize, (page - 1) * pageSize],
    );
    return {
      items: await this.#hydrate(rows),
      total: countRows[0].total,
      page,
      pageSize,
    };
  }

  async #resolveSubcategory(conn, subcategoryId) {
    const [rows] = await conn.query(
      "SELECT id, category_id FROM subcategories WHERE id = ?",
      [subcategoryId],
    );
    if (!rows.length)
      throw new HttpError(400, "The selected subcategory does not exist");
    return rows[0];
  }

  async create(data) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      const sub = await this.#resolveSubcategory(conn, data.subcategoryId);
      const [result] = await conn.query(
        `INSERT INTO products (title, description, brand, material, price, category_id, subcategory_id, is_new, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.title,
          data.description,
          data.brand,
          data.material,
          data.price,
          sub.category_id,
          sub.id,
          data.isNew ? 1 : 0,
          data.isActive ? 1 : 0,
        ],
      );
      const productId = result.insertId;
      await this.#insertImages(conn, productId, data.images);
      for (const v of data.variants) {
        await conn.query(
          "INSERT INTO product_inventory (product_id, size, color, stock) VALUES (?, ?, ?, ?)",
          [productId, v.size, v.color, v.stock],
        );
      }
      await conn.commit();
      return this.getById({ id: productId, includeInactive: true });
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async #insertImages(conn, productId, images) {
    for (let i = 0; i < images.length; i++) {
      await conn.query(
        "INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)",
        [productId, images[i], i],
      );
    }
  }

  async update(id, data) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      const [exists] = await conn.query(
        "SELECT id FROM products WHERE id = ? FOR UPDATE",
        [id],
      );
      if (!exists.length) {
        await conn.rollback();
        return null;
      }
      const sub = await this.#resolveSubcategory(conn, data.subcategoryId);
      await conn.query(
        `UPDATE products SET title = ?, description = ?, brand = ?, material = ?, price = ?,
                category_id = ?, subcategory_id = ?, is_new = ?, is_active = ? WHERE id = ?`,
        [
          data.title,
          data.description,
          data.brand,
          data.material,
          data.price,
          sub.category_id,
          sub.id,
          data.isNew ? 1 : 0,
          data.isActive ? 1 : 0,
          id,
        ],
      );

      await conn.query("DELETE FROM product_images WHERE product_id = ?", [id]);
      await this.#insertImages(conn, id, data.images);

      const [current] = await conn.query(
        "SELECT id, size, color FROM product_inventory WHERE product_id = ?",
        [id],
      );
      const keyOf = (v) => `${v.size.toLowerCase()}|${v.color.toLowerCase()}`;
      const currentByKey = new Map(current.map((v) => [keyOf(v), v]));
      const keep = new Set();
      for (const v of data.variants) {
        const match = currentByKey.get(keyOf(v));
        if (match) {
          keep.add(match.id);
          await conn.query(
            "UPDATE product_inventory SET size = ?, color = ?, stock = ? WHERE id = ?",
            [v.size, v.color, v.stock, match.id],
          );
        } else {
          await conn.query(
            "INSERT INTO product_inventory (product_id, size, color, stock) VALUES (?, ?, ?, ?)",
            [id, v.size, v.color, v.stock],
          );
        }
      }
      const toRemove = current.filter((v) => !keep.has(v.id)).map((v) => v.id);
      if (toRemove.length)
        await conn.query("DELETE FROM product_inventory WHERE id IN (?)", [
          toRemove,
        ]);

      await conn.commit();
      return this.getById({ id, includeInactive: true });
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  async setActive(id, isActive) {
    const [result] = await this.db.query(
      "UPDATE products SET is_active = ? WHERE id = ?",
      [isActive ? 1 : 0, id],
    );
    if (!result.affectedRows) return null;
    return this.getById({ id, includeInactive: true });
  }

  async updateInventoryStock(inventoryId, stock) {
    const [result] = await this.db.query(
      "UPDATE product_inventory SET stock = ? WHERE id = ?",
      [stock, inventoryId],
    );
    if (!result.affectedRows) return null;
    const [rows] = await this.db.query(
      "SELECT product_id FROM product_inventory WHERE id = ?",
      [inventoryId],
    );
    return this.getById({ id: rows[0].product_id, includeInactive: true });
  }

  async delete(id) {
    const [result] = await this.db.query("DELETE FROM products WHERE id = ?", [
      id,
    ]);
    return result.affectedRows > 0;
  }
}