import {
  createProductSchema, updateProductSchema, adminProductQuerySchema, stockUpdateSchema, activeUpdateSchema
} from '../../schemas/product.schema.js'
import { idParam } from '../../schemas/common.schema.js'
import { parseOrReply, HttpError } from '../../lib/http.js'

export class AdminProductController {
  constructor ({ productModel }) {
    this.productModel = productModel
  }

  list = async (req, res, next) => {
    try {
      const query = parseOrReply(adminProductQuerySchema, req.query, res)
      if (!query) return
      return res.json(await this.productModel.adminList(query))
    } catch (error) {
      next(error)
    }
  }

  get = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res)
      if (!id) return
      const product = await this.productModel.getById({ id, includeInactive: true })
      if (!product) return res.status(404).json({ message: 'Product not found' })
      return res.json(product)
    } catch (error) {
      next(error)
    }
  }

  create = async (req, res, next) => {
    try {
      const data = parseOrReply(createProductSchema, req.body, res)
      if (!data) return
      const product = await this.productModel.create(data)
      return res.status(201).json({ message: 'Product created', product })
    } catch (error) {
      next(error)
    }
  }

  update = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res)
      if (!id) return
      const data = parseOrReply(updateProductSchema, req.body, res)
      if (!data) return
      const product = await this.productModel.update(id, data)
      if (!product) return res.status(404).json({ message: 'Product not found' })
      return res.json({ message: 'Product updated', product })
    } catch (error) {
      next(error)
    }
  }

  setActive = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res)
      if (!id) return
      const data = parseOrReply(activeUpdateSchema, req.body, res)
      if (!data) return
      const product = await this.productModel.setActive(id, data.isActive)
      if (!product) return res.status(404).json({ message: 'Product not found' })
      return res.json({ message: data.isActive ? 'Product is now available' : 'Product hidden from the store', product })
    } catch (error) {
      next(error)
    }
  }

  updateStock = async (req, res, next) => {
    try {
      const inventoryId = parseOrReply(idParam, req.params.inventoryId, res)
      if (!inventoryId) return
      const data = parseOrReply(stockUpdateSchema, req.body, res)
      if (!data) return
      const product = await this.productModel.updateInventoryStock(inventoryId, data.stock)
      if (!product) return res.status(404).json({ message: 'Inventory entry not found' })
      return res.json({ message: 'Stock updated', product })
    } catch (error) {
      next(error)
    }
  }

  remove = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res)
      if (!id) return
      const deleted = await this.productModel.delete(id)
      if (!deleted) return res.status(404).json({ message: 'Product not found' })
      return res.json({ message: 'Product deleted' })
    } catch (error) {
      next(error)
    }
  }

  uploadImages = (req, res, next) => {
    try {
      const files = req.files ?? []
      if (!files.length) throw new HttpError(400, 'No image files were received (field name: images)')
      return res.status(201).json({ urls: files.map((f) => `/uploads/products/${f.filename}`) })
    } catch (error) {
      next(error)
    }
  }
}
