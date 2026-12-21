// Pure helpers shared by client, server routes and tests. No secrets here.

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Decode(s) {
  let bits = 0, value = 0; const out = [];
  for (const ch of s) {
    const idx = B32.indexOf(ch);
    if (idx < 0) return null;
    value = (value << 5) | idx; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 0xff); bits -= 8; }
  }
  return Buffer.from(out);
}
function crc16(buf) { // CRC16-XMODEM, as Stellar StrKey uses
  let crc = 0;
  for (const b of buf) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc;
}
// A Stellar account address: G + 55 base32 chars, version byte 48, CRC16 checksum.
export function isValidStellarAddress(addr) {
  if (typeof addr !== 'string') return false;
  const a = addr.trim();
  if (!/^G[A-Z2-7]{55}$/.test(a)) return false;
  const raw = base32Decode(a);
  if (!raw || raw.length !== 35 || raw[0] !== 48) return false;
  const body = raw.subarray(0, 33);
  const check = raw[33] | (raw[34] << 8); // little-endian
  return crc16(body) === check;
}
export function shortAddress(addr) {
  return addr && addr.length > 12 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr || '';
}

// Memo format (28-byte Stellar text memo limit): kp:<potId>:<name-slug>
export function memoFor(potId, name) {
  const slug = String(name || 'anon').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'anon';
  return `kp:${potId}:${slug}`.slice(0, 28);
}
export function parseMemo(memo) {
  if (typeof memo !== 'string') return null;
  const m = memo.trim().match(/^kp:([a-z0-9]{4,16}):([a-z0-9][a-z0-9-]*)$/i);
  if (!m) return null;
  return { potId: m[1].toLowerCase(), slug: m[2].toLowerCase() };
}
export function nameForSlug(members, slug) {
  const hit = (members || []).find(m => memoFor('x', m.name).slice(5) === slug);
  return hit ? hit.name : slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// Merge freshly-synced payments into contributions, deduped by tx hash.
export function mergeContributions(existing, incoming) {
  const seen = new Set((existing || []).map(c => c.hash));
  const added = [];
  for (const c of incoming || []) {
    if (!c.hash || seen.has(c.hash)) continue;
    seen.add(c.hash); added.push(c);
  }
  return { contributions: [...(existing || []), ...added], added };
}

export function newPotId(rand = Math.random) {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 8 }, () => chars[Math.floor(rand() * chars.length)]).join('');
}
export const isPotId = id => typeof id === 'string' && /^[a-z0-9]{4,16}$/.test(id);
