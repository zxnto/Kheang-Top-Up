// Orders paid with ABA KHQR from your ABA payment link (src/abalink.js), for sellers (with a key,
// at their discount) and for customers without a key (at the ROS LD store price).
// When ABA's page says "approved", the order becomes paid and the diamonds are sent automatically.
import { randomBytes } from 'node:crypto';
import { db, now } from './db.js';
import { config } from './config.js';
import { listPacks, queueDelivery, UserError } from './orders.js';
import * as rosld from './rosld.js';
import { openCheckout, openCount, CheckoutError } from './abalink.js';

export const scanned = new Set(); // order ids whose QR was scanned in a bank app
const closers = new Map(); // order id -> close() for its open ABA page

/** Mark an ABA KHQR order paid and send the diamonds. how = ABA ref, or "manual" from /admin. */
export function markKhqrPaid(orderId, how) {
  const ch = db.prepare(`UPDATE orders SET status = 'paid', paid_at = ?, apv = ?, error = NULL
                         WHERE id = ? AND pay_method = 'aba_khqr' AND status IN ('pending', 'expired')`)
    .run(now(), String(how || '').slice(0, 80) || null, orderId);
  if (ch.changes) queueDelivery(orderId);
  return ch.changes > 0;
}

/**
 * Close an open QR early (frees a Chrome tab). Only if nobody scanned it yet: a scanned QR stays open
 * until it expires, so a payment that is already on its way is still caught.
 */
export function closeQr(orderId) {
  if (scanned.has(orderId)) return false;
  const close = closers.get(orderId);
  if (close) close();
  return !!close;
}

/** Insert a pending order, show ABA's KHQR for its exact amount, return the order (with qr_image). */
export async function openKhqrOrder({ player, pack, priceCents, sellerId = null, ref = null }) {
  if (!config.aba.enabled) throw new UserError('khqr_unavailable', 503);
  const tranId = 'A' + Date.now().toString(36).toUpperCase() + randomBytes(3).toString('hex').toUpperCase();
  const t = now();
  const info = db.prepare(`
    INSERT INTO orders (token, tran_id, player_id, nickname, pack, diamonds, amount_cents, cost_cents,
                        status, created, expires, seller_id, seller_ref, pay_method)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, 'aba_khqr')`).run(
    randomBytes(18).toString('base64url'), tranId, player.id, player.nickname, pack.id, pack.diamonds,
    priceCents, pack.cost_cents, t, t + 600, sellerId, ref,
  );
  const orderId = Number(info.lastInsertRowid);

  let qr;
  try {
    qr = await openCheckout(priceCents, (state, x) => {
      if (state === 'approved') {
        // The record of money ABA approved: keep these log lines.
        console.log(`[aba] APPROVED order ${orderId} ${tranId} ${priceCents} cents, ABA ref ${x.ref || '?'} | ${x.reply}`);
        if (!markKhqrPaid(orderId, x.ref || 'aba')) console.warn(`[aba] order ${orderId} was already paid/closed: check the ABA app, refund by hand if paid twice`);
      } else if (state === 'scanned') {
        scanned.add(orderId);
      } else {
        db.prepare(`UPDATE orders SET status = 'expired', error = COALESCE(error, ?) WHERE id = ? AND status = 'pending'`)
          .run(state === 'failed' ? `ABA stopped the payment (${x.action})` : 'QR expired, not paid', orderId);
      }
      if (state !== 'scanned') {
        closers.delete(orderId);
        setTimeout(() => scanned.delete(orderId), 60_000).unref();
      }
    });
  } catch (e) {
    db.prepare("DELETE FROM orders WHERE id = ? AND status = 'pending'").run(orderId); // never shown, never paid
    if (e instanceof CheckoutError) throw new UserError(e.code, e.status);
    throw e;
  }
  closers.set(orderId, qr.close);
  db.prepare('UPDATE orders SET qr_image = ?, expires = ? WHERE id = ?').run(qr.image, Math.floor(qr.expiresAt / 1000), orderId);
  return db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
}

// ------------------------------------------------------------------ customers without a key

const openByIp = new Map(); // ip -> order id, or 0 while its QR is being made: one open QR per visitor

/** A customer without a seller key: ROS LD store price (no discount), paid with ABA KHQR. */
export async function customerKhqrOrder(ip, playerId, packId) {
  if (!config.aba.enabled) throw new UserError('khqr_unavailable', 503);
  if (openByIp.has(ip)) {
    const id = openByIp.get(ip);
    const o = id && db.prepare('SELECT status, expires FROM orders WHERE id = ?').get(id);
    if (id === 0 || (o && o.status === 'pending' && o.expires > now())) throw new UserError('khqr_one_open', 429);
    openByIp.delete(ip);
  }
  // Keep one Chrome tab free for sellers.
  if (openCount() >= Math.max(1, config.aba.maxOpen - 1)) throw new UserError('khqr_busy', 429);

  const pack = (await listPacks()).find((p) => p.id === packId);
  if (!pack) throw new UserError('bad_pack');
  const player = await rosld.getPlayer(playerId);
  if (!player) throw new UserError('player_not_found', 404);

  openByIp.set(ip, 0);
  try {
    const o = await openKhqrOrder({ player, pack, priceCents: pack.price_cents });
    openByIp.set(ip, o.id);
    return o;
  } catch (e) {
    openByIp.delete(ip);
    throw e;
  }
}

/** The customer pressed Cancel on the QR screen. A late payment is still delivered (status expired, not cancelled). */
export function customerCancel(order) {
  if (order.pay_method !== 'aba_khqr' || order.seller_id || order.status !== 'pending') return false;
  db.prepare(`UPDATE orders SET status = 'expired', error = 'Closed by customer' WHERE id = ? AND status = 'pending'`).run(order.id);
  for (const [ip, id] of openByIp) if (id === order.id) openByIp.delete(ip);
  closeQr(order.id);
  return true;
}

setInterval(() => {
  for (const [ip, id] of openByIp) {
    const o = id && db.prepare('SELECT status FROM orders WHERE id = ?').get(id);
    if (id && (!o || o.status !== 'pending')) openByIp.delete(ip);
  }
}, 60_000).unref();
