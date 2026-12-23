import { initiatePaymentSchema } from '../schemas/orders.schema.js'
import { idParam } from '../schemas/common.schema.js'
import { parseOrReply } from '../lib/http.js'

export class PaymentController {
  constructor ({ paymentService }) {
    this.paymentService = paymentService
  }

  methods = (req, res) => res.json(this.paymentService.availableMethods())

  initiate = async (req, res, next) => {
    try {
      const data = parseOrReply(initiatePaymentSchema, req.body, res)
      if (!data) return
      const payment = await this.paymentService.initiate({ userId: req.user.userId, ...data })
      return res.status(201).json({ payment })
    } catch (error) {
      next(error)
    }
  }

  verify = async (req, res, next) => {
    try {
      const orderId = parseOrReply(idParam, req.params.orderId, res)
      if (!orderId) return
      const result = await this.paymentService.verifyOrder({ orderId, userId: req.user.userId })
      return res.json(result)
    } catch (error) {
      next(error)
    }
  }

  // ---- Browser redirects coming back from the gateways (unauthenticated by nature).
  // They only trigger a server-side verification and then send the customer to the storefront.

  #redirect = (res, { orderId, outcome }) => {
    const base = this.paymentService.config.frontendUrl
    return res.redirect(302, orderId ? this.paymentService.frontendOrderUrl(orderId, outcome) : `${base}/profile`)
  }

  esewaSuccess = async (req, res, next) => {
    try {
      const data = typeof req.query.data === 'string' ? req.query.data : undefined
      return this.#redirect(res, await this.paymentService.handleEsewaSuccess({
        transactionUuid: req.params.transactionUuid, data
      }))
    } catch (error) {
      next(error)
    }
  }

  esewaFailure = async (req, res, next) => {
    try {
      return this.#redirect(res, await this.paymentService.handleEsewaFailure({
        transactionUuid: req.params.transactionUuid
      }))
    } catch (error) {
      next(error)
    }
  }

  khaltiReturn = async (req, res, next) => {
    try {
      const pidx = typeof req.query.pidx === 'string' ? req.query.pidx : undefined
      return this.#redirect(res, await this.paymentService.handleKhaltiReturn({ pidx }))
    } catch (error) {
      next(error)
    }
  }
}
