import { randomUUID } from "node:crypto";
import { HttpError } from "../../lib/http.js";
import { num, toPaisa, fromPaisa } from "../../lib/money.js";

export const PAYABLE_STATUSES = ["pending", "failed", "cancelled"];

const IMAGE_SUBQUERY = `(SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order, pi.id LIMIT 1)`;

/** Runs `fn` again once when MySQL aborts it as a deadlock victim. */
const withDeadlockRetry = async (fn) => {
  try {
    return await fn();
  } catch (error) {
    if (error?.code === "ER_LOCK_DEADLOCK") return fn();
    throw error;
  }
};

export class OrderModel {
  constructor(db, { shippingFee = 0 } = {}) {
    this.db = db;
    this.shippingFee = shippingFee;
  }

  // ------------------------------------------------------------------ formatting

  #formatOrder(o, { items = [], payments = [], history = [] } = {}) {
    const canPay =
      o.status === "pending" &&
      o.payment_method !== "cod" &&
      PAYABLE_STATUSES.includes(o.payment_status);
    return {
      orderId: o.id,
      orderNumber: o.order_number,
      status: o.status,
      paymentStatus: o.payment_status,
      paymentMethod: o.payment_method,
      currency: o.currency,
      subtotal: num(o.subtotal),
      shippingFee: num(o.shipping_fee),
      totalAmount: num(o.total_amount),
      createdAt: o.created_at,
      updatedAt: o.updated_at,
      notes: o.notes,
      shipping: {
        fullName: o.shipping_full_name,
        phone: o.shipping_phone,
        email: o.shipping_email,
        address: o.shipping_address,
        city: o.shipping_city,
        province: o.shipping_province,
        postalCode: o.shipping_postal_code,
      },
      canPay,
      canCancel: o.status === "pending" && o.payment_status !== "paid",
      items: items.map((item) => ({
        id: item.id,
        productId: item.product_id === null ? null : item.product_id.toString(),
        title: item.title,
        brand: item.brand,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
        unitPrice: num(item.unit_price),
        lineTotal: fromPaisa(toPaisa(item.unit_price) * item.quantity),
        images: item.image_url ? [item.image_url] : [],
      })),
      payments: payments.map((p) => ({
        id: p.id,
        method: p.method,
        status: p.status,
        amount: num(p.amount),
        currency: p.currency,
        transactionUuid: p.transaction_uuid,
        gatewayReference: p.gateway_reference,
        gatewayTransactionId: p.gateway_transaction_id,
        gatewayStatus: p.gateway_status,
        failureReason: p.failure_reason,
        verifiedAt: p.verified_at,
        createdAt: p.created_at,
      })),
      history: history.map((h) => ({
        status: h.status,
        note: h.note,
        changedBy: h.changed_by,
        createdAt: h.created_at,
      })),
    };
  }

  async #loadDetail(orderId, userId = null) {
    const [orders] = await this.db.query(
      `SELECT o.*, u.username, u.email AS account_email, u.full_name AS account_full_name, u.is_active AS user_active
         FROM orders o JOIN users u ON u.id = o.user_id
        WHERE o.id = ? ${userId ? "AND o.user_id = ?" : ""}`,
      userId ? [orderId, userId] : [orderId],
    );
    if (!orders.length) return null;

    const [items] = await this.db.query(
      "SELECT * FROM order_items WHERE order_id = ? ORDER BY id",
      [orderId],
    );
    const [payments] = await this.db.query(
      "SELECT * FROM payments WHERE order_id = ? ORDER BY id DESC",
      [orderId],
    );
    const [history] = await this.db.query(
      "SELECT * FROM order_status_history WHERE order_id = ? ORDER BY id",
      [orderId],
    );

    const detail = this.#formatOrder(orders[0], { items, payments, history });
    detail.customer = {
      userId: orders[0].user_id,
      username: orders[0].username,
      email: orders[0].account_email,
      fullName: orders[0].account_full_name,
    };
    return detail;
  }

  // ------------------------------------------------------------------ customer API

  async getOrderById({ orderId, userId }) {
    const detail = await this.#loadDetail(orderId, userId);
    if (detail) delete detail.customer;
    return detail;
  }

  async getOrders({ userId }) {
    const [orders] = await this.db.query(
      `SELECT o.id, o.order_number, o.total_amount, o.status, o.payment_status, o.payment_method, o.created_at,
              (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS total_items,
              (SELECT oi.image_url FROM order_items oi WHERE oi.order_id = o.id ORDER BY oi.id LIMIT 1) AS preview_image,
              (SELECT oi.title FROM order_items oi WHERE oi.order_id = o.id ORDER BY oi.id LIMIT 1) AS preview_title
         FROM orders o
        WHERE o.user_id = ?
        ORDER BY o.created_at DESC, o.id DESC`,
      [userId],
    );
    return orders.map((order) => ({
      orderId: order.id,
      orderNumber: order.order_number,
      totalAmount: num(order.total_amount),
      currency: "NPR",
      status: order.status,
      paymentStatus: order.payment_status,
      paymentMethod: order.payment_method,
      totalItems: num(order.total_items),
      previewImage: order.preview_image,
      previewTitle: order.preview_title,
      createdAt: order.created_at,
    }));
  }

  /**
   * Creates an order from the user's cart in ONE transaction:
   * validates stock, snapshots prices from the database (never from the client),
   * reserves stock, empties the cart and records the first status.
   */
  async createOrder({ userId, shipping, notes = null, paymentMethod = null }) {
    const isCod = paymentMethod === "cod";
    return withDeadlockRetry(async () => {
      const conn = await this.db.getConnection();
      try {
        await conn.beginTransaction();

        const [carts] = await conn.query(
          "SELECT id FROM carts WHERE user_id = ?",
          [userId],
        );
        if (!carts.length) throw new HttpError(400, "Your cart is empty");
        const cartId = carts[0].id;

        const [items] = await conn.query(
          `SELECT ci.quantity, ci.product_id, ci.inventory_id, inv.size, inv.color, inv.stock,
                  p.title, p.brand, p.price, p.is_active, ${IMAGE_SUBQUERY} AS image
             FROM cart_items ci
             JOIN product_inventory inv ON inv.id = ci.inventory_id
             JOIN products p ON p.id = ci.product_id
            WHERE ci.cart_id = ?
            ORDER BY inv.id
            FOR UPDATE`,
          [cartId],
        );
        if (!items.length) throw new HttpError(400, "Your cart is empty");

        const problems = [];
        for (const item of items) {
          if (!item.is_active) {
            problems.push(
              `${item.title} (${item.size}, ${item.color}) is no longer available`,
            );
          } else if (item.stock < item.quantity) {
            problems.push(
              item.stock === 0
                ? `${item.title} (${item.size}, ${item.color}) is out of stock`
                : `${item.title} (${item.size}, ${item.color}): only ${item.stock} left`,
            );
          }
        }
        if (problems.length) {
          throw new HttpError(
            409,
            "Some items in your cart are no longer available",
            { details: problems },
          );
        }

        const subtotalPaisa = items.reduce(
          (sum, i) => sum + toPaisa(i.price) * i.quantity,
          0,
        );
        const shippingPaisa = toPaisa(this.shippingFee);
        const totalPaisa = subtotalPaisa + shippingPaisa;

        const [inserted] = await conn.query(
          `INSERT INTO orders (order_number, user_id, subtotal, shipping_fee, total_amount, currency,
                               status, payment_status, payment_method,
                               shipping_full_name, shipping_phone, shipping_email, shipping_address,
                               shipping_city, shipping_province, shipping_postal_code, notes)
           VALUES (?, ?, ?, ?, ?, 'NPR', 'pending', 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            randomUUID(),
            userId,
            fromPaisa(subtotalPaisa),
            fromPaisa(shippingPaisa),
            fromPaisa(totalPaisa),
            isCod ? "cod" : null,
            shipping.fullName,
            shipping.phone,
            shipping.email,
            shipping.address,
            shipping.city,
            shipping.province,
            shipping.postalCode ?? null,
            notes,
          ],
        );
        const orderId = inserted.insertId;
        await conn.query("UPDATE orders SET order_number = ? WHERE id = ?", [
          `TRC-${String(orderId).padStart(6, "0")}`,
          orderId,
        ]);

        for (const item of items) {
          await conn.query(
            `INSERT INTO order_items (order_id, product_id, inventory_id, title, brand, size, color, image_url, quantity, unit_price)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              orderId,
              item.product_id,
              item.inventory_id,
              item.title,
              item.brand,
              item.size,
              item.color,
              item.image,
              item.quantity,
              item.price,
            ],
          );
          const [updated] = await conn.query(
            "UPDATE product_inventory SET stock = stock - ? WHERE id = ? AND stock >= ?",
            [item.quantity, item.inventory_id, item.quantity],
          );
          if (!updated.affectedRows)
            throw new HttpError(
              409,
              "Insufficient stock for one or more products",
            );
        }

        if (isCod) {
          await conn.query(
            `INSERT INTO payments (order_id, method, status, amount, currency, transaction_uuid)
             VALUES (?, 'cod', 'pending', ?, 'NPR', ?)`,
            [orderId, fromPaisa(totalPaisa), randomUUID()],
          );
        }

        await conn.query("DELETE FROM cart_items WHERE cart_id = ?", [cartId]);
        await conn.query(
          `INSERT INTO order_status_history (order_id, status, note, changed_by)
           VALUES (?, 'pending', ?, 'customer')`,
          [
            orderId,
            isCod
              ? "Order placed - cash on delivery"
              : "Order placed - awaiting payment",
          ],
        );
        await conn.commit();
        return this.getOrderById({ orderId, userId });
      } catch (error) {
        await conn.rollback();
        throw error;
      } finally {
        conn.release();
      }
    });
  }

  /** Customer cancels an UNPAID pending order; stock is returned to the shelf. */
  async cancelOrder({ orderId, userId }) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query(
        "SELECT * FROM orders WHERE id = ? AND user_id = ? FOR UPDATE",
        [orderId, userId],
      );
      if (!rows.length) {
        await conn.rollback();
        return null;
      }
      const order = rows[0];
      if (order.status !== "pending" || order.payment_status === "paid") {
        throw new HttpError(
          409,
          "Only unpaid pending orders can be cancelled by the customer",
        );
      }
      await this.#cancelInTransaction(
        conn,
        order,
        "customer",
        "Cancelled by customer",
      );
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
    return this.getOrderById({ orderId, userId });
  }

  // ------------------------------------------------------------------ internal helpers

  /** Cancels inside an open transaction: returns stock, closes pending payment attempts, logs history. */
  async #cancelInTransaction(conn, order, changedBy, note) {
    const [items] = await conn.query(
      "SELECT inventory_id, quantity FROM order_items WHERE order_id = ? AND inventory_id IS NOT NULL",
      [order.id],
    );
    for (const item of items) {
      await conn.query(
        "UPDATE product_inventory SET stock = stock + ? WHERE id = ?",
        [item.quantity, item.inventory_id],
      );
    }
    await conn.query(
      `UPDATE orders SET status = 'cancelled',
              payment_status = IF(payment_status = 'paid', 'paid', 'cancelled')
        WHERE id = ?`,
      [order.id],
    );
    await conn.query(
      `UPDATE payments SET status = 'cancelled', failure_reason = COALESCE(failure_reason, 'Order cancelled')
        WHERE order_id = ? AND status = 'pending'`,
      [order.id],
    );
    const refundNote =
      order.payment_status === "paid"
        ? `${note}. Payment was already received - issue a refund through the payment gateway.`
        : note;
    await conn.query(
      "INSERT INTO order_status_history (order_id, status, note, changed_by) VALUES (?, ?, ?, ?)",
      [order.id, "cancelled", refundNote, changedBy],
    );
  }

  /** Orders whose payment is still not completed after `minutes`. */
  async findExpirableOrderIds(minutes) {
    const [rows] = await this.db.query(
      `SELECT id FROM orders
        WHERE status = 'pending' AND payment_status <> 'paid'
          AND (payment_method IS NULL OR payment_method <> 'cod')
          AND created_at < (NOW() - INTERVAL ? MINUTE)
        ORDER BY id LIMIT 200`,
      [minutes],
    );
    return rows.map((r) => r.id);
  }

  /** System cancel used by the expiry job. Re-checks the state under a row lock. */
  async cancelIfUnpaid(orderId, note) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query(
        "SELECT * FROM orders WHERE id = ? FOR UPDATE",
        [orderId],
      );
      if (
        !rows.length ||
        rows[0].status !== "pending" ||
        rows[0].payment_status === "paid"
      ) {
        await conn.rollback();
        return false;
      }
      await this.#cancelInTransaction(conn, rows[0], "system", note);
      await conn.commit();
      return true;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  // ------------------------------------------------------------------ admin API

  async adminList({
    search,
    status,
    paymentStatus,
    page = 1,
    pageSize = 20,
  } = {}) {
    const conditions = ["1 = 1"];
    const values = [];
    if (status) {
      conditions.push("o.status = ?");
      values.push(status);
    }
    if (paymentStatus) {
      conditions.push("o.payment_status = ?");
      values.push(paymentStatus);
    }
    if (search) {
      const like = `%${search.replace(/[%_\\]/g, "\\$&")}%`;
      conditions.push(`(o.order_number LIKE ? OR o.shipping_full_name LIKE ? OR o.shipping_email LIKE ?
                        OR u.username LIKE ? OR o.shipping_phone LIKE ?)`);
      values.push(like, like, like, like, like);
    }
    const where = conditions.join(" AND ");

    const [[{ total }]] = await this.db.query(
      `SELECT COUNT(*) AS total FROM orders o JOIN users u ON u.id = o.user_id WHERE ${where}`,
      values,
    );
    const [rows] = await this.db.query(
      `SELECT o.id, o.order_number, o.total_amount, o.status, o.payment_status, o.payment_method, o.created_at,
              o.shipping_full_name, o.shipping_email, u.id AS user_id, u.username,
              (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS total_items
         FROM orders o JOIN users u ON u.id = o.user_id
        WHERE ${where}
        ORDER BY o.created_at DESC, o.id DESC
        LIMIT ? OFFSET ?`,
      [...values, pageSize, (page - 1) * pageSize],
    );
    return {
      items: rows.map((o) => ({
        orderId: o.id,
        orderNumber: o.order_number,
        totalAmount: num(o.total_amount),
        currency: "NPR",
        status: o.status,
        paymentStatus: o.payment_status,
        paymentMethod: o.payment_method,
        totalItems: num(o.total_items),
        createdAt: o.created_at,
        customer: {
          userId: o.user_id,
          username: o.username,
          name: o.shipping_full_name,
          email: o.shipping_email,
        },
      })),
      total,
      page,
      pageSize,
    };
  }

  async adminGetById(orderId) {
    return this.#loadDetail(orderId);
  }

  async adminUpdateStatus({ orderId, status, note, adminName }) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query(
        "SELECT * FROM orders WHERE id = ? FOR UPDATE",
        [orderId],
      );
      if (!rows.length) {
        await conn.rollback();
        return null;
      }
      const order = rows[0];
      if (order.status === "cancelled") {
        throw new HttpError(
          409,
          "A cancelled order cannot be changed (its stock was already returned)",
        );
      }
      if (order.status !== status) {
        if (status === "cancelled") {
          await this.#cancelInTransaction(
            conn,
            order,
            `admin:${adminName}`,
            note || "Cancelled by administrator",
          );
        } else {
          const isCod = order.payment_method === "cod";
          if (
            ["processing", "shipped", "delivered"].includes(status) &&
            order.payment_status !== "paid" &&
            !isCod
          ) {
            throw new HttpError(
              409,
              "Payment has not been received for this order, so it cannot be processed or shipped",
            );
          }
          await conn.query("UPDATE orders SET status = ? WHERE id = ?", [
            status,
            orderId,
          ]);
          await conn.query(
            "INSERT INTO order_status_history (order_id, status, note, changed_by) VALUES (?, ?, ?, ?)",
            [orderId, status, note, `admin:${adminName}`],
          );
          if (
            isCod &&
            status === "delivered" &&
            order.payment_status !== "paid"
          ) {
            await conn.query(
              `UPDATE payments SET status = 'paid', gateway_status = 'collected', failure_reason = NULL, verified_at = NOW()
                WHERE order_id = ? AND method = 'cod' AND status = 'pending'`,
              [orderId],
            );
            await conn.query(
              "UPDATE orders SET payment_status = 'paid' WHERE id = ?",
              [orderId],
            );
            await conn.query(
              "INSERT INTO order_status_history (order_id, status, note, changed_by) VALUES (?, ?, ?, ?)",
              [
                orderId,
                "payment_paid",
                "Cash collected on delivery",
                `admin:${adminName}`,
              ],
            );
          }
        }
      }
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
    return this.#loadDetail(orderId);
  }
}
