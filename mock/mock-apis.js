// FAKE ROS LD + ABA PayWay APIs for local testing. No real money, no real diamonds.
// Run: npm run mock   then open http://localhost:4010/mock to "pay" test QR codes.
import http from 'node:http';
import { createHmac } from 'node:crypto';

const PORT = 4010;
const ROSLD_KEY = 'rldp_mock_key';
const PAYWAY_KEY = 'mock_payway_key';

// 999999 exists for lookups but the "game" refuses top-ups to it (tests automatic refunds).
const players = { 100001: 'Alice', 100002: 'Bob', 100003: 'Carol', 123456: 'ដារ៉ា', 777777: 'Lucky7', 999999: 'Refused' };
// Same packs as the real partner account (35% discount).
const packs = [
  [10000, 100], [20000, 200], [30000, 300], [40000, 390], [50000, 480],
  [60000, 570], [100000, 900], [200000, 1700], [500000, 4100], [1000000, 8000],
].map(([diamonds, price]) => ({ id: 'd' + diamonds, diamonds, price_cents: price, cost_cents: Math.round(price * 0.65) }));
const topups = new Map(); // ref -> topup
const trans = new Map(); // tran_id -> { amount, status, callback, created }
let nextOrder = 500;
let owed = 0;

const sign = (s) => createHmac('sha512', PAYWAY_KEY).update(s).digest('base64');
const send = (res, code, obj, type = 'application/json') => {
  res.writeHead(code, { 'Content-Type': type });
  res.end(type === 'application/json' ? JSON.stringify(obj) : obj);
};
const body = (req) => new Promise((ok) => {
  let s = '';
  req.on('data', (c) => (s += c));
  req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { ok({}); } });
});

function qrSvg(text) {
  // Not a real QR code: a placeholder picture so the page has something to show.
  let cells = '';
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    h = (h * 1103515245 + 12345) >>> 0;
    const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
    const on = finder ? (x % 6 === 0 || y % 6 === 0 || (x % 14 > 1 && x % 14 < 5 && y % 14 > 1 && y % 14 < 5)) : (h >> 16) & 1;
    if (on) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 25 25" width="250" height="250"><rect x="-2" y="-2" width="25" height="25" fill="#fff"/><g fill="#000">${cells}</g><text x="10.5" y="23.6" font-size="1.6" text-anchor="middle" fill="#c00" font-family="sans-serif">MOCK QR - not payable</text></svg>`;
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}

async function rosld(req, res, p) {
  if (req.headers.authorization !== `Bearer ${ROSLD_KEY}`) return send(res, 401, { error: 'unauthorized', message: 'Bad key' });
  let m;
  if (p === '/packs') return send(res, 200, { packs });
  if (p === '/balance') return send(res, 200, { owed_cents: owed, share: 35 });
  if ((m = p.match(/^\/players\/(\d+)$/))) {
    const n = players[m[1]];
    return n ? send(res, 200, { id: +m[1], nickname: n }) : send(res, 404, { error: 'player_not_found', message: 'No player has this ID.' });
  }
  if ((m = p.match(/^\/topups\/(.+)$/))) {
    const t = topups.get(decodeURIComponent(m[1]));
    return t ? send(res, 200, t) : send(res, 404, { error: 'not_found', message: 'No top-up with this ref.' });
  }
  if (p === '/topups' && req.method === 'POST') {
    const b = await body(req);
    const pack = packs.find((x) => x.id === b.pack);
    if (!pack) return send(res, 400, { error: 'bad_pack', message: 'Unknown pack.' });
    if (!players[b.player_id] || b.player_id === 999999) return send(res, 404, { error: 'player_not_found', message: 'No player has this ID.' });
    const old = topups.get(b.ref);
    if (old) {
      if (old.player_id === b.player_id && old.pack === b.pack) return send(res, 200, { ...old, duplicate: true });
      return send(res, 409, { error: 'ref_used', message: 'Ref used.' });
    }
    const t = { order_id: nextOrder++, ref: b.ref, player_id: b.player_id, nickname: players[b.player_id], pack: pack.id,
      diamonds: pack.diamonds, price_cents: pack.price_cents, cost_cents: pack.cost_cents, status: 'sent', duplicate: false,
      created: Math.floor(Date.now() / 1000) };
    topups.set(b.ref, t);
    owed += pack.cost_cents;
    console.log(`[mock rosld] sent ${pack.diamonds} diamonds to ${b.player_id} (ref ${b.ref})`);
    return send(res, 201, t);
  }
  send(res, 404, { error: 'not_found' });
}

async function payway(req, res, p) {
  const b = await body(req);
  if (p.endsWith('/generate-qr')) {
    const s = [b.req_time, b.merchant_id, b.tran_id, b.amount, b.items, b.first_name, b.last_name, b.email, b.phone,
      b.purchase_type, b.payment_option, b.callback_url, b.return_deeplink, b.currency, b.custom_fields, b.return_params,
      b.payout, b.lifetime, b.qr_image_template].map((v) => String(v ?? '')).join('');
    if (sign(s) !== b.hash) return send(res, 403, { status: { code: '1', message: 'Wrong hash' } });
    const qrString = `MOCKKHQR|${b.tran_id}|${b.amount}${b.currency}`;
    trans.set(b.tran_id, { amount: b.amount, currency: b.currency, status: 2, callback: Buffer.from(b.callback_url || '', 'base64').toString(), created: Date.now() });
    console.log(`[mock payway] QR for ${b.tran_id}: ${b.amount} ${b.currency}`);
    return send(res, 200, { qrString, qrImage: qrSvg(qrString), abapay_deeplink: 'abamobilebank://mock?qrcode=' + encodeURIComponent(qrString),
      amount: b.amount, currency: b.currency, status: { code: '0', message: 'Success.', trace_id: 'mock' } });
  }
  if (p.endsWith('/check-transaction-2')) {
    if (sign(b.req_time + b.merchant_id + b.tran_id) !== b.hash) return send(res, 200, { status: { code: '5', message: 'Invalid hash' } });
    const t = trans.get(b.tran_id);
    if (!t) return send(res, 200, { status: { code: '6', message: 'Transaction not found' } });
    const names = { 0: 'APPROVED', 2: 'PENDING', 3: 'DECLINED' };
    return send(res, 200, { data: { payment_status_code: t.status, total_amount: t.amount, original_amount: t.amount, payment_amount: t.status === 0 ? t.amount : 0,
      payment_currency: t.currency, apv: t.status === 0 ? '123456' : '', payment_status: names[t.status] }, status: { code: '00', message: 'Success!', tran_id: b.tran_id } });
  }
  send(res, 404, { status: { code: '404', message: 'not found' } });
}

// ---- Fake ABA payment link (like https://link.payway.com.kh/ABAPAY...): amount box -> Continue -> KHQR + timer.
// The page asks /api/pw-app/v1/payment-link/check-payment-status every 2 s, like ABA's real page.
const links = new Map(); // cid -> { amount, action, created }
let linkSeq = 0;
const linkPage = `<!doctype html><meta charset="utf-8"><title>CHAN KIMKHEANG (mock)</title>
<style>body{font:15px system-ui;margin:2rem;max-width:420px}.khqr-section{display:none;margin-top:1rem}canvas{border:1px solid #ccc}</style>
<h2>CHAN KIMKHEANG <small>(mock ABA link)</small></h2>
<form id="f"><label>Amount USD <input id="txt_amount" type="text"></label> <button type="submit">Continue</button></form>
<div class="khqr-section"><div class="khqr-head"><div class="khqr-banner">KHQR</div><div id="amt"></div></div>
<canvas width="180" height="180"></canvas><p class="txt-timer"></p></div>
<script>
let cid, left = 180;
document.getElementById('f').onsubmit = async (e) => {
  e.preventDefault();
  const amount = Number(document.getElementById('txt_amount').value).toFixed(2);
  cid = (await (await fetch('/mock-link/new', { method: 'POST', body: amount })).json()).cid;
  document.getElementById('amt').textContent = amount + ' USD';
  const c = document.querySelector('canvas').getContext('2d');
  for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) { c.fillStyle = (i * 7 + j * 13 + cid) % 3 ? '#fff' : '#000'; c.fillRect(i * 10, j * 10, 10, 10); }
  document.querySelector('.khqr-section').style.display = 'block';
  const tick = () => { document.querySelector('.txt-timer').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); left--; };
  tick(); setInterval(tick, 1000);
  setInterval(() => fetch('/api/pw-app/v1/payment-link/check-payment-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cid }) }), 2000);
};
</script>`;

function mockPage(res) {
  const linkRows = [...links].reverse().map(([id, l]) => `<tr><td>link #${id}</td><td>${l.amount} USD</td><td>${l.action}</td>
    <td>${l.action === 'approved' ? '' : `<form method="post" action="/mock-link/scan/${id}" style="display:inline"><button>Scan</button></form>
    <form method="post" action="/mock-link/pay/${id}" style="display:inline"><button>Pay this KHQR</button></form>`}</td></tr>`).join('');
  const rows = [...trans].reverse().map(([id, t]) => `<tr><td>${id}</td><td>${t.amount} ${t.currency}</td><td>${t.status === 0 ? '✅ paid' : '⏳ waiting'}</td>
    <td>${t.status === 0 ? '' : `<form method="post" action="/mock/pay/${id}"><button>Pay this QR</button></form>`}</td></tr>`).join('');
  send(res, 200, `<!doctype html><meta charset="utf-8"><title>Mock PayWay</title>
    <style>body{font:15px system-ui;margin:2rem}td,th{padding:.4rem .8rem;border-bottom:1px solid #ddd}button{padding:.3rem .8rem}</style>
    <h1>Mock PayWay: test payments</h1><p>Clicking "Pay" acts as if the customer paid the KHQR in their ABA app.</p>
    <h2>ABA payment link (ABA KHQR)</h2><table><tr><th>checkout</th><th>amount</th><th>ABA action</th><th></th></tr>${linkRows || '<tr><td colspan=4>No link QRs yet</td></tr>'}</table>
    <h2>PayWay API</h2><table><tr><th>tran_id</th><th>amount</th><th>status</th><th></th></tr>${rows || '<tr><td colspan=4>No QR codes yet</td></tr>'}</table>
    <p>Test Player IDs: ${Object.entries(players).map(([k, v]) => `${k} (${v})`).join(', ')}</p>`, 'text/html; charset=utf-8');
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p.startsWith('/rosld/api/v1')) return await rosld(req, res, p.slice('/rosld/api/v1'.length));
    if (p.startsWith('/payway/')) return await payway(req, res, p);
    if (p === '/mock') return mockPage(res);
    let m;
    if (p === '/ABAPAYmock') return send(res, 200, linkPage, 'text/html; charset=utf-8');
    if (p === '/mock-link/new' && req.method === 'POST') {
      let amount = ''; for await (const c of req) amount += c;
      links.set(++linkSeq, { amount, action: 'request_qr', created: Date.now() });
      return send(res, 200, { cid: linkSeq });
    }
    if (p === '/api/pw-app/v1/payment-link/check-payment-status' && req.method === 'POST') {
      const l = links.get(Number((await body(req)).cid));
      if (!l) return send(res, 200, { status: { code: '04' }, data: { action: 'not_found' } });
      return send(res, 200, { status: { code: '00' }, data: { action: l.action, ...(l.action === 'approved' ? { message: { tran_id: 'MOCKABA' + l.created } } : {}) } });
    }
    if ((m = p.match(/^\/mock-link\/(scan|pay)\/(\d+)$/)) && req.method === 'POST') {
      const l = links.get(Number(m[2]));
      if (l) l.action = m[1] === 'pay' ? 'approved' : 'scanned';
      res.writeHead(303, { Location: '/mock' });
      return res.end();
    }
    if ((m = p.match(/^\/mock\/pay\/(.+)$/)) && req.method === 'POST') {
      const t = trans.get(decodeURIComponent(m[1]));
      if (t) {
        t.status = 0;
        if (t.callback) fetch(t.callback, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tran_id: m[1], apv: '123456', status: 0 }) }).catch(() => {});
      }
      res.writeHead(303, { Location: '/mock' });
      return res.end();
    }
    send(res, 404, { error: 'not_found' });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'mock_error' });
  }
}).listen(PORT, () => console.log(`Mock ROS LD + PayWay on http://localhost:${PORT}  (test payments: http://localhost:${PORT}/mock)`));
