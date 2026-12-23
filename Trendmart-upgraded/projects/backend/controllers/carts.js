import {
  validateAddToCart, validateRemoveFromCart, validateUpdateCartItem,
  validateGetCart, validateCleanCart
} from '../schemas/cart.schema.js'

export class CartController {
  constructor ({ cartModel }) {
    this.cartModel = cartModel
  }

  #respond = (res, status, message, cart) => {
    const body = { cart, summary: this.cartModel.summarize(cart) }
    if (message) body.message = message
    return res.status(status).json(body)
  }

  getCart = async (req, res, next) => {
    try {
      const result = await validateGetCart(req.user)
      if (!result.success) {
        return res.status(422).json({ errors: JSON.parse(result.error.message) })
      }
      const cart = await this.cartModel.getCart(req.user)
      if (!cart) return res.status(404).json({ message: 'User cart not found' })
      return this.#respond(res, 200, null, cart)
    } catch (error) {
      next(error)
    }
  }

  addToCart = async (req, res, next) => {
    try {
      const userId = req.user.userId
      const result = await validateAddToCart(req.body)
      if (!result.success) {
        return res.status(422).json({ errors: JSON.parse(result.error.message) })
      }
      const cart = await this.cartModel.addToCart({ userId, ...result.data })
      if (!cart) return res.status(404).json({ message: 'Product, size or color not available in store' })
      return this.#respond(res, 201, 'Product added to cart', cart)
    } catch (error) {
      next(error)
    }
  }

  removeFromCart = async (req, res, next) => {
    try {
      const userId = req.user.userId
      const result = await validateRemoveFromCart(req.body?.key)
      if (!result.success) {
        return res.status(422).json({ errors: JSON.parse(result.error.message) })
      }
      const cart = await this.cartModel.removeFromCart({ userId, ...result.data })
      if (!cart) return res.status(404).json({ message: 'User cart or product not found' })
      return this.#respond(res, 200, 'Product removed from cart', cart)
    } catch (error) {
      next(error)
    }
  }

  updateCartItem = async (req, res, next) => {
    try {
      const userId = req.user.userId
      const result = await validateUpdateCartItem(req.body)
      if (!result.success) {
        return res.status(422).json({ errors: result.error.issues })
      }
      const { key, updates } = result.data // validated data only (no mass-assignment)
      const cart = await this.cartModel.updateCartItem({ userId, ...key, updates })
      if (!cart) return res.status(404).json({ message: 'User cart or product not found' })
      return this.#respond(res, 200, 'Cart item updated', cart)
    } catch (error) {
      next(error)
    }
  }

  cleanCart = async (req, res, next) => {
    try {
      const userId = req.user.userId
      const result = await validateCleanCart({ userId })
      if (!result.success) {
        return res.status(422).json({ errors: JSON.parse(result.error.message) })
      }
      const cart = await this.cartModel.cleanCart({ userId })
      if (!cart) return res.status(404).json({ message: 'User cart not found' })
      return this.#respond(res, 200, 'Cart has been cleaned', cart)
    } catch (error) {
      next(error)
    }
  }
}
