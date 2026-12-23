import { Router } from 'express'
import { CategoryController } from '../controllers/categories.js'

export const createCategoriesRouter = ({ categoryModel }) => {
  const router = Router()
  const controller = new CategoryController({ categoryModel })
  router.get('/', controller.getAll)
  return router
}
