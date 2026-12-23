import { HttpError } from '../../lib/http.js'

/**
 * Khalti ePayment v2 (https://docs.khalti.com/khalti-epayment)
 *  1. Server calls /epayment/initiate/ (amount in PAISA) -> pidx + payment_url.
 *  2. Customer pays on Khalti and is redirected to our return_url.
 *  3. We call /epayment/lookup/ with the pidx. Only status "Completed" means success.
 */
export class KhaltiGateway {
  constructor ({ config, fetchImpl = globalThis.fetch }) {
    this.config = config
    this.fetch = fetchImpl
    this.label = 'Khalti'
  }

  isConfigured () {
    return Boolean(this.config.secretKey)
  }

  async #post (path, body) {
    let response
    try {
      response = await this.fetch(`${this.config.baseUrl}/api/v2${path}`, {
        method: 'POST',
        headers: {
          Authorization: `key ${this.config.secretKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000)
      })
    } catch (error) {
      throw new HttpError(502, `Could not reach Khalti: ${error.message}`)
    }
    let data = null
    try { data = await response.json() } catch { /* handled below */ }
    return { ok: response.ok, status: response.status, data }
  }

  async initiate ({ amountPaisa, purchaseOrderId, purchaseOrderName, returnUrl, websiteUrl, customer }) {
    if (amountPaisa < 1000) throw new HttpError(400, 'Khalti requires a minimum payment of Rs. 10')
    const { ok, status, data } = await this.#post('/epayment/initiate/', {
      return_url: returnUrl,
      website_url: websiteUrl,
      amount: amountPaisa,
      purchase_order_id: purchaseOrderId,
      purchase_order_name: purchaseOrderName,
      customer_info: customer
    })
    if (!ok || !data?.pidx || !data?.payment_url) {
      const detail = data?.detail || (data && JSON.stringify(data).slice(0, 200)) || `HTTP ${status}`
      throw new HttpError(502, `Khalti could not start the payment: ${detail}`)
    }
    return { pidx: data.pidx, paymentUrl: data.payment_url, raw: data }
  }

  /** Normalised lookup. status: 'paid' | 'cancelled' | 'pending' | 'failed' */
  async lookup ({ pidx, amountPaisa }) {
    const { ok, status, data } = await this.#post('/epayment/lookup/', { pidx })
    if (!ok || !data || typeof data !== 'object') {
      throw new HttpError(502, `Khalti lookup failed (HTTP ${status})`)
    }

    const gatewayStatus = String(data.status ?? '')
    const base = { gatewayStatus, gatewayTransactionId: data.transaction_id ?? null, raw: data }

    switch (gatewayStatus) {
      case 'Completed':
        if (Number(data.total_amount) !== amountPaisa) {
          return { ...base, status: 'failed', reason: 'Khalti reported a different amount than expected' }
        }
        return { ...base, status: 'paid' }
      case 'User canceled':
        return { ...base, status: 'cancelled', reason: 'Payment was cancelled by the customer' }
      case 'Expired':
        return { ...base, status: 'failed', reason: 'The Khalti payment link expired' }
      case 'Refunded':
      case 'Partially Refunded':
        return { ...base, status: 'failed', reason: 'Payment was refunded in Khalti' }
      default: // Pending, Initiated
        return { ...base, status: 'pending' }
    }
  }
}
