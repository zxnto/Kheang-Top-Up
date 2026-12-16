import express from 'express';
import path from 'node:path';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { config, ROOT } from './config.js';
import { db } from './db.js';
import * as rosld from './rosld.js';
import {
  listPacks, createOrder, getOrderByToken, getOrderByTran, getOrder, refreshPayment,
  queueDelivery, publicOrder, startWorker, UserError,
} from './orders.js';
import * as sellers from './sellers.js';
import * as khqr from './khqr.js';
import { warmUp } from './abalink.js';

const app = express();
app.disable('x-powered-by');
if (config.trustProxy) app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }));

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'",
  });
  next();
});

// ---------- tiny per-IP rate limiter ----------
function limit(max, windowSec) {
  const hits = new Map();
  setInterval(() => hits.clear(), windowSec * 1000).unref();
  return (req, res, next) => {
    const n = (hits.get(req.ip) || 0) + 1;
    hits.set(req.ip, n);
    if (n > max) return res.status(429).json({ error: 'slow_down' });
    next();
  };
}

const wrap = (fn) => (req, res) => fn(req, res).catch((e) => {
  if (e instanceof UserError) return res.status(e.status).json({ error: e.code });
  console.error(`[${req.method} ${req.path}]`, e.message);
  res.status(502).json({ error: 'service_unavailable' });
});

const parsePlayerId = (v) => {
  const s = String(v ?? '').trim();
  if (!/^\d{1,12}$/.test(s)) throw new UserError('bad_player_id');
  return Number(s);
};

// ---------- public API ----------
app.get('/api/shop', (req, res) => res.json({
  name: config.shopName,
  payments: config.aba.enabled || config.payway.enabled,
  khqr: config.aba.enabled, // ABA KHQR from your payment link
  key_required: config.keyRequired, // true: only sellers with a key can buy
  help_url: config.helpUrl || undefined, // customer support link (your Telegram)
}));

app.get('/api/packs', wrap(async (req, res) => {
  res.json({ packs: (await listPacks()).map(({ cost_cents, ...p }) => p) });
}));

app.get('/api/players/:id', limit(30, 60), wrap(async (req, res) => {
  const p = await rosld.getPlayer(parsePlayerId(req.params.id));
  if (!p) throw new UserError('player_not_found', 404);
  res.json({ id: p.id, nickname: p.nickname });
}));

app.post('/api/orders', limit(10, 600), wrap(async (req, res) => {
  if (config.keyRequired) throw new UserError('seller_key_required', 403);
  const playerId = parsePlayerId(req.body?.player_id);
  const pack = String(req.body?.pack || '');
  // No seller key: ROS LD store price, paid with ABA KHQR (or PayWay if only that is set up).
  const o = config.aba.enabled ? await khqr.customerKhqrOrder(req.ip, playerId, pack) : await createOrder(playerId, pack);
  res.status(201).json({ token: o.token, ...customerView(o) });
}));

const customerView = (o) => ({
  ...publicOrder(o),
  ...(o.pay_method === 'aba_khqr' ? { aba: true, scanned: khqr.scanned.has(o.id) } : {}),
});

// The customer pressed Cancel on the QR screen.
app.post('/api/orders/:token/cancel', limit(30, 60), wrap(async (req, res) => {
  const o = getOrderByToken(String(req.params.token));
  if (!o) throw new UserError('not_found', 404);
  res.json({ ok: khqr.customerCancel(o) });
}));

app.get('/api/orders/:token', limit(120, 60), wrap(async (req, res) => {
  let o = getOrderByToken(String(req.params.token));
  if (!o) throw new UserError('not_found', 404);
  if (o.status === 'pending') {
    await refreshPayment(o);
    o = getOrderByToken(o.token);
  }
  res.json(customerView(o));
}));

// PayWay calls this when a QR is paid. We never trust the body: it only tells us
// which order to re-check with PayWay's check-transaction API.
app.post('/api/payway/callback', express.urlencoded({ extended: false }), wrap(async (req, res) => {
  const tranId = String(req.body?.tran_id || '');
  const o = tranId && getOrderByTran(tranId);
  if (o) await refreshPayment(o, 0);
  res.json({ ok: true });
}));

// ---------- sellers (key login, every order paid with ABA KHQR) ----------
const sellerApi = express.Router();
sellerApi.use(limit(120, 60), sellers.sellerAuth);

sellerApi.get('/me', wrap(async (req, res) => {
  const packs = (await sellers.sellerPacks(req.seller)).map(({ cost_cents, ...p }) => p);
  res.json({ seller: sellers.publicSeller(req.seller), packs, pay_khqr: config.aba.enabled });
}));

sellerApi.get('/players/:id', wrap(async (req, res) => {
  const p = await rosld.getPlayer(parsePlayerId(req.params.id));
  if (!p) throw new UserError('player_not_found', 404);
  res.json({ id: p.id, nickname: p.nickname });
}));

sellerApi.post('/orders', limit(30, 60), wrap(async (req, res) => {
  const args = [req.seller, parsePlayerId(req.body?.player_id), String(req.body?.pack || ''), String(req.body?.ref || '')];
  const o = await sellers.sellerKhqrOrder(...args);
  res.status(201).json({ order: sellers.sellerOrderView(o) });
}));

sellerApi.get('/orders', wrap(async (req, res) => {
  res.json({ orders: sellers.sellerOrders(req.seller.id) });
}));

sellerApi.get('/orders/:id', wrap(async (req, res) => {
  res.json({ order: sellers.sellerOrder(req.seller.id, Number(req.params.id)) });
}));

app.use('/api/seller', sellerApi);

// ---------- admin ----------
// Login page + session cookie. (Command-line tools may still send the password as HTTP Basic auth.)
const sha = (s) => createHash('sha256').update(String(s), 'utf8').digest();
const passwordOk = (p) => Boolean(config.adminPassword) && timingSafeEqual(sha(p), sha(config.adminPassword));

const SESSION_DAYS = 7;
const sessions = new Map(); // token -> expires (ms). Restarting the site signs you out.
const COOKIE = 'admin_session';

function getCookie(req, name) {
  for (const part of (req.get('cookie') || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return '';
}
function hasSession(req) {
  const tok = getCookie(req, COOKIE);
  const exp = tok && sessions.get(tok);
  if (!exp) return false;
  if (exp < Date.now()) { sessions.delete(tok); return false; }
  return true;
}
function basicOk(req) {
  const [scheme, b64] = (req.get('authorization') || '').split(' ');
  if (scheme !== 'Basic' || !b64) return false;
  return passwordOk(Buffer.from(b64, 'base64').toString().split(':').slice(1).join(':'));
}
const cookieFlags = (req, maxAge) =>
  `Path=/admin; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${req.secure ? '; Secure' : ''}`;

const PUBLIC_ADMIN = new Set(['/login', '/login.js', '/admin.css']);

function adminAuth(req, res, next) {
  if (!config.adminPassword) return res.status(404).send('Not found: set ADMIN_PASSWORD in .env to turn on /admin');
  if (PUBLIC_ADMIN.has(req.path) || hasSession(req) || basicOk(req)) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'login_required' });
  res.redirect(303, '/admin/login');
}

// Everything under /admin (page and API) needs the password, except the login page itself.
app.use('/admin', limit(300, 60), adminAuth);

app.get('/admin/login', (req, res) => res.sendFile(path.join(ROOT, 'admin', 'login.html')));

app.post('/admin/login', limit(10, 15 * 60), (req, res) => {
  if (!passwordOk(req.body?.password ?? '')) {
    console.warn(`[admin] wrong password from ${req.ip}`);
    return res.status(401).json({ error: 'wrong_password' });
  }
  const tok = randomBytes(32).toString('base64url');
  sessions.set(tok, Date.now() + SESSION_DAYS * 86400_000);
  res.set('Set-Cookie', `${COOKIE}=${tok}; ${cookieFlags(req, SESSION_DAYS * 86400)}`).json({ ok: true });
});

app.post('/admin/logout', (req, res) => {
  sessions.delete(getCookie(req, COOKIE));
  res.set('Set-Cookie', `${COOKIE}=; ${cookieFlags(req, 0)}`).json({ ok: true });
});

app.get('/admin/api/summary', wrap(async (req, res) => {
  const counts = db.prepare('SELECT status, COUNT(*) n FROM orders GROUP BY status').all();
  const sales = db.prepare(`SELECT COALESCE(SUM(amount_cents),0) revenue, COALESCE(SUM(cost_cents),0) cost FROM orders WHERE status = 'delivered'`).get();
  let balance = null;
  try { balance = await rosld.getBalance(); } catch (e) { balance = { error: e.message }; }
  res.json({ counts, sales, balance });
}));

app.get('/admin/api/orders', wrap(async (req, res) => {
  const status = String(req.query.status || '');
  const q = String(req.query.q || '').trim();
  // Date range as unix seconds (the admin page turns its local dates into these): from <= created < to
  const from = parseInt(req.query.from, 10);
  const to = parseInt(req.query.to, 10);

  let where = ' WHERE 1=1';
  const args = [];
  if (status) { where += ' AND o.status = ?'; args.push(status); }
  if (q) { where += ' AND (o.tran_id = ? OR CAST(o.player_id AS TEXT) = ?)'; args.push(q, q); }
  if (Number.isFinite(from)) { where += ' AND o.created >= ?'; args.push(from); }
  if (Number.isFinite(to)) { where += ' AND o.created < ?'; args.push(to); }

  const orders = db.prepare(`
    SELECT o.id, o.tran_id, o.player_id, o.nickname, o.pack, o.diamonds, o.amount_cents, o.cost_cents, o.status,
           o.created, o.paid_at, o.delivered_at, o.attempts, o.apv, o.error, o.seller_id, s.name AS seller_name, o.pay_method
    FROM orders o LEFT JOIN sellers s ON s.id = o.seller_id ${where}
    ORDER BY o.id DESC LIMIT 500`).all(...args);
  // Totals for everything that matches (not only the rows shown)
  const totals = db.prepare(`
    SELECT COUNT(*) AS orders,
           COALESCE(SUM(CASE WHEN o.status = 'delivered' THEN 1 END), 0) AS delivered,
           COALESCE(SUM(CASE WHEN o.status = 'delivered' THEN o.diamonds END), 0) AS diamonds,
           COALESCE(SUM(CASE WHEN o.status = 'delivered' THEN o.amount_cents END), 0) AS revenue,
           COALESCE(SUM(CASE WHEN o.status = 'delivered' THEN o.cost_cents END), 0) AS cost
    FROM orders o ${where}`).get(...args);
  res.json({ orders, totals });
}));

// ABA KHQR order you can see in your ABA app but the site did not catch (e.g. it restarted): confirm by hand.
app.post('/admin/api/orders/:id/confirm-paid', wrap(async (req, res) => {
  const o = getOrder(Number(req.params.id));
  if (!o) throw new UserError('not_found', 404);
  if (!khqr.markKhqrPaid(o.id, 'manual')) throw new UserError('not_waiting_for_payment');
  console.log(`[admin] order ${o.id} ${o.tran_id} marked paid by hand (${o.amount_cents} cents)`);
  res.json({ ok: true });
}));
// Cancel an order that will not be delivered: unpaid (pending/expired), or failed (refund the money by hand in ABA).
// A cancelled order can't be confirmed, retried or sent later. Delivered/paid orders can't be cancelled.
app.post('/admin/api/orders/:id/cancel', wrap(async (req, res) => {
  const o = getOrder(Number(req.params.id));
  if (!o) throw new UserError('not_found', 404);
  const ch = db.prepare(`UPDATE orders SET status = 'cancelled', error = ? WHERE id = ? AND status IN ('pending', 'expired', 'failed')`)
    .run(o.paid_at ? 'Cancelled in admin (paid: refund by hand)' : 'Cancelled in admin', o.id);
  if (!ch.changes) throw new UserError('cannot_cancel');
  if (o.pay_method === 'aba_khqr') khqr.closeQr(o.id); // free its Chrome tab (unless the QR was scanned)
  console.log(`[admin] order ${o.id} ${o.tran_id} cancelled (was ${o.status}${o.paid_at ? ', paid' : ''})`);
  res.json({ ok: true });
}));

// Delete an order for good. Only finished ones: expired, cancelled, delivered, refunded, or failed without payment.
// Waiting (pending), paid and delivering orders can't be deleted: cancel them first, or let them finish.
// A deleted delivered order no longer counts in Sales/Profit or the seller's "Sold".
const DELETABLE = `status IN ('expired', 'cancelled', 'delivered', 'refunded') OR (status = 'failed' AND paid_at IS NULL)`;
app.post('/admin/api/orders/:id/delete', wrap(async (req, res) => {
  const o = getOrder(Number(req.params.id));
  if (!o) throw new UserError('not_found', 404);
  const ch = db.prepare(`DELETE FROM orders WHERE id = ? AND (${DELETABLE})`).run(o.id);
  if (!ch.changes) throw new UserError('This order is still open: cancel it first, or wait until it is finished.');
  if (o.pay_method === 'aba_khqr') { khqr.closeQr(o.id); khqr.scanned.delete(o.id); }
  console.log(`[admin] order ${o.id} ${o.tran_id} deleted (was ${o.status}, ${o.amount_cents} cents, player ${o.player_id})`);
  res.json({ ok: true });
}));

app.post('/admin/api/orders/:id/retry', wrap(async (req, res) => {
  const o = getOrder(Number(req.params.id));
  if (!o) throw new UserError('not_found', 404);
  if (o.pay_method === 'aba_khqr' && (o.status === 'pending' || o.status === 'expired')) throw new UserError('use_confirm_paid');
  if (o.status === 'failed' && o.paid_at) {
    db.prepare(`UPDATE orders SET status = 'paid' WHERE id = ?`).run(o.id);
    queueDelivery(o.id);
  } else if (o.status === 'pending' || o.status === 'expired') {
    db.prepare(`UPDATE orders SET status = 'pending', last_check = 0 WHERE id = ?`).run(o.id);
    await refreshPayment(getOrder(o.id), 0);
  } else if (o.status === 'paid') {
    queueDelivery(o.id);
  }
  res.json({ ok: true });
}));

// Sellers
app.get('/admin/api/sellers', wrap(async (req, res) => {
  res.json({ sellers: sellers.listSellers(), max_discount: sellers.MAX_DISCOUNT });
}));
app.post('/admin/api/sellers', wrap(async (req, res) => {
  const { seller, key } = sellers.createSeller(req.body?.name, req.body?.discount_pct ?? 0);
  res.status(201).json({ id: seller.id, name: seller.name, key });
}));
app.post('/admin/api/sellers/:id', wrap(async (req, res) => {
  sellers.updateSeller(Number(req.params.id), req.body || {});
  res.json({ ok: true });
}));
app.post('/admin/api/sellers/:id/new-key', wrap(async (req, res) => {
  res.json({ key: sellers.newSellerKey(Number(req.params.id)) });
}));
app.get('/admin/api/sellers/:id/key', wrap(async (req, res) => {
  res.set('Cache-Control', 'no-store').json({ key: sellers.sellerKey(Number(req.params.id)) });
}));

// ---------- static site ----------
// The old balance-only seller page: sellers now use the store page with their key.
app.get(['/seller', '/seller.html', '/seller.js'], (req, res) => res.redirect(301, '/'));
app.use('/admin', express.static(path.join(ROOT, 'admin')));
app.use(express.static(path.join(ROOT, 'public'), { index: 'index.html', extensions: ['html'] }));

app.listen(config.port, () => {
  console.log(`${config.shopName} running on http://localhost:${config.port}`);
  console.log(`ROS LD: ${config.rosld.base}`);
  if (config.aba.enabled) {
    console.log(`ABA KHQR: on, from your payment link ${config.aba.link} (max ${config.aba.maxOpen} QRs at once)`);
    warmUp();
  } else {
    console.warn(config.aba.link ? 'ABA KHQR OFF: ABA_PAY_LINK must look like https://link.payway.com.kh/ABAPAY...' : 'ABA KHQR OFF: set ABA_PAY_LINK in .env. Sellers cannot pay until it is set.');
  }
  console.log(config.keyRequired ? 'Buying: sellers with a key only (KEY_REQUIRED=1)' : 'Buying: anyone (no key = store price, seller key = discount)');
  startWorker();
  // Warn if a selling price in config/packs.json is below what ROS LD charges you.
  listPacks()
    .then((packs) => {
      for (const p of packs) {
        if (p.price_cents < p.cost_cents) {
          console.warn(`WARNING: ${p.id} sells for ${p.price_cents} cents but costs you ${p.cost_cents} cents (you lose money). Fix config/packs.json.`);
        }
      }
    })
    .catch((e) => console.warn('Could not load packs from ROS LD:', e.message));
});
