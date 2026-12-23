import { request, makeApp, resetDb, closeDb, adminToken, registerUser, bearer, createProduct, shipping, pool } from './helpers.js'

const app = makeApp()
let admin, token, product

const stockOf = async (size, color) => {
  const [[row]] = await pool.query(
    'SELECT stock FROM product_inventory WHERE product_id = ? AND size = ? AND color = ?', [product.id, size, color])
  return row.stock
}
const addToCart = (t, body) => request(app).post('/carts').set(bearer(t)).send({ productId: product.id, ...body })

beforeEach(async () => {
  await resetDb()
  admin = await adminToken(app)
  token = await registerUser(app, 'buyer1')
  product = await createProduct(app, admin) // M/blue x5, L/blue x2 at Rs 1299.50
})
afterAll(closeDb)

describe('Shopping cart', () => {
  it('adds multiple products, merges duplicates and totals in NPR', async () => {
    const other = await createProduct(app, admin, { data: { title: 'Hoodie', price: 3000, variants: [{ size: 'M', color: 'black', stock: 4 }] } })
    await addToCart(token, { size: 'M', color: 'blue', quantity: 2 })
    await addToCart(token, { size: 'M', color: 'blue', quantity: 1 })
    const res = await request(app).post('/carts').set(bearer(token))
      .send({ productId: other.id, size: 'M', color: 'black', quantity: 1 })
    expect(res.status).toBe(201)
    expect(res.body.cart).toHaveLength(2)
    expect(res.body.cart[0]).toMatchObject({ quantity: 3, size: 'M', color: 'blue' })
    expect(res.body.summary).toEqual({ currency: 'NPR', itemCount: 4, subtotal: 6898.5, shippingFee: 0, total: 6898.5 })
  })

  it('updates quantity, removes items and never exceeds stock', async () => {
    await addToCart(token, { size: 'L', color: 'blue', quantity: 2 })
    const over = await addToCart(token, { size: 'L', color: 'blue', quantity: 1 })
    expect(over.status).toBe(409)
    expect(over.body.message).toMatch(/Only 2 left/)

    const key = { productId: product.id, size: 'L', color: 'blue' }
    const upd = await request(app).put(`/carts/${product.id}`).set(bearer(token)).send({ key, updates: { quantity: 1 } })
    expect(upd.body.cart[0].quantity).toBe(1)
    expect((await request(app).put(`/carts/${product.id}`).set(bearer(token)).send({ key, updates: { quantity: 3 } })).status).toBe(409)
    expect((await request(app).put(`/carts/${product.id}`).set(bearer(token)).send({ key, updates: { quantity: 0 } })).status).toBe(422)

    const del = await request(app).delete(`/carts/${product.id}`).set(bearer(token)).send({ key })
    expect(del.body.cart).toEqual([])
  })

  it('ignores attempts to mass-assign other columns through "updates"', async () => {
    await addToCart(token, { size: 'M', color: 'blue', quantity: 1 })
    const key = { productId: product.id, size: 'M', color: 'blue' }
    const res = await request(app).put(`/carts/${product.id}`).set(bearer(token))
      .send({ key, updates: { quantity: 2, cart_id: 'x', inventory_id: 9999 } })
    expect(res.status).toBe(200)
    expect(res.body.cart[0]).toMatchObject({ size: 'M', quantity: 2 })
  })

  it('rejects unknown size/color combinations and hidden products', async () => {
    expect((await addToCart(token, { size: 'XXL', color: 'blue', quantity: 1 })).status).toBe(404)
    await request(app).patch(`/admin/products/${product.id}/active`).set(bearer(admin)).send({ isActive: false })
    expect((await addToCart(token, { size: 'M', color: 'blue', quantity: 1 })).status).toBe(404)
  })

  it('requires authentication', async () => {
    expect((await request(app).get('/carts')).status).toBe(401)
  })
})

describe('Order creation', () => {
  it('creates an order from the cart: snapshot prices in NPR, stock reserved, cart emptied', async () => {
    await addToCart(token, { size: 'M', color: 'blue', quantity: 3 })
    const res = await request(app).post('/orders').set(bearer(token)).send({ shipping, notes: 'Call before delivery' })
    expect(res.status).toBe(201)
    const order = res.body.order
    expect(order).toMatchObject({
      orderNumber: expect.stringMatching(/^TRC-\d{6}$/), status: 'pending', paymentStatus: 'pending',
      currency: 'NPR', subtotal: 3898.5, shippingFee: 0, totalAmount: 3898.5, canPay: true, canCancel: true
    })
    expect(order.items[0]).toMatchObject({ title: 'Classic Cotton T-Shirt', quantity: 3, unitPrice: 1299.5, lineTotal: 3898.5 })
    expect(order.shipping).toMatchObject({ city: 'Kathmandu', province: 'Bagmati' })
    expect(await stockOf('M', 'blue')).toBe(2)
    expect((await request(app).get('/carts').set(bearer(token))).body.cart).toEqual([])
  })

  it('uses the DB price, so later price edits never change an existing order', async () => {
    await addToCart(token, { size: 'M', color: 'blue', quantity: 1 })
    const { body } = await request(app).post('/orders').set(bearer(token)).send({ shipping })
    await request(app).put(`/admin/products/${product.id}`).set(bearer(admin)).send({
      title: 'Renamed', price: 9999, subcategoryId: product.subcategoryId, images: [],
      variants: [{ size: 'M', color: 'blue', stock: 10 }] })
    const again = await request(app).get(`/orders/${body.order.orderId}`).set(bearer(token))
    expect(again.body.order.items[0]).toMatchObject({ title: 'Classic Cotton T-Shirt', unitPrice: 1299.5 })
    expect(again.body.order.totalAmount).toBe(1299.5)
  })

  it('validates delivery details and rejects an empty cart', async () => {
    expect((await request(app).post('/orders').set(bearer(token)).send({ shipping })).status).toBe(400)
    await addToCart(token, { size: 'M', color: 'blue', quantity: 1 })
    const bad = await request(app).post('/orders').set(bearer(token)).send({ shipping: { ...shipping, phone: '12345', province: 'Texas' } })
    expect(bad.status).toBe(422)
    expect(bad.body.errors.map((e) => e.path[1]).sort()).toEqual(['phone', 'province'])
  })

  it('refuses to oversell: stock changed after items were added', async () => {
    await addToCart(token, { size: 'L', color: 'blue', quantity: 2 })
    await pool.query("UPDATE product_inventory SET stock = 1 WHERE product_id = ? AND size = 'L'", [product.id])
    const res = await request(app).post('/orders').set(bearer(token)).send({ shipping })
    expect(res.status).toBe(409)
    expect(res.body.details[0]).toMatch(/only 1 left/)
    expect(await stockOf('L', 'blue')).toBe(1) // untouched
    expect((await request(app).get('/orders').set(bearer(token))).body.orders).toHaveLength(0) // rolled back
  })

  it('two buyers racing for the last unit: exactly one wins', async () => {
    await pool.query("UPDATE product_inventory SET stock = 1 WHERE product_id = ? AND size = 'M'", [product.id])
    const other = await registerUser(app, 'buyer2')
    await addToCart(token, { size: 'M', color: 'blue', quantity: 1 })
    await addToCart(other, { size: 'M', color: 'blue', quantity: 1 })
    const results = await Promise.all([
      request(app).post('/orders').set(bearer(token)).send({ shipping }),
      request(app).post('/orders').set(bearer(other)).send({ shipping })
    ])
    expect(results.map((r) => r.status).sort()).toEqual([201, 409])
    expect(await stockOf('M', 'blue')).toBe(0)
  })

  it('order history is private: users only see their own orders', async () => {
    await addToCart(token, { size: 'M', color: 'blue', quantity: 1 })
    const { body } = await request(app).post('/orders').set(bearer(token)).send({ shipping })
    const stranger = await registerUser(app, 'stranger1')
    expect((await request(app).get(`/orders/${body.order.orderId}`).set(bearer(stranger))).status).toBe(404)
    expect((await request(app).get('/orders').set(bearer(stranger))).body.orders).toEqual([])
    expect((await request(app).post(`/orders/${body.order.orderId}/cancel`).set(bearer(stranger))).status).toBe(404)
    const mine = await request(app).get('/orders').set(bearer(token))
    expect(mine.body.orders[0]).toMatchObject({ orderId: body.order.orderId, totalAmount: 1299.5, paymentStatus: 'pending', totalItems: 1 })
  })

  it('customer cancel returns stock; the order cannot be cancelled twice', async () => {
    await addToCart(token, { size: 'M', color: 'blue', quantity: 2 })
    const { body } = await request(app).post('/orders').set(bearer(token)).send({ shipping })
    expect(await stockOf('M', 'blue')).toBe(3)
    const cancel = await request(app).post(`/orders/${body.order.orderId}/cancel`).set(bearer(token))
    expect(cancel.status).toBe(200)
    expect(cancel.body.order).toMatchObject({ status: 'cancelled', paymentStatus: 'cancelled', canPay: false })
    expect(await stockOf('M', 'blue')).toBe(5)
    expect((await request(app).post(`/orders/${body.order.orderId}/cancel`).set(bearer(token))).status).toBe(409)
  })

  it('order history survives deleting the product', async () => {
    await addToCart(token, { size: 'M', color: 'blue', quantity: 1 })
    const { body } = await request(app).post('/orders').set(bearer(token)).send({ shipping })
    await request(app).delete(`/admin/products/${product.id}`).set(bearer(admin))
    const res = await request(app).get(`/orders/${body.order.orderId}`).set(bearer(token))
    expect(res.status).toBe(200)
    expect(res.body.order.items[0]).toMatchObject({ title: 'Classic Cotton T-Shirt', productId: null })
  })
})

describe('Admin order management', () => {
  const placeOrder = async () => {
    await addToCart(token, { size: 'M', color: 'blue', quantity: 1 })
    return (await request(app).post('/orders').set(bearer(token)).send({ shipping })).body.order
  }

  it('lists, filters and shows full order details with customer + items', async () => {
    const order = await placeOrder()
    const list = await request(app).get('/admin/orders?status=pending&search=Sita').set(bearer(admin))
    expect(list.body.total).toBe(1)
    expect(list.body.items[0]).toMatchObject({ orderId: order.orderId, customer: { username: 'buyer1' } })
    const detail = await request(app).get(`/admin/orders/${order.orderId}`).set(bearer(admin))
    expect(detail.body.order).toMatchObject({
      paymentStatus: 'pending', customer: { username: 'buyer1' }, items: [expect.objectContaining({ title: 'Classic Cotton T-Shirt' })]
    })
    expect(detail.body.order.history[0].status).toBe('pending')
  })

  it('cannot process/ship an unpaid order, but can cancel it (stock returns)', async () => {
    const order = await placeOrder()
    const ship = await request(app).patch(`/admin/orders/${order.orderId}/status`).set(bearer(admin)).send({ status: 'shipped' })
    expect(ship.status).toBe(409)
    expect((await request(app).patch(`/admin/orders/${order.orderId}/status`).set(bearer(admin)).send({ status: 'bogus' })).status).toBe(422)

    const cancel = await request(app).patch(`/admin/orders/${order.orderId}/status`).set(bearer(admin))
      .send({ status: 'cancelled', note: 'Customer asked' })
    expect(cancel.status).toBe(200)
    expect(cancel.body.order.status).toBe('cancelled')
    expect(await stockOf('M', 'blue')).toBe(5)
    const again = await request(app).patch(`/admin/orders/${order.orderId}/status`).set(bearer(admin)).send({ status: 'processing' })
    expect(again.status).toBe(409)
  })

  it('auto-expires unpaid orders and returns their stock', async () => {
    const order = await placeOrder()
    await pool.query("UPDATE orders SET created_at = NOW() - INTERVAL 3 HOUR WHERE id = ?", [order.orderId])
    const { buildApp } = await import('../servers/build-app.js')
    const { paymentService } = buildApp()
    expect(await paymentService.expireUnpaidOrders()).toBe(1)
    const res = await request(app).get(`/orders/${order.orderId}`).set(bearer(token))
    expect(res.body.order).toMatchObject({ status: 'cancelled', paymentStatus: 'cancelled' })
    expect(await stockOf('M', 'blue')).toBe(5)
  })
})
