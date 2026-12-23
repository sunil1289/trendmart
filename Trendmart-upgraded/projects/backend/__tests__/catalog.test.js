import { request, makeApp, resetDb, closeDb, adminToken, bearer, createProduct, sampleProduct, firstSubcategoryId, pool } from './helpers.js'

const app = makeApp()
let admin

beforeAll(async () => {
  await resetDb()
  admin = await adminToken(app)
})
afterAll(closeDb)

describe('Categories', () => {
  it('serves the seeded men/women category tree publicly', async () => {
    const res = await request(app).get('/categories')
    expect(res.status).toBe(200)
    const men = res.body.find((c) => c.gender === 'men')
    const women = res.body.find((c) => c.gender === 'women')
    expect(men.subcategories.map((s) => s.name)).toEqual(expect.arrayContaining(
      ['T-Shirts', 'Shirts', 'Hoodies and Sweatshirts', 'Jackets and Coats', 'Sweaters', 'Jeans',
        'Trousers and Pants', 'Shorts', 'Sportswear', 'Formal Wear', 'Traditional Wear']))
    expect(men.subcategories).toHaveLength(11)
    expect(women.subcategories.map((s) => s.name)).toEqual(expect.arrayContaining(
      ['Tops and T-Shirts', 'Shirts and Blouses', 'Dresses', 'Skirts', 'Traditional Wear']))
    expect(women.subcategories).toHaveLength(12)
  })

  it('lets the admin manage subcategories, and refuses to delete one that has products', async () => {
    const cats = (await request(app).get('/admin/categories').set(bearer(admin))).body
    const men = cats.find((c) => c.gender === 'men')
    const created = await request(app).post('/subcategories').set(bearer(admin)) // wrong path on purpose
    expect(created.status).toBe(404)

    const add = await request(app).post('/admin/subcategories').set(bearer(admin))
      .send({ categoryId: men.id, name: 'Socks and Underwear' })
    expect(add.status).toBe(201)
    const dup = await request(app).post('/admin/subcategories').set(bearer(admin))
      .send({ categoryId: men.id, name: 'Socks and Underwear' })
    expect(dup.status).toBe(409)

    const publicTree = (await request(app).get('/categories')).body.find((c) => c.gender === 'men')
    expect(publicTree.subcategories.find((s) => s.slug === 'socks-and-underwear')).toBeTruthy()

    await createProduct(app, admin, { data: { subcategoryId: add.body.id, title: 'Socks 3-pack' } })
    const del = await request(app).delete(`/admin/subcategories/${add.body.id}`).set(bearer(admin))
    expect(del.status).toBe(409)
  })
})

describe('Admin product management', () => {
  it('validates input (422) before touching the database', async () => {
    const res = await request(app).post('/admin/products').set(bearer(admin))
      .send({ title: 'x', price: -5, subcategoryId: 'abc', variants: [] })
    expect(res.status).toBe(422)
    expect(res.body.errors.length).toBeGreaterThan(1)
  })

  it('rejects duplicate size/color variants and unknown subcategories', async () => {
    const dupVariants = await request(app).post('/admin/products').set(bearer(admin)).send(
      await sampleProduct({ data: { variants: [{ size: 'M', color: 'red', stock: 1 }, { size: 'm', color: 'RED', stock: 2 }] } }))
    expect(dupVariants.status).toBe(422)
    const badSub = await request(app).post('/admin/products').set(bearer(admin))
      .send(await sampleProduct({ data: { subcategoryId: 999999 } }))
    expect(badSub.status).toBe(400)
  })

  it('creates, lists, filters, searches, edits, hides and deletes a product — reflected on the storefront', async () => {
    await pool.query('DELETE FROM products') // isolate from products created by earlier tests
    const product = await createProduct(app, admin)
    expect(product.price).toBe(1299.5)
    expect(product.gender).toBe('men')
    expect(product.inventory).toHaveLength(2)
    expect(product.totalStock).toBe(7)

    // storefront sees it
    let list = await request(app).get('/products?gender=men')
    expect(list.body.map((p) => p.id)).toContain(product.id)
    expect((await request(app).get('/products?gender=women')).body).toHaveLength(0)
    expect((await request(app).get('/products?subcategory=t-shirts&gender=men')).body).toHaveLength(1)
    expect((await request(app).get('/products?search=cotton')).body).toHaveLength(1)
    expect((await request(app).get('/products?search=zzzz')).body).toHaveLength(0)
    expect((await request(app).get('/products?new=true')).body).toHaveLength(1)
    expect((await request(app).get('/products?gender=kids')).status).toBe(422)

    // edit price + stock + move to another subcategory
    const shirts = await firstSubcategoryId('men')
    const [[row]] = await pool.query("SELECT id FROM subcategories WHERE slug = 'shirts' AND category_id = 1")
    const edit = await request(app).put(`/admin/products/${product.id}`).set(bearer(admin)).send(
      await sampleProduct({ data: {
        title: 'Classic Shirt', price: 1999, subcategoryId: row.id,
        variants: [{ size: 'M', color: 'blue', stock: 9 }, { size: 'XL', color: 'white', stock: 1 }]
      } }))
    expect(edit.status).toBe(200)
    expect(edit.body.product.subcategorySlug).toBe('shirts')
    expect(edit.body.product.totalStock).toBe(10)
    expect(edit.body.product.inventory.map((v) => v.size).sort()).toEqual(['M', 'XL'])
    expect(shirts).toBeGreaterThan(0)

    const detail = await request(app).get(`/products/${product.id}`)
    expect(detail.body.price).toBe(1999)
    expect(detail.body.currency).toBe('NPR')
    const stock = await request(app).get(`/products/${product.id}/stock`)
    expect(stock.body.total_stock).toBe(10)

    // quick stock edit
    const inv = edit.body.product.inventory.find((v) => v.size === 'XL')
    const st = await request(app).patch(`/admin/inventory/${inv.id}`).set(bearer(admin)).send({ stock: 0 })
    expect(st.status).toBe(200)
    expect(st.body.product.totalStock).toBe(9)
    expect((await request(app).patch(`/admin/inventory/${inv.id}`).set(bearer(admin)).send({ stock: -1 })).status).toBe(422)

    // availability switch hides it from the store but not from the admin
    await request(app).patch(`/admin/products/${product.id}/active`).set(bearer(admin)).send({ isActive: false })
    expect((await request(app).get(`/products/${product.id}`)).status).toBe(404)
    expect((await request(app).get('/products')).body.map((p) => p.id)).not.toContain(product.id)
    expect((await request(app).get(`/admin/products/${product.id}`).set(bearer(admin))).status).toBe(200)
    const adminList = await request(app).get('/admin/products?status=inactive').set(bearer(admin))
    expect(adminList.body.total).toBe(1)

    // delete
    expect((await request(app).delete(`/admin/products/${product.id}`).set(bearer(admin))).status).toBe(200)
    expect((await request(app).get(`/admin/products/${product.id}`).set(bearer(admin))).status).toBe(404)
  })

  it('returns 404 for unknown product ids and 422 for garbage ids', async () => {
    expect((await request(app).get('/products/999999')).status).toBe(404)
    expect((await request(app).get('/products/abc')).status).toBe(422)
  })

  it('rejects non-image uploads and accepts a real PNG', async () => {
    const fake = await request(app).post('/admin/uploads').set(bearer(admin))
      .attach('images', Buffer.from('<?php echo 1; ?> not an image at all'), { filename: 'x.png', contentType: 'image/png' })
    expect(fake.status).toBe(400)
    const wrongType = await request(app).post('/admin/uploads').set(bearer(admin))
      .attach('images', Buffer.from('hello'), { filename: 'x.txt', contentType: 'text/plain' })
    expect(wrongType.status).toBe(400)

    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
    const ok = await request(app).post('/admin/uploads').set(bearer(admin))
      .attach('images', png, { filename: 'p.png', contentType: 'image/png' })
    expect(ok.status).toBe(201)
    expect(ok.body.urls[0]).toMatch(/^\/uploads\/products\/.+\.png$/)
    const served = await request(app).get(ok.body.urls[0])
    expect(served.status).toBe(200)
    expect(served.headers['content-type']).toMatch(/image\/png/)
  })

  it('shows dashboard statistics', async () => {
    const res = await request(app).get('/admin/dashboard').set(bearer(admin))
    expect(res.status).toBe(200)
    expect(res.body.currency).toBe('NPR')
    expect(res.body.salesLast14Days).toHaveLength(14)
    expect(res.body.totals).toHaveProperty('revenue')
  })
})
