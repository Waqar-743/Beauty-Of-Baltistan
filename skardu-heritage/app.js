(() => {
  const $$ = (s) => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);

  const END = 4.6; /* four doorways, then a drift toward the boat */
  const rooms = $$('.room').map((el, i, all) => {
    el.style.zIndex = all.length - i;
    const h = (el.dataset.hole || '').split(' ').map(Number);
    return { el, img: el.firstElementChild, cx: h[0], cy: h[1], hw: h[2], hh: h[3], grow: h[4] };
  });
  const LAST = rooms.length - 1;
  const name = document.getElementById('name');
  const glow = document.getElementById('glow');
  const steps = $$('#steps button');
  const cv = document.getElementById('fx');
  const ctx = cv.getContext('2d');

  let W = 0;
  let H = 0;
  let iw = 0;
  let ih = 0;
  function size() {
    W = innerWidth; H = innerHeight;
    iw = Math.max(W, (H * 16) / 9) * 1.06;
    ih = (iw * 9) / 16;
    const d = Math.min(devicePixelRatio || 1, 1.5);
    cv.width = W * d; cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    rooms.forEach((r) => {
      r.el.style.width = `${iw}px`; r.el.style.height = `${ih}px`;
      r.img.sizes = `${Math.round(iw * 1.4)}px`;
      /* how far to zoom before the doorway has swallowed the whole screen */
      if (r.hw) r.full = Math.max(W / (r.hw * iw), H / (r.hh * ih)) * r.grow * 1.06;
    });
  }
  function load(r) {
    if (!r || r.loaded) return;
    r.loaded = true;
    const b = `assets/journey/${r.img.dataset.img}`;
    r.img.srcset = `${b}-1600.webp 1600w, ${b}-2720.webp 2720w`;
    r.img.src = `${b}-1600.webp`;
  }

  /* sparks from the lamps, then snow in the cave, flying past as you walk */
  const bits = Array.from({ length: 90 }, () => ({ a: Math.random() * 6.283, r: 0.08 + Math.random() * 0.9, z: Math.random(), k: Math.random() }));
  function sparks(u, push, dt, now) {
    ctx.clearRect(0, 0, W, H);
    if (still) return;
    const snow = clamp(1 - Math.abs(u - 3.1) * 1.6);
    const R = Math.max(W, H) * 0.5;
    for (const b of bits) {
      b.z -= dt * (0.025 + b.k * 0.03) + push * 0.5;
      if (b.z < 0.06) b.z += 0.94; else if (b.z > 1) b.z -= 0.94;
      const x = W / 2 + (Math.cos(b.a) * b.r * R) / b.z * 0.45 + Math.sin(now / 1400 + b.k * 20) * 14;
      const y = H / 2 + (Math.sin(b.a) * b.r * R) / b.z * 0.45 - Math.sin(now / 1900 + b.k * 9) * 12;
      const s = Math.min(5, (0.5 + b.k) * 0.8 / b.z);
      ctx.globalAlpha = Math.min(1, (1 - b.z) * 1.4) * (0.45 + 0.45 * Math.sin(now / 300 + b.k * 40));
      if (ctx.globalAlpha <= 0) continue;
      ctx.fillStyle = b.k < snow ? '#f2fbff' : b.k > 0.5 ? '#ffce7a' : '#ff9f43';
      ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const max = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  let u = 0;
  let was = performance.now();
  let mx = 0;
  let my = 0;
  let px = 0;
  let py = 0;
  let gx = 0.5;
  let gy = 0.5;

  const put = (r, x, y, s) => { r.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(5)})`; };

  function frame(now) {
    const dt = Math.min(0.1, (now - was) / 1000);
    was = now;
    const aim = clamp(scrollY / max()) * END;
    const before = u;
    u = still || Math.abs(aim - u) < 0.0003 ? aim : lerp(u, aim, 1 - Math.exp(-dt * 6));
    const push = clamp(u - before, -0.05, 0.05);
    px = lerp(px, mx, 0.06); py = lerp(py, my, 0.06);

    const i = Math.min(LAST, Math.floor(u));
    rooms.forEach((r, n) => r.el.classList.toggle('on', still ? n === Math.round(Math.min(u, LAST)) : n >= i && n <= i + 3));
    load(rooms[i]); load(rooms[i + 1]); load(rooms[i + 2]); if (u > 0.02 || now > 2500) load(rooms[i + 3]);

    const here = rooms[i];
    const x0 = (W - iw) / 2 - px * 12;
    const y0 = (H - ih) / 2 - py * 8;
    if (still) rooms.forEach((r) => put(r, x0, y0, 1));
    else if (i === LAST) {
      const t = ease(clamp((u - LAST) / (END - LAST)));
      const s = 1 + t * 0.55;
      put(here, x0 - 0.5 * iw * (s - 1), y0 - 0.67 * ih * (s - 1), s);
    } else {
      const f = clamp((u - i - 0.04) / 0.96);
      const t = lerp(f, ease(f), 0.6);
      const S = Math.exp(t * Math.log(here.full));
      const e = ease(clamp(t * 1.25));
      const ax = lerp(x0 + here.cx * iw, W / 2 - px * 12, e);
      const ay = lerp(y0 + here.cy * ih, H / 2 - py * 8, e);
      /* the doorway's edges swing more than what lies beyond it */
      const far = Math.min(S - 1, 2.5);
      put(here, ax - here.cx * iw * S - px * 14 * far, ay - here.cy * ih * S - py * 9 * far, S);
      /* and through every doorway, the next room, and the one after that */
      let near = here;
      let z = S;
      let cx = ax;
      let cy = ay;
      for (let n = i + 1; n <= Math.min(LAST, i + 3); n++) {
        const k = Math.max(near.hw, near.hh) * 1.5 * z;
        z = (k ** -6 + 1) ** (-1 / 6);
        const left = cx - (iw * z) / 2;
        const top = cy - (ih * z) / 2;
        near = rooms[n];
        put(near, left, top, z);
        cx = left + near.cx * iw * z;
        cy = top + near.cy * ih * z;
      }
    }

    const a = clamp(1 - u * 2.6);
    name.style.opacity = a;
    name.style.transform = still ? '' : `translate3d(${(-px * 10).toFixed(1)}px,${(-u * 120).toFixed(1)}px,0) scale(${(1 + u * 2.4).toFixed(3)})`;
    name.style.visibility = a ? 'visible' : 'hidden';

    gx = lerp(gx, mx / 2 + 0.5, 0.08); gy = lerp(gy, my / 2 + 0.5, 0.08);
    glow.style.transform = `translate3d(${(gx * W).toFixed(1)}px,${(gy * H).toFixed(1)}px,0)`;
    glow.style.opacity = (0.75 + 0.1 * Math.sin(now / 230) * Math.sin(now / 610)) * (u > 2.4 ? lerp(1, 0.35, clamp((u - 2.4) * 2)) : 1);
    steps.forEach((b, n) => b.classList.toggle('now', n === Math.min(LAST, Math.round(u))));
    sparks(u, push, dt, now);
    requestAnimationFrame(frame);
  }

  steps.forEach((b, n) => b.addEventListener('click', () => scrollTo({ top: (n / END) * max(), behavior: still ? 'auto' : 'smooth' })));
  addEventListener('resize', size);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = (e.clientX / W - 0.5) * 2; my = (e.clientY / H - 0.5) * 2; } }, { passive: true });
  size();
  requestAnimationFrame(frame);
})();
