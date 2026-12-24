// Sign-ups are closed: the route creates nothing and the page has no form.
// Run: npm test
import test from 'node:test'
import assert from 'node:assert'
import fs from 'node:fs'
import { POST } from '../app/api/dd-pro/signup/route.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('signup route: answers 404 whatever is sent, and touches no database', async () => {
  const sent = { slug: 'any-firm', firm_name: 'Any Firm', owner_email: 'a@b.test', owner_user_id: '00000000-0000-4000-8000-000000000000' }
  const res = await POST(new Request('https://x.test/api/dd-pro/signup', { method: 'POST', body: JSON.stringify(sent) }))
  assert.strictEqual(res.status, 404)
  assert.deepStrictEqual(await res.json(), { error: 'Not found' })
  const src = read('app/api/dd-pro/signup/route.js')
  assert.doesNotMatch(src, /supabase/i)
  assert.doesNotMatch(src, /\.insert\(/)
})

test('signup page: a notice only, no form and no account creation', () => {
  const src = read('app/signup/page.js')
  assert.doesNotMatch(src, /signUp\(/)
  assert.doesNotMatch(src, /fetch\(/)
  assert.doesNotMatch(src, /<form|<input/)
  assert.match(src, /Sign-ups are closed/)
  assert.match(src, /href="\/login"/)
})
