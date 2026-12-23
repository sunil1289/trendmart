import { createHmac, timingSafeEqual } from 'node:crypto'
import { HttpError } from '../../lib/http.js'
import { gatewayAmount, toPaisa } from '../../lib/money.js'

export const signEsewa = (secretKey, message) =>
  createHmac('sha256', secretKey).update(message).digest('base64')

/** "total_amount=100,transaction_uuid=abc,product_code=EPAYTEST" */
export const buildSignedMessage = (fields, signedFieldNames) =>
  signedFieldNames.split(',').map((name) => `${name}=${fields[name]}`).join(',')

const parseAmountToPaisa = (value) => toPaisa(String(value).replace(/,/g, ''))

/**
 * eSewa ePay v2 (https://developer.esewa.com.np/pages/Epay-V2)
 *  1. The browser POSTs a signed form to eSewa.
 *  2. eSewa redirects back with ?data=<base64 JSON>.
 *  3. We NEVER trust that redirect alone: the final answer comes from the status-check API.
 */
export class EsewaGateway {
  constructor ({ config, fetchImpl = globalThis.fetch }) {
    this.config = config
    this.fetch = fetchImpl
    this.label = 'eSewa'
  }

  isConfigured () {
    return Boolean(this.config.productCode && this.config.secretKey)
  }

  buildPaymentForm ({ transactionUuid, amountPaisa, successUrl, failureUrl }) {
    const totalAmount = gatewayAmount(amountPaisa)
    const signedFieldNames = 'total_amount,transaction_uuid,product_code'
    const fields = {
      amount: totalAmount,
      tax_amount: '0',
      product_service_charge: '0',
      product_delivery_charge: '0',
      total_amount: totalAmount,
      transaction_uuid: transactionUuid,
      product_code: this.config.productCode,
      success_url: successUrl,
      failure_url: failureUrl,
      signed_field_names: signedFieldNames
    }
    fields.signature = signEsewa(this.config.secretKey, buildSignedMessage(fields, signedFieldNames))
    return { url: this.config.formUrl, fields }
  }

  decodeCallback (data) {
    const json = Buffer.from(String(data), 'base64').toString('utf8')
    const payload = JSON.parse(json)
    if (!payload || typeof payload !== 'object') throw new Error('Malformed eSewa callback')
    return payload
  }

  verifyCallbackSignature (payload) {
    if (!payload?.signed_field_names || !payload?.signature) return false
    const expected = signEsewa(this.config.secretKey, buildSignedMessage(payload, payload.signed_field_names))
    const a = Buffer.from(expected)
    const b = Buffer.from(String(payload.signature))
    return a.length === b.length && timingSafeEqual(a, b)
  }

  /**
   * Server-to-server verification. Returns a normalised result:
   * status: 'paid' | 'cancelled' | 'pending' | 'failed' | 'not_found'
   */
  async checkStatus ({ transactionUuid, amountPaisa }) {
    const params = new URLSearchParams({
      product_code: this.config.productCode,
      total_amount: gatewayAmount(amountPaisa),
      transaction_uuid: transactionUuid
    })
    let response
    try {
      response = await this.fetch(`${this.config.statusUrl}?${params}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(15000)
      })
    } catch (error) {
      throw new HttpError(502, `Could not reach eSewa to verify the payment: ${error.message}`)
    }

    let body = null
    try { body = await response.json() } catch { /* handled below */ }
    if (!body || typeof body !== 'object') {
      throw new HttpError(502, `eSewa returned an unreadable response (HTTP ${response.status})`)
    }

    const gatewayStatus = String(body.status ?? '').toUpperCase()
    const base = { gatewayStatus, gatewayTransactionId: body.ref_id ?? null, raw: body }

    if (gatewayStatus === 'COMPLETE') {
      const sameAmount = parseAmountToPaisa(body.total_amount) === amountPaisa
      const sameTxn = body.transaction_uuid === undefined || body.transaction_uuid === transactionUuid
      if (!sameAmount || !sameTxn) {
        return { ...base, status: 'failed', reason: 'eSewa reported a different amount or transaction than expected' }
      }
      return { ...base, status: 'paid' }
    }
    if (gatewayStatus === 'CANCELED') return { ...base, status: 'cancelled', reason: 'Payment was cancelled in eSewa' }
    if (gatewayStatus === 'PENDING' || gatewayStatus === 'AMBIGUOUS') return { ...base, status: 'pending' }
    if (gatewayStatus === 'NOT_FOUND') return { ...base, status: 'not_found' }
    if (gatewayStatus === 'FULL_REFUND' || gatewayStatus === 'PARTIAL_REFUND') {
      return { ...base, status: 'failed', reason: 'Payment was refunded in eSewa' }
    }
    return { ...base, status: 'pending' }
  }
}
