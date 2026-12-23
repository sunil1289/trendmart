import { Router } from 'express'
import { PaymentController } from '../controllers/payments.js'
import { authMiddleware, requireActiveUser } from '../middlewares/tokenValidation.js'

export const createPaymentsRouter = ({ paymentService, userModel }) => {
  const router = Router()
  const controller = new PaymentController({ paymentService })
  const customer = [authMiddleware, requireActiveUser(userModel)]

  router.get('/methods', controller.methods)
  router.post('/initiate', ...customer, controller.initiate)
  router.post('/verify/:orderId', ...customer, controller.verify)

  // Gateway redirects (public). Payment state only changes after server-side verification.
  router.get('/esewa/success/:transactionUuid', controller.esewaSuccess)
  router.get('/esewa/failure/:transactionUuid', controller.esewaFailure)
  router.get('/khalti/return', controller.khaltiReturn)

  return router
}
