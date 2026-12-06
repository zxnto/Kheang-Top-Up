// Sellers: people you trust to top up players for their own customers.
// Each seller has a secret key and a discount off the ROS LD store price.
// They pay every order with ABA KHQR (your ABA payment link); when ABA approves it the diamonds are sent.
import { createHash, randomInt } from 'node:crypto';
import { db, now } from './db.js';
import { listPacks, queueDelivery, UserError } from './orders.js';
import * as rosld from './rosld.js';
import { openKhqrOrder, scanned } from './khqr.js';
import { sealKey, openKey } from './keyvault.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
const hashKey = (k) => createHash('sha256').update(k, 'utf8').digest('hex');

function newKey() {
  let s = 'ks_';
  for (let i = 0; i < 32; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

export const MAX_DISCOUNT = 35; // your own ROS LD discount; prices never go below your cost anyway

function cleanDiscount(v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || n < 0 || n > MAX_DISCOUNT) throw new UserError('bad_discount');
  return n;
}

// ------------------------------------------------------------------ auth

const failedTries = new Map(); // ip -> count (reset every 10 min)
setInterval(() => failedTries.clear(), 10 * 60_000).unref();

/** Express middleware: "Authorization: Bearer ks_..." -> req.seller */
export function sellerAuth(req, res, next) {
  if ((failedTries.get(req.ip) || 0) >= 20) return res.status(429).json({ error: 'slow_down' });
  const m = /^Bearer\s+(ks_[A-Za-z0-9]{32})$/.exec(req.get('authorization') || '');
  const s = m && db.prepare('SELECT * FROM sellers WHERE key_hash = ?').get(hashKey(m[1]));
  if (!s || !s.active) {
    failedTries.set(req.ip, (failedTries.get(req.ip) || 0) + 1);
    return res.status(401).json({ error: s ? 'seller_disabled' : 'bad_key' });
  }
  db.prepare('UPDATE sellers SET last_used = ? WHERE id = ?').run(now(), s.id);
  req.seller = s;
  next();
}

// ------------------------------------------------------------------ prices

/** Packs with this seller's price: store price minus their discount, never below your cost. */
export async function sellerPacks(seller) {
  return (await listPacks()).map((p) => ({
    id: p.id,
    diamonds: p.diamonds,
    store_price_cents: p.store_price_cents,
    seller_price_cents: Math.max(p.cost_cents, Math.round(p.store_price_cents * (1 - seller.discount_pct / 100))),
    cost_cents: p.cost_cents,
  }));
}

export const publicSeller = (s) => ({
  id: s.id, name: s.name, discount_pct: s.discount_pct,
});

// ------------------------------------------------------------------ paying one order with ABA KHQR

const MAX_OPEN_PER_SELLER = 2;

/**
 * Order a pack and pay it with ABA KHQR. ref = the seller's own id for this purchase, so a double click
 * returns the first order instead of opening a second QR. Returns the order with its QR picture.
 */
export async function sellerKhqrOrder(seller, playerId, packId, ref) {
  if (!/^[A-Za-z0-9._:-]{1,40}$/.test(ref)) throw new UserError('bad_ref');
  const dup = db.prepare('SELECT * FROM orders WHERE seller_id = ? AND seller_ref = ?').get(seller.id, ref);
  if (dup) return dup;
  const open = db.prepare(`SELECT COUNT(*) n FROM orders WHERE seller_id = ? AND pay_method = 'aba_khqr'
                           AND status = 'pending' AND expires > ?`).get(seller.id, now()).n;
  if (open >= MAX_OPEN_PER_SELLER) throw new UserError('khqr_too_many', 429);

  const pack = (await sellerPacks(seller)).find((p) => p.id === packId);
  if (!pack) throw new UserError('bad_pack');
  const player = await rosld.getPlayer(playerId);
  if (!player) throw new UserError('player_not_found', 404);
  return openKhqrOrder({ player, pack, priceCents: pack.seller_price_cents, sellerId: seller.id, ref });
}

export const sellerOrderView = (o) => ({
  id: o.id, ref: o.seller_ref, order_ref: o.tran_id, status: o.status, pay_method: o.pay_method || 'aba_khqr',
  player_id: o.player_id, nickname: o.nickname, pack: o.pack, diamonds: o.diamonds,
  price_cents: o.amount_cents, created: o.created, delivered_at: o.delivered_at,
  ...(o.pay_method === 'aba_khqr' && o.status === 'pending'
    ? { qr_image: o.qr_image, expires: o.expires, now: now(), scanned: scanned.has(o.id) } : {}),
});

export function sellerOrder(sellerId, id) {
  const o = db.prepare('SELECT * FROM orders WHERE id = ? AND seller_id = ?').get(id, sellerId);
  if (!o) throw new UserError('not_found', 404);
  return sellerOrderView(o);
}

export function sellerOrders(sellerId, limit = 50) {
  return db.prepare('SELECT * FROM orders WHERE seller_id = ? ORDER BY id DESC LIMIT ?').all(sellerId, limit).map(sellerOrderView);
}

// ------------------------------------------------------------------ admin

export function listSellers() {
  return db.prepare(`
    SELECT s.id, s.name, s.key_hint, s.key_enc IS NOT NULL AS key_saved, s.discount_pct, s.active, s.created, s.last_used,
           COUNT(o.id) AS orders, COALESCE(SUM(CASE WHEN o.status = 'delivered' THEN o.amount_cents END), 0) AS sold_cents
    FROM sellers s LEFT JOIN orders o ON o.seller_id = s.id
    GROUP BY s.id ORDER BY s.id DESC`).all();
}

/** Returns { seller, key }. The key is shown once and never stored. */
export function createSeller(name, discountPct) {
  name = String(name || '').trim().slice(0, 60);
  if (!name) throw new UserError('bad_name');
  const key = newKey();
  const info = db.prepare('INSERT INTO sellers (name, key_hash, key_hint, key_enc, discount_pct, created) VALUES (?, ?, ?, ?, ?, ?)')
    .run(name, hashKey(key), key.slice(-4), sealKey(key), cleanDiscount(discountPct), now());
  return { seller: db.prepare('SELECT * FROM sellers WHERE id = ?').get(info.lastInsertRowid), key };
}

export function newSellerKey(id) {
  const key = newKey();
  const ch = db.prepare('UPDATE sellers SET key_hash = ?, key_hint = ?, key_enc = ? WHERE id = ?').run(hashKey(key), key.slice(-4), sealKey(key), id);
  if (!ch.changes) throw new UserError('not_found', 404);
  return key;
}

/** The seller's current key for "Copy key" in /admin. Keys made before this feature were never saved. */
export function sellerKey(id) {
  const s = db.prepare('SELECT key_enc, key_hash FROM sellers WHERE id = ?').get(id);
  if (!s) throw new UserError('not_found', 404);
  const key = s.key_enc ? openKey(s.key_enc) : null;
  if (!key || hashKey(key) !== s.key_hash) throw new UserError('key_not_saved', 404);
  return key;
}

export function updateSeller(id, { name, discount_pct, active }) {
  const s = db.prepare('SELECT * FROM sellers WHERE id = ?').get(id);
  if (!s) throw new UserError('not_found', 404);
  db.prepare('UPDATE sellers SET name = ?, discount_pct = ?, active = ? WHERE id = ?').run(
    name !== undefined ? String(name).trim().slice(0, 60) || s.name : s.name,
    discount_pct !== undefined ? cleanDiscount(discount_pct) : s.discount_pct,
    active !== undefined ? (active ? 1 : 0) : s.active,
    id,
  );
}
