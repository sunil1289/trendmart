import axios from 'axios'
import { API_BASE_URL } from '../config'

// Public instance - for routes that do not require authentication
export const publicApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Private instance - for customer routes that require authentication
export const privateApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

privateApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 401 = missing/expired token. 403 "disabled" = an admin disabled this account.
privateApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const disabled = status === 403 && /disabled/i.test(error.response?.data?.message || '')
    if (status === 401 || disabled) {
      localStorage.removeItem('token')
      const from = window.location.pathname + window.location.search
      window.location.replace(`/login?from=${encodeURIComponent(from)}`)
    }
    return Promise.reject(error)
  }
)

// Administrator instance: a separate token, never shared with the customer session.
export const ADMIN_TOKEN_KEY = 'adminToken'

export const adminApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const isLogin = error.config?.url?.includes('/admin/auth/login')
    if ((status === 401 || status === 403) && !isLogin) {
      localStorage.removeItem(ADMIN_TOKEN_KEY)
      window.location.replace('/admin/login')
    }
    return Promise.reject(error)
  }
)
