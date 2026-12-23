import {
  publicProductQuerySchema,
  productFilterOptionsQuerySchema,
} from "../schemas/product.schema.js";
import { idParam } from "../schemas/common.schema.js";
import { parseOrReply } from "../lib/http.js";

export class ProductController {
  constructor({ productModel }) {
    this.productModel = productModel;
  }

  getAll = async (req, res, next) => {
    try {
      const query = parseOrReply(publicProductQuerySchema, req.query, res);
      if (!query) return;
      const products = await this.productModel.getAll({
        gender: query.gender,
        subcategory: query.subcategory,
        subcategoryId: query.subcategoryId,
        category: query.category,
        brands: query.brands,
        materials: query.materials,
        search: query.search,
        isNew: query.new === undefined ? undefined : query.new === "true",
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        sizes: query.sizes,
        colors: query.colors,
        inStock: query.inStock === "true",
        sort: query.sort,
        limit: query.limit,
        page: query.page,
      });
      return res.json(products);
    } catch (error) {
      next(error);
    }
  };

  getFilterOptions = async (req, res, next) => {
    try {
      const query = parseOrReply(
        productFilterOptionsQuerySchema,
        req.query,
        res,
      );
      if (!query) return;
      const options = await this.productModel.getFilterOptions(query);
      return res.json(options);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res);
      if (!id) return;
      const product = await this.productModel.getById({ id });
      if (!product)
        return res.status(404).json({ message: "Product not found" });
      return res.json(product);
    } catch (error) {
      next(error);
    }
  };

  getStock = async (req, res, next) => {
    try {
      const id = parseOrReply(idParam, req.params.id, res);
      if (!id) return;
      const stock = await this.productModel.getStock({ id });
      if (!stock) return res.status(404).json({ message: "Product not found" });
      return res.json(stock);
    } catch (error) {
      next(error);
    }
  };
}