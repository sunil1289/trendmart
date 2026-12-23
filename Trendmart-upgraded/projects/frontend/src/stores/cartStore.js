import { create } from 'zustand'
import { privateApi } from '../services/apiConfig'
import { apiErrorMessage } from '../utils/utils'

const emptySummary = { currency: 'NPR', itemCount: 0, subtotal: 0, shippingFee: 0, total: 0 }

// Every mutation re-throws after storing the message, so callers can show the real reason (e.g. "Only 2 left").
const run = (set, action, fallback) => async (...args) => {
  set({ isLoading: true, error: null })
  try {
    const response = await action(...args)
    set({
      items: response.data.cart,
      summary: response.data.summary || emptySummary,
      isLoading: false
    })
    return response.data
  } catch (error) {
    const message = apiErrorMessage(error, fallback)
    set({ error: message, isLoading: false })
    throw new Error(message)
  }
}

const useCartStore = create((set, get) => ({
  items: [],
  summary: emptySummary,
  isLoading: false,
  error: null,

  fetchCart: run(set, () => privateApi.get('/carts'), 'Error fetching cart'),

  addToCart: run(set, (product) => privateApi.post('/carts', product), 'Error adding to cart'),

  updateCartItem: run(set, (info) => privateApi.put(`/carts/${info.key.productId}`, info), 'Error updating cart'),

  removeFromCart: run(set, (info) => privateApi.delete(`/carts/${info.key.productId}`, { data: info }), 'Error removing from cart'),

  clearCart: run(set, () => privateApi.delete('/carts'), 'Error cleaning cart'),

  /** Forget the local copy (on logout) without calling the API. */
  reset: () => set({ items: [], summary: emptySummary, error: null }),

  // Totals come from the server (single source of truth), so prices can never be tampered with in the browser.
  getCartTotal: () => get().summary.total,
  getCartSubtotal: () => get().summary.subtotal,
  getShippingFee: () => get().summary.shippingFee,
  getCartItemsCount: () => get().items.reduce((count, item) => count + item.quantity, 0)
}))

export default useCartStore
