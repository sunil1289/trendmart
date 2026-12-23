import { num } from '../../lib/money.js'

const trimRaw = (raw) => {
  if (raw === undefined || raw === null) return null
  const text = typeof raw === 'string' ? raw : JSON.stringify(raw)
  return text.length > 60000 ? text.slice(0, 60000) : text
}

export class PaymentModel {
  constructor (db) {
    this.db = db
  }

  async getOrderForUser (orderId, userId) {
    const [rows] = await this.db.query(
      `SELECT o.*, u.username FROM orders o JOIN users u ON u.id = o.user_id
        WHERE o.id = ? AND o.user_id = ?`,
      [orderId, userId]
    )
    return rows[0] ?? null
  }

  async getOrder (orderId) {
    const [rows] = await this.db.query(
      'SELECT o.*, u.username FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?', [orderId]
    )
    return rows[0] ?? null
  }

  async createAttempt ({ orderId, method, amount, transactionUuid }) {
    const conn = await this.db.getConnection()
    try {
      await conn.beginTransaction()
      const [result] = await conn.query(
        `INSERT INTO payments (order_id, method, status, amount, currency, transaction_uuid)
         VALUES (?, ?, 'pending', ?, 'NPR', ?)`,
        [orderId, method, amount, transactionUuid]
      )
      await conn.query('UPDATE orders SET payment_method = ? WHERE id = ?', [method, orderId])
      await conn.commit()
      return result.insertId
    } catch (error) {
      await conn.rollback()
      throw error
    } finally {
      conn.release()
    }
  }

  async setGatewayReference (paymentId, reference, raw) {
    await this.db.query(
      'UPDATE payments SET gateway_reference = ?, raw_response = ? WHERE id = ?',
      [reference, trimRaw(raw), paymentId]
    )
  }

  async findByTransactionUuid (transactionUuid) {
    const [rows] = await this.db.query('SELECT * FROM payments WHERE transaction_uuid = ?', [transactionUuid])
    return rows[0] ?? null
  }

  async findByPidx (pidx) {
    const [rows] = await this.db.query('SELECT * FROM payments WHERE gateway_reference = ? AND method = \'khalti\'', [pidx])
    return rows[0] ?? null
  }

  async listUnsettledForOrder (orderId) {
    const [rows] = await this.db.query(
      'SELECT * FROM payments WHERE order_id = ? AND status = \'pending\' ORDER BY id DESC', [orderId]
    )
    return rows
  }

  /**
   * Applies a VERIFIED gateway result to a payment and its order, atomically.
   * result: { status: 'paid'|'failed'|'cancelled'|'pending', gatewayStatus, gatewayTransactionId, raw, reason }
   * "paid" is terminal and the call is idempotent (callbacks can arrive twice).
   */
  async applyResult (paymentId, result) {
    const conn = await this.db.getConnection()
    try {
      await conn.beginTransaction()
      const [payments] = await conn.query('SELECT * FROM payments WHERE id = ? FOR UPDATE', [paymentId])
      if (!payments.length) {
        await conn.rollback()
        return null
      }
      const payment = payments[0]
      const [orders] = await conn.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [payment.order_id])
      const order = orders[0]

      if (payment.status === 'paid') {
        await conn.commit()
        return { payment, order, changed: false }
      }

      const raw = trimRaw(result.raw)
      if (result.status === 'paid') {
        await conn.query(
          `UPDATE payments SET status = 'paid', gateway_status = ?, gateway_transaction_id = ?,
                  raw_response = COALESCE(?, raw_response), failure_reason = NULL, verified_at = NOW()
            WHERE id = ?`,
          [result.gatewayStatus ?? null, result.gatewayTransactionId ?? null, raw, paymentId]
        )
        const alreadyPaid = order.payment_status === 'paid'
        if (!alreadyPaid) {
          await conn.query("UPDATE orders SET payment_status = 'paid', payment_method = ? WHERE id = ?",
            [payment.method, order.id])
        }
        let note = `Payment received via ${payment.method === 'esewa' ? 'eSewa' : 'Khalti'} (verified with the gateway)`
        if (alreadyPaid) note = `DUPLICATE payment received via ${payment.method} - a refund is required`
        else if (order.status === 'cancelled') note += '. The order had already been cancelled - review it and refund if needed'
        await conn.query(
          'INSERT INTO order_status_history (order_id, status, note, changed_by) VALUES (?, ?, ?, ?)',
          [order.id, 'payment_paid', note, 'system']
        )
      } else if (result.status === 'failed' || result.status === 'cancelled') {
        await conn.query(
          `UPDATE payments SET status = ?, gateway_status = ?, failure_reason = ?,
                  raw_response = COALESCE(?, raw_response)
            WHERE id = ?`,
          [result.status, result.gatewayStatus ?? null, result.reason ?? null, raw, paymentId]
        )
        // Do not downgrade an order that has been paid through another attempt
        if (order.payment_status !== 'paid') {
          await conn.query('UPDATE orders SET payment_status = ? WHERE id = ?', [result.status, order.id])
          await conn.query(
            'INSERT INTO order_status_history (order_id, status, note, changed_by) VALUES (?, ?, ?, ?)',
            [order.id, `payment_${result.status}`, result.reason ?? `Payment ${result.status}`, 'system']
          )
        }
      } else {
        await conn.query(
          'UPDATE payments SET gateway_status = ?, raw_response = COALESCE(?, raw_response) WHERE id = ?',
          [result.gatewayStatus ?? null, raw, paymentId]
        )
      }

      await conn.commit()
      const [after] = await this.db.query('SELECT * FROM payments WHERE id = ?', [paymentId])
      const [orderAfter] = await this.db.query('SELECT * FROM orders WHERE id = ?', [payment.order_id])
      return { payment: after[0], order: orderAfter[0], changed: true }
    } catch (error) {
      await conn.rollback()
      throw error
    } finally {
      conn.release()
    }
  }

  async adminList ({ search, status, method, page = 1, pageSize = 20 } = {}) {
    const conditions = ['1 = 1']
    const values = []
    if (status) { conditions.push('p.status = ?'); values.push(status) }
    if (method) { conditions.push('p.method = ?'); values.push(method) }
    if (search) {
      const like = `%${search.replace(/[%_\\]/g, '\\$&')}%`
      conditions.push(`(o.order_number LIKE ? OR p.transaction_uuid LIKE ? OR p.gateway_transaction_id LIKE ?
                        OR u.username LIKE ? OR o.shipping_email LIKE ?)`)
      values.push(like, like, like, like, like)
    }
    const where = conditions.join(' AND ')
    const from = 'FROM payments p JOIN orders o ON o.id = p.order_id JOIN users u ON u.id = o.user_id'

    const [[{ total }]] = await this.db.query(`SELECT COUNT(*) AS total ${from} WHERE ${where}`, values)
    const [rows] = await this.db.query(
      `SELECT p.*, o.order_number, o.status AS order_status, o.payment_status AS order_payment_status,
              u.id AS user_id, u.username, o.shipping_email
         ${from} WHERE ${where} ORDER BY p.id DESC LIMIT ? OFFSET ?`,
      [...values, pageSize, (page - 1) * pageSize]
    )
    return {
      items: rows.map((p) => ({
        id: p.id,
        orderId: p.order_id,
        orderNumber: p.order_number,
        orderStatus: p.order_status,
        method: p.method,
        status: p.status,
        amount: num(p.amount),
        currency: p.currency,
        transactionUuid: p.transaction_uuid,
        gatewayTransactionId: p.gateway_transaction_id,
        gatewayStatus: p.gateway_status,
        failureReason: p.failure_reason,
        verifiedAt: p.verified_at,
        createdAt: p.created_at,
        customer: { userId: p.user_id, username: p.username, email: p.shipping_email }
      })),
      total,
      page,
      pageSize
    }
  }
}
