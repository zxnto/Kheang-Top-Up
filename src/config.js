import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Required settings that are empty: all of them are listed at once, then the store stops.
const missing = [];
function need(name, fallback = '') {
  const v = (process.env[name] || '').trim() || fallback;
  if (!v) missing.push(name);
  return v;
}

const lifetime = Math.max(3, parseInt(process.env.PAYWAY_QR_LIFETIME_MIN || '10', 10) || 10);

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  // Render sets RENDER_EXTERNAL_URL (https://<name>.onrender.com) itself, so PUBLIC_URL is optional there
  publicUrl: need('PUBLIC_URL', process.env.RENDER_EXTERNAL_URL).replace(/\/+$/, ''),
  shopName: process.env.SHOP_NAME || 'Kheang Top Up',
  trustProxy: process.env.TRUST_PROXY === '1',
  // 0 (default): anyone can buy. Without a seller key: ROS LD store price. With a key: the seller's discount.
  // 1: only sellers with a key can buy.
  keyRequired: process.env.KEY_REQUIRED === '1',
  // "Help" link in the store header, e.g. https://t.me/yourname (https only; empty = no Help link)
  // Customer support link (header, sidebar, footer, failed orders). HELP_URL overrides it; HELP_URL=off hides it.
  helpUrl: process.env.HELP_URL === 'off' ? ''
    : /^https:\/\/[^\s"'<>]+$/.test(process.env.HELP_URL || '') ? process.env.HELP_URL : 'https://t.me/kheangggg',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  dbFile: path.resolve(ROOT, process.env.DB_FILE || 'data/store.db'),

  rosld: {
    base: need('ROSLD_BASE', 'https://platform.banteaystudio.com/api/v1').replace(/\/+$/, ''),
    key: need('ROSLD_API_KEY'),
  },

  // Until ABA gives you a merchant ID + API key, the store runs with payments switched off:
  // customers can check their Player ID and see packs, but cannot pay yet.
  payway: {
    base: (process.env.PAYWAY_BASE || 'https://checkout-sandbox.payway.com.kh').replace(/\/+$/, ''),
    merchantId: (process.env.PAYWAY_MERCHANT_ID || '').trim(),
    apiKey: (process.env.PAYWAY_API_KEY || '').trim(),
    lifetimeMin: lifetime,
    template: process.env.PAYWAY_QR_TEMPLATE || 'template3_color',
    get enabled() { return Boolean(this.merchantId && this.apiKey); },
  },

  // ABA KHQR from your ABA payment link (no PayWay API keys needed). Sellers with a key can pay each
  // order with it; a hidden Chrome reads ABA's own "approved" answer and the order is paid automatically.
  aba: {
    link: (process.env.ABA_PAY_LINK || '').trim(),
    // Windows: Edge is already installed. Linux server: Chromium installed by deploy/install.sh.
    browserChannel: process.env.ABA_BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium'),
    maxOpen: Math.max(1, parseInt(process.env.ABA_MAX_QR || '4', 10) || 4), // QRs open at once (one Chrome tab each)
    get enabled() { return /^https:\/\/link\.payway\.com\.kh\/\S+$|^http:\/\/localhost:\d+\/\S+$/.test(this.link); },
  },

  // Selling prices per pack (config/packs.json)
  packPrices: JSON.parse(readFileSync(path.join(ROOT, 'config', 'packs.json'), 'utf8')),
};

if (missing.length) {
  console.error(`Missing setting${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.`);
  console.error(process.env.RENDER
    ? 'Add it in Render: your service > Environment > Add Environment Variable, then Save and deploy.'
    : 'Copy .env.example to .env and fill it in.');
  process.exit(1);
}
