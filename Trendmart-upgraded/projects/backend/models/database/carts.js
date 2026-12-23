import { randomUUID } from 'node:crypto'
import { HttpError } from '../../lib/http.js'
import { num, toPaisa, fromPaisa } from '../../lib/money.js'

export class CartModel {
  constructor (db, { shippingFee = 0 } = {}) {
    this.db = db
    this.shippingFee = shippingFee
  }

  async #getUserCartId (userId) {
    const [rows] = await this.db.query('SELECT id FROM carts WHERE user_id = ?', [userId])
    if (rows.length) return rows[0].id
    // Users created before carts existed (or by hand in SQL) get a cart lazily.
    const [users] = await this.db.query('SELECT id FROM users WHERE id = ?', [userId])
    if (!users.length) return null
    const id = randomUUID()
    await this.db.query('INSERT IGNORE INTO carts (id, user_id) VALUES (?, ?)', [id, userId])
    const [again] = await this.db.query('SELECT id FROM carts WHERE user_id = ?', [userId])
    return again[0].id
  }

  async #getVariant ({ productId, size, color }) {
    const [rows] = await this.db.query(
      `SELECT inv.id, inv.stock, p.is_active
         FROM product_inventory inv JOIN products p ON p.id = inv.product_id
        WHERE inv.product_id = ? AND inv.size = ? AND inv.color = ?`,
      [productId, size, color]
    )
    return rows[0] ?? null
  }

  async getCart ({ userId }) {
    const cartId = await this.#getUserCartId(userId)
    if (!cartId) return null

    const [rows] = await this.db.query(
      `SELECT ci.quantity, ci.inventory_id, inv.size, inv.color, inv.stock,
              p.id AS product_id, p.title, p.price, p.brand, p.description, p.is_active,
              c.gender, s.slug AS subcategory_slug,
              (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id
                ORDER BY pi.sort_order, pi.id LIMIT 1) AS image
         FROM cart_items ci
         JOIN products p ON ci.product_id = p.id
         JOIN product_inventory inv ON ci.inventory_id = inv.id
         JOIN categories c ON c.id = p.category_id
         JOIN subcategories s ON s.id = p.subcategory_id
        WHERE ci.cart_id = ?
        ORDER BY ci.id`,
      [cartId]
    )

    return rows.map((item) => ({
      productId: item.product_id.toString(),
      inventoryId: item.inventory_id,
      quantity: item.quantity,
      size: item.size,
      color: item.color,
      stock: item.stock,
      available: item.is_active === 1 && item.stock >= item.quantity,
      product: {
        title: item.title,
        price: num(item.price),
        images: item.image ? [item.image] : [],
        brand: item.brand,
        description: item.description,
        gender: item.gender,
        subcategorySlug: item.subcategory_slug
      }
    }))
  }

  /** Totals in NPR, calculated on the server from current prices. */
  summarize (items) {
    const subtotalPaisa = items.reduce((sum, i) => sum + toPaisa(i.product.price) * i.quantity, 0)
    const shippingPaisa = items.length ? toPaisa(this.shippingFee) : 0
    return {
      currency: 'NPR',
      itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: fromPaisa(subtotalPaisa),
      shippingFee: fromPaisa(shippingPaisa),
      total: fromPaisa(subtotalPaisa + shippingPaisa)
    }
  }

  async addToCart ({ userId, productId, quantity, size, color }) {
    const cartId = await this.#getUserCartId(userId)
    if (!cartId) return null

    const variant = await this.#getVariant({ productId, size, color })
    if (!variant || !variant.is_active) return null

    const [existing] = await this.db.query(
      'SELECT id, quantity FROM cart_items WHERE cart_id = ? AND inventory_id = ?',
      [cartId, variant.id]
    )
    const newQuantity = (existing[0]?.quantity ?? 0) + quantity
    if (newQuantity > variant.stock) {
      throw new HttpError(409, variant.stock === 0
        ? 'This item is out of stock'
        : `Only ${variant.stock} left in stock for this size and color`)
    }

    if (existing.length) {
      await this.db.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [newQuantity, existing[0].id])
    } else {
      await this.db.query(
        'INSERT INTO cart_items (cart_id, product_id, inventory_id, quantity) VALUES (?, ?, ?, ?)',
        [cartId, productId, variant.id, quantity]
      )
    }
    return this.getCart({ userId })
  }

  async removeFromCart ({ userId, productId, size, color }) {
    const cartId = await this.#getUserCartId(userId)
    if (!cartId) return null

    const variant = await this.#getVariant({ productId, size, color })
    if (!variant) return null

    await this.db.query('DELETE FROM cart_items WHERE cart_id = ? AND inventory_id = ?', [cartId, variant.id])
    return this.getCart({ userId })
  }

  async updateCartItem ({ userId, productId, size, color, updates }) {
    const cartId = await this.#getUserCartId(userId)
    if (!cartId) return null

    const variant = await this.#getVariant({ productId, size, color })
    if (!variant) return null

    if (updates.quantity > variant.stock) {
      throw new HttpError(409, variant.stock === 0
        ? 'This item is out of stock'
        : `Only ${variant.stock} left in stock for this size and color`)
    }

    const [result] = await this.db.query(
      'UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND inventory_id = ?',
      [updates.quantity, cartId, variant.id]
    )
    if (!result.affectedRows) return null
    return this.getCart({ userId })
  }

  async cleanCart ({ userId }) {
    const cartId = await this.#getUserCartId(userId)
    if (!cartId) return null
    await this.db.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId])
    return this.getCart({ userId })
  }
}
