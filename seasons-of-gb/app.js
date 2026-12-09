(() => {
  const params = new URLSearchParams(window.location.search);
  const isScreenshot = params.get('screenshot') === '1';
  const paramP = params.has('p') ? clamp(parseFloat(params.get('p')), 0, 1) : null;
  const reducedMotionParam = params.get('reducedMotion') === '1';
  const prefersReducedMotion =
    reducedMotionParam ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const isCoarsePointer =
    window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  const root = document.documentElement;
  const loader = document.getElementById('stage-loader');
  const header = document.getElementById('cornerHeader');
  const brandTopLink = document.getElementById('brandTopLink');
  const progressRail = document.getElementById('progressRail');
  const progressFill = document.getElementById('progressFill');
  const canvas = document.getElementById('seasonCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  const scenes = {
    1: document.getElementById('scene-1'),
    2: document.getElementById('scene-2'),
    3: document.getElementById('scene-3'),
    4: document.getElementById('scene-4'),
    5: document.getElementById('scene-5'),
    6: document.getElementById('scene-6'),
  };

  const els = {
    g1Scene: document.getElementById('g1-scene'),
    g1Mid: document.getElementById('g1-mid'),
    g1Near: document.getElementById('g1-near'),
    coverTitleWrap: document.getElementById('coverTitleWrap'),
    beat1: document.getElementById('beat-1'),

    g2Scene: document.getElementById('g2-scene'),
    g2Mid: document.getElementById('g2-mid'),
    g2Near: document.getElementById('g2-near'),
    beat2: document.getElementById('beat-2'),

    g3Scene: document.getElementById('g3-scene'),
    g3Mid: document.getElementById('g3-mid'),
    g3Near: document.getElementById('g3-near'),
    beat3: document.getElementById('beat-3'),

    g4Scene: document.getElementById('g4-scene'),
    g4Mid: document.getElementById('g4-mid'),
    g4Near: document.getElementById('g4-near'),
    beat4: document.getElementById('beat-4'),

    g5Scene: document.getElementById('g5-scene'),
    g5Mid: document.getElementById('g5-mid'),
    g5Near: document.getElementById('g5-near'),
    beat5: document.getElementById('beat-5'),

    g6Scene: document.getElementById('g6-scene'),
    g6Mid: document.getElementById('g6-mid'),
    g6NearLeft: document.getElementById('g6-near-left'),
    g6NearRight: document.getElementById('g6-near-right'),
    beat6: document.getElementById('beat-6'),
  };

  function clamp(v, min, max) {
    if (Number.isNaN(v)) return min;
    return Math.min(max, Math.max(min, v));
  }

  function invLerp(a, b, v) {
    if (a === b) return 0;
    return clamp((v - a) / (b - a), 0, 1);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  }

  function beatAlpha(p, fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd) {
    if (p < fadeInStart || p > fadeOutEnd) return 0;
    if (p < fadeInEnd) return smoothstep(invLerp(fadeInStart, fadeInEnd, p));
    if (p > fadeOutStart) return 1 - smoothstep(invLerp(fadeOutStart, fadeOutEnd, p));
    return 1;
  }

  function setBeat(el, alpha, shiftY = 0, scale = 1) {
    const visible = alpha > 0.02;
    el.classList.toggle('is-live', visible);
    el.style.opacity = visible ? alpha.toFixed(3) : '0';
    const isCentered =
      (el.classList.contains('beat--center-top') || el.classList.contains('beat--finale')) &&
      window.innerWidth > 760;
    if (!prefersReducedMotion) {
      const base = isCentered ? 'translateX(-50%) ' : '';
      el.style.transform = `${base}translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    } else {
      el.style.transform = isCentered ? 'translateX(-50%)' : 'none';
    }
  }

  function setSceneActive(sceneEl, active, zIndex = 1, clipPath = 'none') {
    sceneEl.classList.toggle('is-active', active);
    sceneEl.style.zIndex = String(zIndex);
    sceneEl.style.clipPath = clipPath;
    if (!active) {
      const imgs = sceneEl.querySelectorAll('img');
      for (const img of imgs) {
        img.style.willChange = 'auto';
        img.style.filter = 'none';
      }
    }
  }

  function setLayerTransform(el, txPct, tyPct, scale = 1, blurPx = 0) {
    el.style.transform = `translate3d(${txPct.toFixed(3)}%, ${tyPct.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`;
    if (blurPx > 0.15 && !prefersReducedMotion) {
      el.style.filter = `blur(${blurPx.toFixed(2)}px)`;
    } else {
      el.style.filter = 'none';
    }
  }

  // ---- SEASON-REACTIVE ACCENT PALETTE ----
  const SEASON_ACCENTS = {
    cover: ['#e38544', '#f09e62'],
    spring: ['#e8a49c', '#f4bcb6'],
    summer: ['#d4bc6a', '#e6d285'],
    autumn: ['#e5823b', '#f49d5a'],
    winter: ['#95c4e2', '#b4d8ef'],
  };

  let lastSeasonKey = '';
  function getSeasonKey(p) {
    if (p < 0.16) return 'cover';
    if (p < 0.37) return 'spring';
    if (p < 0.57) return 'summer';
    if (p < 0.77) return 'autumn';
    if (p < 0.92) return 'winter';
    return 'cover';
  }

  function applySeasonTheme(key) {
    if (key === lastSeasonKey) return;
    lastSeasonKey = key;
    const [base, bright] = SEASON_ACCENTS[key] || SEASON_ACCENTS.cover;
    root.style.setProperty('--accent', base);
    root.style.setProperty('--accent-bright', bright);
  }

  // ---- SEASONAL PARTICLE ENGINE (PETALS, POLLEN, FLOWING AUTUMN LEAVES, SNOWFLAKES) ----
  const PARTICLE_COUNT = 54;
  const particles = [];
  let cw = 0;
  let ch = 0;
  let scrollVel = 0;

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = window.innerWidth;
    ch = window.innerHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initParticles() {
    particles.length = 0;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * (cw || 1440),
        y: Math.random() * (ch || 900),
        depth: 0.4 + Math.random() * 1.1, // parallax depth multiplier
        size: 3.5 + Math.random() * 6.5,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.045,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.012 + Math.random() * 0.022,
        vx: -0.4 - Math.random() * 0.8,
        vy: 0.5 + Math.random() * 1.1,
        huePick: Math.random(),
      });
    }
  }

  function drawPetal(p, alpha) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    const flutter = 0.55 + 0.45 * Math.sin(p.swayPhase * 1.8);
    ctx.scale(1, flutter);
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.5, p.size * 0.75, p.size * 0.6, 0, p.size);
    ctx.bezierCurveTo(-p.size * 0.75, p.size * 0.6, -p.size * 0.85, -p.size * 0.5, 0, -p.size);
    ctx.fillStyle = p.huePick > 0.45
      ? `rgba(247, 212, 222, ${(alpha * 0.85).toFixed(3)})`
      : `rgba(252, 240, 242, ${(alpha * 0.82).toFixed(3)})`;
    ctx.fill();
    ctx.restore();
  }

  function drawAutumnLeaf(p, alpha) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    const tumble = 0.45 + 0.55 * Math.cos(p.swayPhase * 1.6);
    ctx.scale(1, tumble);
    const s = p.size * 1.35;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.85, -s * 0.15, 0, s);
    ctx.quadraticCurveTo(-s * 0.85, -s * 0.15, 0, -s);
    const colors = [
      [236, 166, 46],  // golden poplar
      [224, 118, 42],  // burnt apricot
      [196, 68, 38],   // crimson orchard leaf
      [242, 198, 72],  // pale sunlit gold
    ];
    const c = colors[Math.floor(p.huePick * colors.length) % colors.length];
    ctx.fillStyle = `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${(alpha * 0.92).toFixed(3)})`;
    ctx.fill();
    // Subtle leaf midrib
    ctx.strokeStyle = `rgba(92, 34, 14, ${(alpha * 0.45).toFixed(3)})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.lineTo(0, s * 0.9);
    ctx.stroke();
    ctx.restore();
  }

  function drawSnowflake(p, alpha) {
    const r = p.size * 0.42 * p.depth;
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    grad.addColorStop(0, `rgba(242, 248, 255, ${(alpha * 0.9).toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(220, 236, 250, ${(alpha * 0.48).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(220, 236, 250, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPollenMote(p, alpha) {
    const r = p.size * 0.36 * p.depth;
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    grad.addColorStop(0, `rgba(248, 236, 178, ${(alpha * 0.72).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(248, 236, 178, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function renderParticles(seasonKey) {
    if (!ctx || isScreenshot || prefersReducedMotion) return;
    ctx.clearRect(0, 0, cw, ch);

    const windBoost = clamp(scrollVel * 900, -10, 10);
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      pt.swayPhase += pt.swaySpeed;
      pt.angle += pt.spin + windBoost * 0.008;

      if (seasonKey === 'spring') {
        pt.x += (pt.vx * 1.15 - Math.sin(pt.swayPhase) * 0.65 - windBoost * 0.6) * pt.depth;
        pt.y += (pt.vy * 0.85 + Math.cos(pt.swayPhase) * 0.25) * pt.depth;
      } else if (seasonKey === 'summer') {
        pt.x += (Math.sin(pt.swayPhase) * 0.55 - windBoost * 0.35) * pt.depth;
        pt.y += (-0.22 + Math.cos(pt.swayPhase * 0.8) * 0.35) * pt.depth;
      } else if (seasonKey === 'autumn') {
        pt.x += (pt.vx * 1.65 + Math.sin(pt.swayPhase * 1.4) * 1.25 - windBoost * 1.2) * pt.depth;
        pt.y += (pt.vy * 1.15 + Math.abs(Math.cos(pt.swayPhase)) * 0.45) * pt.depth;
      } else if (seasonKey === 'winter') {
        pt.x += (Math.sin(pt.swayPhase) * 0.55 - 0.25 - windBoost * 0.45) * pt.depth;
        pt.y += (pt.vy * 1.25) * pt.depth;
      } else {
        pt.x += (Math.sin(pt.swayPhase) * 0.35) * pt.depth;
        pt.y += (pt.vy * 0.35) * pt.depth;
      }

      // Seamless wrap
      const pad = 28;
      if (pt.x < -pad) pt.x = cw + pad;
      if (pt.x > cw + pad) pt.x = -pad;
      if (pt.y < -pad) pt.y = ch + pad;
      if (pt.y > ch + pad) pt.y = -pad;

      const alpha = clamp(0.32 + pt.depth * 0.45, 0.25, 0.95);
      if (seasonKey === 'spring') drawPetal(pt, alpha);
      else if (seasonKey === 'summer') drawPollenMote(pt, alpha * 0.78);
      else if (seasonKey === 'autumn') drawAutumnLeaf(pt, alpha);
      else if (seasonKey === 'winter') drawSnowflake(pt, alpha);
      else drawPollenMote(pt, alpha * 0.4);
    }
  }

  let targetP = paramP !== null ? paramP : 0;
  let currentP = targetP;
  let prevP = currentP;
  let ptrX = 0;
  let ptrY = 0;
  let targetPtrX = 0;
  let targetPtrY = 0;

  function render(p) {
    const motion = prefersReducedMotion ? 0 : 1;
    const px = isCoarsePointer || prefersReducedMotion ? 0 : ptrX;
    const py = isCoarsePointer || prefersReducedMotion ? 0 : ptrY;

    const seasonKey = getSeasonKey(p);
    applySeasonTheme(seasonKey);

    const showChrome = p > 0.025;
    header.classList.toggle('is-visible', showChrome);
    if (showChrome) header.removeAttribute('inert');
    else header.setAttribute('inert', '');

    progressRail.classList.toggle('is-visible', showChrome);
    progressFill.style.transform = `scaleY(${clamp(p, 0, 1).toFixed(4)})`;

    const t1 = smoothstep(invLerp(0.14, 0.20, p));
    const t2 = smoothstep(invLerp(0.34, 0.40, p));
    const t3 = smoothstep(invLerp(0.54, 0.60, p));
    const t4 = smoothstep(invLerp(0.74, 0.80, p));

    // ---- SCENE 1: OPENING COVER - KARAKORAM HIGHWAY ----
    const s1Active = p < 0.20;
    setSceneActive(scenes[1], s1Active, 10, 'none');
    if (s1Active) {
      const local = invLerp(0.0, 0.14, p);
      setLayerTransform(
        els.g1Scene,
        lerp(0, -2.5, local) * motion - px * 0.85,
        lerp(0, -2.0, local) * motion - py * 0.55,
        lerp(1.01, 1.13, local) + t1 * 0.22 * motion,
        0
      );

      const titleFade = 1 - smoothstep(invLerp(0.012, 0.050, p));
      els.coverTitleWrap.style.opacity = titleFade.toFixed(3);
      els.coverTitleWrap.style.visibility = titleFade > 0.02 ? 'visible' : 'hidden';
      els.coverTitleWrap.style.transform = `translate3d(${(px * 0.55).toFixed(2)}%, ${(lerp(0, -11, invLerp(0, 0.06, p)) * motion + py * 0.45).toFixed(2)}%, 0) scale(${(1 + invLerp(0, 0.06, p) * 0.11 * motion).toFixed(4)})`;

      setLayerTransform(
        els.g1Mid,
        lerp(0, -5.2, local) * motion + px * 1.9,
        (lerp(0, 9.5, local) + t1 * 64) * motion + py * 1.05,
        lerp(1.01, 1.19, local) + t1 * 0.34 * motion,
        t1 * 6.0
      );
      setLayerTransform(
        els.g1Near,
        (lerp(0, 9.0, local) + t1 * 76) * motion + px * 3.8,
        (lerp(0, -5.5, local) - t1 * 52) * motion + py * 1.9,
        lerp(1.01, 1.24, local) + t1 * 0.45 * motion,
        t1 * 8.5
      );

      const b1 = beatAlpha(p, 0.045, 0.062, 0.118, 0.14);
      setBeat(els.beat1, b1, (1 - b1) * 28, lerp(0.97, 1, b1));
    } else {
      setBeat(els.beat1, 0, 0, 1);
    }

    // ---- SCENE 2: SPRING - SKARDU & HUNZA BLOSSOMS ----
    const s2Active = p >= 0.14 && p < 0.40;
    const s2Clip = p < 0.20 ? `inset(${((1 - t1) * 100).toFixed(2)}% 0 0 0)` : 'none';
    setSceneActive(scenes[2], s2Active, 12, s2Clip);
    if (s2Active) {
      const local = invLerp(0.18, 0.34, p);
      setLayerTransform(
        els.g2Scene,
        lerp(1.8, -2.6, local) * motion - px * 0.85,
        lerp(1.0, -1.6, local) * motion - py * 0.55,
        lerp(1.02, 1.14, local) + t2 * 0.18 * motion,
        0
      );
      setLayerTransform(
        els.g2Mid,
        (lerp(4.5, -3.0, local) + t2 * 40) * motion + px * 2.0,
        (lerp(5.0, 0.0, local) + t2 * 52) * motion + py * 1.0,
        lerp(1.02, 1.18, local) + t2 * 0.28 * motion,
        t2 * 5.0
      );
      setLayerTransform(
        els.g2Near,
        (lerp(3.5, 9.5, local) + t2 * 72) * motion + px * 3.8,
        (lerp(-1.5, -6.0, local) - t2 * 48) * motion + py * 1.8,
        lerp(1.02, 1.22, local) + t2 * 0.38 * motion,
        t2 * 7.5
      );

      const b2 = beatAlpha(p, 0.195, 0.215, 0.318, 0.34);
      setBeat(els.beat2, b2, (1 - b2) * 28, lerp(0.97, 1, b2));
    } else {
      setBeat(els.beat2, 0, 0, 1);
    }

    // ---- SCENE 3: SUMMER - SKARDU-SHIGAR GREEN POPLARS & DEOSAI ----
    const s3Active = p >= 0.34 && p < 0.60;
    const s3Clip = p < 0.40 ? `inset(0 0 0 ${((1 - t2) * 100).toFixed(2)}%)` : 'none';
    setSceneActive(scenes[3], s3Active, 14, s3Clip);
    if (s3Active) {
      const local = invLerp(0.38, 0.54, p);
      setLayerTransform(
        els.g3Scene,
        lerp(2.2, -2.6, local) * motion - px * 0.85,
        lerp(1.0, -1.4, local) * motion - py * 0.5,
        lerp(1.02, 1.14, local) + t3 * 0.20 * motion,
        0
      );
      setLayerTransform(
        els.g3Mid,
        (lerp(4.5, -3.5, local) + t3 * 42) * motion + px * 2.0,
        (lerp(5.5, 0.0, local) + t3 * 54) * motion + py * 1.1,
        lerp(1.02, 1.19, local) + t3 * 0.32 * motion,
        t3 * 5.5
      );
      setLayerTransform(
        els.g3Near,
        (lerp(-3.0, -8.5, local) - t3 * 68) * motion + px * 3.8,
        (lerp(-1.5, -5.5, local) - t3 * 48) * motion + py * 1.8,
        lerp(1.02, 1.22, local) + t3 * 0.42 * motion,
        t3 * 8.0
      );

      const b3 = beatAlpha(p, 0.398, 0.42, 0.518, 0.54);
      setBeat(els.beat3, b3, (1 - b3) * 28, lerp(0.97, 1, b3));
    } else {
      setBeat(els.beat3, 0, 0, 1);
    }

    // ---- SCENE 4: AUTUMN - KHAPLU & SHYOK RIVER ROAD ----
    const s4Active = p >= 0.54 && p < 0.80;
    const s4Clip = p < 0.60 ? `inset(0 ${((1 - t3) * 100).toFixed(2)}% 0 0)` : 'none';
    setSceneActive(scenes[4], s4Active, 16, s4Clip);
    if (s4Active) {
      const local = invLerp(0.58, 0.74, p);
      setLayerTransform(
        els.g4Scene,
        lerp(-2.4, 2.6, local) * motion - px * 0.9,
        lerp(1.0, -1.5, local) * motion - py * 0.5,
        lerp(1.02, 1.15, local),
        0
      );
      setLayerTransform(
        els.g4Mid,
        lerp(-4.5, 4.0, local) * motion + px * 2.0,
        (lerp(4.8, -0.5, local) + t4 * 58) * motion + py * 1.1,
        lerp(1.02, 1.18, local),
        0
      );
      // Blazing autumn branch lifts smoothly off top edge during T4
      setLayerTransform(
        els.g4Near,
        (lerp(-2.5, -7.5, local) - t4 * 26) * motion + px * 3.8,
        (lerp(-1.5, -6.5, local) - t4 * 82) * motion + py * 1.9,
        lerp(1.02, 1.20, local),
        t4 * 6.5
      );

      const b4 = beatAlpha(p, 0.598, 0.62, 0.718, 0.74);
      setBeat(els.beat4, b4, (1 - b4) * 28, lerp(0.97, 1, b4));
    } else {
      setBeat(els.beat4, 0, 0, 1);
    }

    // ---- SCENE 5: WINTER - SKARDU & UPPER KACHURA IN SNOW ----
    const s5Active = p >= 0.74 && p < 0.91;
    const s5Clip = p < 0.80 ? `inset(${((1 - t4) * 100).toFixed(2)}% 0 0 0)` : 'none';
    setSceneActive(scenes[5], s5Active, 18, s5Clip);
    if (s5Active) {
      const local = invLerp(0.78, 0.88, p);
      setLayerTransform(
        els.g5Scene,
        lerp(2.2, -2.2, local) * motion - px * 0.85,
        lerp(1.2, -1.2, local) * motion - py * 0.5,
        lerp(1.02, 1.14, local),
        0
      );
      setLayerTransform(
        els.g5Mid,
        lerp(4.5, -3.5, local) * motion + px * 2.0,
        lerp(5.0, -0.5, local) * motion + py * 1.1,
        lerp(1.02, 1.18, local),
        0
      );
      setLayerTransform(
        els.g5Near,
        lerp(-10.0, -15.5, local) * motion + px * 3.6,
        lerp(-4.0, -8.5, local) * motion + py * 1.6,
        lerp(1.02, 1.18, local),
        0
      );

      const b5 = beatAlpha(p, 0.798, 0.818, 0.868, 0.888);
      setBeat(els.beat5, b5, (1 - b5) * 28, lerp(0.97, 1, b5));
    } else {
      setBeat(els.beat5, 0, 0, 1);
    }

    // ---- SCENE 6: CLOSING FINALE (PARTING STONE PIERS) ----
    const s6Active = p >= 0.88;
    const s6Visible = p >= 0.91;
    setSceneActive(scenes[6], s6Active, 20, 'none');
    if (s6Active) {
      const local = invLerp(0.91, 1.0, p);
      els.g6Scene.style.visibility = s6Visible ? 'visible' : 'hidden';
      els.g6Mid.style.visibility = s6Visible ? 'visible' : 'hidden';

      if (s6Visible) {
        setLayerTransform(
          els.g6Scene,
          -px * 0.8,
          lerp(2.2, -1.4, local) * motion - py * 0.5,
          lerp(1.12, 1.01, local),
          0
        );
        setLayerTransform(
          els.g6Mid,
          px * 1.9,
          lerp(7.5, 0.0, local) * motion + py * 1.0,
          lerp(1.14, 1.02, local),
          0
        );
      }

      let pierOffset;
      if (p < 0.91) {
        const closeT = smoothstep(invLerp(0.88, 0.91, p));
        pierOffset = lerp(-18, 36, closeT);
      } else {
        const openT = smoothstep(invLerp(0.91, 0.955, p));
        pierOffset = lerp(36, -4.0, openT);
      }
      setLayerTransform(els.g6NearLeft, pierOffset + px * 2.8, py * 1.2, 1.10, 0);
      setLayerTransform(els.g6NearRight, -pierOffset + px * 2.8, py * 1.2, 1.10, 0);

      const b6 = beatAlpha(p, 0.935, 0.955, 1.02, 1.05);
      setBeat(els.beat6, b6, (1 - b6) * 24, lerp(0.97, 1, b6));
    } else {
      setBeat(els.beat6, 0, 0, 1);
    }

    renderParticles(seasonKey);
  }

  function getScrollProgress() {
    if (paramP !== null) return paramP;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp(window.scrollY / maxScroll, 0, 1);
  }

  function tick() {
    if (!isScreenshot && paramP === null) {
      targetP = getScrollProgress();
      currentP = prefersReducedMotion ? targetP : currentP + (targetP - currentP) * 0.095;
      if (Math.abs(targetP - currentP) < 0.00008) currentP = targetP;
      scrollVel = currentP - prevP;
      prevP = currentP;
    } else {
      currentP = targetP;
      scrollVel = 0;
    }

    if (!isCoarsePointer && !prefersReducedMotion) {
      ptrX += (targetPtrX - ptrX) * 0.085;
      ptrY += (targetPtrY - ptrY) * 0.085;
    }

    render(currentP);
    if (!isScreenshot) {
      requestAnimationFrame(tick);
    }
  }

  if (!isCoarsePointer && !prefersReducedMotion && !isScreenshot) {
    window.addEventListener('pointermove', (e) => {
      targetPtrX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetPtrY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  window.addEventListener('resize', resizeCanvas, { passive: true });

  brandTopLink.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });

  function openDialogById(id) {
    const dlg = document.getElementById(id);
    if (!dlg || typeof dlg.showModal !== 'function') return;
    document.querySelectorAll('dialog[open]').forEach((openDlg) => {
      if (openDlg !== dlg) openDlg.close();
    });
    dlg.showModal();
  }

  document.querySelectorAll('[data-open-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => openDialogById(btn.getAttribute('data-open-dialog')));
  });

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = btn.closest('dialog');
      if (dlg) dlg.close();
    });
  });

  document.querySelectorAll('dialog.modal').forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      const rect = dlg.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (!inside) dlg.close();
    });
  });

  function waitForImage(img, timeoutMs = 4500) {
    return new Promise((resolve) => {
      if (img.complete && img.naturalWidth > 0) return resolve();
      const done = () => {
        img.removeEventListener('load', done);
        img.removeEventListener('error', done);
        resolve();
      };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, timeoutMs);
    });
  }

  async function boot() {
    resizeCanvas();
    initParticles();

    const beat0Imgs = [els.g1Scene, els.g1Mid, els.g1Near];
    const allLayerImgs = Array.from(document.querySelectorAll('.stage img'));

    if (isScreenshot) {
      header.style.transition = 'none';
      progressRail.style.transition = 'none';
      render(currentP);
      const activeImgs = allLayerImgs.filter((img) => {
        const sc = img.closest('.scene');
        return !sc || sc.classList.contains('is-active');
      });
      await Promise.all([
        ...activeImgs.map((img) => waitForImage(img, 8000)),
        document.fonts ? document.fonts.ready : Promise.resolve(),
      ]);
      loader.style.display = 'none';
      render(currentP);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = 'screenshot-ready';
        });
      });
      return;
    }

    await Promise.all(beat0Imgs.map((img) => waitForImage(img, 4500)));
    render(currentP);
    loader.classList.add('is-ready');
    requestAnimationFrame(tick);

    setTimeout(() => {
      allLayerImgs.forEach((img) => {
        if (!beat0Imgs.includes(img) && typeof img.decode === 'function') {
          img.decode().catch(() => {});
        }
      });
    }, 300);
  }

  boot();
})();
