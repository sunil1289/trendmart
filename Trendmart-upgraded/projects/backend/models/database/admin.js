import bcrypt from 'bcrypt'
import { num } from '../../lib/money.js'

const saltRounds = () => parseInt(process.env.SALT_ROUNDS, 10) || 10
// Used to keep response time similar when the username does not exist
const DUMMY_HASH = '$2b$10$h87uX.3vbury5pFviTkRS.KpGTKcW77fvXw56tl2q.iUfxk7D7Kq6'

export class AdminModel {
  constructor (db) {
    this.db = db
  }

  async verifyLogin ({ username, password }) {
    const [rows] = await this.db.query('SELECT id, username, password, full_name FROM admins WHERE username = ?', [username])
    const admin = rows[0]
    const ok = await bcrypt.compare(password, admin?.password ?? DUMMY_HASH)
    if (!admin || !ok) return null
    await this.db.query('UPDATE admins SET last_login_at = NOW() WHERE id = ?', [admin.id])
    return { id: admin.id, username: admin.username, fullName: admin.full_name }
  }

  async getById (id) {
    const [rows] = await this.db.query('SELECT id, username, full_name, last_login_at, created_at FROM admins WHERE id = ?', [id])
    if (!rows.length) return null
    const a = rows[0]
    return { id: a.id, username: a.username, fullName: a.full_name, lastLoginAt: a.last_login_at, createdAt: a.created_at }
  }

  /** Returns true when changed, false when the current password was wrong. */
  async changePassword ({ adminId, currentPassword, newPassword }) {
    const [rows] = await this.db.query('SELECT password FROM admins WHERE id = ?', [adminId])
    if (!rows.length || !(await bcrypt.compare(currentPassword, rows[0].password))) return false
    const hash = await bcrypt.hash(newPassword, saltRounds())
    await this.db.query('UPDATE admins SET password = ? WHERE id = ?', [hash, adminId])
    return true
  }

  // ------------------------------------------------------------------ dashboard

  async dashboard ({ lowStockThreshold = 5 } = {}) {
    const [[totals]] = await this.db.query(
      `SELECT
         (SELECT COUNT(*) FROM users) AS users,
         (SELECT COUNT(*) FROM users WHERE is_active = 1) AS active_users,
         (SELECT COUNT(*) FROM products) AS products,
         (SELECT COUNT(*) FROM products WHERE is_active = 1) AS active_products,
         (SELECT COUNT(*) FROM orders) AS orders,
         (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS pending_orders,
         (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE payment_status = 'paid' AND status <> 'cancelled') AS revenue,
         (SELECT COALESCE(SUM(total_amount), 0) FROM orders
            WHERE payment_status = 'paid' AND status <> 'cancelled' AND DATE(created_at) = CURDATE()) AS revenue_today,
         (SELECT COUNT(*) FROM orders WHERE payment_status = 'paid' AND status IN ('pending', 'processing')) AS to_fulfil`
    )
    const [byStatus] = await this.db.query('SELECT status, COUNT(*) AS count FROM orders GROUP BY status')
    const [byPayment] = await this.db.query('SELECT payment_status AS status, COUNT(*) AS count FROM orders GROUP BY payment_status')
    const [lowStock] = await this.db.query(
      `SELECT inv.id AS inventory_id, p.id AS product_id, p.title, inv.size, inv.color, inv.stock
         FROM product_inventory inv JOIN products p ON p.id = inv.product_id
        WHERE p.is_active = 1 AND inv.stock <= ?
        ORDER BY inv.stock ASC, p.title LIMIT 10`,
      [lowStockThreshold]
    )
    const [recent] = await this.db.query(
      `SELECT o.id, o.order_number, o.total_amount, o.status, o.payment_status, o.created_at, o.shipping_full_name
         FROM orders o ORDER BY o.created_at DESC, o.id DESC LIMIT 8`
    )
    const [daily] = await this.db.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS orders, COALESCE(SUM(total_amount), 0) AS revenue
         FROM orders
        WHERE payment_status = 'paid' AND status <> 'cancelled' AND created_at >= (CURDATE() - INTERVAL 13 DAY)
        GROUP BY day`
    )

    // Fill the 14-day window so the chart has no gaps (dates are UTC, matching the DB session time zone)
    const dailyMap = new Map(daily.map((d) => [d.day, d]))
    const salesLast14Days = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date()
      d.setUTCDate(d.getUTCDate() - i)
      const key = d.toISOString().slice(0, 10)
      const row = dailyMap.get(key)
      salesLast14Days.push({ day: key, orders: row ? row.orders : 0, revenue: row ? num(row.revenue) : 0 })
    }

    return {
      currency: 'NPR',
      totals: {
        users: totals.users,
        activeUsers: totals.active_users,
        products: totals.products,
        activeProducts: totals.active_products,
        orders: totals.orders,
        pendingOrders: totals.pending_orders,
        ordersToFulfil: totals.to_fulfil,
        revenue: num(totals.revenue),
        revenueToday: num(totals.revenue_today)
      },
      ordersByStatus: Object.fromEntries(byStatus.map((r) => [r.status, r.count])),
      ordersByPaymentStatus: Object.fromEntries(byPayment.map((r) => [r.status, r.count])),
      lowStock: lowStock.map((r) => ({
        inventoryId: r.inventory_id, productId: r.product_id.toString(), title: r.title,
        size: r.size, color: r.color, stock: r.stock
      })),
      recentOrders: recent.map((o) => ({
        orderId: o.id, orderNumber: o.order_number, totalAmount: num(o.total_amount),
        status: o.status, paymentStatus: o.payment_status, createdAt: o.created_at, customer: o.shipping_full_name
      })),
      salesLast14Days
    }
  }

  // ------------------------------------------------------------------ users

  #formatUser (u) {
    return {
      id: u.id,
      username: u.username,
      email: u.email,
      fullName: u.full_name,
      phone: u.phone,
      isActive: u.is_active === 1,
      hasPassword: u.password === undefined ? undefined : Boolean(u.password),
      createdAt: u.created_at,
      lastLoginAt: u.last_login_at,
      orderCount: num(u.order_count),
      totalSpent: num(u.total_spent)
    }
  }

  async listUsers ({ search, status, page = 1, pageSize = 20 } = {}) {
    const conditions = ['1 = 1']
    const values = []
    if (status === 'active') conditions.push('u.is_active = 1')
    if (status === 'disabled') conditions.push('u.is_active = 0')
    if (search) {
      const like = `%${search.replace(/[%_\\]/g, '\\$&')}%`
      conditions.push('(u.username LIKE ? OR u.email LIKE ? OR u.full_name LIKE ? OR u.phone LIKE ?)')
      values.push(like, like, like, like)
    }
    const where = conditions.join(' AND ')
    const [[{ total }]] = await this.db.query(`SELECT COUNT(*) AS total FROM users u WHERE ${where}`, values)
    const [rows] = await this.db.query(
      `SELECT u.id, u.username, u.email, u.full_name, u.phone, u.is_active, u.created_at, u.last_login_at,
              (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
              (SELECT COALESCE(SUM(o.total_amount), 0) FROM orders o
                WHERE o.user_id = u.id AND o.payment_status = 'paid' AND o.status <> 'cancelled') AS total_spent
         FROM users u WHERE ${where}
        ORDER BY u.created_at DESC, u.username LIMIT ? OFFSET ?`,
      [...values, pageSize, (page - 1) * pageSize]
    )
    return { items: rows.map((u) => this.#formatUser(u)), total, page, pageSize }
  }

  async getUser (id) {
    const [rows] = await this.db.query(
      `SELECT u.id, u.username, u.email, u.password, u.full_name, u.phone, u.is_active, u.created_at, u.last_login_at,
              (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
              (SELECT COALESCE(SUM(o.total_amount), 0) FROM orders o
                WHERE o.user_id = u.id AND o.payment_status = 'paid' AND o.status <> 'cancelled') AS total_spent
         FROM users u WHERE u.id = ?`,
      [id]
    )
    if (!rows.length) return null
    const [orders] = await this.db.query(
      `SELECT id, order_number, total_amount, status, payment_status, payment_method, created_at
         FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 50`,
      [id]
    )
    return {
      ...this.#formatUser(rows[0]),
      signInMethod: rows[0].password ? 'password' : 'google',
      orders: orders.map((o) => ({
        orderId: o.id, orderNumber: o.order_number, totalAmount: num(o.total_amount), status: o.status,
        paymentStatus: o.payment_status, paymentMethod: o.payment_method, createdAt: o.created_at
      }))
    }
  }

  async updateUser (id, { username, email, fullName, phone, isActive }) {
    const [result] = await this.db.query(
      'UPDATE users SET username = ?, email = ?, full_name = ?, phone = ?, is_active = ? WHERE id = ?',
      [username, email.toLowerCase(), fullName, phone, isActive ? 1 : 0, id]
    )
    if (!result.affectedRows) return null
    return this.getUser(id)
  }
}
