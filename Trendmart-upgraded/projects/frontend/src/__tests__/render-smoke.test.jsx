// Mounts every real route (storefront + admin) in jsdom against a running API and fails on runtime errors.
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { routes } from '../routes/routes'
import { authService } from '../services/authService'
import { adminService } from '../services/adminService'
import { productService } from '../services/productService'
import { orderService } from '../services/orderService'
import useCartStore from '../stores/cartStore'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
window.scrollTo = () => {}
// jsdom has no matchMedia (every real browser does)
window.matchMedia = window.matchMedia || ((query) => ({
  matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}
}))
const stamp = Date.now().toString(36).slice(-6)
let productId, orderId, userId, adminProductId
const mounted = []

const render = async (path) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  mounted.push({ root, container })
  await act(async () => {
    root.render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>)
  })
  // let the network calls settle
  for (let i = 0; i < 8; i++) await act(async () => { await new Promise((r) => setTimeout(r, 120)) })
  return { text: container.textContent, html: container.innerHTML, router }
}

beforeAll(async () => {
  window.HTMLMediaElement.prototype.play = () => Promise.resolve()
  const user = { username: `s${stamp}`, email: `s${stamp}@example.com`, password: 'Password1' }
  const { token } = await authService.register(user)
  localStorage.setItem('token', token)
  userId = JSON.parse(atob(token.split('.')[1])).userId
  const products = await productService.fetchProducts({ gender: 'men' })
  productId = products[0].id
  const stock = await productService.fetchProductStockById(productId)
  const v = stock.inventory.find((i) => i.stock > 0)
  await useCartStore.getState().addToCart({ productId, size: v.size, color: v.color, quantity: 1 })
  const { order } = await orderService.createOrder({
    shipping: { fullName: 'Smoke Test', phone: '9812345678', email: user.email, address: 'Somewhere 1', city: 'Pokhara', province: 'Gandaki' }
  })
  orderId = order.orderId
  await adminService.login({ username: 'admin', password: 'admin123' })
  adminProductId = (await adminService.listProducts({ pageSize: 1 })).items[0].id
})

afterEach(async () => {
  for (const { root, container } of mounted.splice(0)) {
    await act(async () => root.unmount())
    container.remove()
  }
  vi.restoreAllMocks()
})

const STOREFRONT = [
  ['/', 'New arrivals'],
  ['/men', 'Categories'],
  ['/women', 'Categories'],
  ['/men/all', 'All men'],
  ['/women/dresses', 'Dresses'],
  ['/search?q=hoodie', 'Search results'],
  ['/about-us', 'About TRENDMART'],
  ['/faq', 'Frequently asked'],
  ['/checkout', 'Order Summary'],
  ['/profile', 'Smoke Test'.length ? '' : ''],
  ['/nonexistent/thing/here/x', '']
]

describe('every route renders without runtime errors', () => {
  for (const [path, expected] of STOREFRONT) {
    it(`storefront ${path}`, async () => {
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
      const { text } = await render(path)
      expect(errors.mock.calls.map((c) => String(c[0]).slice(0, 200))).toEqual([])
      if (expected) expect(text).toContain(expected)
    })
  }

  it.each(['/login', '/register'])('logged-out %s renders the form, logged-in users are redirected home', async (path) => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const token = localStorage.getItem('token')
    const loggedIn = await render(path)
    expect(loggedIn.router.state.location.pathname).toBe('/')
    localStorage.removeItem('token')
    const loggedOut = await render(path)
    localStorage.setItem('token', token)
    expect(loggedOut.router.state.location.pathname).toBe(path)
    expect(loggedOut.html).toContain('password')
    expect(errors.mock.calls.map((c) => String(c[0]).slice(0, 200))).toEqual([])
  })

  it('product details page shows NPR price, sizes, stock and add-to-basket', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { text } = await render(`/men/t-shirts/${productId}`)
    expect(errors.mock.calls.map((c) => String(c[0]).slice(0, 200))).toEqual([])
    expect(text).toMatch(/Rs\. [\d,]+/)
    expect(text).not.toContain('$')
    expect(text).toMatch(/ADD TO BASKET|SOLD OUT/)
    expect(text).toMatch(/In stock|left in this size|Out of stock/)
  })

  it('order details page shows the order, NPR totals and payment actions', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { text } = await render(`/orders/${orderId}?payment=cancelled`)
    expect(errors.mock.calls.map((c) => String(c[0]).slice(0, 200))).toEqual([])
    expect(text).toContain('TRC-')
    expect(text).toContain('Rs.')
    expect(text).toContain('payment was cancelled')
    expect(text).toContain('Cancel order')
    expect(text).toContain('eSewa')
  })

  it('profile shows the order history', async () => {
    const { text } = await render('/profile')
    expect(text).toContain('TRC-')
    expect(text).toContain('View details')
  })
})

const ADMIN = [
  ['/admin', 'Revenue'],
  ['/admin/products', 'Add product'],
  ['/admin/products/new', 'Sizes, colors and stock'],
  [() => `/admin/products/${adminProductId}/edit`, 'Edit product'],
  ['/admin/categories', 'Men\'s Clothing'],
  ['/admin/orders', 'Orders'],
  [() => `/admin/orders/${orderId}`, 'Payment records'],
  ['/admin/users', 'Users'],
  [() => `/admin/users/${userId}`, 'Account'],
  ['/admin/payments', 'Payment records'],
  ['/admin/account', 'Change password']
]

describe('admin panel renders', () => {
  for (const [path, expected] of ADMIN) {
    it(`admin ${typeof path === 'function' ? 'dynamic route' : path}`, async () => {
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
      const target = typeof path === 'function' ? path() : path
      const { text } = await render(target)
      expect(errors.mock.calls.map((c) => String(c[0]).slice(0, 200))).toEqual([])
      expect(text).toContain(expected)
    })
  }

  it('redirects to the admin login when no admin token is present, and has no register link', async () => {
    const saved = localStorage.getItem('adminToken')
    localStorage.removeItem('adminToken')
    const { router, text } = await render('/admin/orders')
    expect(router.state.location.pathname).toBe('/admin/login')
    expect(text).not.toMatch(/register|sign up/i)
    localStorage.setItem('adminToken', saved)
  })
})
