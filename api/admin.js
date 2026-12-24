import { timingSafeEqual } from 'crypto'

function getLocations() {
  try { return JSON.parse(process.env.DD_LOCATIONS || '[]'); }
  catch(e) { return []; }
}

export default function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();

  // The key counts only as the x-admin-key header, never in the address.
  const want = Buffer.from(process.env.DD_ADMIN_KEY || '');
  const got = Buffer.from(String(req.headers['x-admin-key'] || ''));
  if (!(want.length > 0 && got.length === want.length && timingSafeEqual(got, want))) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const locations = getLocations().map(loc => ({
    ...loc,
    pit: loc.pit ? '***' + loc.pit.slice(-8) : 'not set'
  }));

  return res.status(200).json({
    total: locations.length,
    active: locations.filter(l => l.active).length,
    locations
  });
}
