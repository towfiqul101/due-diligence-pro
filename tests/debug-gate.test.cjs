// The diagnostic endpoints and the retired wizard endpoints answer 404 to anyone without the admin secret.
// Run: npm test
const test = require('node:test')
const assert = require('node:assert')

const SECRET = 'test-admin-secret-123'
const endpoints = {
  'debug-fields': require('../api/debug-fields.js'),
  'test-connection': require('../api/test-connection.js'),
  lookup: require('../api/lookup.js'),
  prefill: require('../api/prefill.js'),
  pdf: require('../api/pdf.js'),
  submit: require('../api/submit.js'),
  'wizard/client': require('../api/wizard/client.js'),
  'wizard/preparer': require('../api/wizard/preparer.js'),
}
const method = name => (name === 'submit' ? 'POST' : 'GET')
const page = name => name.startsWith('wizard/') // these two answer a short text, not JSON
// What a real caller sends: must not get anywhere without the key.
const asked = { loc: 'anyLocation', locationId: 'anyLocation', contactId: 'anyContact', email: 'a@b.test' }
const body = { locationId: 'anyLocation', mode: 'client', contact: { email: 'a@b.test' }, answers: {} }

function call(name, { headers = {}, query = {}, body: sent } = {}) {
  const res = {
    statusCode: 200, body: undefined,
    status(c) { this.statusCode = c; return this },
    json(b) { this.body = b; return this },
    send(b) { this.body = b; return this },
    setHeader() {}, end() { return this },
  }
  return Promise.resolve(endpoints[name]({ method: method(name), headers, query, body: sent }, res)).then(() => res)
}

// No network in tests: a call that gets past the gate must not reach anything real.
const realFetch = global.fetch
test.before(() => {
  global.fetch = async () => { throw new Error('network is off in tests') }
  delete process.env.NEXT_PUBLIC_SUPABASE_URL; delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_ROLE_KEY
})
test.after(() => { global.fetch = realFetch })

for (const name of Object.keys(endpoints)) {
  test(`${name}: no key → 404`, async () => {
    process.env.DD_ADMIN_SECRET = SECRET
    const res = await call(name, { query: asked, body })
    assert.strictEqual(res.statusCode, 404)
    if (page(name)) assert.match(String(res.body), /no longer in use/)
    else assert.deepStrictEqual(res.body, { error: 'Not found' })
  })

  test(`${name}: wrong key → 404`, async () => {
    process.env.DD_ADMIN_SECRET = SECRET
    const res = await call(name, { headers: { 'x-admin-key': 'test-admin-secret-124' } })
    assert.strictEqual(res.statusCode, 404)
  })

  test(`${name}: the key in the address does not count → 404`, async () => {
    process.env.DD_ADMIN_SECRET = SECRET
    const res = await call(name, { query: { key: SECRET, 'x-admin-key': SECRET } })
    assert.strictEqual(res.statusCode, 404)
  })

  test(`${name}: no secret set on the server → 404, even with an empty key`, async () => {
    delete process.env.DD_ADMIN_SECRET
    const res = await call(name, { headers: { 'x-admin-key': '' } })
    assert.strictEqual(res.statusCode, 404)
  })

  test(`${name}: the right key gets past the gate`, async () => {
    process.env.DD_ADMIN_SECRET = SECRET
    const res = await call(name, { headers: { 'x-admin-key': SECRET } })
    assert.notStrictEqual(res.statusCode, 404)
  })
}

test('test-connection: with the key, no token preview and no raw DD_LOCATIONS value', async () => {
  process.env.DD_ADMIN_SECRET = SECRET
  process.env.DD_LOCATIONS = JSON.stringify([{ locationId: 'loc1', pit: 'pit-should-never-be-printed' }])
  const res = await call('test-connection', { headers: { 'x-admin-key': SECRET } })
  const text = JSON.stringify(res.body)
  assert.ok(!text.includes('pit-should-never-be-printed'))
  assert.ok(!text.includes('pit_preview'))
  assert.strictEqual(res.body.env.DD_LOCATIONS, 'SET')
})
