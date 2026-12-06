// Order life cycle:
//   pending (KHQR shown) -> paid (PayWay approved) -> delivering -> delivered
//   pending -> expired (QR timed out unpaid)
//   delivering -> failed (ROS LD refused for good, e.g. player gone: refund by hand or "Retry send")
//   seller orders (pay_method aba_khqr) follow the same path; they become "paid" when ABA approves
//   the KHQR or you click "Confirm paid" in /admin.
import { randomBytes } from 'node:crypto';
import { db, now } from './db.js';
import { config } from './config.js';
import * as rosld from './rosld.js';
import * as payway from './payway.js';

const get = db.prepare('SELECT * FROM orders WHERE id = ?');
const byToken = db.prepare('SELECT * FROM orders WHERE token = ?');
const byTran = db.prepare('SELECT * FROM orders WHERE tran_id = ?');

export const getOrderByToken = (t) => byToken.get(t);
export const getOrderByTran = (t) => byTran.get(t);
export const getOrder = (id) => get.get(id);

/** Packs for sale: ROS LD packs + your selling price from config/packs.json */
export async function listPacks() {
  const packs = await rosld.getPacks();
  return packs
    .filter((p) => !config.packPrices[p.id]?.hidden)
    .map((p) => ({
      id: p.id,
      diamonds: p.diamonds,
      price_cents: config.packPrices[p.id]?.price_cents ?? p.price_cents, // what the customer pays
      store_price_cents: p.price_cents, // ROS LD store price, shown crossed out
      cost_cents: p.cost_cents,
    }));
}

function newTranId() {
  // <= 20 chars for PayWay, only [A-Za-z0-9] so it is also a valid ROS LD ref
  return 'T' + Date.now().toString(36).toUpperCase() + randomBytes(3).toString('hex').toUpperCase();
}

export class UserError extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}

export async function createOrder(playerId, packId) {
  if (!config.payway.enabled) throw new UserError('payments_unavailable', 503);
  const pack = (await listPacks()).find((p) => p.id === packId);
  if (!pack) throw new UserError('bad_pack');
  const player = await rosld.getPlayer(playerId);
  if (!player) throw new UserError('player_not_found', 404);

  const tranId = newTranId();
  const token = randomBytes(18).toString('base64url');
  const qr = await payway.generateQr({
    tranId,
    amountCents: pack.price_cents,
    itemName: `${pack.diamonds} diamonds - ID ${playerId}`.slice(0, 60),
    callbackUrl: `${config.publicUrl}/api/payway/callback`,
  });

  const t = now();
  const info = db.prepare(`
    INSERT INTO orders (token, tran_id, player_id, nickname, pack, diamonds, amount_cents, cost_cents,
                        status, qr_image, qr_string, deeplink, created, expires, last_check, pay_method)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, 'payway')`).run(
    token, tranId, player.id, player.nickname, pack.id, pack.diamonds, pack.price_cents, pack.cost_cents,
    qr.qrImage, qr.qrString, qr.deeplink || null, t, t + config.payway.lifetimeMin * 60, t,
  );
  return get.get(info.lastInsertRowid);
}

// ------------------------------------------------------------------ payment check

const checking = new Set();

/** Ask PayWay about a pending order; if paid, queue the delivery. Never throws. */
export async function refreshPayment(order, minGapSec = 3) {
  if (order.status !== 'pending' || order.pay_method === 'aba_khqr' || checking.has(order.id)) return;
  if (now() - order.last_check < minGapSec) return;
  checking.add(order.id);
  try {
    db.prepare('UPDATE orders SET last_check = ? WHERE id = ?').run(now(), order.id);
    const r = await payway.checkTransaction(order.tran_id);
    if (r.state === 'approved') {
      if (r.paidCents < order.amount_cents) {
        db.prepare(`UPDATE orders SET status = 'failed', paid_at = ?, apv = ?, error = ? WHERE id = ? AND status = 'pending'`)
          .run(now(), r.apv || null, `Paid ${r.paidCents} cents, expected ${order.amount_cents}`, order.id);
        return;
      }
      const ch = db.prepare(`UPDATE orders SET status = 'paid', paid_at = ?, apv = ?, error = NULL WHERE id = ? AND status = 'pending'`)
        .run(now(), r.apv || null, order.id);
      if (ch.changes) queueDelivery(order.id);
    } else if (now() > order.expires + 120) {
      // QR is dead and PayWay still says unpaid: close it.
      db.prepare(`UPDATE orders SET status = 'expired' WHERE id = ? AND status = 'pending'`).run(order.id);
    }
  } catch (e) {
    console.error(`[payway] check ${order.tran_id}:`, e.message);
  } finally {
    checking.delete(order.id);
  }
}

// ------------------------------------------------------------------ delivery

// ROS LD runs one top-up at a time per account, so deliveries go through one queue.
let chain = Promise.resolve();
const queued = new Set();

export function queueDelivery(orderId) {
  if (queued.has(orderId)) return;
  queued.add(orderId);
  chain = chain.then(() => deliver(orderId)).catch((e) => console.error('[deliver]', e)).finally(() => queued.delete(orderId));
}

const PERMANENT = new Set(['player_not_found', 'bad_player_id', 'bad_pack', 'bad_ref', 'bad_request', 'ref_used']);

async function deliver(orderId) {
  const claim = db.prepare(`UPDATE orders SET status = 'delivering', attempts = attempts + 1 WHERE id = ? AND status = 'paid'`).run(orderId);
  if (!claim.changes) return;
  const o = get.get(orderId);

  const done = (t) => db.prepare(`UPDATE orders SET status = 'delivered', delivered_at = ?, rosld_order_id = ?, nickname = COALESCE(?, nickname), cost_cents = COALESCE(?, cost_cents), error = NULL WHERE id = ?`)
    .run(now(), t.order_id ?? null, t.nickname ?? null, t.cost_cents ?? null, orderId);
  const retryLater = (msg) => db.prepare(`UPDATE orders SET status = 'paid', error = ? WHERE id = ?`).run(msg, orderId);
  const fail = (msg) => db.prepare(`UPDATE orders SET status = 'failed', error = ? WHERE id = ?`).run(msg, orderId);

  try {
    const t = await rosld.sendTopup(o.player_id, o.pack, o.tran_id);
    done(t);
    console.log(`[deliver] ${o.tran_id}: ${o.diamonds} diamonds -> ${o.player_id}`);
  } catch (e) {
    console.error(`[deliver] ${o.tran_id}: ${e.httpStatus} ${e.code} ${e.message}`);
    if (PERMANENT.has(e.code)) return fail(`${e.code}: ${e.message}`);
    if (e.httpStatus === 0 || e.httpStatus >= 500) {
      // Timeout / 502: it may have gone through. Ask before retrying (docs: GET /topups/{ref}).
      try {
        const t = await rosld.getTopup(o.tran_id);
        if (t) return done(t);
      } catch { /* still unknown: retry later with the same ref */ }
    }
    retryLater(`${e.code}: ${e.message}`);
  }
}

// ------------------------------------------------------------------ background worker

export function startWorker() {
  const tick = async () => {
    // Customers who closed the page: keep checking their QR until it expires.
    const pending = db.prepare(`SELECT * FROM orders WHERE status = 'pending' AND COALESCE(pay_method, 'payway') = 'payway' AND last_check < ? ORDER BY id LIMIT 20`).all(now() - 10);
    for (const o of pending) await refreshPayment(o, 10);
    // ABA KHQR orders whose QR is long gone (e.g. the site restarted while it was open): close them.
    // A payment you see in the ABA app can still be confirmed by hand in /admin.
    db.prepare(`UPDATE orders SET status = 'expired' WHERE status = 'pending' AND pay_method = 'aba_khqr' AND expires < ?`).run(now() - 120);
    // Paid but not delivered yet (ROS LD was down, rate limit, ...): retry.
    const paid = db.prepare(`SELECT id FROM orders WHERE status = 'paid' ORDER BY id LIMIT 20`).all();
    for (const { id } of paid) queueDelivery(id);
  };
  setInterval(() => tick().catch((e) => console.error('[worker]', e)), 15_000);
  tick().catch((e) => console.error('[worker]', e));
}

/** What the customer's browser may see about an order. */
export function publicOrder(o) {
  return {
    status: o.status,
    player_id: o.player_id,
    nickname: o.nickname,
    pack: o.pack,
    diamonds: o.diamonds,
    amount_cents: o.amount_cents,
    expires: o.expires,
    now: now(),
    ...(o.status === 'pending' ? { qr_image: o.qr_image, deeplink: o.deeplink } : {}),
    ref: o.tran_id,
  };
}
