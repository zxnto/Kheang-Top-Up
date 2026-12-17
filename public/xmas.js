// Christmas look: snow, string lights, Santa's sleigh and a hat on the logo.
// It turns itself on and off by date (Cambodia time), every year. To see it at another time open /?xmas=1
// (/?xmas=0 hides it). To remove it, delete xmas.js and xmas.css and their two lines in index.html.
const FROM = [12, 1]; // month, day: first day
const TO = [1, 2]; //    month, day: last day (next year)

const $ = (s, el = document) => el.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cambodia = () => new Date(Date.now() + 7 * 3600e3); // read it with the getUTC... functions
const monthDay = (d) => (d.getUTCMonth() + 1) * 100 + d.getUTCDate();

function inSeason() {
  const force = new URLSearchParams(location.search).get('xmas');
  if (force === '1' || force === '0') return force === '1';
  const day = monthDay(cambodia());
  return day >= FROM[0] * 100 + FROM[1] || day <= TO[0] * 100 + TO[1];
}

if (inSeason()) {
  document.body.classList.add('xmas');
  $('.brand')?.insertAdjacentHTML('beforeend', HAT());
  const hero = $('.hero');
  if (hero) {
    lights(hero);
    $('.hero-in').insertAdjacentHTML('beforebegin', `<div class="x-sleigh" aria-hidden="true">${SLEIGH()}</div>`);
  }
  snow();
}

// ---------------------------------------------------------------- string lights along the top of the banner
function lights(hero) {
  const box = document.createElement('div');
  box.className = 'x-lights';
  box.setAttribute('aria-hidden', 'true');
  hero.append(box);
  let width = 0;
  new ResizeObserver(([e]) => {
    const w = Math.round(e.contentRect.width);
    if (w === width || !w) return;
    width = w;
    const n = Math.max(2, Math.round(w / 170)), seg = w / n;
    let wire = 'M0 2', bulbs = '', k = 0;
    for (let i = 0; i < n; i++) {
      wire += ` Q${(i + 0.5) * seg} 30 ${(i + 1) * seg} 2`;
      for (const p of [0.12, 0.37, 0.63, 0.88]) {
        const x = (i + p) * seg, y = 2 + 2 * (1 - p) * p * 28;
        bulbs += `<g class="x-bulb c${k++ % 4}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((p - 0.5) * -24).toFixed(0)})">
          <circle class="glow" cy="9" r="13"/><rect x="-2.2" y="-1" width="4.4" height="5" rx="1" fill="#2c3b33"/><path class="lamp" d="M0 3.5c3.6 0 4.6 3.2 4 6-.6 2.9-2.4 5.5-4 6.5-1.6-1-3.4-3.6-4-6.5-.6-2.8.4-6 4-6Z"/></g>`;
      }
    }
    box.innerHTML = `<svg width="${w}" height="46" viewBox="0 0 ${w} 46"><path d="${wire}" fill="none" stroke="#2f4a3c" stroke-width="2"/>${bulbs}</svg>`;
  }).observe(box);
}

// ---------------------------------------------------------------- falling snow (never over the payment QR)
function snow() {
  if (calm.matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'x-snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const rnd = (a, b) => a + Math.random() * (b - a);
  let W = 0, H = 0, flakes = [], raf = 0, last = 0;
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = innerWidth, h = innerHeight;
    if (w === W && Math.abs(h - H) < 120) return; // phones: ignore the address bar sliding away
    W = w; H = h;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, Math.max(34, (W * H) / 11000)));
    flakes = Array.from({ length: n }, () => {
      const z = Math.random(); // 0 = far, small and slow; 1 = near
      return { x: rnd(0, W), y: rnd(-20, H), r: 0.9 + z * z * 2.5, v: 20 + z * 42, a: 0.3 + z * 0.45, w: rnd(0, 6.3), f: rnd(0.4, 1.1), amp: rnd(6, 20) };
    });
  };
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#fff';
    for (const p of flakes) {
      p.y += p.v * dt;
      p.w += p.f * dt;
      p.x += (Math.cos(p.w) * p.amp + 5) * dt;
      if (p.y > H + 6) { p.y = -6; p.x = rnd(-20, W); }
      if (p.x > W + 8) p.x = -6;
      g.globalAlpha = p.a;
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.3); g.fill();
    }
  };
  const update = () => {
    cancelAnimationFrame(raf);
    const go = !document.hidden && !calm.matches && !document.body.classList.contains('paying');
    canvas.hidden = !go;
    if (go) { last = performance.now(); raf = requestAnimationFrame(frame); }
  };
  size(); update();
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', update);
  calm.addEventListener('change', update);
  let paying = document.body.classList.contains('paying');
  new MutationObserver(() => {
    const p = document.body.classList.contains('paying');
    if (p !== paying) { paying = p; update(); }
  }).observe(document.body, { attributeFilter: ['class'] });
}

// ---------------------------------------------------------------- drawings
function HAT() {
  return `<svg class="x-hat" viewBox="0 0 48 36" aria-hidden="true">
    <path d="M7 27C9 13 20 3 32 6c6 1.5 9 6 9.5 12-3-3-6-4-8.5-3 2 4 3 8 3 12Z" fill="#e02b3a"/>
    <path d="M33 15c-3 1-5 3-6 6 2 0 4 2 5 6h4c0-4-1-8-3-12Z" fill="#a91827"/>
    <rect x="3" y="24" width="36" height="9" rx="4.5" fill="#fff"/><circle cx="42" cy="20" r="4.8" fill="#fff"/></svg>`;
}

function SLEIGH() {
  const deer = (x, y, i) => `<g transform="translate(${x} ${y})"><g class="x-deer d${i}">
    <g fill="none" stroke="#c98d4f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m10 23-7 5-3 6M13 24l-3 6-5 4M30 23l7 4 5-2M27 24l4 6 6 2"/></g>
    <path d="M8 20c0-5 5-6 11-5 5 .7 8-.5 10-4l4-6 4-2 6 3.5c1 .8.6 2.5-.8 2.7l-5.2.6-3 7c-1.5 5-5 8-12 8-9 0-14 .7-14-4.8Z" fill="#d79a5a"/>
    <path d="M8 18c-3-1-4-3-3-5 2 .5 4 2 5 4Z" fill="#fff3df"/>
    <path d="M35 3c-2-3-2-6-1-9m-.5 5-4-3M37 3c0-3 1-6 4-8m-3 4 4 0" fill="none" stroke="#f1d3a1" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="43.5" cy="7.5" r="1.9" fill="#ff4136"/><circle cx="37.5" cy="5.5" r=".9" fill="#2b1608"/>
    <path d="M29 11c2 2 4 3 6.5 3" stroke="#d42a3a" stroke-width="2.2" fill="none"/></g></g>`;
  return `<svg viewBox="0 -8 236 72">
    <path d="M78 34Q110 40 140 30T196 24" fill="none" stroke="#ffd98a" stroke-width="1.2"/>
    ${deer(128, 16, 1)}${deer(184, 10, 2)}
    <path d="M28 30c-5-9-1-19 8-19 8 0 11 6 11 14l-3 8Z" fill="#8a5a2b"/><path d="M33 12c2-3 5-3 7 0" stroke="#ffd98a" stroke-width="2" fill="none"/>
    <path d="M52 36c-1-12 3-19 11-19s12 7 11 19Z" fill="#d42a3a"/><path d="M69 25l12 5" stroke="#d42a3a" stroke-width="5" stroke-linecap="round"/><circle cx="82" cy="30.5" r="2.6" fill="#fff"/>
    <circle cx="64" cy="12" r="6" fill="#ffd9b8"/><path d="M58 12c0 8 3 11 7 11s6-4 5.5-9c-2 1.5-4 1.8-6 1.5-3-.4-5-1.5-6.5-3.5Z" fill="#fff"/>
    <path d="M57 9C57 1 62-3 67-2c-5 0-14-2-18 5 3-1 5 0 8 6Z" fill="#d42a3a"/><path d="M57 9c1-7 5-11 10-9 4 2 5 5 4 9Z" fill="#d42a3a"/><rect x="55.5" y="6.5" width="17" height="4" rx="2" fill="#fff"/><circle cx="49" cy="4" r="2.6" fill="#fff"/>
    <path d="M17 22c5 1 7 6 11 8 14 4 38 4 48 2 4-1 6-5 10-4-1 12-7 19-17 19H38C26 47 18 37 17 22Z" fill="#b81f30"/><path d="M17 22c5 1 7 6 11 8 14 4 38 4 48 2 4-1 6-5 10-4" fill="none" stroke="#ffd24a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M36 47v7M68 47v7M22 54h60c6 0 9-3 9-7" fill="none" stroke="#ffd24a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
