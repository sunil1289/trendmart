import { Router } from 'express'
import { authMiddleware, requireActiveUser } from '../middlewares/tokenValidation.js'
import { OrderController } from '../controllers/orders.js'

export const createOrdersRouter = ({ orderModel, userModel }) => {
  const ordersRouter = Router()
  const orderController = new OrderController({ orderModel })

  ordersRouter.use(authMiddleware, requireActiveUser(userModel))

  ordersRouter.get('/', orderController.getOrders)
  ordersRouter.get('/:id', orderController.getOrderById)
  ordersRouter.post('/', orderController.createOrder)
  ordersRouter.post('/:id/cancel', orderController.cancelOrder)

  return ordersRouter
}
