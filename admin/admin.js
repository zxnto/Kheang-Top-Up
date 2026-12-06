import { ask, confirmBox, tell } from '/dialog.js'; // boxes on the page: alert/confirm/prompt are blocked in some browsers

const $ = (s) => document.querySelector(s);
const usd = (c) => (c == null ? '—' : (c < 0 ? '-$' : '$') + (Math.abs(c) / 100).toFixed(2));
const when = (s) => (s ? new Date(s * 1000).toLocaleString() : '');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

async function api(method, url, body) {
  // location.origin never contains a user:password, so this also works after logging in via such a link
  const r = await fetch(location.origin + url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.status === 401) { location.href = '/admin/login'; throw new Error('Signed out'); }
  let data = {};
  try { data = await r.json(); } catch {}
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data;
}

$('#logout').addEventListener('click', async () => {
  try { await fetch(location.origin + '/admin/logout', { method: 'POST' }); } catch {}
  location.href = '/admin/login';
});

// ---------------------------------------------------------------- tabs
let tab = 'orders';
document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
  tab = b.dataset.tab;
  document.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x === b));
  $('#tab-orders').hidden = tab !== 'orders';
  $('#tab-sellers').hidden = tab !== 'sellers';
  loadAll();
}));

// ---------------------------------------------------------------- summary
async function loadSummary() {
  const s = await api('GET', '/admin/api/summary');
  const c = Object.fromEntries(s.counts.map((x) => [x.status, x.n]));
  const b = s.balance || {};
  const card = (label, value, cls = '') => `<div class="stat ${cls}"><span>${label}</span><b>${value}</b></div>`;
  // What you pay ROS LD, as % of their store price (100 - your ROS LD discount, e.g. 65%)
  const costPct = b.share != null && !b.error ? ` (${100 - b.share}%)` : '';
  $('#stats').innerHTML =
    card('Delivered', c.delivered || 0) +
    card('Waiting to pay', c.pending || 0) +
    card('Needs attention', (c.failed || 0) + (c.paid || 0), (c.failed || c.paid) ? 'warn' : '');
  $('#stats-money').innerHTML =
    card('Sales', usd(s.sales.revenue)) +
    card('Cost' + costPct, usd(s.sales.cost)) +
    card('Profit', usd(s.sales.revenue - s.sales.cost));
}

// ---------------------------------------------------------------- date filter
// Dates are in this computer's local time (Cambodia time on a Cambodian PC).
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

function presetRange(v) {
  const today = dayStart(new Date());
  switch (v) {
    case 'today': return [today, today];
    case 'yesterday': return [addDays(today, -1), addDays(today, -1)];
    case '7d': return [addDays(today, -6), today];
    case '30d': return [addDays(today, -29), today];
    case 'month': return [new Date(today.getFullYear(), today.getMonth(), 1), today];
    case 'lastmonth': return [new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 0)];
    default: return null;
  }
}

$('#range').addEventListener('change', () => {
  const v = $('#range').value;
  const r = presetRange(v);
  if (r) { $('#from').value = ymd(r[0]); $('#to').value = ymd(r[1]); }
  else if (v === 'all') { $('#from').value = ''; $('#to').value = ''; }
  else { $('#from').focus(); return; } // custom: let them pick
  loadAll();
});
['#from', '#to'].forEach((s) => $(s).addEventListener('change', () => { $('#range').value = 'custom'; loadAll(); }));

/** {from, to} in unix seconds; "to" is the end of the chosen day. */
function dateParams() {
  const p = {};
  const f = $('#from').value, t = $('#to').value;
  if (f) { const [y, m, d] = f.split('-').map(Number); p.from = Math.floor(new Date(y, m - 1, d).getTime() / 1000); }
  if (t) { const [y, m, d] = t.split('-').map(Number); p.to = Math.floor(new Date(y, m - 1, d + 1).getTime() / 1000); }
  if (p.from && p.to && p.from >= p.to) { p.to = p.from + 86400; }
  return p;
}

// ---------------------------------------------------------------- orders
let shownOrders = [];

async function loadOrders() {
  const p = new URLSearchParams({ status: $('#status').value, q: $('#q').value.trim(), ...dateParams() });
  const { orders, totals } = await api('GET', '/admin/api/orders?' + p);
  $('#totals').innerHTML =
    `<b>${totals.orders}</b> order${totals.orders === 1 ? '' : 's'} · <b>${totals.delivered}</b> delivered · ` +
    `<b>${Number(totals.diamonds).toLocaleString()}</b> diamonds · Sales <b>${usd(totals.revenue)}</b> · ` +
    `Cost <b>${usd(totals.cost)}</b> · Profit <b>${usd(totals.revenue - totals.cost)}</b>` +
    (orders.length < totals.orders ? ` <small>(showing newest ${orders.length})</small>` : '');
  $('#rows').innerHTML = orders.map((o) => {
    const khqr = o.pay_method === 'aba_khqr';
    const waiting = o.status === 'pending' || o.status === 'expired';
    const action =
      o.status === 'failed' && o.paid_at ? 'Retry send' :
      o.status === 'paid' ? 'Send now' :
      waiting && !khqr ? 'Re-check payment' : '';
    // ABA KHQR: paid automatically when ABA approves. If you see the money in your ABA app but the
    // site missed it (e.g. it restarted), confirm by hand.
    const khqrButtons = khqr && waiting ? `<button data-confirm="${o.id}">Confirm paid</button>` : '';
    // Cancel: any order that is not delivered and not being sent (unpaid, expired or failed).
    const cancelButton = waiting || o.status === 'failed' ? ` <button data-cancel="${o.id}" class="cancel-btn">Cancel</button>` : '';
    // Delete: finished orders only (same rule as the server). Waiting/paid/sending orders: cancel first.
    const canDelete = ['expired', 'cancelled', 'delivered', 'refunded'].includes(o.status) || (o.status === 'failed' && !o.paid_at);
    const deleteButton = canDelete ? ` <button data-delete="${o.id}" class="delete-btn">Delete</button>` : '';
    const how = { aba_khqr: 'ABA KHQR', payway: 'PayWay' }[o.pay_method] || '';
    return `<tr>
      <td>${o.id}</td><td>${when(o.created)}</td><td><code>${esc(o.tran_id)}</code></td>
      <td>${esc(o.nickname)} <small>${o.player_id}</small></td>
      <td>${o.diamonds.toLocaleString()}</td><td>${usd(o.amount_cents)}</td><td>${usd(o.cost_cents)}</td>
      <td>${o.seller_name ? esc(o.seller_name) : '<small>customer</small>'} ${how ? `<small class="how">${how}</small>` : ''}</td>
      <td><span class="badge ${o.status}">${o.status}</span></td>
      <td class="note">${esc(o.error)}</td>
      <td>${action ? `<button data-retry="${o.id}">${action}</button>` : ''}${khqrButtons}${cancelButton}${deleteButton}</td></tr>`;
  }).join('') || '<tr><td colspan="11" class="empty">No orders</td></tr>';
  shownOrders = orders;
}

$('#rows').addEventListener('click', async (e) => {
  const { confirm: cid, cancel: xid, delete: did } = e.target.dataset || {};
  if (did) {
    const o = shownOrders.find((x) => x.id === Number(did));
    if (!o) return;
    const yes = await confirmBox(
      `Delete order ${o.tran_id} (${o.status}): ${usd(o.amount_cents)} for ${o.diamonds.toLocaleString()} diamonds to ${o.nickname} (${o.player_id})?\n` +
      (o.status === 'delivered'
        ? 'The diamonds were already sent. The order disappears from Sales, Profit and the seller\'s "Sold".\n'
        : '') +
      'This cannot be undone.',
      { title: 'Delete order', ok: 'Delete', cancel: 'Keep it', danger: true });
    if (!yes) return;
    e.target.disabled = true;
    try { await api('POST', `/admin/api/orders/${o.id}/delete`); } catch (err) { await tell(err.message); }
    return loadAll();
  }
  if (cid || xid) {
    const o = shownOrders.find((x) => x.id === Number(cid || xid));
    if (!o) return;
    const what = `${usd(o.amount_cents)} for ${o.diamonds.toLocaleString()} diamonds to ${o.nickname} (${o.player_id}), order ${o.tran_id}`;
    const btn = e.target;
    const yes = cid
      ? await confirmBox(`Did you receive ${what} in your ABA app?\nThe diamonds will be sent at once. Only confirm money you can see in ABA.`,
        { title: 'Confirm payment', ok: 'Yes, I received it' })
      : await confirmBox(o.paid_at
        ? `Cancel order ${o.tran_id}? It was PAID (${usd(o.amount_cents)}) but not delivered.\nRefund the money by hand in your ABA app. The diamonds will not be sent.`
        : `Cancel this order: ${what}?\nIt can't be confirmed or sent later. If the money still arrives in ABA, refund it by hand.`,
        { title: 'Cancel order', ok: 'Cancel order', cancel: 'Keep it', danger: true });
    if (!yes) return;
    btn.disabled = true;
    try { await api('POST', `/admin/api/orders/${o.id}/${cid ? 'confirm-paid' : 'cancel'}`); } catch (err) { await tell(err.message); }
    return setTimeout(loadAll, 1200);
  }
  const id = e.target.dataset?.retry;
  if (!id) return;
  e.target.disabled = true;
  try { await api('POST', `/admin/api/orders/${id}/retry`); } catch (err) { await tell(err.message); }
  setTimeout(loadAll, 1500);
});
$('#filters').addEventListener('submit', (e) => { e.preventDefault(); loadOrders(); });
$('#refresh').addEventListener('click', loadAll);

// ---------------------------------------------------------------- sellers
let sellerList = [];
$('#seller-url').textContent = location.origin;

async function loadSellers() {
  const { sellers } = await api('GET', '/admin/api/sellers');
  sellerList = sellers;
  $('#seller-rows').innerHTML = sellers.map((s) => `<tr class="${s.active ? '' : 'off'}">
      <td>${s.id}</td><td><b>${esc(s.name)}</b></td><td><code>ks_…${esc(s.key_hint)}</code></td>
      <td>${s.discount_pct}%</td>
      <td>${usd(s.sold_cents)}</td><td>${s.orders}</td><td>${when(s.last_used) || '<small>never</small>'}</td>
      <td><span class="badge ${s.active ? 'delivered' : 'expired'}">${s.active ? 'active' : 'disabled'}</span></td>
      <td class="actions">
        <button data-act="copy" data-id="${s.id}" class="copy-key">Copy key</button>
        <button data-act="discount" data-id="${s.id}">Discount</button>
        <button data-act="key" data-id="${s.id}">New key</button>
        <button data-act="toggle" data-id="${s.id}">${s.active ? 'Disable' : 'Enable'}</button>
      </td></tr>`).join('') || '<tr><td colspan="9" class="empty">No sellers yet. Add one above.</td></tr>';
}

function showKey(name, key) {
  $('#key-for').textContent = name;
  $('#key-value').textContent = key;
  $('#key-box').hidden = false;
  $('#key-box').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
$('#key-copy').addEventListener('click', async () => {
  if (await toClipboard($('#key-value').textContent)) $('#key-copy').textContent = 'Copied ✓';
  else await tell('Select the key and press Ctrl+C.');
  setTimeout(() => ($('#key-copy').textContent = 'Copy'), 2000);
});

$('#new-seller').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const r = await api('POST', '/admin/api/sellers', { name: $('#ns-name').value, discount_pct: Number($('#ns-discount').value) });
    $('#ns-name').value = '';
    showKey(r.name, r.key);
    loadSellers();
  } catch (err) { await tell('Could not create seller: ' + err.message); }
});

// Put text on the clipboard. The browser pane in the Claude app may refuse; then the key is shown to copy by hand.
async function toClipboard(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  try {
    const t = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
    t.className = 'offscreen';
    document.body.append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  } catch { return false; }
}

async function copyKey(s) {
  let key;
  try {
    key = (await api('GET', `/admin/api/sellers/${s.id}/key`)).key;
  } catch (err) {
    if (err.message !== 'key_not_saved') throw err;
    // Keys made before "Copy key" existed were never saved (only a fingerprint to check logins).
    const again = await confirmBox(
      `${s.name}'s current key was made before keys were saved, so it can't be shown again.\nMake a new key? The old one stops working at once; after that, Copy key always works.`,
      { title: 'Key not saved', ok: 'Make new key', danger: true });
    if (!again) return;
    key = (await api('POST', `/admin/api/sellers/${s.id}/new-key`)).key;
    loadSellers();
  }
  const copied = await toClipboard(key);
  await ask({
    title: copied ? `Copied ${s.name}'s key ✓` : `${s.name}'s key`,
    text: copied ? 'Paste it to the seller in a private message.' : 'Select the key and press Ctrl+C (on a phone: long-press, Copy).',
    fields: [{ label: 'Seller key', value: key, readonly: true }],
    ok: 'Done',
    cancel: null,
  });
}

$('#seller-rows').addEventListener('click', async (e) => {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const s = sellerList.find((x) => x.id === Number(b.dataset.id));
  try {
    if (b.dataset.act === 'discount') {
      const v = await ask({
        title: `Discount: ${s.name}`,
        text: '% off the ROS LD store price, 0 to 35. Prices never go below your cost.',
        fields: [{ label: 'Discount %', value: String(s.discount_pct), inputmode: 'numeric' }],
        ok: 'Save',
      });
      if (!v) return;
      await api('POST', `/admin/api/sellers/${s.id}`, { discount_pct: Number(v[0]) });
    } else if (b.dataset.act === 'key') {
      if (!(await confirmBox(`Make a new key for ${s.name}? Their old key stops working at once.`, { title: 'New key', ok: 'Make new key', danger: true }))) return;
      const r = await api('POST', `/admin/api/sellers/${s.id}/new-key`);
      showKey(s.name, r.key);
    } else if (b.dataset.act === 'toggle') {
      if (s.active && !(await confirmBox(`Disable ${s.name}? Their key stops working until you enable them again.`, { title: 'Disable seller', ok: 'Disable', danger: true }))) return;
      await api('POST', `/admin/api/sellers/${s.id}`, { active: !s.active });
    } else if (b.dataset.act === 'copy') {
      return copyKey(s);
    }
    loadSellers();
  } catch (err) { await tell(err.message === 'bad_discount' ? 'The discount must be a number from 0 to 35.' : err.message); }
});

// ---------------------------------------------------------------- load
function loadAll() {
  return Promise.all([loadSummary(), tab === 'orders' ? loadOrders() : loadSellers()]).catch((e) => { if (e.message !== 'Signed out') tell('Load failed: ' + e.message); });
}

loadAll();
setInterval(() => { if (tab === 'orders') loadAll(); }, 30_000);
