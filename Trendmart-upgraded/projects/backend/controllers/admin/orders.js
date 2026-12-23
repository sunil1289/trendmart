import { adminOrderQuerySchema, updateOrderStatusSchema, adminPaymentQuerySchema } from '../../schemas/orders.schema.js'
import { idParam } from '../../schemas/common.schema.js'
import { parseOrReply } from '../../lib/http.js'

export class AdminOrderController {
  constructor ({ orderModel, paymentModel, paymentService }) {
    this.orderModel = orderModel
    this.paymentModel = paymentModel
    this.paymentService = paymentService
  }

  list = async (req, res, next) => {
    try {
      const query = parseOrReply(adminOrderQuerySchema, req.query, res)
      if (!query) return
      return res.json(await this.orderModel.adminList(query))
    } catch (error) {
      next(error)
    }
  }

  get = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res)
      if (!id) return
      const order = await this.orderModel.adminGetById(id)
      if (!order) return res.status(404).json({ message: 'Order not found' })
      return res.json({ order })
    } catch (error) {
      next(error)
    }
  }

  updateStatus = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res)
      if (!id) return
      const data = parseOrReply(updateOrderStatusSchema, req.body, res)
      if (!data) return
      const order = await this.orderModel.adminUpdateStatus({
        orderId: id, status: data.status, note: data.note, adminName: req.admin.username
      })
      if (!order) return res.status(404).json({ message: 'Order not found' })
      return res.json({ message: `Order status set to ${data.status}`, order })
    } catch (error) {
      next(error)
    }
  }

  /** Re-checks unsettled payment attempts directly with eSewa / Khalti. */
  verifyPayment = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res)
      if (!id) return
      const verification = await this.paymentService.verifyOrder({ orderId: id })
      const order = await this.orderModel.adminGetById(id)
      return res.json({ verification, order })
    } catch (error) {
      next(error)
    }
  }

  listPayments = async (req, res, next) => {
    try {
      const query = parseOrReply(adminPaymentQuerySchema, req.query, res)
      if (!query) return
      return res.json(await this.paymentModel.adminList(query))
    } catch (error) {
      next(error)
    }
  }
}
