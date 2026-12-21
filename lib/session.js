// Demo session store: state and throwaway testnet keys ride in an
// httpOnly cookie, so the demo works on serverless hosting with no
// database. Testnet only; never use this pattern with real funds.
const NAME = 'kolopot_session';
export function readSession(req) {
  const raw = req.headers.get('cookie') || '';
  const part = raw.split(';').map(s => s.trim()).find(s => s.startsWith(NAME + '='));
  if (!part) return null;
  try { return JSON.parse(Buffer.from(decodeURIComponent(part.slice(NAME.length + 1)), 'base64url').toString('utf8')); }
  catch { return null; }
}
export function sessionResponse(state, keys) {
  const value = Buffer.from(JSON.stringify({ state, keys }), 'utf8').toString('base64url');
  return Response.json(state, { headers: { 'Set-Cookie': `${NAME}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800` } });
}
