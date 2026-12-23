export class CategoryController {
  constructor ({ categoryModel }) {
    this.categoryModel = categoryModel
  }

  getAll = async (req, res, next) => {
    try {
      return res.json(await this.categoryModel.listPublic())
    } catch (error) {
      next(error)
    }
  }
}
