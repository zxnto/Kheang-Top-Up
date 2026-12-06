// ABA KHQR from your ABA payment link (https://link.payway.com.kh/ABAPAY...), without PayWay API keys.
//
// A hidden Chrome opens the link, types the amount, presses Continue and copies ABA's KHQR picture.
// The page stays open while the QR is valid: ABA's own page asks ABA every ~3 s whether it was paid
// (POST .../payment-link/check-payment-status). When that answer says "approved" (code "00") we call
// onState('approved'). One Chrome page = one QR = one order, so an approval belongs to that order only.
//
// Not an official ABA API: if ABA changes the page, the selectors below must be updated
// (open the link in Chrome with DevTools, see README). Orders can always be confirmed by hand in /admin.
import { config } from './config.js';

const CHECK_PATH = '/api/pw-app/v1/payment-link/check-payment-status';
const OK_ACTIONS = new Set(['request_qr', 'scanned', 'rqpay', 'processing-payment', 'approved']);
const SCANNED_GRACE_MS = 120_000; // ABA's page waits ~2 minutes after a scan

let running = 0;
let browserPromise;

export class CheckoutError extends Error {
  constructor(code, status = 502) { super(code); this.code = code; this.status = status; }
}

function getBrowser() {
  browserPromise ??= (async () => {
    const { chromium } = await import('playwright-core');
    const channel = config.aba.browserChannel;
    return chromium.launch(channel === 'chromium' ? {} : { channel });
  })().then((browser) => {
    browser.once('disconnected', () => { browserPromise = undefined; });
    return browser;
  }).catch((e) => {
    browserPromise = undefined;
    console.error('[aba] could not start Chrome:', e.message.split('\n')[0]);
    throw new CheckoutError('khqr_unavailable', 503);
  });
  return browserPromise;
}

/** Start Chrome early so the first QR is fast, and so a broken setup shows up in the log at start. */
export function warmUp() {
  getBrowser().then(() => console.log(`[aba] Chrome ready (${config.aba.browserChannel})`)).catch(() => {});
}

export const openCount = () => running;

/**
 * Show an ABA KHQR for `cents` (USD). Calls onState(state, info) with 'scanned', then one final state:
 * 'approved' (info.ref = ABA transaction id, info.reply = ABA's answer), 'failed' or 'expired'.
 * Returns { image: 'data:image/png;base64,...', expiresAt: ms, close() }.
 */
export async function openCheckout(cents, onState) {
  const link = config.aba.link;
  if (!link) throw new CheckoutError('khqr_unavailable', 503);
  if (running >= config.aba.maxOpen) throw new CheckoutError('khqr_busy', 429);
  running++;
  let context, timer, closed = false, final = false;

  async function release() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    try { await context?.close(); } finally { running--; }
  }
  function finish(state, info = {}) {
    if (final) return;
    final = true;
    try { onState(state, info); } catch (e) { console.error('[aba] onState:', e); }
    setTimeout(() => release().catch(() => {}), 3000).unref();
  }

  try {
    const browser = await getBrowser();
    context = await browser.newContext({ locale: 'en-US' });
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    const linkUrl = new URL(link);
    const local = ['localhost', '127.0.0.1'].includes(linkUrl.hostname); // the fake ABA page in test mode
    let scanned = false;

    page.on('response', async (response) => {
      if (final) return;
      let url;
      try { url = new URL(response.url()); } catch { return; }
      // Only ABA's own payment check, on ABA's own host, over HTTPS, answered 200.
      if (url.hostname !== linkUrl.hostname || url.pathname !== CHECK_PATH) return;
      if (url.protocol !== 'https:' && !local) return;
      if (response.status() !== 200 || response.request().method() !== 'POST') return;
      let reply;
      try { reply = await response.json(); } catch { return; }
      const data = reply?.data ?? {};
      const action = String(data.action ?? 'request_qr').toLowerCase();
      const code = String(reply?.status?.code ?? '00');
      if (action === 'approved' && code === '00') {
        const ref = data.message?.tran_id || reply?.status?.tran_id || data.tran_id || '';
        finish('approved', { ref: String(ref).slice(0, 80), reply: JSON.stringify(reply).slice(0, 800) });
      } else if (!OK_ACTIONS.has(action)) {
        console.log('[aba] payment stopped:', JSON.stringify(reply).slice(0, 800));
        finish('failed', { action });
      } else if (action === 'scanned' && !scanned) {
        scanned = true;
        try { onState('scanned', {}); } catch {}
        clearTimeout(timer);
        timer = setTimeout(() => finish('expired'), SCANNED_GRACE_MS);
        timer.unref();
      }
    });

    await page.goto(link, { waitUntil: 'domcontentloaded', timeout: 16_000 });
    if (page.url() !== link) throw new CheckoutError('khqr_unavailable');
    const amount = (cents / 100).toFixed(2);
    await page.locator('#txt_amount').fill(amount);
    await page.getByRole('button', { name: /^continue$/i }).click();

    const handle = await page.waitForFunction((expected) => {
      const section = document.querySelector('.khqr-section');
      const canvas = section?.querySelector('canvas');
      const timerText = section?.querySelector('.txt-timer')?.textContent.trim() ?? '';
      const m = /^(\d{1,2}):(\d{2})$/.exec(timerText);
      if (!canvas?.getClientRects().length || !canvas.width || !canvas.height || !m) return null;
      const seconds = Number(m[1]) * 60 + Number(m[2]);
      if (seconds <= 0) return null;
      const banner = section.querySelector('.khqr-banner')?.parentElement?.innerText ?? '';
      const shown = /(?:^|\n)([\d,]+\.\d{2})\s+USD\b/.exec(banner)?.[1]?.replaceAll(',', '');
      if (!shown) return null;
      if (Number(shown) !== Number(expected)) return { mismatch: true };
      return { image: canvas.toDataURL('image/png'), expiresAt: Date.now() + seconds * 1000 };
    }, amount, { timeout: 15_000 });

    const result = await handle.jsonValue();
    // Never show a QR for a different amount than the order.
    if (result.mismatch) throw new CheckoutError('khqr_unavailable');
    if (!result.image.startsWith('data:image/png;base64,') || result.image.length > 300_000) {
      throw new CheckoutError('khqr_unavailable');
    }
    // Keep the page (and ABA's payment check) open while the QR is valid, +15 s for a late answer.
    timer = setTimeout(() => finish('expired'), Math.max(1000, result.expiresAt - Date.now()) + 15_000);
    timer.unref();
    // close(): stop watching this QR now (e.g. the order was cancelled); reports 'expired'.
    return { ...result, close: () => { clearTimeout(timer); finish('expired'); } };
  } catch (e) {
    final = true;
    await release().catch(() => {});
    if (e instanceof CheckoutError) throw e;
    console.error('[aba] no QR:', e.message.split('\n')[0]);
    throw new CheckoutError('khqr_unavailable');
  }
}
