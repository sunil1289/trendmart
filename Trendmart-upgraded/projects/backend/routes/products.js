import { Router } from "express";
import { ProductController } from "../controllers/products.js";

export const createProductsRouter = ({ productModel }) => {
  const productsRouter = Router();

  const productController = new ProductController({ productModel });

  productsRouter.get("/", productController.getAll);
  productsRouter.get("/filters", productController.getFilterOptions);
  productsRouter.get("/:id", productController.getById);
  productsRouter.get("/:id/stock", productController.getStock);
  return productsRouter;
};
