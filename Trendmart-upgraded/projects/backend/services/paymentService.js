import { randomBytes } from 'node:crypto'
import { HttpError } from '../lib/http.js'
import { toPaisa } from '../lib/money.js'
import { EsewaGateway } from './payments/esewa.js'
import { KhaltiGateway } from './payments/khalti.js'
import { PAYABLE_STATUSES } from '../models/database/orders.js'

/**
 * Orchestrates payment initiation and verification.
 * An order is marked "paid" ONLY when the gateway itself confirms the transaction
 * (eSewa status API / Khalti lookup API), never because a browser redirect says so.
 */
export class PaymentService {
  constructor ({ paymentModel, orderModel, config, fetchImpl = globalThis.fetch, gateways }) {
    this.paymentModel = paymentModel
    this.orderModel = orderModel
    this.config = config
    this.gateways = gateways ?? {
      esewa: new EsewaGateway({ config: config.esewa, fetchImpl }),
      khalti: new KhaltiGateway({ config: config.khalti, fetchImpl })
    }
  }

  availableMethods () {
    return {
      esewa: this.gateways.esewa.isConfigured(),
      khalti: this.gateways.khalti.isConfigured(),
      currency: 'NPR',
      sandbox: { esewa: !this.config.esewa.live, khalti: !this.config.khalti.live }
    }
  }

  frontendOrderUrl (orderId, outcome) {
    return `${this.config.frontendUrl}/orders/${orderId}?payment=${outcome}`
  }

  // ---------------------------------------------------------------- initiation

  async initiate ({ userId, orderId, method }) {
    const order = await this.paymentModel.getOrderForUser(orderId, userId)
    if (!order) throw new HttpError(404, 'Order not found')

    // The customer may already have paid while the redirect was lost: reconcile first.
    await this.#reconcileQuietly(order)
    const fresh = await this.paymentModel.getOrderForUser(orderId, userId)
    if (fresh.payment_status === 'paid') throw new HttpError(409, 'This order has already been paid')
    if (fresh.status !== 'pending' || !PAYABLE_STATUSES.includes(fresh.payment_status)) {
      throw new HttpError(409, 'This order can no longer be paid (it was cancelled or is already being processed)')
    }

    const gateway = this.gateways[method]
    if (!gateway?.isConfigured()) {
      throw new HttpError(503, `${gateway?.label ?? method} payments are not configured on this server`)
    }

    const amountPaisa = toPaisa(fresh.total_amount)
    // letters, digits and hyphens only (eSewa requirement)
    const transactionUuid = `${fresh.order_number}-${randomBytes(3).toString('hex')}`
    const paymentId = await this.paymentModel.createAttempt({
      orderId: fresh.id, method, amount: fresh.total_amount, transactionUuid
    })

    if (method === 'esewa') {
      const form = gateway.buildPaymentForm({
        transactionUuid,
        amountPaisa,
        successUrl: `${this.config.apiPublicUrl}/payments/esewa/success/${transactionUuid}`,
        failureUrl: `${this.config.apiPublicUrl}/payments/esewa/failure/${transactionUuid}`
      })
      return { method, paymentId, orderId: fresh.id, formUrl: form.url, fields: form.fields }
    }

    try {
      const started = await gateway.initiate({
        amountPaisa,
        purchaseOrderId: transactionUuid,
        purchaseOrderName: `TRENDMART order ${fresh.order_number}`,
        returnUrl: `${this.config.apiPublicUrl}/payments/khalti/return`,
        websiteUrl: this.config.frontendUrl,
        customer: { name: fresh.shipping_full_name, email: fresh.shipping_email, phone: fresh.shipping_phone }
      })
      await this.paymentModel.setGatewayReference(paymentId, started.pidx, started.raw)
      return { method, paymentId, orderId: fresh.id, paymentUrl: started.paymentUrl }
    } catch (error) {
      await this.paymentModel.applyResult(paymentId, {
        status: 'failed', reason: `Could not start Khalti payment: ${error.message}`.slice(0, 250)
      })
      throw error
    }
  }

  // ---------------------------------------------------------------- callbacks

  async handleEsewaSuccess ({ transactionUuid, data }) {
    const payment = await this.paymentModel.findByTransactionUuid(transactionUuid)
    if (!payment || payment.method !== 'esewa') return { orderId: null, outcome: 'failed' }

    const gateway = this.gateways.esewa
    if (data) {
      try {
        const decoded = gateway.decodeCallback(data)
        if (!gateway.verifyCallbackSignature(decoded) || decoded.transaction_uuid !== payment.transaction_uuid) {
          console.warn('[payments] eSewa callback signature/transaction mismatch for', transactionUuid)
        }
      } catch {
        console.warn('[payments] unreadable eSewa callback data for', transactionUuid)
      }
    }
    // Whatever the redirect says, the status API is the source of truth.
    return this.#verifyAndApply(payment, { onNotFound: 'failed' })
  }

  async handleEsewaFailure ({ transactionUuid }) {
    const payment = await this.paymentModel.findByTransactionUuid(transactionUuid)
    if (!payment || payment.method !== 'esewa') return { orderId: null, outcome: 'failed' }
    return this.#verifyAndApply(payment, { onNotFound: 'cancelled' })
  }

  async handleKhaltiReturn ({ pidx }) {
    if (!pidx) return { orderId: null, outcome: 'failed' }
    const payment = await this.paymentModel.findByPidx(String(pidx))
    if (!payment) return { orderId: null, outcome: 'failed' }
    return this.#verifyAndApply(payment, { onNotFound: 'pending' })
  }

  // ---------------------------------------------------------------- verification

  /** Re-checks every unsettled attempt of an order with the gateway (used by "Check payment status"). */
  async verifyOrder ({ orderId, userId = null }) {
    const order = userId
      ? await this.paymentModel.getOrderForUser(orderId, userId)
      : await this.paymentModel.getOrder(orderId)
    if (!order) throw new HttpError(404, 'Order not found')

    const attempts = await this.paymentModel.listUnsettledForOrder(order.id)
    const results = []
    for (const payment of attempts) {
      results.push(await this.#verifyAndApply(payment, { onNotFound: 'pending' }))
    }
    return { orderId: order.id, checked: attempts.length, results }
  }

  async #reconcileQuietly (order) {
    try {
      const attempts = await this.paymentModel.listUnsettledForOrder(order.id)
      for (const payment of attempts) await this.#verifyAndApply(payment, { onNotFound: 'pending' })
    } catch (error) {
      console.warn('[payments] reconcile skipped:', error.message)
    }
  }

  /** Calls the right gateway, stores the result and returns the outcome for the redirect. */
  async #verifyAndApply (payment, { onNotFound }) {
    if (payment.status === 'paid') return { orderId: payment.order_id, outcome: 'success' }

    const amountPaisa = toPaisa(payment.amount)
    let result
    try {
      if (payment.method === 'esewa') {
        result = await this.gateways.esewa.checkStatus({ transactionUuid: payment.transaction_uuid, amountPaisa })
        if (result.status === 'not_found') {
          result = onNotFound === 'pending'
            ? { ...result, status: 'pending' }
            : { ...result, status: onNotFound, reason: onNotFound === 'cancelled'
                ? 'The customer returned from eSewa without completing the payment'
                : 'eSewa has no record of this transaction' }
        }
      } else if (!payment.gateway_reference) {
        result = { status: 'failed', reason: 'The Khalti payment was never started' }
      } else {
        result = await this.gateways.khalti.lookup({ pidx: payment.gateway_reference, amountPaisa })
      }
    } catch (error) {
      // Gateway unreachable: keep the payment pending so it can be re-verified later.
      console.warn('[payments] verification error:', error.message)
      return { orderId: payment.order_id, outcome: 'pending', error: error.message }
    }

    await this.paymentModel.applyResult(payment.id, result)
    const outcome = { paid: 'success', failed: 'failed', cancelled: 'cancelled', pending: 'pending' }[result.status] ?? 'pending'
    return { orderId: payment.order_id, outcome }
  }

  // ---------------------------------------------------------------- housekeeping

  /**
   * Cancels orders that were never paid and gives the stock back.
   * Pending gateway attempts are re-verified first so a late payment is never lost.
   */
  async expireUnpaidOrders () {
    const minutes = this.config.paymentExpiryMinutes
    const ids = await this.orderModel.findExpirableOrderIds(minutes)
    let cancelled = 0
    for (const id of ids) {
      try {
        const verification = await this.verifyOrder({ orderId: id })
        // If a gateway could not be reached we cannot be sure the customer did not pay: try again next run.
        if (verification.results.some((r) => r.error)) continue
        const done = await this.orderModel.cancelIfUnpaid(
          id, `Automatically cancelled: payment was not completed within ${minutes} minutes`
        )
        if (done) cancelled += 1
      } catch (error) {
        console.warn(`[payments] could not expire order ${id}:`, error.message)
      }
    }
    return cancelled
  }
}
