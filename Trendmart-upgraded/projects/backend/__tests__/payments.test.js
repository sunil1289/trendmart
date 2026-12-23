import { createHmac } from 'node:crypto'
import { request, makeApp, resetDb, closeDb, adminToken, registerUser, bearer, createProduct, shipping, pool } from './helpers.js'

/** Fake eSewa / Khalti servers. Tests set `gateway.*` to decide what the "gateway" answers. */
const gateway = { esewaStatus: null, khaltiLookup: null, khaltiInitiateFail: false, calls: [] }
const fakeFetch = async (url, options = {}) => {
  gateway.calls.push({ url: String(url), options })
  const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body })
  if (String(url).includes('/api/epay/transaction/status/')) return json(gateway.esewaStatus)
  if (String(url).endsWith('/epayment/initiate/')) {
    if (gateway.khaltiInitiateFail) return json({ detail: 'Invalid token.' }, 401)
    return json({ pidx: 'PIDX123abc', payment_url: 'https://test-pay.khalti.com/?pidx=PIDX123abc', expires_in: 1800 })
  }
  if (String(url).endsWith('/epayment/lookup/')) return json(gateway.khaltiLookup)
  throw new Error(`unexpected fetch ${url}`)
}

const app = makeApp({ fetchImpl: fakeFetch })
let admin, token, product, order

const esewaSig = (fields, names) =>
  createHmac('sha256', '8gBm/:&EnhH.1/q').update(names.split(',').map((n) => `${n}=${fields[n]}`).join(',')).digest('base64')

const placeOrder = async () => {
  await request(app).post('/carts').set(bearer(token)).send({ productId: product.id, size: 'M', color: 'blue', quantity: 2 })
  return (await request(app).post('/orders').set(bearer(token)).send({ shipping })).body.order // Rs 2599
}
const fresh = async () => (await request(app).get(`/orders/${order.orderId}`).set(bearer(token))).body.order

beforeEach(async () => {
  await resetDb()
  gateway.esewaStatus = gateway.khaltiLookup = null
  gateway.khaltiInitiateFail = false
  gateway.calls = []
  admin = await adminToken(app)
  token = await registerUser(app, 'payer1')
  product = await createProduct(app, admin)
  order = await placeOrder()
})
afterAll(closeDb)

describe('Payment methods', () => {
  it('reports which gateways are configured', async () => {
    const res = await request(app).get('/payments/methods')
    expect(res.body).toMatchObject({ esewa: true, khalti: true, currency: 'NPR' })
  })
})

describe('eSewa', () => {
  const initiate = async () => (await request(app).post('/payments/initiate').set(bearer(token))
    .send({ orderId: order.orderId, method: 'esewa' })).body.payment

  it('builds a correctly signed NPR form for the exact order total', async () => {
    const p = await initiate()
    expect(p.formUrl).toBe('https://rc-epay.esewa.com.np/api/epay/main/v2/form')
    expect(p.fields).toMatchObject({
      amount: '2599', total_amount: '2599', tax_amount: '0', product_code: 'EPAYTEST',
      signed_field_names: 'total_amount,transaction_uuid,product_code'
    })
    expect(p.fields.transaction_uuid).toMatch(/^TRC-\d{6}-[0-9a-f]{6}$/)
    expect(p.fields.signature).toBe(esewaSig(p.fields, p.fields.signed_field_names))
    expect(p.fields.success_url).toBe(`http://localhost:3999/payments/esewa/success/${p.fields.transaction_uuid}`)
    expect((await fresh()).paymentMethod).toBe('esewa')
  })

  it('marks the order PAID only after eSewa\'s status API confirms COMPLETE', async () => {
    const p = await initiate()
    const txn = p.fields.transaction_uuid
    gateway.esewaStatus = { product_code: 'EPAYTEST', transaction_uuid: txn, total_amount: 2599.0, status: 'COMPLETE', ref_id: '0001TEST' }
    const data = { transaction_code: '0001TEST', status: 'COMPLETE', total_amount: '2,599.0', transaction_uuid: txn,
      product_code: 'EPAYTEST', signed_field_names: 'transaction_code,status,total_amount,transaction_uuid,product_code,signed_field_names' }
    data.signature = esewaSig(data, data.signed_field_names)

    const res = await request(app).get(`/payments/esewa/success/${txn}`).query({ data: Buffer.from(JSON.stringify(data)).toString('base64') })
    expect(res.status).toBe(302)
    expect(res.headers.location).toBe(`http://localhost:5173/orders/${order.orderId}?payment=success`)
    const o = await fresh()
    expect(o.paymentStatus).toBe('paid')
    expect(o.payments[0]).toMatchObject({ status: 'paid', gatewayTransactionId: '0001TEST', amount: 2599, currency: 'NPR' })
    expect(o.history.map((h) => h.status)).toContain('payment_paid')
    expect(gateway.calls.some((c) => c.url.includes('total_amount=2599') && c.url.includes(`transaction_uuid=${txn}`))).toBe(true)

    // idempotent: the same callback again changes nothing
    await request(app).get(`/payments/esewa/success/${txn}`).query({ data: 'x' })
    expect((await fresh()).payments).toHaveLength(1)
  })

  it('does NOT mark paid when the redirect is forged but eSewa says NOT_FOUND', async () => {
    const p = await initiate()
    gateway.esewaStatus = { status: 'NOT_FOUND' }
    const forged = { status: 'COMPLETE', total_amount: '2599', transaction_uuid: p.fields.transaction_uuid, product_code: 'EPAYTEST',
      signed_field_names: 'status', signature: 'forged' }
    const res = await request(app).get(`/payments/esewa/success/${p.fields.transaction_uuid}`)
      .query({ data: Buffer.from(JSON.stringify(forged)).toString('base64') })
    expect(res.headers.location).toMatch(/payment=failed$/)
    expect((await fresh()).paymentStatus).toBe('failed')
  })

  it('does NOT mark paid when eSewa reports a different amount', async () => {
    const p = await initiate()
    gateway.esewaStatus = { transaction_uuid: p.fields.transaction_uuid, total_amount: 10, status: 'COMPLETE', ref_id: 'X' }
    await request(app).get(`/payments/esewa/success/${p.fields.transaction_uuid}`)
    const o = await fresh()
    expect(o.paymentStatus).toBe('failed')
    expect(o.payments[0].failureReason).toMatch(/different amount/)
  })

  it('handles cancel (failure URL), then allows a retry that succeeds', async () => {
    const first = await initiate()
    gateway.esewaStatus = { status: 'NOT_FOUND' }
    const res = await request(app).get(`/payments/esewa/failure/${first.fields.transaction_uuid}`)
    expect(res.headers.location).toMatch(/payment=cancelled$/)
    let o = await fresh()
    expect(o).toMatchObject({ paymentStatus: 'cancelled', status: 'pending', canPay: true })

    const second = await initiate()
    expect(second.fields.transaction_uuid).not.toBe(first.fields.transaction_uuid)
    gateway.esewaStatus = { transaction_uuid: second.fields.transaction_uuid, total_amount: 2599, status: 'COMPLETE', ref_id: 'R2' }
    await request(app).get(`/payments/esewa/success/${second.fields.transaction_uuid}`)
    o = await fresh()
    expect(o.paymentStatus).toBe('paid')
    expect(o.payments.map((p) => p.status).sort()).toEqual(['cancelled', 'paid'])
    expect(o.canPay).toBe(false)
  })

  it('keeps the payment PENDING when the gateway cannot be reached', async () => {
    const p = await initiate()
    const failing = makeApp({ fetchImpl: async () => { throw new Error('network down') } })
    const res = await request(failing).get(`/payments/esewa/success/${p.fields.transaction_uuid}`)
    expect(res.headers.location).toMatch(/payment=pending$/)
    expect((await fresh()).paymentStatus).toBe('pending')
  })

  it('"Check payment status" reconciles a payment whose redirect was lost', async () => {
    const p = await initiate()
    gateway.esewaStatus = { transaction_uuid: p.fields.transaction_uuid, total_amount: 2599, status: 'COMPLETE', ref_id: 'LOST1' }
    const res = await request(app).post(`/payments/verify/${order.orderId}`).set(bearer(token))
    expect(res.status).toBe(200)
    expect((await fresh()).paymentStatus).toBe('paid')
  })

  it('refuses to start another payment for an order that is already paid', async () => {
    const p = await initiate()
    gateway.esewaStatus = { transaction_uuid: p.fields.transaction_uuid, total_amount: 2599, status: 'COMPLETE', ref_id: 'A' }
    await request(app).get(`/payments/esewa/success/${p.fields.transaction_uuid}`)
    const again = await request(app).post('/payments/initiate').set(bearer(token)).send({ orderId: order.orderId, method: 'khalti' })
    expect(again.status).toBe(409)
  })
})

describe('Khalti', () => {
  const initiate = async () => request(app).post('/payments/initiate').set(bearer(token)).send({ orderId: order.orderId, method: 'khalti' })

  it('initiates in PAISA with the secret key and returns the payment URL', async () => {
    const res = await initiate()
    expect(res.status).toBe(201)
    expect(res.body.payment.paymentUrl).toBe('https://test-pay.khalti.com/?pidx=PIDX123abc')
    const call = gateway.calls.find((c) => c.url.endsWith('/epayment/initiate/'))
    expect(call.url).toBe('https://dev.khalti.com/api/v2/epayment/initiate/')
    expect(call.options.headers.Authorization).toBe('key test-khalti-key')
    expect(JSON.parse(call.options.body)).toMatchObject({
      amount: 259900, return_url: 'http://localhost:3999/payments/khalti/return',
      website_url: 'http://localhost:5173', customer_info: { name: 'Sita Sharma', phone: '9812345678' }
    })
    const [[row]] = await pool.query('SELECT gateway_reference FROM payments WHERE order_id = ?', [order.orderId])
    expect(row.gateway_reference).toBe('PIDX123abc')
  })

  it('marks PAID only when lookup says Completed with the right amount', async () => {
    await initiate()
    gateway.khaltiLookup = { pidx: 'PIDX123abc', total_amount: 259900, status: 'Completed', transaction_id: 'KT777', fee: 0, refunded: false }
    // the query string claims success, but the decision comes from lookup
    const res = await request(app).get('/payments/khalti/return').query({ pidx: 'PIDX123abc', status: 'Completed', purchase_order_id: 'x' })
    expect(res.headers.location).toBe(`http://localhost:5173/orders/${order.orderId}?payment=success`)
    const o = await fresh()
    expect(o.paymentStatus).toBe('paid')
    expect(o.payments[0]).toMatchObject({ method: 'khalti', gatewayTransactionId: 'KT777', gatewayReference: 'PIDX123abc' })
  })

  it('ignores a forged "Completed" query when lookup says Pending / User canceled / wrong amount', async () => {
    await initiate()
    gateway.khaltiLookup = { pidx: 'PIDX123abc', total_amount: 259900, status: 'Pending' }
    let res = await request(app).get('/payments/khalti/return').query({ pidx: 'PIDX123abc', status: 'Completed' })
    expect(res.headers.location).toMatch(/payment=pending$/)
    expect((await fresh()).paymentStatus).toBe('pending')

    gateway.khaltiLookup = { pidx: 'PIDX123abc', total_amount: 100, status: 'Completed', transaction_id: 'T' }
    res = await request(app).get('/payments/khalti/return').query({ pidx: 'PIDX123abc', status: 'Completed' })
    expect(res.headers.location).toMatch(/payment=failed$/)
    expect((await fresh()).paymentStatus).toBe('failed')
  })

  it('records a cancelled payment', async () => {
    await initiate()
    gateway.khaltiLookup = { pidx: 'PIDX123abc', total_amount: 259900, status: 'User canceled' }
    const res = await request(app).get('/payments/khalti/return').query({ pidx: 'PIDX123abc', status: 'User canceled' })
    expect(res.headers.location).toMatch(/payment=cancelled$/)
    expect((await fresh()).paymentStatus).toBe('cancelled')
  })

  it('marks the attempt failed and returns 502 when Khalti rejects initiation', async () => {
    gateway.khaltiInitiateFail = true
    const res = await initiate()
    expect(res.status).toBe(502)
    expect(res.body.message).toMatch(/Khalti could not start the payment/)
    expect((await fresh()).payments[0].status).toBe('failed')
  })

  it('is unavailable (503) without a Khalti secret key — no fake credentials', async () => {
    const saved = process.env.KHALTI_SECRET_KEY
    process.env.KHALTI_SECRET_KEY = ''
    try {
      const noKey = makeApp({ fetchImpl: fakeFetch })
      expect((await request(noKey).get('/payments/methods')).body.khalti).toBe(false)
      const res = await request(noKey).post('/payments/initiate').set(bearer(token)).send({ orderId: order.orderId, method: 'khalti' })
      expect(res.status).toBe(503)
      expect(res.body.message).toMatch(/not configured/)
    } finally {
      process.env.KHALTI_SECRET_KEY = saved
    }
  })

  it('unknown pidx / transaction ids do nothing harmful', async () => {
    const res = await request(app).get('/payments/khalti/return').query({ pidx: 'nope' })
    expect(res.headers.location).toBe('http://localhost:5173/profile')
    expect((await request(app).get('/payments/esewa/success/NOPE-1')).status).toBe(302)
  })
})

describe('Payments, orders and the admin panel stay consistent', () => {
  it('paid order can be fulfilled by the admin; payments appear in the admin payment records and dashboard', async () => {
    const init = await request(app).post('/payments/initiate').set(bearer(token)).send({ orderId: order.orderId, method: 'esewa' })
    const txn = init.body.payment.fields.transaction_uuid
    gateway.esewaStatus = { transaction_uuid: txn, total_amount: 2599, status: 'COMPLETE', ref_id: 'Z9' }
    await request(app).get(`/payments/esewa/success/${txn}`)

    for (const status of ['processing', 'shipped', 'delivered']) {
      const res = await request(app).patch(`/admin/orders/${order.orderId}/status`).set(bearer(admin)).send({ status })
      expect(res.status).toBe(200)
      expect((await fresh()).status).toBe(status) // visible to the customer immediately
    }

    const pays = await request(app).get('/admin/payments?status=paid&method=esewa').set(bearer(admin))
    expect(pays.body.items[0]).toMatchObject({ orderNumber: order.orderNumber, amount: 2599, currency: 'NPR', gatewayTransactionId: 'Z9' })

    const dash = await request(app).get('/admin/dashboard').set(bearer(admin))
    expect(dash.body.totals.revenue).toBe(2599)
    expect(dash.body.ordersByStatus.delivered).toBe(1)
    const user = await request(app).get('/admin/users?search=payer1').set(bearer(admin))
    expect(user.body.items[0]).toMatchObject({ orderCount: 1, totalSpent: 2599 })
  })

  it('cancelling a PAID order keeps the payment and flags that a refund is needed', async () => {
    const init = await request(app).post('/payments/initiate').set(bearer(token)).send({ orderId: order.orderId, method: 'esewa' })
    const txn = init.body.payment.fields.transaction_uuid
    gateway.esewaStatus = { transaction_uuid: txn, total_amount: 2599, status: 'COMPLETE', ref_id: 'Z8' }
    await request(app).get(`/payments/esewa/success/${txn}`)
    const res = await request(app).patch(`/admin/orders/${order.orderId}/status`).set(bearer(admin)).send({ status: 'cancelled' })
    expect(res.body.order).toMatchObject({ status: 'cancelled', paymentStatus: 'paid' })
    expect(res.body.order.history.at(-1).note).toMatch(/refund/i)
    // customers cannot cancel paid orders themselves
    expect((await request(app).post(`/orders/${order.orderId}/cancel`).set(bearer(token))).status).toBe(409)
  })
})
