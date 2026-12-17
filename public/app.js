// Storefront: check Player ID -> pick pack -> pay KHQR -> diamonds delivered.
const T = {
  en: {
    hero_l1: 'Top up',
    hero_l2: 'Diamonds.',
    hero_sub: 'Buy diamonds for Rule Last Drop. Pay with ABA KHQR and claim your diamonds in your in-game Mail.',
    hero_cta: 'Start top-up',
    hero_how: 'How it works',
    nav_topup: 'Top up',
    nav_how: 'How it works',
    nav_help: 'Help',
    support: 'Support',
    nav_promo: 'Special offer',
    promo_tag: 'Special offer',
    promo_title: '$4 set: 4 skins + 4,999 diamonds',
    promo_diamonds: '4,999 diamonds',
    promo_btn: 'Buy on Telegram',
    promo_note: 'This set is not sold on the website. Message us on Telegram to buy it.',
    help_title: 'Need help?',
    help_sub: 'Message us on Telegram. We reply as soon as we can.',
    help_btn: 'Contact us on Telegram',
    music_play: 'Play music',
    music_close: 'Stop music',
    perk1: 'Instant delivery',
    perk2: 'Pay with ABA KHQR',
    perk3: 'Cheaper than the store',
    step1: 'Enter your Player ID',
    player_ph: 'Player ID, e.g. 100003',
    player_hint: 'Find your ID in your Rule Last Drop profile.',
    check: 'Verify ID',
    checking: 'Checking…',
    player_ok: 'Player',
    player_not_found: 'No player has this ID. Please check it again.',
    bad_player_id: 'A Player ID is numbers only.',
    step2: 'Choose diamonds',
    diamonds: 'diamonds',
    step3: 'Order summary',
    sum_player: 'Player',
    sum_pack: 'Diamond pack',
    sum_total: 'Total to pay',
    store_price: 'Regular price',
    you_save: 'You save',
    save_tag: (a) => `Save ${a}`,
    best_value: 'Best value',
    per_usd: (n) => `${n} per $1`,
    pay: 'Pay with ABA KHQR',
    paying: 'Creating QR…',
    need_player: 'Check your Player ID first.',
    need_pack: 'Choose a pack.',
    scan_title: 'Scan to pay',
    scan_sub: 'Scan with ABA Mobile or another banking app that supports KHQR.',
    expires_in: 'Expires in',
    waiting: 'Waiting for your payment…',
    open_aba: 'Open ABA Mobile',
    save_qr: 'Save QR',
    save_qr_done: 'Saved. In ABA Mobile tap Scan, then choose this photo from your gallery.',
    cancel: 'Cancel',
    paid_title: 'Payment received',
    paid_sub: 'Sending your diamonds… this takes a few seconds.',
    done_title: 'Diamonds sent!',
    done_text: (o) => `${fmtNum(o.diamonds)} diamonds were sent to ${o.nickname} (${o.player_id}).`,
    done_claim: 'Open Rule Last Drop, go to Mail, and tap Claim on the delivery message.',
    new_topup: 'New top-up',
    expired_title: 'QR code expired',
    expired_sub: 'No money was taken. You can start again.',
    try_again: 'Try again',
    failed_title: 'We could not send the diamonds',
    failed_sub: 'Your payment is safe. Contact us with the order ref below and we will send your diamonds or refund you.',
    order_ref: 'Order ref',
    how_title: 'How it works',
    how1: 'Enter your Player ID and confirm the nickname matches your account.',
    how2: 'Choose your diamonds and scan the KHQR with a supported banking app.',
    how3: 'Open Mail in Rule Last Drop and tap Claim on the delivery message.',
    foot: 'Secure payment by ABA PayWay',
    slow_down: 'Too many tries. Please wait a minute and try again.',
    payments_unavailable: 'Online payment is not open yet. Please come back soon.',
    error: 'Something went wrong. Please try again.',
    packs_error: 'Could not load the packs right now.',
    retry: 'Try again',
    // seller key mode
    step_key: 'Seller key',
    key_ph: 'Seller key (ks_...)',
    unlock: 'Unlock',
    unlocking: 'Checking…',
    key_hint: 'Only sellers with a key from the shop can buy. Keep your key secret.',
    remember: 'Remember on this device',
    seller: 'Seller',
    discount: (n) => `${n}% off store price`,
    change_key: 'Use another key',
    bad_key: 'Wrong seller key. Please check it.',
    seller_disabled: 'This seller key is disabled. Contact the shop.',
    need_key: 'Enter a valid seller key above to buy.',
    seller_key_required: 'Enter a valid seller key above to buy.',
    perk2_key: 'Protected by seller key',
    step3_key: 'Pay & send',
    how1_key: 'Enter your seller key and tap Unlock.',
    how2_key: 'Check the Player ID and choose a pack.',
    how3_key: 'Tap Pay with ABA KHQR and scan the QR with your banking app. The diamonds arrive in the in-game Mail.',
    foot_key: 'Top-ups for sellers with a key',
    making_qr: 'Making your QR…',
    scanned: 'Scanned. Confirm the payment in your bank app…',
    khqr_busy: 'Many people are paying right now. Please try again in a minute.',
    khqr_too_many: 'You already have 2 QR codes open. Pay or wait for them to expire first.',
    khqr_unavailable: 'ABA KHQR is not available right now. Please try again in a few minutes.',
    khqr_one_open: 'You already have a QR open. Pay it, or wait a few minutes and try again.',
    // seller key is optional (anyone can buy)
    step_key_opt: 'Seller key (optional)',
    key_hint_opt: 'Sellers: enter your key to get your discount. No key? You can still buy at the normal store price.',
    perk3_opt: 'Seller discounts with a key',
    foot_aba: 'Secure payment with ABA KHQR',
    topup_center: 'Top-up center',
    verified: 'Verified',
    verified_note: 'Make sure this is your account.',
    step2_sub: 'Select one pack. All prices are in USD.',
    pack_savings: 'Pack savings',
    key_q: 'Have a seller key?',
    key_opt: 'Optional',
    key_req: 'Required to buy',
    claim_title: 'Claim in your in-game Mail',
    claim_sub: 'After payment, open Rule Last Drop and tap Claim in Mail.',
    how_tag: '3 steps to claim',
    how1_t: 'Verify your account',
    how2_t: 'Pick a pack and pay',
    how3_t: 'Claim your diamonds',
    st_order: 'Order',
    st_payment: 'Payment',
    st_delivery: 'Delivery',
    stage_pending: 'Checkout',
    stage_paid: 'Sending',
    stage_delivered: 'Order complete',
    stage_expired: 'Order closed',
    stage_failed: 'Needs help',
    amount_due: 'Amount due',
    ref_short: 'Ref.',
    cancel_order: 'Cancel order',
    amount_paid: 'Amount paid',
    pay_method: 'Payment method',
  },
  km: {
    hero_l1: 'បញ្ចូល',
    hero_l2: 'ពេជ្រ',
    hero_sub: 'ទិញពេជ្រសម្រាប់ Rule Last Drop។ បង់តាម ABA KHQR ហើយទទួលពេជ្រក្នុង Mail ក្នុងហ្គេម។',
    hero_cta: 'ចាប់ផ្ដើមបញ្ចូល',
    hero_how: 'របៀបបញ្ចូល',
    nav_topup: 'បញ្ចូល',
    nav_how: 'របៀបបញ្ចូល',
    nav_help: 'ជំនួយ',
    support: 'ជំនួយ',
    nav_promo: 'ប្រូម៉ូសិន',
    promo_tag: 'ប្រូម៉ូសិនពិសេស',
    promo_title: 'ឈុត $4៖ ស្គីន 4 + ពេជ្រ 4999 គ្រាប់',
    promo_diamonds: 'ពេជ្រ 4999 គ្រាប់',
    promo_btn: 'ទិញតាម Telegram',
    promo_note: 'ឈុតនេះមិនលក់នៅលើគេហទំព័រទេ។ សូមផ្ញើសារមកយើងតាម Telegram ដើម្បីទិញ។',
    help_title: 'ត្រូវការជំនួយ?',
    help_sub: 'ផ្ញើសារមកយើងតាម Telegram។ យើងនឹងឆ្លើយតបឆាប់ៗ។',
    help_btn: 'ទាក់ទងយើងតាម Telegram',
    music_play: 'ចាក់ចម្រៀង',
    music_close: 'បិទចម្រៀង',
    perk1: 'ទទួលបានភ្លាមៗ',
    perk2: 'បង់តាម ABA KHQR',
    perk3: 'ថោកជាងតម្លៃហាង',
    step1: 'បញ្ចូល Player ID របស់អ្នក',
    player_ph: 'Player ID ឧ. 100003',
    player_hint: 'រក ID របស់អ្នកនៅក្នុង Profile ក្នុងហ្គេម Rule Last Drop។',
    check: 'ផ្ទៀងផ្ទាត់ ID',
    checking: 'កំពុងពិនិត្យ…',
    player_ok: 'អ្នកលេង',
    player_not_found: 'រកមិនឃើញអ្នកលេងដែលមាន ID នេះទេ។ សូមពិនិត្យម្ដងទៀត។',
    bad_player_id: 'Player ID មានតែលេខប៉ុណ្ណោះ។',
    step2: 'ជ្រើសរើសពេជ្រ',
    diamonds: 'ពេជ្រ',
    step3: 'សង្ខេបការបញ្ជាទិញ',
    sum_player: 'អ្នកលេង',
    sum_pack: 'កញ្ចប់ពេជ្រ',
    sum_total: 'សរុបត្រូវបង់',
    store_price: 'តម្លៃធម្មតា',
    you_save: 'សន្សំបាន',
    save_tag: (a) => `សន្សំ ${a}`,
    best_value: 'តម្លៃល្អបំផុត',
    per_usd: (n) => `${n} ក្នុង $1`,
    pay: 'បង់ប្រាក់តាម ABA KHQR',
    paying: 'កំពុងបង្កើត QR…',
    need_player: 'សូមពិនិត្យ Player ID ជាមុនសិន។',
    need_pack: 'សូមជ្រើសរើសកញ្ចប់។',
    scan_title: 'ស្កេនដើម្បីបង់ប្រាក់',
    scan_sub: 'ស្កេនជាមួយ ABA Mobile ឬកម្មវិធីធនាគារផ្សេងទៀតដែលទទួល KHQR។',
    expires_in: 'ផុតកំណត់ក្នុង',
    waiting: 'កំពុងរង់ចាំការបង់ប្រាក់របស់អ្នក…',
    open_aba: 'បើក ABA Mobile',
    save_qr: 'រក្សាទុក QR',
    save_qr_done: 'បានរក្សាទុក។ ក្នុង ABA Mobile ចុចស្កេន រួចជ្រើសរើសរូបនេះពីរូបភាពក្នុងទូរស័ព្ទ។',
    cancel: 'បោះបង់',
    paid_title: 'បានទទួលការបង់ប្រាក់',
    paid_sub: 'កំពុងផ្ញើពេជ្រ… សូមរង់ចាំបន្តិច។',
    done_title: 'បានផ្ញើពេជ្ររួចរាល់!',
    done_text: (o) => `ពេជ្រ ${fmtNum(o.diamonds)} ត្រូវបានផ្ញើទៅ ${o.nickname} (${o.player_id})។`,
    done_claim: 'បើក Rule Last Drop ចូល Mail ហើយចុច Claim លើសារផ្ញើពេជ្រ។',
    new_topup: 'បញ្ចូលម្ដងទៀត',
    expired_title: 'QR កូដបានផុតកំណត់',
    expired_sub: 'មិនមានការកាត់ប្រាក់ទេ។ អ្នកអាចចាប់ផ្ដើមម្ដងទៀត។',
    try_again: 'ព្យាយាមម្ដងទៀត',
    failed_title: 'យើងមិនអាចផ្ញើពេជ្របានទេ',
    failed_sub: 'ប្រាក់របស់អ្នកមិនបាត់ទេ។ សូមទាក់ទងមកយើងជាមួយលេខបញ្ជាទិញខាងក្រោម យើងនឹងផ្ញើពេជ្រ ឬសងប្រាក់វិញ។',
    order_ref: 'លេខបញ្ជាទិញ',
    how_title: 'របៀបបញ្ចូល',
    how1: 'បញ្ចូល Player ID ហើយពិនិត្យថាឈ្មោះត្រូវនឹងគណនីរបស់អ្នក។',
    how2: 'ជ្រើសរើសពេជ្រ ហើយស្កេន KHQR ជាមួយកម្មវិធីធនាគារ។',
    how3: 'បើក Mail ក្នុង Rule Last Drop ហើយចុច Claim លើសារផ្ញើពេជ្រ។',
    foot: 'ការបង់ប្រាក់មានសុវត្ថិភាពដោយ ABA PayWay',
    slow_down: 'ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំមួយនាទី រួចព្យាយាមម្ដងទៀត។',
    payments_unavailable: 'ការបង់ប្រាក់តាមអនឡាញមិនទាន់បើកនៅឡើយទេ។ សូមត្រឡប់មកវិញឆាប់ៗនេះ។',
    error: 'មានបញ្ហាអ្វីមួយ។ សូមព្យាយាមម្ដងទៀត។',
    packs_error: 'មិនអាចផ្ទុកកញ្ចប់បានទេឥឡូវនេះ។',
    retry: 'ព្យាយាមម្ដងទៀត',
    step_key: 'កូដសម្ងាត់អ្នកលក់',
    key_ph: 'កូដអ្នកលក់ (ks_...)',
    unlock: 'ផ្ទៀងផ្ទាត់',
    unlocking: 'កំពុងពិនិត្យ…',
    key_hint: 'មានតែអ្នកលក់ដែលមានកូដពីហាងប៉ុណ្ណោះដែលអាចទិញបាន។ សូមរក្សាកូដរបស់អ្នកជាការសម្ងាត់។',
    remember: 'ចងចាំនៅលើឧបករណ៍នេះ',
    seller: 'អ្នកលក់',
    discount: (n) => `បញ្ចុះ ${n}% ពីតម្លៃហាង`,
    change_key: 'ប្ដូរកូដ',
    bad_key: 'កូដអ្នកលក់មិនត្រឹមត្រូវ។ សូមពិនិត្យម្ដងទៀត។',
    seller_disabled: 'កូដអ្នកលក់នេះត្រូវបានបិទ។ សូមទាក់ទងហាង។',
    need_key: 'សូមបញ្ចូលកូដអ្នកលក់ត្រឹមត្រូវខាងលើ ដើម្បីទិញ។',
    seller_key_required: 'សូមបញ្ចូលកូដអ្នកលក់ត្រឹមត្រូវខាងលើ ដើម្បីទិញ។',
    perk2_key: 'ការពារដោយកូដអ្នកលក់',
    step3_key: 'បង់ និងផ្ញើ',
    how1_key: 'បញ្ចូលកូដអ្នកលក់ ហើយចុច ផ្ទៀងផ្ទាត់។',
    how2_key: 'ពិនិត្យ Player ID ហើយជ្រើសរើសកញ្ចប់។',
    how3_key: 'ចុច បង់ប្រាក់តាម ABA KHQR ហើយស្កេន QR ជាមួយកម្មវិធីធនាគាររបស់អ្នក។ ពេជ្រចូលប្រអប់សំបុត្រក្នុងហ្គេម។',
    foot_key: 'សម្រាប់អ្នកលក់ដែលមានកូដ',
    making_qr: 'កំពុងបង្កើត QR…',
    scanned: 'បានស្កេនហើយ។ សូមបញ្ជាក់ការបង់ប្រាក់ក្នុងកម្មវិធីធនាគាររបស់អ្នក…',
    khqr_busy: 'មានមនុស្សច្រើនកំពុងបង់ប្រាក់។ សូមព្យាយាមម្ដងទៀតក្នុងមួយនាទី។',
    khqr_too_many: 'អ្នកមាន QR ២ កំពុងបើករួចហើយ។ សូមបង់ ឬរង់ចាំវាផុតកំណត់សិន។',
    khqr_unavailable: 'ABA KHQR មិនអាចប្រើបានឥឡូវនេះទេ។ សូមព្យាយាមម្ដងទៀតក្នុងពីរបីនាទីទៀត។',
    khqr_one_open: 'អ្នកមាន QR មួយកំពុងបើករួចហើយ។ សូមបង់ ឬរង់ចាំពីរបីនាទី រួចព្យាយាមម្ដងទៀត។',
    step_key_opt: 'កូដអ្នកលក់ (មិនចាំបាច់)',
    key_hint_opt: 'អ្នកលក់៖ បញ្ចូលកូដរបស់អ្នក ដើម្បីទទួលបានការបញ្ចុះតម្លៃ។ គ្មានកូដ? អ្នកនៅតែអាចទិញតាមតម្លៃហាងធម្មតា។',
    perk3_opt: 'បញ្ចុះតម្លៃសម្រាប់អ្នកលក់ដែលមានកូដ',
    foot_aba: 'បង់ប្រាក់ដោយសុវត្ថិភាពតាម ABA KHQR',
    topup_center: 'មជ្ឈមណ្ឌលបញ្ចូល',
    verified: 'បានផ្ទៀងផ្ទាត់',
    verified_note: 'សូមប្រាកដថានេះជាគណនីរបស់អ្នក។',
    step2_sub: 'ជ្រើសរើសកញ្ចប់មួយ។ តម្លៃទាំងអស់គិតជាដុល្លារ។',
    pack_savings: 'សន្សំបានពីកញ្ចប់',
    key_q: 'មានកូដអ្នកលក់មែនទេ?',
    key_opt: 'មិនចាំបាច់',
    key_req: 'ត្រូវការដើម្បីទិញ',
    claim_title: 'ទទួលពេជ្រក្នុង Mail ក្នុងហ្គេម',
    claim_sub: 'បន្ទាប់ពីបង់ប្រាក់ បើក Rule Last Drop ហើយចុច Claim ក្នុង Mail។',
    how_tag: 'ទទួលបានក្នុង ៣ ជំហាន',
    how1_t: 'ផ្ទៀងផ្ទាត់គណនី',
    how2_t: 'ជ្រើសកញ្ចប់ ហើយបង់ប្រាក់',
    how3_t: 'ទទួលពេជ្ររបស់អ្នក',
    st_order: 'បញ្ជាទិញ',
    st_payment: 'បង់ប្រាក់',
    st_delivery: 'ផ្ញើពេជ្រ',
    stage_pending: 'ការទូទាត់',
    stage_paid: 'កំពុងផ្ញើ',
    stage_delivered: 'បញ្ជាទិញរួចរាល់',
    stage_expired: 'បញ្ជាទិញបានបិទ',
    stage_failed: 'ត្រូវការជំនួយ',
    amount_due: 'ទឹកប្រាក់ត្រូវបង់',
    ref_short: 'លេខ',
    cancel_order: 'បោះបង់ការបញ្ជាទិញ',
    amount_paid: 'ទឹកប្រាក់បានបង់',
    pay_method: 'វិធីបង់ប្រាក់',
  },
};

const $ = (s) => document.querySelector(s);
const fmtNum = (n) => Number(n).toLocaleString('en-US');
const fmtUsd = (c) => '$' + (c / 100).toFixed(2);
// Picture for a pack, bigger packs get bigger piles (files in public/packs/).
const packIcon = (diamonds) =>
  diamonds <= 20000 ? 'gem' :
  diamonds <= 40000 ? 'heart' :
  diamonds <= 60000 ? 'pile' :
  diamonds <= 100000 ? 'bag' :
  diamonds <= 500000 ? 'box' : 'chest';
// Regular price = the smallest pack's store price per diamond x this pack's diamonds
// (e.g. $1.00 per 10,000), so bigger packs show what they save. 0 if the price is not lower.
function regularCents(p) {
  const base = state.publicPacks.length ? state.publicPacks : state.packs;
  const small = base.reduce((a, b) => (b.diamonds < a.diamonds ? b : a), base[0]);
  if (!small) return 0;
  const reg = Math.round((small.store_price_cents / small.diamonds) * p.diamonds);
  return reg > p.price_cents ? reg : 0;
}
// "$0.10" or "$1" (whole dollars without cents, like the promo picture)
const fmtSave = (c) => (c % 100 === 0 ? '$' + c / 100 : fmtUsd(c));

const state = {
  lang: localStorage.getItem('lang') || (navigator.language?.startsWith('km') ? 'km' : 'en'),
  payments: true, // false until the shop's PayWay keys are set
  keyMode: true, // the seller key box is shown (sellers get their discount)
  keyRequired: false, // true: only sellers with a key can buy (KEY_REQUIRED=1 on the server)
  key: localStorage.getItem('seller_key') || sessionStorage.getItem('seller_key') || '',
  seller: null, // {name, discount_pct} once the key is checked
  keyMsg: null,
  sendMsg: null, // {cls, key, args}
  busy: false,
  publicPacks: [],
  khqr: false, // the shop's ABA payment link is set up (orders are paid with ABA KHQR)
  player: null, // {id, nickname}
  packs: [],
  pack: null,
  order: null, // public order + token
  pollTimer: null,
  tickTimer: null,
};

const t = (k, ...a) => {
  const v = T[state.lang][k] ?? T.en[k] ?? k;
  return typeof v === 'function' ? v(...a) : v;
};

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch {}
  if (!res.ok) throw Object.assign(new Error(data.error || 'error'), { code: data.error || 'error' });
  return data;
}
const errText = (e) => (T.en[e.code] ? t(e.code) : t('error'));

// ---------------------------------------------------------------- language
function applyLang() {
  document.documentElement.lang = state.lang;
  document.body.classList.toggle('km', state.lang === 'km');
  document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
  document.querySelectorAll('[data-ta]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.ta)));
  document.querySelectorAll('[data-tp]').forEach((el) => (el.placeholder = t(el.dataset.tp)));
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === state.lang));
  renderKey();
  renderPlayer();
  renderPacks();
  renderSummary();
  renderSendMsg();
  if (state.order) renderOrder();
}
document.querySelectorAll('[data-lang]').forEach((b) =>
  b.addEventListener('click', () => {
    state.lang = b.dataset.lang;
    localStorage.setItem('lang', state.lang);
    applyLang();
  }),
);

// ---------------------------------------------------------------- step 1: player
const playerInput = $('#player-id');
let playerMsg = null; // {ok, text}

function renderPlayer() {
  const el = $('#player-result');
  if (state.player) {
    el.hidden = false;
    el.className = 'result ok';
    el.innerHTML = '';
    const v = Object.assign(document.createElement('span'), { className: 'v', textContent: `${t('verified')}: ${state.player.nickname}` });
    el.append(v, Object.assign(document.createElement('span'), { className: 'sep', textContent: '·' }), t('verified_note'));
  } else if (playerMsg) {
    el.hidden = false;
    el.className = 'result bad';
    el.textContent = t(playerMsg);
  } else el.hidden = true;
}

playerInput.addEventListener('input', () => {
  playerInput.value = playerInput.value.replace(/\D/g, '');
  if (state.player && String(state.player.id) !== playerInput.value) {
    state.player = null;
    playerMsg = null;
    renderPlayer();
    renderSummary();
  }
});

$('#player-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = playerInput.value.trim();
  state.player = null;
  playerMsg = null;
  if (!/^\d{1,12}$/.test(id)) {
    playerMsg = 'bad_player_id';
    renderPlayer();
    renderSummary();
    return;
  }
  const btn = $('#check-btn');
  btn.disabled = true;
  btn.textContent = t('checking');
  try {
    state.player = await api('GET', `/api/players/${id}`);
    sessionStorage.setItem('player', JSON.stringify(state.player));
  } catch (err) {
    sessionStorage.removeItem('player');
    playerMsg = T.en[err.code] ? err.code : 'error';
  } finally {
    btn.disabled = false;
    btn.textContent = t('check');
    renderPlayer();
    renderSummary();
  }
});

// ---------------------------------------------------------------- step 2: packs
function renderPacks() {
  const box = $('#packs');
  box.innerHTML = '';
  state.packs.forEach((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    const best = p.diamonds === Math.max(...state.packs.map((x) => x.diamonds)) && state.packs.length > 1;
    b.className = 'pack';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', state.pack?.id === p.id);
    b.setAttribute('aria-label', `${fmtNum(p.diamonds)} ${t('diamonds')}, ${fmtUsd(p.price_cents)}`);
    const reg = regularCents(p);
    b.innerHTML = `<img class="ico" src="/packs/${packIcon(p.diamonds)}.png" alt="" aria-hidden="true"><span class="radio" aria-hidden="true"></span>
      <span class="qty" aria-hidden="true"></span>
      <span class="bottom" aria-hidden="true"><span class="price"></span><span class="tag${best ? ' best' : ''}"></span></span>`;
    b.querySelector('.qty').textContent = fmtNum(p.diamonds);
    b.querySelector('.price').textContent = fmtUsd(p.price_cents);
    b.querySelector('.tag').textContent = best ? t('best_value') : reg ? t('save_tag', fmtSave(reg - p.price_cents)) : '';
    b.addEventListener('click', () => {
      state.pack = p;
      state.sendMsg = null;
      renderSendMsg();
      renderPacks();
      renderSummary();
    });
    box.append(b);
  });
}

// Tries a few times (the site may be restarting, or the game server slow), then offers "Try again".
async function loadPacks() {
  $('#packs-error').hidden = true;
  for (const wait of [0, 2000, 5000]) {
    if (wait) await new Promise((ok) => setTimeout(ok, wait));
    try {
      state.publicPacks = (await api('GET', '/api/packs')).packs;
      if (!state.seller) state.packs = state.publicPacks;
      renderPacks();
      return;
    } catch {}
  }
  if (!state.packs.length) $('#packs-error').hidden = false;
}
$('#packs-retry').addEventListener('click', async () => {
  const b = $('#packs-retry');
  b.disabled = true;
  await loadPacks();
  b.disabled = false;
});

// ---------------------------------------------------------------- step 3: pay
function renderSummary() {
  $('#sum-player').textContent = state.player ? `${state.player.nickname} · ${state.player.id}` : '—';
  $('#sum-pack').textContent = state.pack ? `${fmtNum(state.pack.diamonds)} ${t('diamonds')}` : '—';
  const total = $('#sum-total');
  total.textContent = state.pack ? fmtUsd(state.pack.price_cents) : '—';
  const reg = state.pack ? regularCents(state.pack) : 0;
  $('#sum-save-row').hidden = !reg;
  if (reg) {
    $('#sum-save-label').textContent = t(state.seller ? 'you_save' : 'pack_savings');
    $('#sum-save').textContent = '−' + fmtUsd(reg - state.pack.price_cents);
  }
  if (!state.busy) $('#pay-label').textContent = t('pay');
  if (state.seller) {
    // Seller with a key: their discount, paid with ABA KHQR (your ABA payment link).
    $('#pay-btn').disabled = !(state.khqr && state.player && state.pack) || state.busy;
    $('#need-key').hidden = true;
    $('#pay-off').hidden = state.khqr; // ABA_PAY_LINK not set on the server
  } else if (state.keyRequired) {
    $('#pay-btn').disabled = true;
    $('#need-key').hidden = false;
    $('#pay-off').hidden = true;
  } else {
    // No key: store price, paid with ABA KHQR.
    $('#pay-btn').disabled = !(state.player && state.pack && state.payments) || state.busy;
    $('#need-key').hidden = true;
    $('#pay-off').hidden = state.payments;
  }
}

function renderSendMsg() {
  const el = $('#send-msg');
  if (!state.sendMsg) { el.hidden = true; return; }
  el.hidden = false;
  el.className = state.sendMsg.cls;
  el.textContent = t(state.sendMsg.key, ...(state.sendMsg.args || []));
}

$('#pay-btn').addEventListener('click', async () => {
  if (state.seller) return payKhqr();
  if (state.keyRequired || state.busy) return;
  const errEl = $('#pay-error');
  errEl.hidden = true;
  if (!state.player) return showErr(t('need_player'));
  if (!state.pack) return showErr(t('need_pack'));
  const btn = $('#pay-btn');
  const label = $('#pay-label');
  state.busy = true;
  btn.disabled = true;
  label.textContent = t('making_qr'); // ABA's page takes a few seconds
  try {
    const o = await api('POST', '/api/orders', { player_id: state.player.id, pack: state.pack.id });
    localStorage.setItem('order', o.token);
    showOrder(o);
  } catch (err) {
    showErr(errText(err));
  } finally {
    state.busy = false;
    label.textContent = t('pay');
    renderSummary();
  }
  function showErr(m) {
    errEl.textContent = m;
    errEl.hidden = false;
  }
});

// ---------------------------------------------------------------- seller key
async function sellerApi(method, url, body) {
  const res = await fetch('/api/seller' + url, {
    method,
    headers: { Authorization: `Bearer ${state.key}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch {}
  if (res.status === 401) { forgetKey(data.error || 'bad_key'); throw Object.assign(new Error('auth'), { code: 'auth' }); }
  if (!res.ok) throw Object.assign(new Error(data.error || 'error'), { code: data.error || 'error' });
  return data;
}

function renderKey() {
  if (!state.keyMode) return;
  const ok = !!state.seller;
  $('#key-entry').hidden = ok;
  $('#key-ok').hidden = !ok;
  if (ok) {
    $('#k-name').textContent = state.seller.name;
    $('#k-discount').textContent = t('discount', state.seller.discount_pct);
  }
  if (ok || state.keyMsg) $('#key-card').open = true;
  const msg = $('#key-result');
  msg.hidden = !state.keyMsg;
  if (state.keyMsg) msg.textContent = t(state.keyMsg);
}

/** Check the key with the server; on success use this seller's prices. */
async function unlock() {
  const r = await sellerApi('GET', '/me');
  state.seller = r.seller;
  state.keyMsg = null;
  state.khqr = !!r.pay_khqr;
  state.packs = r.packs.map((p) => ({ ...p, price_cents: p.seller_price_cents }));
  if (state.pack) state.pack = state.packs.find((p) => p.id === state.pack.id) || null;
}

function forgetKey(reason) {
  localStorage.removeItem('seller_key');
  sessionStorage.removeItem('seller_key');
  state.key = '';
  state.seller = null;
  state.keyMsg = reason ? (T.en[reason] ? reason : 'error') : null;
  state.packs = state.publicPacks;
  if (state.pack) state.pack = state.packs.find((p) => p.id === state.pack.id) || null;
  renderKey(); renderPacks(); renderSummary();
}

$('#key-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const key = $('#seller-key').value.trim();
  state.keyMsg = null;
  if (!/^ks_[A-Za-z0-9]{32}$/.test(key)) { state.keyMsg = 'bad_key'; renderKey(); return; }
  const btn = $('#key-btn');
  btn.disabled = true;
  btn.textContent = t('unlocking');
  state.key = key;
  try {
    await unlock();
    ($('#remember').checked ? localStorage : sessionStorage).setItem('seller_key', key);
    $('#seller-key').value = '';
  } catch (err) {
    if (err.code !== 'auth') { state.key = ''; state.keyMsg = T.en[err.code] ? err.code : 'error'; }
  } finally {
    btn.disabled = false;
    btn.textContent = t('unlock');
    renderKey(); renderPacks(); renderSummary();
  }
});
$('#key-change').addEventListener('click', () => { forgetKey(); $('#seller-key').focus(); });

// ---------------------------------------------------------------- seller pays one order with ABA KHQR
// Seller order (from /api/seller) -> the shape the checkout screen shows.
const khqrView = (o) => ({
  aba: true, seller: true, id: o.id, status: o.status, qr_image: o.qr_image, amount_cents: o.price_cents, diamonds: o.diamonds,
  nickname: o.nickname, player_id: o.player_id, expires: o.expires, now: o.now, ref: o.order_ref, scanned: o.scanned,
});

async function payKhqr() {
  const p = state.pack, pl = state.player;
  if (!state.seller || !p || !pl || state.busy) return;
  state.busy = true;
  state.sendMsg = null;
  $('#pay-label').textContent = t('making_qr'); // ABA's page takes a few seconds
  renderSummary(); renderSendMsg();
  try {
    const r = await sellerApi('POST', '/orders', { player_id: pl.id, pack: p.id, ref: crypto.randomUUID(), pay: 'khqr' });
    sessionStorage.setItem('khqr_order', r.order.id);
    showOrder(khqrView(r.order));
  } catch (err) {
    if (err.code !== 'auth') state.sendMsg = { cls: 'error', key: T.en[err.code] ? err.code : 'error' };
  } finally {
    state.busy = false;
    renderSummary(); renderSendMsg();
  }
}

// ---------------------------------------------------------------- checkout
function showOrder(o) {
  state.order = o;
  $('#shop').hidden = true;
  $('#checkout').hidden = false;
  document.body.classList.add('paying'); // only the checkout on screen
  renderOrder();
  $('#checkout').scrollIntoView({ behavior: 'smooth', block: 'start' });
  clearInterval(state.pollTimer);
  clearInterval(state.tickTimer);
  if (o.status === 'pending' || o.status === 'paid' || o.status === 'delivering') {
    state.pollTimer = setInterval(poll, 3000);
  }
  // Server time offset, so the countdown is right even if the phone clock is not.
  state.skew = o.now - Date.now() / 1000;
  state.tickTimer = setInterval(tick, 1000);
  tick();
}

function renderOrder() {
  const o = state.order;
  const view = { pending: 'pending', paid: 'paid', delivering: 'paid', delivered: 'delivered', expired: 'expired', cancelled: 'expired', failed: 'failed' }[o.status] || 'failed';
  ['pending', 'paid', 'delivered', 'expired', 'failed'].forEach((v) => ($('#co-' + v).hidden = v !== view));
  document.querySelectorAll('.co-ref').forEach((el) => (el.textContent = o.ref));
  // Progress: Order / Payment / Delivery
  $('#co-stage').textContent = t('stage_' + view);
  const at = { pending: 1, expired: 1, paid: 2, failed: 2, delivered: 3 }[view];
  document.querySelectorAll('#co-steps li').forEach((li, i) => {
    li.className = i < at ? (view === 'delivered' && i === 2 ? 'done now' : 'done') : i === at ? 'now' : '';
  });
  if (view === 'pending') {
    if (o.qr_image) $('#qr-img').src = o.qr_image;
    $('#co-amount').textContent = fmtUsd(o.amount_cents);
    $('#co-player').textContent = `${o.nickname} · ${o.player_id}`;
    $('#co-pack').textContent = `${fmtNum(o.diamonds)} ${t('diamonds')}`;
    const dl = $('#deeplink');
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    dl.hidden = !(o.deeplink && mobile);
    if (o.deeplink) dl.href = o.deeplink;
  }
  if (view === 'delivered') {
    $('#done-text').textContent = t('done_text', o);
    $('#done-amount').textContent = fmtUsd(o.amount_cents);
    $('#done-method').textContent = o.aba ? 'ABA KHQR' : 'ABA PayWay';
  }
  if (o.aba) {
    $('#co-waiting').textContent = t(o.scanned ? 'scanned' : 'waiting');
  }
}

function tick() {
  const o = state.order;
  if (!o || o.status !== 'pending') return;
  const left = Math.max(0, Math.round(o.expires - (Date.now() / 1000 + state.skew)));
  $('#co-timer').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

async function poll() {
  if (state.order?.seller) {
    try {
      const { order } = await sellerApi('GET', `/orders/${state.order.id}`);
      const changed = order.status !== state.order.status || !!order.scanned !== !!state.order.scanned;
      state.order = { ...state.order, ...khqrView(order), qr_image: order.qr_image || state.order.qr_image };
      if (changed) renderOrder();
      if (!['pending', 'paid', 'delivering'].includes(order.status)) clearInterval(state.pollTimer);
    } catch (err) {
      if (err.code === 'not_found' || err.code === 'auth') resetShop();
    }
    return;
  }
  const token = localStorage.getItem('order');
  if (!token) return;
  try {
    const o = await api('GET', `/api/orders/${encodeURIComponent(token)}`);
    const changed = o.status !== state.order?.status || !!o.scanned !== !!state.order?.scanned;
    state.order = { ...state.order, ...o, qr_image: o.qr_image || state.order?.qr_image };
    if (changed) renderOrder();
    if (!['pending', 'paid', 'delivering'].includes(o.status)) clearInterval(state.pollTimer);
  } catch (err) {
    if (err.code === 'not_found') resetShop();
  }
}

// ---------------------------------------------------------------- save the QR as a photo
// A white card with the QR, amount and order, so it can be scanned from the gallery in ABA Mobile.
async function qrPicture() {
  const o = state.order;
  const img = $('#qr-img');
  await img.decode().catch(() => {});
  const W = 640, pad = 48, q = 480;
  const c = document.createElement('canvas');
  c.width = W; c.height = pad + 44 + q + 170;
  const g = c.getContext('2d');
  const font = (w, px) => `${w} ${px}px system-ui, "Segoe UI", Roboto, "Noto Sans Khmer", "Khmer OS", sans-serif`;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, c.height);
  g.fillStyle = '#e1251b'; g.fillRect(0, 0, W, 10);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#111'; g.font = font(800, 30);
  g.fillText($('#shop-name').textContent.trim() || 'Kheang Top Up', W / 2, pad + 22);
  g.imageSmoothingEnabled = false;
  g.drawImage(img, (W - q) / 2, pad + 44, q, q);
  let y = pad + 44 + q + 58;
  g.font = font(800, 46); g.fillStyle = '#111';
  g.fillText(fmtUsd(o.amount_cents), W / 2, y);
  y += 40; g.font = font(500, 22); g.fillStyle = '#444';
  g.fillText(`${fmtNum(o.diamonds)} ${t('diamonds')} → ${o.nickname} (${o.player_id})`, W / 2, y, W - 40);
  y += 34; g.font = font(500, 18); g.fillStyle = '#888';
  g.fillText(`${t('order_ref')}: ${o.ref}`, W / 2, y, W - 40);
  return new Promise((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error('toBlob'))), 'image/png'));
}

$('#save-qr').addEventListener('click', async () => {
  const o = state.order;
  if (!o?.qr_image) return;
  const btn = $('#save-qr');
  btn.disabled = true;
  try {
    const blob = await qrPicture();
    const name = `KHQR-${o.ref || 'order'}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    const ua = navigator.userAgent;
    // Android browsers save a download straight into the gallery (Downloads album), so download there.
    // Only iPhone (downloads go to Files, not Photos) and Android in-app webviews (no downloads)
    // use the share sheet, whose "Save image" puts it in Photos.
    const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const webview = /Android/i.test(ua) && /; wv\)/.test(ua);
    if ((ios || webview) && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); $('#save-msg').hidden = false; return; }
      catch (err) { if (err.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    $('#save-msg').hidden = false;
  } catch (err) {
    console.warn('save QR', err); // the customer can still long-press the QR to save it
  } finally {
    btn.disabled = false;
  }
});

function resetShop() {
  $('#save-msg').hidden = true;
  clearInterval(state.pollTimer);
  clearInterval(state.tickTimer);
  localStorage.removeItem('order');
  sessionStorage.removeItem('khqr_order');
  state.order = null;
  $('#checkout').hidden = true;
  $('#shop').hidden = false;
  document.body.classList.remove('paying');
}

$('#cancel-btn').addEventListener('click', () => {
  const token = localStorage.getItem('order');
  if (token && state.order?.aba && !state.order.seller && state.order.status === 'pending') {
    api('POST', `/api/orders/${encodeURIComponent(token)}/cancel`).catch(() => {});
  }
  resetShop();
});
document.querySelectorAll('[data-action="new"]').forEach((b) => b.addEventListener('click', resetShop));

// ---------------------------------------------------------------- background song
// The official YouTube video, in YouTube's own player (no copy of the song on this site).
// It starts only when the visitor taps "Play music" (browsers block sound before a tap) and
// loops; the same button stops it. The video box is hidden while the song plays. If the song has
// not started after 8 s (some phones want a tap on the video itself), the box shows until it does.
// To change the song, change the video id.
const MUSIC = { id: '3mmUl2112Cw', title: 'VANNDA · U Know U Know' };
const MUSIC_HOST = 'https://www.youtube-nocookie.com';
const music = { frame: null, timer: null, hello: null };
function musicBox(show) {
  $('#music-card').classList.toggle('is-off', !show);
  $('#music-card').inert = !show;
  $('#music-btn').hidden = show; // the box has its own stop button
  document.body.classList.toggle('music-on', show);
}
function musicLabel(key) {
  const el = $('#music-btn [data-t]');
  el.dataset.t = key;
  el.textContent = t(key);
  $('#music-btn').classList.toggle('on', key === 'music_close');
}
function musicOpen() {
  const f = document.createElement('iframe');
  f.src = `${MUSIC_HOST}/embed/${MUSIC.id}?autoplay=1&loop=1&playlist=${MUSIC.id}&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  f.title = MUSIC.title;
  f.allow = 'autoplay; encrypted-media; picture-in-picture';
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  music.frame = f;
  $('#music-frame').replaceChildren(f);
  $('#music-card').hidden = false;
  musicBox(false);
  musicLabel('music_close');
  // ask the player to report its state (it answers once it has loaded)
  f.addEventListener('load', () => {
    clearInterval(music.hello);
    if (music.frame !== f) return;
    music.hello = setInterval(() => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), MUSIC_HOST), 500);
  });
  music.timer = setTimeout(() => musicBox(true), 8000);
}
function musicClose() {
  clearInterval(music.hello);
  clearTimeout(music.timer);
  music.frame = null;
  $('#music-frame').replaceChildren(); // removing the player stops the song
  musicBox(false);
  $('#music-card').hidden = true;
  musicLabel('music_play');
}
window.addEventListener('message', (e) => {
  if (e.origin !== MUSIC_HOST || !music.frame || e.source !== music.frame.contentWindow) return;
  let d;
  try { d = JSON.parse(e.data); } catch { return; }
  clearInterval(music.hello); // it heard us
  const st = d.event === 'onStateChange' ? d.info : d.info?.playerState;
  if (st === 1) { clearTimeout(music.timer); musicBox(false); } // playing: hide the box
});
$('#music-title').textContent = MUSIC.title;
$('#music-btn').addEventListener('click', () => (music.frame ? musicClose() : musicOpen()));
$('#music-close').addEventListener('click', musicClose);

// ---------------------------------------------------------------- start
(async function init() {
  try {
    const shop = await api('GET', '/api/shop');
    document.title = shop.name;
    state.payments = shop.payments !== false;
    state.khqr = !!shop.khqr;
    state.keyRequired = shop.key_required === true;
    // Customer support (your Telegram): every link marked js-help
    if (shop.help_url) {
      const handle = (shop.help_url.match(/^https:\/\/t\.me\/([A-Za-z0-9_]+)\/?$/) || [])[1];
      document.querySelectorAll('.js-help').forEach((el) => { el.href = shop.help_url; el.hidden = false; });
      document.querySelectorAll('.js-promo').forEach((el) => (el.hidden = false)); // the promo is bought on Telegram
      document.querySelectorAll('.js-help-handle').forEach((el) => (el.textContent = handle ? '@' + handle : ''));
    }
    // "Kheang Top Up" -> "Kheang" in white + "Top Up" in red
    const brand = $('#shop-name');
    const m = shop.name.match(/^(.*?)\s*(top\s*up.*)$/i);
    brand.textContent = m ? m[1] + ' ' : shop.name;
    if (m) brand.append(Object.assign(document.createElement('em'), { textContent: m[2] }));
    $('#foot-name').textContent = shop.name;
  } catch {}
  try {
    // Refill the last Player ID, but look the name up again (never trust a saved name).
    const saved = JSON.parse(sessionStorage.getItem('player') || 'null');
    if (saved?.id) {
      playerInput.value = saved.id;
      api('GET', `/api/players/${encodeURIComponent(saved.id)}`)
        .then((p) => { state.player = p; renderPlayer(); renderSummary(); })
        .catch(() => sessionStorage.removeItem('player'));
    }
  } catch {}
  // Key step first. Only sellers can buy (KEY_REQUIRED=1): seller wording. Otherwise the key is optional.
  const swap = state.keyRequired
    ? { key_q: 'step_key', key_opt: 'key_req', how1: 'how1_key', how2: 'how2_key', how3: 'how3_key', foot: 'foot_key' }
    : { key_hint: 'key_hint_opt', foot: 'foot_aba' };
  document.querySelectorAll('[data-t]').forEach((el) => { if (swap[el.dataset.t]) el.dataset.t = swap[el.dataset.t]; });
  $('#key-card').hidden = false;
  if (state.keyRequired) { $('#key-card').open = true; $('#key-card').classList.add('required'); }
  applyLang();
  await loadPacks();
  if (state.key) {
    try { await unlock(); } catch {}
    renderKey(); renderPacks(); renderSummary();
    const qrId = sessionStorage.getItem('khqr_order');
    if (state.seller && qrId) {
      try {
        const { order } = await sellerApi('GET', `/orders/${encodeURIComponent(qrId)}`);
        if (['pending', 'paid', 'delivering'].includes(order.status)) showOrder(khqrView(order));
        else sessionStorage.removeItem('khqr_order');
      } catch { sessionStorage.removeItem('khqr_order'); }
    }
  }
  // Resume an order after a page refresh (or coming back from the ABA app).
  const token = localStorage.getItem('order');
  if (token) {
    try {
      const o = await api('GET', `/api/orders/${encodeURIComponent(token)}`);
      if (['pending', 'paid', 'delivering', 'failed'].includes(o.status)) showOrder(o);
      else localStorage.removeItem('order');
    } catch {
      localStorage.removeItem('order');
    }
  }
})();
