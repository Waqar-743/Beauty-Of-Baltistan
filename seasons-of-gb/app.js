(() => {
  const $ = (id) => document.getElementById(id);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const span = (v, a, b) => clamp((v - a) / (b - a));
  const ease = (t) => t * t * (3 - 2 * t);
  const NAMES = ['spring', 'summer', 'autumn', 'winter'];

  const world = $('world');
  const slicesBox = $('slices');
  const nearBox = $('near');
  const truck = $('truck');
  const turn = $('turn');
  const title = $('title');
  const wheels = $$('.wheel');
  const words = $$('.word');
  const dots = $$('#dots button');
  const fx = $('fx');
  const ctx = fx.getContext('2d');

  const picture = (name, cls) => {
    const img = new Image();
    img.alt = '';
    img.className = cls || '';
    img.dataset.name = name;
    return img;
  };
  /* four stretches of road; every other one is mirrored so their edges meet exactly */
  const panels = NAMES.map((n, i) => {
    const el = document.createElement('div');
    el.className = i % 2 ? 'panel flip' : 'panel';
    el.append(picture(n));
    if (i < 3) el.append(picture(NAMES[i + 1], 'melt'));
    world.append(el);
    return el;
  });
  const slices = NAMES.map((n) => {
    const el = document.createElement('div');
    el.className = 'slice';
    el.append(picture(n));
    slicesBox.append(el);
    return el;
  });
  const near = ['g2', 'g3', 'g4', 'g5'].map((n) => {
    const img = new Image();
    img.alt = '';
    img.src = `assets/layers/${n}-near-1920.webp`;
    nearBox.append(img);
    return img;
  });
  words.forEach((w) => { w.setAttribute('aria-label', w.textContent); w.innerHTML = [...w.textContent].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join(''); });

  let W = 0;
  let H = 0;
  let PW = 0;
  let PH = 0;
  let TW = 0;
  let TH = 0;
  function size() {
    W = innerWidth; H = innerHeight;
    PW = Math.max(W, (H * 16) / 9);
    PH = (PW * 9) / 16;
    world.style.width = `${PW * 4}px`; world.style.height = `${H}px`;
    panels.forEach((p, i) => { p.style.width = `${PW + 1}px`; p.style.height = `${PH}px`; p.style.left = `${i * PW}px`; });
    $$('.panel img, .slice img').forEach((img) => {
      img.sizes = `${Math.round(PW)}px`;
      if (!img.src) { const b = `assets/road/${img.dataset.name}`; img.srcset = `${b}-1600.webp 1600w, ${b}-2720.webp 2720w`; img.src = `${b}-1600.webp`; }
    });
    slices.forEach((s) => { const im = s.firstChild; im.style.width = `${PW}px`; im.style.height = `${PH}px`; im.style.left = `${(W - PW) / 2}px`; im.style.top = `${H - PH}px`; });
    TW = Math.min(W * 0.72, PH * 0.66);
    TH = TW * 0.5015;
    truck.style.width = `${TW}px`;
    truck.style.top = `${H - PH * 0.022 - TH}px`;
    const d = Math.min(devicePixelRatio || 1, 1.5);
    fx.width = W * d; fx.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }

  /* ---- weather and dust ---- */
  const bits = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), d: Math.random() ** 2.2 * 2.4 + 0.5, a: Math.random() * 7, w: Math.random() * 7, v: 0.6 + Math.random() * 0.8, h: Math.random() })).sort((a, b) => a.d - b.d);
  const LEAF = ['#f2a62e', '#e0762a', '#c44426', '#f2c648'];
  let puffs = [];
  function weather(season, dt, moved) {
    ctx.clearRect(0, 0, W, H);
    if (still) return;
    const f = dt * 60;
    for (let i = 0; i < (season === 1 ? 46 : 110); i++) {
      const b = bits[bits.length - 1 - i];
      b.w += 0.03 * f * b.v; b.a += 0.02 * b.v * f;
      let vx = Math.sin(b.w * 0.7) * 0.7 - 0.3;
      let vy = 1.5;
      if (season === 0) { vx = -0.9 + Math.sin(b.w) * 0.6; vy = 0.9 + Math.cos(b.w) * 0.3; }
      if (season === 1) { vx = Math.sin(b.w) * 0.5; vy = -0.3 + Math.cos(b.w * 0.8) * 0.35; }
      if (season === 2) { vx = -1.4 + Math.sin(b.w * 1.3) * 1.3; vy = 1.3 + Math.cos(b.w); }
      b.x += (vx * b.d * f - moved * 0.35 * b.d) / W;
      b.y += (vy * b.d * b.v * f) / H;
      b.x = (((b.x + 0.06) % 1.12) + 1.12) % 1.12 - 0.06;
      b.y = (((b.y + 0.06) % 1.12) + 1.12) % 1.12 - 0.06;
      const x = b.x * W;
      const y = b.y * H;
      const s = 5.5 * b.d;
      ctx.globalAlpha = b.d > 2 ? 0.9 : 0.6 + b.d * 0.15;
      if (season === 1 || season === 3) {
        if (season === 1) ctx.globalAlpha *= 0.3 + 0.6 * Math.abs(Math.sin(b.w));
        ctx.fillStyle = season === 3 ? '#fff' : '#fff3a6';
        ctx.beginPath(); ctx.arc(x, y, b.d * (season === 3 ? 1.9 : 1.3), 0, 7); ctx.fill();
        continue;
      }
      ctx.save();
      ctx.translate(x, y); ctx.rotate(b.a); ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(b.w)));
      ctx.beginPath();
      if (season === 0) {
        ctx.fillStyle = b.h > 0.5 ? '#ffd3e0' : '#fff1f4';
        ctx.moveTo(0, s); ctx.bezierCurveTo(s * 1.2, s * 0.2, s * 0.8, -s, 0, -s * 0.7); ctx.bezierCurveTo(-s * 0.8, -s, -s * 1.2, s * 0.2, 0, s);
      } else {
        ctx.fillStyle = LEAF[(b.h * 4) | 0];
        ctx.moveTo(0, -s * 1.4); ctx.quadraticCurveTo(s * 1.25, -s * 0.1, 0, s * 1.4); ctx.quadraticCurveTo(-s * 1.25, -s * 0.1, 0, -s * 1.4);
      }
      ctx.fill();
      ctx.restore();
    }
    if (Math.abs(moved) > 2 && puffs.length < 60) puffs.push({ x: truckX + TW * (moved > 0 ? 0.08 : 0.9), y: H - PH * 0.03, r: 5 + Math.random() * 8, t: 1, dx: -moved * 0.4 });
    ctx.fillStyle = season === 3 ? '#ffffff' : '#d9c8ae';
    puffs = puffs.filter((p) => p.t > 0);
    puffs.forEach((p) => {
      p.t -= dt * 1.5; p.x += p.dx * f * 0.35 - moved * 0.5; p.y -= 0.5 * f; p.r += 0.6 * f;
      ctx.globalAlpha = Math.max(0, p.t) * 0.32;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  /* ---- the drive ---- */
  const A = 0.07; /* the four slices open onto spring */
  const B = 0.88; /* winter reached; the year folds back into one picture */
  let u = 0;
  let was = performance.now();
  const born = was;
  let lastCam = 0;
  let truckX = -9999;
  let lastX = null;
  let spin = 0;
  let speed = 0;
  let mx = -1;
  const heft = [1, 1, 1, 1];
  const max = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const camAt = (v) => (PW - W) / 2 + 3 * PW * span(v, A * 0.5, B);

  function cut(edges) {
    const s = Math.min(W, H) * 0.06;
    slices.forEach((el, i) => {
      const a = edges[i];
      const b = edges[i + 1];
      const gone = b - a < 0.002;
      el.style.visibility = gone ? 'hidden' : 'visible';
      if (gone) return;
      const l = a <= 0 ? -9 * s : a * (W + 2 * s) - s;
      const r = b >= 1 ? W + 9 * s : b * (W + 2 * s) - s;
      el.style.clipPath = `polygon(${l + s}px 0, ${r + s}px 0, ${r - s}px 100%, ${l - s}px 100%)`;
    });
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - was) / 1000);
    was = now;
    const aim = clamp(scrollY / max());
    u = still || Math.abs(aim - u) < 0.00005 ? aim : lerp(u, aim, 1 - Math.exp(-dt * 6));

    const cam = camAt(u);
    const moved = cam - lastCam;
    lastCam = cam;
    world.style.transform = `translate3d(${(-cam).toFixed(2)}px,0,0)`;

    /* slices: open at the start, gather again at the end; hover widens one */
    const open = ease(span(u, 0.008, A));
    const fold = ease(span(u, B + 0.01, 0.985));
    const start = u < 0.5;
    const total = heft.reduce((a, b) => a + b, 0);
    heft.forEach((h, i) => {
      const over = (start ? open < 0.02 : fold > 0.98) && mx >= 0 && Math.floor(mx * 3.999) === i;
      heft[i] = lerp(h, over ? 1.9 : 1, 0.07);
    });
    let run = 0;
    const even = [0, ...heft.map((h) => (run += h / total))];
    even[4] = 1;
    slicesBox.style.visibility = (start ? open < 1 : fold > 0) ? 'visible' : 'hidden';
    slicesBox.classList.toggle('flip', !start);
    if (start) {
      cut(even.map((e, i) => (i === 0 ? 0 : i === 4 ? 1 : clamp(lerp(e, 1.02 + i * 0.05, open)))));
    } else if (fold > 0) {
      cut(even.map((e, i) => (i === 0 || fold === 0 ? 0 : i === 4 ? 1 : clamp(e * ease(clamp(fold * 1.5 - (3 - i) * 0.25))))));
    }
    if (slicesBox.style.visibility === 'hidden') slices.forEach((s) => { s.style.visibility = 'hidden'; });

    /* truck */
    const enter = still ? 1 : 1 - (1 - clamp((now - born - 300) / 2200)) ** 3;
    const home = lerp(W * 0.5 - TW * 0.5, W * 0.16, 0.35);
    truckX = lerp(-TW * 1.15, home, enter) + (W * 0.5 - TW * 0.42 - home) * ease(span(u, A, B)) * 0.9;
    if (lastX === null) lastX = truckX;
    const rolled = moved + truckX - lastX;
    lastX = truckX;
    speed = lerp(speed, rolled, 0.2);
    if (speed > 0.6) turn.classList.remove('back');
    if (speed < -0.6) turn.classList.add('back');
    spin += Math.abs(rolled) / (TW * 0.0575);
    wheels.forEach((w) => { w.style.transform = `rotate(${spin.toFixed(3)}rad)`; });
    const bob = still ? 0 : Math.sin(now / 90) * Math.min(1.6, Math.abs(speed) * 0.12) + Math.sin(now / 45) * 0.35;
    truck.style.transform = `translate3d(${truckX.toFixed(2)}px,${bob.toFixed(2)}px,0)`;

    /* season names and the branches that sweep past the camera */
    const p = span(u, A * 0.5, B) * 3;
    const at = Math.round(clamp(p + 0.12, 0, 3));
    words.forEach((w, i) => {
      const l = p - i;
      const on = i === at && u > A + 0.015 && u < B + 0.02 && Math.abs(l) < 0.5;
      w.classList.toggle('on', on);
      if (on) w.style.transform = `translate3d(${(-l * W * 0.14).toFixed(1)}px,0,0)`;
    });
    near.forEach((img, i) => {
      /* each branch stays rooted to its own edge of the picture and swings in and out */
      const w = img.naturalWidth ? img.offsetWidth : (H * 16) / 9;
      const right = i === 0;
      const away = ease(clamp(Math.abs(p - i - 0.04) * 3.2 - 0.5)) + (u < 0.02 ? 1 : 0) + ease(span(u, B, B + 0.04));
      const on = away < 1;
      const x = right ? W - w + 8 + away * w * 0.55 : -8 - away * w * 0.55;
      img.style.visibility = on ? 'visible' : 'hidden';
      if (on) img.style.transform = `translate3d(${x.toFixed(1)}px,${(-8 - away * H * 0.2).toFixed(1)}px,0)`;
    });

    const bye = still ? (u > 0.03 ? 1 : 0) : ease(span(u, 0.004, 0.06));
    const hi = ease(span(u, 0.95, 0.995));
    const show = Math.max(1 - bye, hi);
    title.style.opacity = show;
    title.style.visibility = show ? 'visible' : 'hidden';
    title.style.translate = `${(hi ? 0 : -bye * W * 0.5).toFixed(1)}px ${(hi ? (1 - hi) * -60 : 0).toFixed(1)}px`;

    dots.forEach((d, i) => d.classList.toggle('now', i === at && u > A * 0.6 && u < B + 0.04));
    weather(u > B + 0.05 ? 3 : at, dt, moved);
    requestAnimationFrame(frame);
  }

  dots.forEach((d, i) => d.addEventListener('click', () => scrollTo({ top: (lerp(A * 0.5, B, i / 3) + (i ? 0 : A * 0.9)) * max(), behavior: still ? 'auto' : 'smooth' })));
  addEventListener('resize', size);
  addEventListener('pointermove', (e) => { mx = e.pointerType === 'mouse' ? e.clientX / W : -1; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mx = -1; });
  size();
  lastCam = camAt(0);
  requestAnimationFrame(frame);
})();
