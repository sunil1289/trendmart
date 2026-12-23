import { Router } from 'express'
import { adminAuthMiddleware } from '../middlewares/tokenValidation.js'
import { rateLimit } from '../middlewares/rateLimit.js'
import { uploadProductImages } from '../middlewares/upload.js'
import { AdminAuthController } from '../controllers/admin/auth.js'
import { AdminDashboardController } from '../controllers/admin/dashboard.js'
import { AdminProductController } from '../controllers/admin/products.js'
import { AdminCategoryController } from '../controllers/admin/categories.js'
import { AdminUserController } from '../controllers/admin/users.js'
import { AdminOrderController } from '../controllers/admin/orders.js'

/**
 * Everything below /admin requires an administrator JWT, except POST /admin/auth/login.
 * There is intentionally NO admin registration route: admin accounts only exist in the database.
 */
export const createAdminRouter = ({ adminModel, productModel, categoryModel, orderModel, paymentModel, paymentService }) => {
  const router = Router()
  const auth = new AdminAuthController({ adminModel })
  const dashboard = new AdminDashboardController({ adminModel })
  const products = new AdminProductController({ productModel })
  const categories = new AdminCategoryController({ categoryModel })
  const users = new AdminUserController({ adminModel })
  const orders = new AdminOrderController({ orderModel, paymentModel, paymentService })

  router.post('/auth/login', rateLimit({ max: 10, message: 'Too many login attempts, try again in 15 minutes' }), auth.login)

  router.use(adminAuthMiddleware)

  router.get('/auth/me', auth.me)
  router.put('/auth/password', auth.changePassword)
  router.get('/dashboard', dashboard.get)

  router.get('/products', products.list)
  router.post('/products', products.create)
  router.get('/products/:id', products.get)
  router.put('/products/:id', products.update)
  router.patch('/products/:id/active', products.setActive)
  router.patch('/inventory/:inventoryId', products.updateStock)
  router.delete('/products/:id', products.remove)
  router.post('/uploads', ...uploadProductImages, products.uploadImages)

  router.get('/categories', categories.list)
  router.post('/categories', categories.createCategory)
  router.put('/categories/:id', categories.updateCategory)
  router.delete('/categories/:id', categories.deleteCategory)
  router.post('/subcategories', categories.createSubcategory)
  router.put('/subcategories/:id', categories.updateSubcategory)
  router.delete('/subcategories/:id', categories.deleteSubcategory)

  router.get('/users', users.list)
  router.get('/users/:id', users.get)
  router.put('/users/:id', users.update)

  router.get('/orders', orders.list)
  router.get('/orders/:id', orders.get)
  router.patch('/orders/:id/status', orders.updateStatus)
  router.post('/orders/:id/verify-payment', orders.verifyPayment)
  router.get('/payments', orders.listPayments)

  return router
}
