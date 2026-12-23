import { adminApi, ADMIN_TOKEN_KEY } from './apiConfig'

const get = async (url, params) => (await adminApi.get(url, { params })).data

export const adminService = {
  async login({ username, password }) {
    const { data } = await adminApi.post('/admin/auth/login', { username, password })
    localStorage.setItem(ADMIN_TOKEN_KEY, data.token)
    return data
  },
  logout() {
    localStorage.removeItem(ADMIN_TOKEN_KEY)
  },
  hasToken: () => Boolean(localStorage.getItem(ADMIN_TOKEN_KEY)),
  me: () => get('/admin/auth/me'),
  changePassword: async (body) => (await adminApi.put('/admin/auth/password', body)).data,

  dashboard: () => get('/admin/dashboard'),

  listProducts: (params) => get('/admin/products', params),
  getProduct: (id) => get(`/admin/products/${id}`),
  createProduct: async (body) => (await adminApi.post('/admin/products', body)).data,
  updateProduct: async (id, body) => (await adminApi.put(`/admin/products/${id}`, body)).data,
  deleteProduct: async (id) => (await adminApi.delete(`/admin/products/${id}`)).data,
  setProductActive: async (id, isActive) => (await adminApi.patch(`/admin/products/${id}/active`, { isActive })).data,
  updateStock: async (inventoryId, stock) => (await adminApi.patch(`/admin/inventory/${inventoryId}`, { stock })).data,
  async uploadImages(files) {
    const body = new FormData()
    files.forEach((file) => body.append('images', file))
    // Let the browser set the multipart boundary
    const { data } = await adminApi.post('/admin/uploads', body, { headers: { 'Content-Type': undefined } })
    return data.urls
  },

  listCategories: () => get('/admin/categories'),
  createCategory: async (body) => (await adminApi.post('/admin/categories', body)).data,
  updateCategory: async (id, body) => (await adminApi.put(`/admin/categories/${id}`, body)).data,
  deleteCategory: async (id) => (await adminApi.delete(`/admin/categories/${id}`)).data,
  createSubcategory: async (body) => (await adminApi.post('/admin/subcategories', body)).data,
  updateSubcategory: async (id, body) => (await adminApi.put(`/admin/subcategories/${id}`, body)).data,
  deleteSubcategory: async (id) => (await adminApi.delete(`/admin/subcategories/${id}`)).data,

  listUsers: (params) => get('/admin/users', params),
  getUser: (id) => get(`/admin/users/${id}`),
  updateUser: async (id, body) => (await adminApi.put(`/admin/users/${id}`, body)).data,

  listOrders: (params) => get('/admin/orders', params),
  getOrder: (id) => get(`/admin/orders/${id}`),
  updateOrderStatus: async (id, body) => (await adminApi.patch(`/admin/orders/${id}/status`, body)).data,
  verifyPayment: async (id) => (await adminApi.post(`/admin/orders/${id}/verify-payment`)).data,
  listPayments: (params) => get('/admin/payments', params)
}
