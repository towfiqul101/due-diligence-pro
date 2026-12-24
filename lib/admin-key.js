import { timingSafeEqual } from 'crypto'

// The admin key counts only when it is sent as the x-admin-key header.
// Never read it from the address: addresses are kept in logs and browser history.
export function adminKeyOk(sent, secret = process.env.DD_ADMIN_SECRET) {
  const want = Buffer.from(secret || '')
  const got = Buffer.from(String(sent || ''))
  return want.length > 0 && got.length === want.length && timingSafeEqual(got, want)
}

export function checkAdmin(req) {
  return adminKeyOk(req.headers.get('x-admin-key'))
}
