// Shared-pot store. With Upstash env vars set, pots live in Redis
// (key prefix kolopot:) so an invite link works for anyone. Without
// them, the record rides in an httpOnly cookie (same browser only).
// Secrets (treasurer + demo member keys) stay server-side in Redis,
// or in the httpOnly cookie in fallback mode. They are never returned
// to the client: publicState strips them.
import { readSession } from './session.js';

const URL_ = process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
export const storeMode = () => (URL_ && TOKEN ? 'redis' : 'cookie');

async function redis(cmd) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw new Error('store ' + r.status);
  const d = await r.json();
  if (d.error) throw new Error('store: ' + d.error);
  return d.result;
}
const key = id => `kolopot:pot:${id}`;

export async function loadRecord(req, potId) {
  if (storeMode() === 'redis' && potId) {
    const raw = await redis(['GET', key(potId)]);
    return raw ? JSON.parse(raw) : null;
  }
  const sess = readSession(req);
  if (!sess?.state?.pot) return null;
  if (potId && sess.state.pot.id !== potId) return null;
  return { state: sess.state, secrets: sess.keys };
}

export async function saveRecord(record) {
  if (storeMode() === 'redis') {
    await redis(['SET', key(record.state.pot.id), JSON.stringify(record)]);
  }
  // cookie mode: caller attaches the session cookie via recordResponse
}

export function publicState(record) {
  if (!record) return { pot: null, contributions: [], settlements: [], members: [], store: storeMode() };
  const { state } = record;
  return { ...state, store: storeMode() };
}

export function recordResponse(record) {
  const body = publicState(record);
  if (storeMode() === 'redis') return Response.json(body);
  const value = Buffer.from(JSON.stringify({ state: record.state, keys: record.secrets }), 'utf8').toString('base64url');
  return Response.json(body, {
    headers: { 'Set-Cookie': `kolopot_session=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000` },
  });
}
