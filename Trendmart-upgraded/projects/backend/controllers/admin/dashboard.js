export class AdminDashboardController {
  constructor ({ adminModel }) {
    this.adminModel = adminModel
  }

  get = async (req, res, next) => {
    try {
      return res.json(await this.adminModel.dashboard())
    } catch (error) {
      next(error)
    }
  }
}
