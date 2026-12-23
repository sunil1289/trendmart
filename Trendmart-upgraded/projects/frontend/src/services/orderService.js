import { privateApi } from "./apiConfig";

export const orderService = {
  async fetchOrders() {
    const response = await privateApi.get("/orders");
    return response.data;
  },

  async fetchOrderById(orderId) {
    const response = await privateApi.get(`/orders/${orderId}`);
    return response.data;
  },

  async createOrder({ shipping, notes, paymentMethod }) {
    const response = await privateApi.post("/orders", {
      shipping,
      notes,
      paymentMethod,
    });
    return response.data;
  },

  async cancelOrder(orderId) {
    const response = await privateApi.post(`/orders/${orderId}/cancel`);
    return response.data;
  },
};
