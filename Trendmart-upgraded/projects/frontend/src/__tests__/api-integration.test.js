// Runs the REAL frontend service modules against a running API + imported database.
//   (api)       cd projects/api && npm start
//   (frontend)  cd projects/project-01 && VITE_API_BASE_URL=http://localhost:3000 npm test
import { describe, it, expect, beforeAll } from 'vitest'
import { productService } from '../services/productService'
import { categoryService } from '../services/categoryService'
import { orderService } from '../services/orderService'
import { paymentService } from '../services/paymentService'
import { adminService } from '../services/adminService'
import { authService } from '../services/authService'
import useCartStore from '../stores/cartStore'
import { formatNPR, imageUrl } from '../utils/utils'

const stamp = Date.now().toString(36).slice(-6)
const user = { username: `u${stamp}`, email: `u${stamp}@example.com`, password: 'Password1' }

describe('formatting helpers', () => {
  it('formats NPR', () => {
    expect(formatNPR(1299)).toBe('Rs. 1,299')
    expect(formatNPR(1299.5)).toBe('Rs. 1,299.50')
    expect(formatNPR(125000)).toBe('Rs. 1,25,000')
  })
  it('resolves uploaded image paths against the API', () => {
    expect(imageUrl('/uploads/a.png')).toMatch(/^http.*\/uploads\/a\.png$/)
    expect(imageUrl('https://x.com/a.png')).toBe('https://x.com/a.png')
  })
})

describe('storefront against the live API', () => {
  let product
  beforeAll(async () => {
    // useAuth() stores the token like this after register/login
    const { token } = await authService.register(user)
    localStorage.setItem('token', token)
  })

  it('loads categories and products from the database', async () => {
    const categories = await categoryService.fetchCategories()
    expect(categories.map((c) => c.gender).sort()).toEqual(['men', 'women'])
    const women = await productService.fetchProducts({ gender: 'women' })
    expect(women.length).toBeGreaterThan(0)
    expect(women.every((p) => p.gender === 'women' && p.currency === 'NPR')).toBe(true)
    const dresses = await productService.fetchProducts({ gender: 'women', subcategory: 'dresses' })
    expect(dresses.every((p) => p.subcategorySlug === 'dresses')).toBe(true)
    const found = await productService.fetchProducts({ search: 'hoodie' })
    expect(found.length).toBeGreaterThan(0)
    product = await productService.fetchProductById(women[0].id)
    expect(product.inventory.length).toBeGreaterThan(0)
  })

  it('cart store -> order -> eSewa form, end to end', async () => {
    const variant = (await productService.fetchProductStockById(product.id)).inventory.find((v) => v.stock > 1)
    const cart = useCartStore.getState()
    await cart.addToCart({ productId: product.id, size: variant.size, color: variant.color, quantity: 2 })
    expect(useCartStore.getState().summary.itemCount).toBe(2)
    expect(useCartStore.getState().summary.total).toBe(product.price * 2)

    // stock cap error is surfaced with the real server message
    await expect(useCartStore.getState().addToCart({
      productId: product.id, size: variant.size, color: variant.color, quantity: 9999
    })).rejects.toThrow(/Only \d+ left|stock/)

    const { order } = await orderService.createOrder({
      shipping: { fullName: 'Test Buyer', phone: '9812345678', email: user.email, address: 'Baneshwor 1',
        city: 'Kathmandu', province: 'Bagmati', postalCode: null },
      notes: null
    })
    expect(order.totalAmount).toBe(product.price * 2)
    expect(order.currency).toBe('NPR')

    const payment = await paymentService.initiate({ orderId: order.orderId, method: 'esewa' })
    expect(payment.formUrl).toContain('esewa.com.np')
    expect(payment.fields.total_amount).toBe(String(product.price * 2))
    expect(payment.fields.signature).toBeTruthy()

    const list = await orderService.fetchOrders()
    expect(list.orders[0]).toMatchObject({ orderId: order.orderId, paymentStatus: 'pending', status: 'pending' })
    const detail = await orderService.fetchOrderById(order.orderId)
    expect(detail.order.items[0].quantity).toBe(2)

    const cancelled = await orderService.cancelOrder(order.orderId)
    expect(cancelled.order.status).toBe('cancelled')
  })
})

describe('admin panel against the live API', () => {
  it('logs in with the default credentials and manages a product that the storefront then shows', async () => {
    await adminService.login({ username: 'admin', password: 'admin123' })
    const dash = await adminService.dashboard()
    expect(dash.totals.products).toBeGreaterThan(0)

    const cats = await adminService.listCategories()
    const sub = cats.find((c) => c.gender === 'men').subcategories.find((s) => s.slug === 'shorts')
    const created = await adminService.createProduct({
      title: `Vitest Shorts ${stamp}`, description: 'x', brand: 'T', material: 'M', price: 999.5,
      subcategoryId: sub.id, isNew: true, isActive: true, images: [],
      variants: [{ size: 'M', color: 'black', stock: 3 }]
    })
    const id = created.product.id
    expect((await productService.fetchProductById(id)).price).toBe(999.5)

    await adminService.updateProduct(id, {
      title: `Vitest Shorts ${stamp}`, description: 'x', brand: 'T', material: 'M', price: 1200,
      subcategoryId: sub.id, isNew: true, isActive: true, images: [],
      variants: [{ size: 'M', color: 'black', stock: 8 }]
    })
    const after = await productService.fetchProductById(id)
    expect(after.price).toBe(1200)
    expect(after.totalStock).toBe(8)

    await adminService.setProductActive(id, false)
    await expect(productService.fetchProductById(id)).rejects.toThrow()
    await adminService.deleteProduct(id)

    const orders = await adminService.listOrders({ pageSize: 5 })
    expect(orders.items.length).toBeGreaterThan(0)
    expect((await adminService.listUsers({ search: user.username })).items[0].username).toBe(user.username)
  })

  it('rejects wrong admin credentials', async () => {
    await expect(adminService.login({ username: 'admin', password: 'wrong' })).rejects.toThrow()
  })
})
