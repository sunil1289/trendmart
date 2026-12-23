import { Router } from 'express'
import { CartController } from '../controllers/carts.js'
import { authMiddleware, requireActiveUser } from '../middlewares/tokenValidation.js'

export const createCartsRouter = ({ cartModel, userModel }) => {
  const cartsRouter = Router()
  const cartController = new CartController({ cartModel })

  cartsRouter.use(authMiddleware, requireActiveUser(userModel))

  cartsRouter.get('/', cartController.getCart)
  cartsRouter.post('/', cartController.addToCart)
  cartsRouter.delete('/:productId', cartController.removeFromCart)
  cartsRouter.delete('/', cartController.cleanCart)
  cartsRouter.put('/:productId', cartController.updateCartItem)

  return cartsRouter
}
