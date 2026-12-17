// Animated banner: the hero picture in layers (hero/*.webp) so the gems float, catch the light and
// embers fly past. The plain /hero-gem.jpg stays underneath: it shows while the layers load, in old
// browsers, and for people who turned animations off on their device.
const hero = document.querySelector('.hero');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
if (hero && !calm.matches && CSS.supports('width: 1cqw')) start().catch((err) => console.warn('banner', err));

async function start() {
  const art = document.createElement('div');
  art.className = 'hero-art';
  art.setAttribute('aria-hidden', 'true');
  art.innerHTML = `<div class="hero-stage">
    <img class="ha-bg" src="/hero/bg.jpg" alt="">
    <div class="ha ha-left"><img src="/hero/gem-left.webp" alt=""><i class="ha-shine"></i></div>
    <div class="ha ha-right"><img src="/hero/gem-right.webp" alt=""><i class="ha-shine"></i></div>
    <div class="ha ha-gem"><img src="/hero/gem.webp" alt=""><i class="ha-shine"></i>
      <b class="ha-star s1"></b><b class="ha-star s2"></b><b class="ha-star s3"></b><b class="ha-star s4"></b><b class="ha-star s5"></b><b class="ha-star s6"></b></div>
    <canvas class="ha-embers"></canvas>
    <div class="ha ha-logo"><img src="/hero/logo.webp" alt=""><i class="ha-shine"></i></div>
  </div>`;
  await Promise.all([...art.querySelectorAll('img')].map((i) => i.complete || new Promise((ok, bad) => {
    i.onload = ok; i.onerror = () => bad(new Error(i.src));
  })));
  hero.prepend(art);
  requestAnimationFrame(() => requestAnimationFrame(() => art.classList.add('on')));

  const run = embers(art.querySelector('canvas'));
  // Only animate while the banner is on screen (saves battery; it is hidden during checkout).
  let seen = true;
  const update = () => {
    const go = seen && !document.hidden && !calm.matches;
    art.classList.toggle('paused', !go);
    run(go);
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; update(); }).observe(hero);
  document.addEventListener('visibilitychange', update);
  calm.addEventListener('change', update);
  update();
}

// Glowing embers that fly up and to the right, along the light streaks in the picture.
function embers(canvas) {
  const g = canvas.getContext('2d');
  const W = 920, H = 345; // same units as the picture
  const rnd = (a, b) => a + Math.random() * (b - a);
  const spawn = (p, anywhere) => Object.assign(p, {
    x: anywhere ? rnd(60, W) : rnd(60, W - 120), y: anywhere ? rnd(0, H) : rnd(H * 0.45, H + 15),
    v: rnd(22, 85), size: rnd(0.6, 1.9), life: 0, max: rnd(2.5, 6), sway: rnd(0, 6.3),
  });
  const dots = Array.from({ length: 54 }, () => spawn({}, true));
  for (const p of dots) p.life = rnd(0, p.max);
  let scale = 1, raf = 0, last = 0;
  new ResizeObserver(([e]) => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(e.contentRect.width * dpr);
    canvas.height = Math.round(e.contentRect.height * dpr);
    scale = canvas.width / W;
  }).observe(canvas);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (const p of dots) {
      p.life += dt;
      p.x += p.v * 0.88 * dt;
      p.y -= (p.v * 0.48 + Math.sin(p.life * 2 + p.sway) * 5) * dt;
      if (p.life > p.max || p.x > W + 20 || p.y < -20) spawn(p);
      const a = Math.sin((p.life / p.max) * Math.PI) * Math.min(1, p.x / 260); // fades out near the text
      const tail = p.v * 0.16;
      g.strokeStyle = `rgba(255, 120, 35, ${a * 0.3})`;
      g.lineWidth = p.size * 3;
      g.beginPath(); g.moveTo(p.x - tail * 0.88, p.y + tail * 0.48); g.lineTo(p.x, p.y); g.stroke();
      g.fillStyle = `rgba(255, 205, 135, ${a})`;
      g.beginPath(); g.arc(p.x, p.y, p.size, 0, 6.3); g.fill();
    }
  }
  return (go) => {
    cancelAnimationFrame(raf);
    if (go) { last = performance.now(); raf = requestAnimationFrame(frame); }
  };
}
