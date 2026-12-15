(() => {
  'use strict';
  const FPS = 24;
  const SEG = 120;            /* frames in each video piece */
  const TOTAL = 926;          /* frames in the whole walk */
  const STEP = 12;            /* pixels of scroll for one frame */
  const N = Math.ceil(TOTAL / SEG);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tall = innerHeight > innerWidth;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const view = $('view');
  const go = $('go');
  const stops = [...document.querySelectorAll('.path button')];

  $('track').style.height = `calc(${(TOTAL - 1) * STEP}px + 100vh)`;
  const max = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);

  /* ---- the film: eight short pieces, fetched in order ---- */
  const films = Array.from({ length: N }, (_, i) => {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('playsinline', '');
    v.addEventListener('seeked', () => { if (i === seg) show(i); });
    view.append(v);
    return { v, ready: false };
  });
  let seg = 0;
  let shown = -1;
  function show(i) {
    if (i === shown) return;
    films[i].v.style.visibility = 'visible';
    if (shown >= 0) films[shown].v.style.visibility = 'hidden';
    shown = i;
  }
  const len = (i) => Math.min(SEG, TOTAL - i * SEG);
  const timeOf = (i, f) => (clamp(Math.floor(f) - i * SEG, 0, len(i) - 1) + 0.5) / FPS;

  function load(i) {
    if (i >= N) return;
    const { v } = films[i];
    const file = `assets/walk/${tall ? 'tall' : 'wide'}-${i}.mp4`;
    fetch(file).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => URL.createObjectURL(new Blob([b], { type: 'video/mp4' }))).catch(() => file).then((src) => {
      v.addEventListener('loadeddata', () => { films[i].ready = true; v.currentTime = timeOf(i, i * SEG); paintStops(); load(i + 1); }, { once: true });
      v.src = src;
      v.load();
    });
  }
  /* some phones only draw a paused video after it has been started once */
  addEventListener('touchend', () => films.forEach(({ v }) => { if (v.src) { const p = v.play(); if (p) p.then(() => v.pause()).catch(() => {}); } }), { once: true });

  const loadedTo = () => { let i = 0; while (i < N && films[i].ready) i++; return Math.max(0, Math.min(TOTAL, i * SEG) - 1); };

  function film(f) {
    const i = clamp(Math.floor(f / SEG), 0, N - 1);
    if (i !== seg) {
      seg = i;
      /* have both neighbours waiting on the frame that touches this piece */
      if (films[i + 1]?.ready) films[i + 1].v.currentTime = timeOf(i + 1, 0);
      if (films[i - 1]?.ready && i - 1 !== shown) films[i - 1].v.currentTime = timeOf(i - 1, 1e9);
    }
    const { v, ready } = films[i];
    if (!ready || v.seeking) return;
    const t = timeOf(i, f);
    if (Math.abs(v.currentTime - t) > 0.5 / FPS) v.currentTime = t;
    else show(i);
  }

  /* ---- words you walk through ---- */
  const words = [...document.querySelectorAll('.word')].map((el, i) => ({ el, from: [-30, 14, 98, 292, 478, 688][i], far: [62, 60, 80, 80, 80, 80][i] }));
  function place(f) {
    for (const w of words) {
      const t = (f - w.from) / w.far;
      const on = t > 0 && t < 1;
      w.el.style.visibility = on ? 'visible' : 'hidden';
      if (!on) continue;
      const s = 0.36 / (1.02 - t) ** 0.95;
      w.el.style.transform = `scale(${s.toFixed(4)})`;
      w.el.style.opacity = (clamp(t / 0.22, 0, 1) * clamp((1 - t) / 0.16, 0, 1)).toFixed(3);
    }
  }

  /* ---- petals, pollen, leaves and snow, hanging in the air around you ---- */
  const fx = $('fx');
  const ctx = fx.getContext('2d');
  let W = 0;
  let H = 0;
  function size() {
    W = innerWidth; H = innerHeight;
    const d = Math.min(devicePixelRatio || 1, 1.5);
    fx.width = W * d; fx.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  const bits = Array.from({ length: 90 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), w: Math.random() * 7, h: Math.random() }));
  const LEAF = ['#f2a62e', '#e0762a', '#c44426', '#f2c648'];
  const kindAt = (f) => (f < 84 ? 0 : f < 288 ? 1 : f < 470 ? 2 : f < 845 ? 3 : 4);
  function air(f, dt, moved) {
    ctx.clearRect(0, 0, W, H);
    const kind = kindAt(f);
    if (still || kind === 4) return;
    const count = kind === 1 ? 34 : kind === 3 ? 90 : 56;
    for (let i = 0; i < count; i++) {
      const b = bits[i];
      b.w += dt * (1 + b.h);
      b.z -= moved * 0.006 + dt * 0.02;
      b.x += Math.sin(b.w) * dt * 0.05;
      b.y += dt * (kind === 1 ? -0.02 : kind === 3 ? 0.16 : 0.1) * (0.6 + b.h);
      if (b.z < 0.04) b.z += 0.96;
      if (b.z > 1) b.z -= 0.96;
      if (b.y > 1) b.y -= 2;
      if (b.y < -1) b.y += 2;
      const k = 0.5 / (b.z + 0.12);
      const x = W / 2 + b.x * W * k;
      const y = H * 0.47 + b.y * H * k;
      if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
      const s = k * 5;
      ctx.globalAlpha = clamp((1 - b.z) * 1.8, 0, 0.9) * clamp(b.z * 14 - 0.5, 0, 1);
      if (kind === 1 || kind === 3) {
        if (kind === 1) ctx.globalAlpha *= 0.3 + 0.6 * Math.abs(Math.sin(b.w * 1.4));
        ctx.fillStyle = kind === 3 ? '#fff' : '#fff3a6';
        ctx.beginPath(); ctx.arc(x, y, s * (kind === 3 ? 0.55 : 0.35), 0, 7); ctx.fill();
        continue;
      }
      ctx.save();
      ctx.translate(x, y); ctx.rotate(b.w); ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(b.w * 1.3)));
      ctx.beginPath();
      if (kind === 0) {
        ctx.fillStyle = b.h > 0.5 ? '#ffd3e0' : '#fff1f4';
        ctx.moveTo(0, s); ctx.bezierCurveTo(s * 1.2, s * 0.2, s * 0.8, -s, 0, -s * 0.7); ctx.bezierCurveTo(-s * 0.8, -s, -s * 1.2, s * 0.2, 0, s);
      } else {
        ctx.fillStyle = LEAF[(b.h * 4) | 0];
        ctx.moveTo(0, -s * 1.5); ctx.quadraticCurveTo(s * 1.3, 0, 0, s * 1.5); ctx.quadraticCurveTo(-s * 1.3, 0, 0, -s * 1.5);
      }
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /* ---- places ---- */
  const marks = stops.map((b) => +b.dataset.f);
  const gates = [0, 76, 284, 466, 636, 846, TOTAL - 1];
  function paintStops() { const l = loadedTo(); stops.forEach((b, i) => b.classList.toggle('no', marks[i] > l)); }
  function glide(f) {
    walking = false; label();
    scrollTo({ top: f * STEP, behavior: still ? 'auto' : 'smooth' });
  }
  stops.forEach((b, i) => b.addEventListener('click', () => glide(marks[i])));

  /* ---- the walk ---- */
  let walking = false;
  let spot = 0;
  let f = scrollY / max() * (TOTAL - 1);
  function label() { go.textContent = walking ? 'Stop' : f > TOTAL - 30 ? 'Walk again' : f > 8 ? 'Keep walking' : 'Start walking'; }
  go.addEventListener('click', () => {
    if (!walking && f > TOTAL - 30) { scrollTo(0, 0); f = 0; spot = 0; walking = true; label(); return; }
    walking = !walking; spot = scrollY; label();
  });
  const halt = () => { if (walking) { walking = false; label(); } };
  ['wheel', 'touchstart', 'keydown'].forEach((e) => addEventListener(e, (ev) => { if (!go.contains(ev.target)) halt(); }, { passive: true }));

  let mx = 0; let my = 0; let lx = 0; let ly = 0;
  if (matchMedia('(pointer: fine)').matches && !still) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  let was = performance.now();
  let lastLabel = '';
  function frame(now) {
    const dt = Math.min(0.1, (now - was) / 1000);
    was = now;
    const edge = loadedTo();
    if (walking && f < edge - 1 || walking && edge >= TOTAL - 1) {
      spot = Math.min(max(), spot + dt * STEP * 20);
      scrollTo(0, spot);
      if (spot >= max()) { walking = false; }
    }
    const aim = Math.min(edge, clamp(scrollY / max(), 0, 1) * (TOTAL - 1));
    const before = f;
    f = still || Math.abs(aim - f) < 0.02 ? aim : f + (aim - f) * (1 - Math.exp(-dt * 7));
    film(f);
    view.style.setProperty("--poster", clamp(1 - f / 14, 0, 1));
    place(f);
    air(f, dt, f - before);

    lx += (mx - lx) * 0.06; ly += (my - ly) * 0.06;
    const bob = still ? 0 : Math.sin(f * 0.42);
    const sway = still ? 0 : Math.sin(f * 0.21);
    view.style.transform = `translate3d(${(-lx * 1 + sway * 0.22).toFixed(3)}%, ${(-ly * 0.8 + bob * 0.28).toFixed(3)}%, 0) scale(1.035)`;

    stops.forEach((b, i) => b.style.setProperty('--w', clamp((f - gates[i]) / (gates[i + 1] - gates[i]), 0, 1).toFixed(3)));
    const key = `${walking}${f > 8}${f > TOTAL - 30}`;
    if (key !== lastLabel) { lastLabel = key; label(); }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', size);
  size();
  paintStops();
  load(0);
  requestAnimationFrame(frame);
})();
