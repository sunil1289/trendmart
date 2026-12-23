import {
  validateGetOrder,
  validateGetOrderById,
  createOrderSchema,
} from "../schemas/orders.schema.js";
import { parseOrReply } from "../lib/http.js";

export class OrderController {
  constructor({ orderModel }) {
    this.orderModel = orderModel;
  }

  createOrder = async (req, res, next) => {
    try {
      const data = parseOrReply(createOrderSchema, req.body, res);
      if (!data) return;
      const order = await this.orderModel.createOrder({
        userId: req.user.userId,
        shipping: data.shipping,
        notes: data.notes,
        paymentMethod: data.paymentMethod,
      });
      return res
        .status(201)
        .json({ message: "Order created successfully", order });
    } catch (error) {
      next(error);
    }
  };
  getOrders = async (req, res, next) => {
    try {
      const result = await validateGetOrder(req.user);
      if (!result.success) {
        return res
          .status(422)
          .json({ errors: JSON.parse(result.error.message) });
      }
      const orders = await this.orderModel.getOrders({
        userId: req.user.userId,
      });
      return res.json({ orders });
    } catch (error) {
      next(error);
    }
  };

  getOrderById = async (req, res, next) => {
    try {
      const result = await validateGetOrderById({
        orderId: req.params.id,
        userId: req.user.userId,
      });
      if (!result.success) {
        return res
          .status(422)
          .json({ errors: JSON.parse(result.error.message) });
      }
      // Scoped by user id in the query: customers can only ever read their own orders
      const order = await this.orderModel.getOrderById(result.data);
      if (!order) return res.status(404).json({ message: "Order not found" });
      return res.json({ order });
    } catch (error) {
      next(error);
    }
  };

  cancelOrder = async (req, res, next) => {
    try {
      const result = await validateGetOrderById({
        orderId: req.params.id,
        userId: req.user.userId,
      });
      if (!result.success) {
        return res
          .status(422)
          .json({ errors: JSON.parse(result.error.message) });
      }
      const order = await this.orderModel.cancelOrder(result.data);
      if (!order) return res.status(404).json({ message: "Order not found" });
      return res.json({ message: "Order cancelled", order });
    } catch (error) {
      next(error);
    }
  };
}
