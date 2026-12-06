// Client for ABA PayWay: dynamic KHQR (generate-qr) and payment status (check-transaction-2).
// Docs: https://developer.payway.com.kh/aba-qr-api/qr-api
//       https://developer.payway.com.kh/ecommerce-checkout/check-transaction
import { createHmac } from 'node:crypto';
import { config } from './config.js';

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const sign = (s) => createHmac('sha512', config.payway.apiKey).update(s, 'utf8').digest('base64');

/** UTC time as YYYYMMDDHHmmss */
function reqTime() {
  return new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
}

async function post(path, body) {
  const res = await fetch(config.payway.base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  let data = {};
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) {
    throw new Error(`PayWay HTTP ${res.status}: ${data?.status?.message || data?.message || 'error'}`);
  }
  return data;
}

/**
 * Create a KHQR for one order.
 * @returns {Promise<{qrImage: string, qrString: string, deeplink: string}>}
 */
export async function generateQr({ tranId, amountCents, itemName, callbackUrl }) {
  const f = {
    req_time: reqTime(),
    merchant_id: config.payway.merchantId,
    tran_id: tranId,
    amount: amountCents / 100, // number, e.g. 9 or 0.8
    items: b64(JSON.stringify([{ name: itemName, quantity: 1, price: amountCents / 100 }])),
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    purchase_type: 'purchase',
    payment_option: 'abapay_khqr',
    callback_url: b64(callbackUrl),
    return_deeplink: '',
    currency: 'USD',
    custom_fields: '',
    return_params: '',
    payout: '',
    lifetime: config.payway.lifetimeMin,
    qr_image_template: config.payway.template,
  };
  // Order of fields in the hash is fixed by PayWay.
  f.hash = sign(
    [
      f.req_time, f.merchant_id, f.tran_id, f.amount, f.items, f.first_name, f.last_name, f.email,
      f.phone, f.purchase_type, f.payment_option, f.callback_url, f.return_deeplink, f.currency,
      f.custom_fields, f.return_params, f.payout, f.lifetime, f.qr_image_template,
    ].map(String).join(''),
  );

  const data = await post('/api/payment-gateway/v1/payments/generate-qr', f);
  if (String(data?.status?.code) !== '0' || !data.qrImage) {
    throw new Error(`PayWay generate-qr failed: ${data?.status?.message || JSON.stringify(data).slice(0, 200)}`);
  }
  return { qrImage: data.qrImage, qrString: data.qrString, deeplink: data.abapay_deeplink };
}

/**
 * Ask PayWay whether a transaction is paid.
 * @returns {Promise<{state: 'approved'|'pending'|'declined'|'not_found', paidCents?: number, currency?: string, apv?: string}>}
 */
export async function checkTransaction(tranId) {
  const req_time = reqTime();
  const merchant_id = config.payway.merchantId;
  const hash = sign(req_time + merchant_id + tranId);
  const data = await post('/api/payment-gateway/v1/payments/check-transaction-2', {
    req_time, merchant_id, tran_id: tranId, hash,
  });
  const code = String(data?.status?.code ?? '');
  if (code === '6') return { state: 'not_found' };
  if (code !== '00') throw new Error(`PayWay check-transaction: ${code} ${data?.status?.message || ''}`);

  const d = data.data || {};
  if (d.payment_status_code === 0 && d.payment_status === 'APPROVED') {
    const amount = d.original_amount ?? d.total_amount ?? d.payment_amount ?? 0;
    return { state: 'approved', paidCents: Math.round(amount * 100), currency: d.payment_currency, apv: d.apv };
  }
  if (d.payment_status_code === 2) return { state: 'pending' };
  return { state: 'declined' };
}
