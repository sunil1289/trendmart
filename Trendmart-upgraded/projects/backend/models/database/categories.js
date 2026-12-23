import { slugify } from '../../lib/slug.js'
import { HttpError } from '../../lib/http.js'

export class CategoryModel {
  constructor (db) {
    this.db = db
  }

  async listPublic () {
    const [categories] = await this.db.query(
      'SELECT id, name, slug, gender, description, sort_order FROM categories WHERE is_active = 1 ORDER BY sort_order, id'
    )
    const [subs] = await this.db.query(
      `SELECT s.id, s.category_id, s.name, s.slug, s.image_url, s.sort_order,
              (SELECT COUNT(*) FROM products p WHERE p.subcategory_id = s.id AND p.is_active = 1) AS product_count,
              (SELECT pi.url FROM product_images pi JOIN products p ON p.id = pi.product_id
                WHERE p.subcategory_id = s.id AND p.is_active = 1
                ORDER BY pi.sort_order, pi.id LIMIT 1) AS cover_image
         FROM subcategories s
        WHERE s.is_active = 1
        ORDER BY s.sort_order, s.id`
    )
    return categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      gender: c.gender,
      description: c.description,
      subcategories: subs
        .filter((s) => s.category_id === c.id)
        .map((s) => ({
          id: s.id,
          categoryId: s.category_id,
          name: s.name,
          slug: s.slug,
          imageUrl: s.image_url || s.cover_image || null,
          productCount: s.product_count
        }))
    }))
  }

  async listAdmin () {
    const [categories] = await this.db.query(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
         FROM categories c ORDER BY c.sort_order, c.id`
    )
    const [subs] = await this.db.query(
      `SELECT s.*, (SELECT COUNT(*) FROM products p WHERE p.subcategory_id = s.id) AS product_count
         FROM subcategories s ORDER BY s.sort_order, s.id`
    )
    return categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      gender: c.gender,
      description: c.description,
      sortOrder: c.sort_order,
      isActive: c.is_active === 1,
      productCount: c.product_count,
      subcategories: subs.filter((s) => s.category_id === c.id).map((s) => ({
        id: s.id,
        categoryId: s.category_id,
        name: s.name,
        slug: s.slug,
        imageUrl: s.image_url,
        sortOrder: s.sort_order,
        isActive: s.is_active === 1,
        productCount: s.product_count
      }))
    }))
  }

  async createCategory (data) {
    const slug = data.slug || slugify(data.name)
    if (!slug) throw new HttpError(422, 'A valid slug could not be generated from the name')
    await this.#assertCategorySlugFree(slug, null)
    const [result] = await this.db.query(
      'INSERT INTO categories (name, slug, gender, description, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [data.name, slug, data.gender, data.description, data.sortOrder, data.isActive ? 1 : 0]
    )
    return result.insertId
  }

  async updateCategory (id, data) {
    const slug = data.slug || slugify(data.name)
    if (!slug) throw new HttpError(422, 'A valid slug could not be generated from the name')
    await this.#assertCategorySlugFree(slug, id)
    const [result] = await this.db.query(
      'UPDATE categories SET name = ?, slug = ?, gender = ?, description = ?, sort_order = ?, is_active = ? WHERE id = ?',
      [data.name, slug, data.gender, data.description, data.sortOrder, data.isActive ? 1 : 0, id]
    )
    return result.affectedRows > 0
  }

  async deleteCategory (id) {
    const [[{ count }]] = await this.db.query('SELECT COUNT(*) AS count FROM products WHERE category_id = ?', [id])
    if (count > 0) {
      throw new HttpError(409, `This category still has ${count} product(s). Move or delete them first.`)
    }
    const [result] = await this.db.query('DELETE FROM categories WHERE id = ?', [id])
    return result.affectedRows > 0
  }

  async createSubcategory (data) {
    const slug = data.slug || slugify(data.name)
    if (!slug) throw new HttpError(422, 'A valid slug could not be generated from the name')
    await this.#assertSlugFreeForGender(data.categoryId, slug, null)
    const [result] = await this.db.query(
      'INSERT INTO subcategories (category_id, name, slug, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [data.categoryId, data.name, slug, data.imageUrl, data.sortOrder, data.isActive ? 1 : 0]
    )
    return result.insertId
  }

  async updateSubcategory (id, data) {
    const slug = data.slug || slugify(data.name)
    await this.#assertSlugFreeForGender(data.categoryId, slug, id)

    const conn = await this.db.getConnection()
    try {
      await conn.beginTransaction()
      const [result] = await conn.query(
        `UPDATE subcategories SET category_id = ?, name = ?, slug = ?, image_url = ?, sort_order = ?, is_active = ?
          WHERE id = ?`,
        [data.categoryId, data.name, slug, data.imageUrl, data.sortOrder, data.isActive ? 1 : 0, id]
      )
      await conn.query('UPDATE products SET category_id = ? WHERE subcategory_id = ?', [data.categoryId, id])
      await conn.commit()
      return result.affectedRows > 0
    } catch (error) {
      await conn.rollback()
      throw error
    } finally {
      conn.release()
    }
  }

  async deleteSubcategory (id) {
    const [[{ count }]] = await this.db.query('SELECT COUNT(*) AS count FROM products WHERE subcategory_id = ?', [id])
    if (count > 0) {
      throw new HttpError(409, `This subcategory still has ${count} product(s). Move or delete them first.`)
    }
    const [result] = await this.db.query('DELETE FROM subcategories WHERE id = ?', [id])
    return result.affectedRows > 0
  }

  async #assertSlugFreeForGender (categoryId, slug, ignoreId) {
    const [rows] = await this.db.query(
      `SELECT s.id FROM subcategories s
         JOIN categories c ON c.id = s.category_id
        WHERE s.slug = ? AND c.gender = (SELECT gender FROM categories WHERE id = ?) AND s.id <> ?`,
      [slug, categoryId, ignoreId ?? 0]
    )
    if (rows.length) throw new HttpError(409, `A subcategory with the slug "${slug}" already exists for this gender`)
  }

  async #assertCategorySlugFree (slug, ignoreId) {
    const [rows] = await this.db.query('SELECT id FROM categories WHERE slug = ? AND id <> ?', [slug, ignoreId ?? 0])
    if (rows.length) throw new HttpError(409, `A category with the slug "${slug}" already exists`)
  }
}