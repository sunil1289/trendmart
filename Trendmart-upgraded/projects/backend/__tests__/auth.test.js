import { request, makeApp, resetDb, closeDb, adminToken, registerUser, bearer, pool } from './helpers.js'
import jwt from 'jsonwebtoken'

const app = makeApp()

beforeAll(resetDb)
afterAll(closeDb)

describe('Customer authentication', () => {
  it('registers, rejects duplicates and logs in', async () => {
    const reg = await request(app).post('/users/register')
      .send({ username: 'alice1', email: 'Alice@Example.com', password: 'Password1' })
    expect(reg.status).toBe(201)
    expect(jwt.decode(reg.body.token)).toMatchObject({ role: 'user', username: 'alice1', email: 'alice@example.com' })

    const dup = await request(app).post('/users/register')
      .send({ username: 'alice1', email: 'other@example.com', password: 'Password1' })
    expect(dup.status).toBe(409)

    const weak = await request(app).post('/users/register')
      .send({ username: 'bob12', email: 'bob@example.com', password: 'weak' })
    expect(weak.status).toBe(422)
    expect(Array.isArray(weak.body.errors)).toBe(true)

    const login = await request(app).post('/users/login').send({ credential: 'ALICE@example.com', password: 'Password1' })
    expect(login.status).toBe(200)
    const bad = await request(app).post('/users/login').send({ credential: 'alice1', password: 'Wrong123' })
    expect(bad.status).toBe(401)
  })

  it('creates a cart for every new user', async () => {
    const token = await registerUser(app, 'carol1')
    const res = await request(app).get('/carts').set(bearer(token))
    expect(res.status).toBe(200)
    expect(res.body.cart).toEqual([])
    expect(res.body.summary).toMatchObject({ currency: 'NPR', total: 0 })
  })

  it('blocks a disabled account from logging in AND from using an existing token', async () => {
    const token = await registerUser(app, 'dave12')
    const admin = await adminToken(app)
    const users = await request(app).get('/admin/users?search=dave12').set(bearer(admin))
    const user = users.body.items[0]
    const upd = await request(app).put(`/admin/users/${user.id}`).set(bearer(admin))
      .send({ username: user.username, email: user.email, fullName: 'Dave', phone: '9800000000', isActive: false })
    expect(upd.status).toBe(200)

    expect((await request(app).get('/carts').set(bearer(token))).status).toBe(403)
    const login = await request(app).post('/users/login').send({ credential: 'dave12', password: 'Password1' })
    expect(login.status).toBe(403)
  })
})

describe('Admin authentication', () => {
  it('logs in with the default credentials from the database (admin / admin123)', async () => {
    const res = await request(app).post('/admin/auth/login').send({ username: 'admin', password: 'admin123' })
    expect(res.status).toBe(200)
    expect(jwt.decode(res.body.token)).toMatchObject({ role: 'admin', username: 'admin' })
    const me = await request(app).get('/admin/auth/me').set(bearer(res.body.token))
    expect(me.body.admin.username).toBe('admin')
  })

  it('rejects wrong credentials', async () => {
    expect((await request(app).post('/admin/auth/login').send({ username: 'admin', password: 'nope' })).status).toBe(401)
    expect((await request(app).post('/admin/auth/login').send({ username: 'ghost', password: 'admin123' })).status).toBe(401)
  })

  it('has NO admin registration endpoint', async () => {
    for (const path of ['/admin/auth/register', '/admin/register', '/users/admin-register']) {
      const res = await request(app).post(path).send({ username: 'evil', password: 'Password1' })
      expect([401, 404]).toContain(res.status)
    }
    const [rows] = await pool.query('SELECT COUNT(*) AS c FROM admins')
    expect(rows[0].c).toBe(1)
  })

  it('protects every admin route: no token = 401, customer token = 403', async () => {
    const customer = await registerUser(app, 'erin12')
    for (const path of ['/admin/dashboard', '/admin/products', '/admin/users', '/admin/orders', '/admin/payments', '/admin/categories']) {
      expect((await request(app).get(path)).status).toBe(401)
      expect((await request(app).get(path).set(bearer(customer))).status).toBe(403)
    }
  })

  it('keeps token types separate: an admin token cannot use customer routes', async () => {
    const admin = await adminToken(app)
    expect((await request(app).get('/carts').set(bearer(admin))).status).toBe(401)
    expect((await request(app).get('/orders').set(bearer(admin))).status).toBe(401)
  })

  it('changes the admin password (and the old one stops working)', async () => {
    const token = await adminToken(app)
    const wrong = await request(app).put('/admin/auth/password').set(bearer(token))
      .send({ currentPassword: 'bad', newPassword: 'NewPass123' })
    expect(wrong.status).toBe(400)
    const ok = await request(app).put('/admin/auth/password').set(bearer(token))
      .send({ currentPassword: 'admin123', newPassword: 'NewPass123' })
    expect(ok.status).toBe(200)
    expect((await request(app).post('/admin/auth/login').send({ username: 'admin', password: 'admin123' })).status).toBe(401)
    expect((await request(app).post('/admin/auth/login').send({ username: 'admin', password: 'NewPass123' })).status).toBe(200)
    await resetDb()
  })

  it('answers invalid JSON with 400 and unknown routes with 404', async () => {
    const bad = await request(app).post('/users/login').set('Content-Type', 'application/json').send('{oops')
    expect(bad.status).toBe(400)
    expect((await request(app).get('/nope')).status).toBe(404)
  })
})
