// The admin key counts only as the x-admin-key header, and the API sends no cross-site headers.
// Run: npm test
import test from 'node:test'
import assert from 'node:assert'
import fs from 'node:fs'
import { adminKeyOk, checkAdmin } from '../lib/admin-key.js'
import legacyAdmin from '../api/admin.js'

const SECRET = 'test-admin-secret-123'
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('adminKeyOk: only the exact key passes', () => {
  assert.strictEqual(adminKeyOk(SECRET, SECRET), true)
  assert.strictEqual(adminKeyOk('test-admin-secret-124', SECRET), false)
  assert.strictEqual(adminKeyOk(SECRET + 'x', SECRET), false)
  assert.strictEqual(adminKeyOk('', SECRET), false)
  assert.strictEqual(adminKeyOk(null, SECRET), false)
  assert.strictEqual(adminKeyOk(undefined, SECRET), false)
})

test('adminKeyOk: no secret set on the server → nothing passes, not even an empty key', () => {
  assert.strictEqual(adminKeyOk('', ''), false)
  assert.strictEqual(adminKeyOk('', undefined), false)
  assert.strictEqual(adminKeyOk(null, null), false)
  assert.strictEqual(adminKeyOk('undefined', undefined), false)
})

test('checkAdmin: reads the header, never the address', () => {
  process.env.DD_ADMIN_SECRET = SECRET
  const req = (headers, url) => ({ headers: new Headers(headers), url })
  assert.strictEqual(checkAdmin(req({ 'x-admin-key': SECRET }, 'https://x.test/api/dd-pro/admin/tenants')), true)
  assert.strictEqual(checkAdmin(req({}, 'https://x.test/api/dd-pro/admin/tenants?key=' + SECRET)), false)
  assert.strictEqual(checkAdmin(req({ 'x-admin-key': 'nope' }, 'https://x.test/api/dd-pro/admin/tenants?key=' + SECRET)), false)
})

const routes = [
  'app/api/dd-pro/admin/tenants/route.js',
  'app/api/dd-pro/admin/tenants/[id]/route.js',
  'app/api/dd-pro/embed-codes/route.js',
  'app/api/dd-pro/setup-fields/route.js',
  'app/api/dd-pro/verify-fields/route.js',
]
for (const file of routes) {
  test(`${file}: uses the shared check and has none of its own`, () => {
    const src = read(file)
    assert.match(src, /import \{ checkAdmin \} from '@\/lib\/admin-key'/)
    assert.doesNotMatch(src, /function checkAdmin/)
    assert.doesNotMatch(src, /searchParams\.get\('key'\)/)
    assert.doesNotMatch(src, /DD_ADMIN_SECRET/)
  })
}

test('admin page: the key goes in a header, never in an address', () => {
  const src = read('app/admin/page.js')
  assert.doesNotMatch(src, /[?&]key=/)
  assert.doesNotMatch(src, /\.get\('key'\)/)
  assert.match(src, /'x-admin-key': adminKey/)
})

function callLegacy({ headers = {}, query = {} } = {}) {
  const res = {
    statusCode: 200, body: undefined,
    status(c) { this.statusCode = c; return this },
    json(b) { this.body = b; return this },
    end() { return this },
  }
  legacyAdmin({ method: 'GET', headers, query }, res)
  return res
}

test('api/admin: the key in the address does not count', () => {
  process.env.DD_ADMIN_KEY = SECRET
  assert.strictEqual(callLegacy({ query: { key: SECRET } }).statusCode, 401)
  assert.strictEqual(callLegacy({ headers: { 'x-admin-key': 'test-admin-secret-124' } }).statusCode, 401)
  assert.strictEqual(callLegacy({ headers: { 'x-admin-key': SECRET } }).statusCode, 200)
})

test('api/admin: no key set on the server → 401, even with an empty key', () => {
  delete process.env.DD_ADMIN_KEY
  assert.strictEqual(callLegacy({ headers: { 'x-admin-key': '' } }).statusCode, 401)
  assert.strictEqual(callLegacy().statusCode, 401)
})

test('no cross-site headers: other websites cannot read API answers in a browser', () => {
  assert.doesNotMatch(read('vercel.json'), /Access-Control/i)
  assert.doesNotMatch(read('api/prefill.js'), /Access-Control/i)
})
