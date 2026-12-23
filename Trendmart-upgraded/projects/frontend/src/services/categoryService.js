import { publicApi } from './apiConfig'

export const categoryService = {
  async fetchCategories() {
    const response = await publicApi.get('/categories')
    return response.data
  }
}
