import { categorySchema, subcategorySchema } from '../../schemas/category.schema.js'
import { idParam } from '../../schemas/common.schema.js'
import { parseOrReply } from '../../lib/http.js'

export class AdminCategoryController {
  constructor ({ categoryModel }) {
    this.categoryModel = categoryModel
  }

  list = async (req, res, next) => {
    try {
      return res.json(await this.categoryModel.listAdmin())
    } catch (error) {
      next(error)
    }
  }

  createCategory = async (req, res, next) => {
    try {
      const data = parseOrReply(categorySchema, req.body, res)
      if (!data) return
      const id = await this.categoryModel.createCategory(data)
      return res.status(201).json({ message: 'Category created', id })
    } catch (error) {
      next(error)
    }
  }

  updateCategory = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res)
      if (!id) return
      const data = parseOrReply(categorySchema, req.body, res)
      if (!data) return
      if (!(await this.categoryModel.updateCategory(id, data))) return res.status(404).json({ message: 'Category not found' })
      return res.json({ message: 'Category updated' })
    } catch (error) {
      next(error)
    }
  }

  deleteCategory = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res)
      if (!id) return
      if (!(await this.categoryModel.deleteCategory(id))) return res.status(404).json({ message: 'Category not found' })
      return res.json({ message: 'Category deleted' })
    } catch (error) {
      next(error)
    }
  }

  createSubcategory = async (req, res, next) => {
    try {
      const data = parseOrReply(subcategorySchema, req.body, res)
      if (!data) return
      const id = await this.categoryModel.createSubcategory(data)
      return res.status(201).json({ message: 'Subcategory created', id })
    } catch (error) {
      next(error)
    }
  }

  updateSubcategory = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res)
      if (!id) return
      const data = parseOrReply(subcategorySchema, req.body, res)
      if (!data) return
      if (!(await this.categoryModel.updateSubcategory(id, data))) return res.status(404).json({ message: 'Subcategory not found' })
      return res.json({ message: 'Subcategory updated' })
    } catch (error) {
      next(error)
    }
  }

  deleteSubcategory = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res)
      if (!id) return
      if (!(await this.categoryModel.deleteSubcategory(id))) return res.status(404).json({ message: 'Subcategory not found' })
      return res.json({ message: 'Subcategory deleted' })
    } catch (error) {
      next(error)
    }
  }
}
