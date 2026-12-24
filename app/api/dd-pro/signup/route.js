// Sign-ups are closed. Accounts are created by the team from the admin page.
export async function POST() {
  return Response.json({ error: 'Not found' }, { status: 404 })
}
