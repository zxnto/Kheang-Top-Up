// Seller keys, encrypted, so the admin page can copy a key again later.
// Logins still check the sha256 hash (sellers.key_hash). The encrypted copy (sellers.key_enc) only
// serves "Copy key" in /admin. The secret lives in its own file next to the database and is NOT in the
// daily database backup, so a leaked backup alone does not reveal any keys.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

const file = path.join(path.dirname(config.dbFile), 'seller-keys.secret');

function loadSecret() {
  if (existsSync(file)) {
    const s = Buffer.from(readFileSync(file, 'utf8').trim(), 'hex');
    if (s.length === 32) return s;
    console.warn(`[keys] ${file} is damaged: Copy key works only for keys made from now on.`);
  }
  const s = randomBytes(32);
  writeFileSync(file, s.toString('hex') + '\n', { mode: 0o600 });
  return s;
}
const secret = loadSecret();

/** "v1.<iv>.<tag>.<data>" (base64url), AES-256-GCM */
export function sealKey(key) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', secret, iv);
  const data = Buffer.concat([c.update(key, 'utf8'), c.final()]);
  return ['v1', iv, c.getAuthTag(), data].map((x) => (typeof x === 'string' ? x : x.toString('base64url'))).join('.');
}

/** The key, or null if it was saved with another secret (e.g. after moving to a new server). */
export function openKey(sealed) {
  try {
    const [v, iv, tag, data] = String(sealed || '').split('.');
    if (v !== 'v1') return null;
    const d = createDecipheriv('aes-256-gcm', secret, Buffer.from(iv, 'base64url'));
    d.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([d.update(Buffer.from(data, 'base64url')), d.final()]).toString('utf8');
  } catch {
    return null;
  }
}
