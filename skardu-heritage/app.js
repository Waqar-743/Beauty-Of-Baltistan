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

  const loader = document.getElementById('stage-loader');
  const header = document.getElementById('cornerHeader');
  const brandTopLink = document.getElementById('brandTopLink');
  const progressRail = document.getElementById('progressRail');
  const progressFill = document.getElementById('progressFill');

  const scenes = {
    1: document.getElementById('scene-1'),
    2: document.getElementById('scene-2'),
    3: document.getElementById('scene-3'),
    4: document.getElementById('scene-4'),
    5: document.getElementById('scene-5'),
    6: document.getElementById('scene-6'),
    7: document.getElementById('scene-7'),
    8: document.getElementById('scene-8'),
    9: document.getElementById('scene-9'),
  };

  const els = {
    s1Scene: document.getElementById('s1-scene'),
    s1Mid: document.getElementById('s1-mid'),
    s1Near: document.getElementById('s1-near'),
    coverTitleWrap: document.getElementById('coverTitleWrap'),
    beat1: document.getElementById('beat-1'),

    h2Scene: document.getElementById('h2-scene'),
    h2Mid: document.getElementById('h2-mid'),
    h2Near: document.getElementById('h2-near'),
    beat2: document.getElementById('beat-2'),

    h3Scene: document.getElementById('h3-scene'),
    h3Mid: document.getElementById('h3-mid'),
    h3Near: document.getElementById('h3-near'),
    beat3: document.getElementById('beat-3'),

    h4Scene: document.getElementById('h4-scene'),
    h4Mid: document.getElementById('h4-mid'),
    h4Near: document.getElementById('h4-near'),
    beat4: document.getElementById('beat-4'),

    h5Scene: document.getElementById('h5-scene'),
    h5Mid: document.getElementById('h5-mid'),
    h5Near: document.getElementById('h5-near'),
    beat5: document.getElementById('beat-5'),

    s6Scene: document.getElementById('s6-scene'),
    s6Mid: document.getElementById('s6-mid'),
    s6NearLeft: document.getElementById('s6-near-left'),
    s6NearRight: document.getElementById('s6-near-right'),
    beat6: document.getElementById('beat-6'),

    dunesScene: document.getElementById('dunes-scene'),
    dunesNear: document.getElementById('dunes-near'),
    beat7: document.getElementById('beat-7'),
    deosaiScene: document.getElementById('deosai-scene'),
    deosaiNear: document.getElementById('deosai-near'),
    beat8: document.getElementById('beat-8'),
    lakeScene: document.getElementById('lake-scene'),
    lakeNear: document.getElementById('lake-near'),
    beat9: document.getElementById('beat-9'),

    wipePillarWrap: document.getElementById('wipePillarWrap'),
    wipePillar: document.getElementById('wipe-pillar'),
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

  let targetP = paramP !== null ? paramP : 0;
  let currentP = targetP;
  let ptrX = 0;
  let ptrY = 0;
  let targetPtrX = 0;
  let targetPtrY = 0;

  // Three extra scenes sit between polo and independence. The other scenes keep
  // their own 0-1 timeline (p); x counts 0-EXTRA while the extra scenes play.
  const EXTRA = 0.42;
  // Positions on the expanded timeline, after each scene's text has appeared.
  const stops = [0.09, 0.26, 0.47, 0.67, 0.84, 0.98, 1.12, 1.26, 1.42];
  const index = document.getElementById('scene-index');
  const grid = index.querySelector('nav');
  const chapters = [...document.querySelectorAll('.stage .scene')].map((scene, i) => {
    const button = document.createElement('button');
    const photo = document.createElement('img');
    photo.src = scene.querySelector('.layer--scene').src;
    photo.alt = '';
    const number = document.createElement('small');
    number.textContent = String(i + 1).padStart(2, '0');
    button.append(photo, number, scene.querySelector('h2').textContent);
    button.addEventListener('click', () => {
      index.close();
      // Jump directly to the selected scene without scrubbing through every transition.
      currentP = targetP = stops[i] / (1 + EXTRA);
      window.scrollTo(0, currentP * (document.documentElement.scrollHeight - innerHeight));
      render(currentP);
    });
    grid.append(button);
    return button;
  });

  function render(full) {
    const u = full * (1 + EXTRA);
    const x = clamp(u - 0.74, 0, EXTRA);
    const p = u - x;
    const motion = prefersReducedMotion ? 0 : 1;
    const px = isCoarsePointer || prefersReducedMotion ? 0 : ptrX;
    const py = isCoarsePointer || prefersReducedMotion ? 0 : ptrY;

    // Top chrome and right-edge progress thread hidden strictly at p = 0
    const showChrome = true;
    header.classList.toggle('is-visible', showChrome);
    if (showChrome) header.removeAttribute('inert');
    else header.setAttribute('inert', '');

    progressRail.classList.toggle('is-visible', p > 0.025);
    progressFill.style.transform = `scaleY(${clamp(full, 0, 1).toFixed(4)})`;

    // One-way transition ramps
    const t1 = smoothstep(invLerp(0.14, 0.20, p));
    const t2 = smoothstep(invLerp(0.34, 0.40, p));
    const t3 = smoothstep(invLerp(0.54, 0.60, p));
    const t4 = smoothstep(invLerp(0.74, 0.80, p));

    // ---- SCENE 1: OPENING COVER - SKARDU VALLEY TWILIGHT ----
    const s1Active = p < 0.20;
    setSceneActive(scenes[1], s1Active, 10, 'none');
    if (s1Active) {
      const local = invLerp(0.0, 0.14, p);
      // Enhanced 3-plane depth separation: 1x scene, 2.6x mid, 4.8x near
      setLayerTransform(
        els.s1Scene,
        lerp(0, -2.6, local) * motion - px * 0.85,
        lerp(0, -2.0, local) * motion - py * 0.55,
        lerp(1.01, 1.13, local) + t1 * 0.22 * motion,
        0
      );

      // Monumental Z-sandwiched SKARDU cover title drifts upward & expands as stone wall drops past camera
      const titleFade = 1 - smoothstep(invLerp(0.012, 0.050, p));
      els.coverTitleWrap.style.opacity = titleFade.toFixed(3);
      els.coverTitleWrap.style.visibility = titleFade > 0.02 ? 'visible' : 'hidden';
      els.coverTitleWrap.style.transform = `translate3d(${(px * 0.55).toFixed(2)}%, ${(lerp(0, -11, invLerp(0, 0.06, p)) * motion + py * 0.45).toFixed(2)}%, 0) scale(${(1 + invLerp(0, 0.06, p) * 0.11 * motion).toFixed(4)})`;

      // Midground Balti stone parapet (bottom-anchored; unrestricted outward +ty)
      setLayerTransform(
        els.s1Mid,
        lerp(0, -5.2, local) * motion + px * 1.9,
        (lerp(0, 9.5, local) + t1 * 62) * motion + py * 1.05,
        lerp(1.01, 1.19, local) + t1 * 0.34 * motion,
        t1 * 6.0
      );
      // Near-lens pine boughs (top-right anchored; unrestricted outward +tx / -ty)
      setLayerTransform(
        els.s1Near,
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

    // ---- SCENE 2: KHARPOCHO FORT & HISTORIC PLACES ----
    const s2Active = p >= 0.14 && p < 0.40;
    const s2Clip = p < 0.20 ? `inset(${((1 - t1) * 100).toFixed(2)}% 0 0 0)` : 'none';
    setSceneActive(scenes[2], s2Active, 12, s2Clip);
    if (s2Active) {
      const local = invLerp(0.18, 0.34, p);
      // Pan h2-scene gently left within overscan so Kharpocho Fort reads completely unobstructed beside the right cedar pillar
      setLayerTransform(
        els.h2Scene,
        lerp(-3.0, -6.2, local) * motion - px * 0.85,
        lerp(1.2, -1.6, local) * motion - py * 0.55,
        lerp(1.04, 1.15, local),
        0
      );
      setLayerTransform(
        els.h2Mid,
        lerp(7.5, 2.5, local) * motion + px * 2.0,
        lerp(6.5, 1.5, local) * motion + py * 1.0,
        lerp(1.02, 1.16, local),
        0
      );
      // Tuck cedar pillar cleanly to far-right outer border at rest so Kharpocho Fort is 100% open
      const pillarRestX = lerp(1.5, -3, local) * motion + px * 3.2;
      setLayerTransform(
        els.h2Near,
        pillarRestX - t2 * 136 * motion,
        lerp(0.8, -2.2, local) * motion + py * 1.6,
        lerp(1.02, 1.15, local),
        0
      );

      const b2 = beatAlpha(p, 0.195, 0.215, 0.318, 0.34);
      setBeat(els.beat2, b2, (1 - b2) * 28, lerp(0.97, 1, b2));
    } else {
      setBeat(els.beat2, 0, 0, 1);
    }

    // ---- SOLID CEDAR PILLAR WIPE OVERLAY FOR T2 (0.34 -> 0.40) ----
    const wipeActive = p >= 0.34 && p <= 0.40;
    els.wipePillarWrap.style.visibility = wipeActive ? 'visible' : 'hidden';
    if (wipeActive) {
      const pillarX = lerp(16, -96, t2);
      setLayerTransform(els.wipePillar, pillarX, 0, 1.18, 0);
    }

    // ---- SCENE 3: BALTI CULTURE, MUSIC & CRAFT ----
    const s3Active = p >= 0.34 && p < 0.60;
    const s3LeftReveal = p < 0.40 ? clamp(100 - t2 * 100, 0, 100) : 0;
    const s3Clip = p < 0.40 ? `inset(0 0 0 ${s3LeftReveal.toFixed(2)}%)` : 'none';
    setSceneActive(scenes[3], s3Active, 14, s3Clip);
    if (s3Active) {
      const local = invLerp(0.38, 0.54, p);
      setLayerTransform(
        els.h3Scene,
        lerp(2.2, -2.6, local) * motion - px * 0.85,
        lerp(1.0, -1.4, local) * motion - py * 0.5,
        lerp(1.02, 1.14, local) + t3 * 0.20 * motion,
        0
      );
      setLayerTransform(
        els.h3Mid,
        (lerp(4.5, -3.5, local) + t3 * 42) * motion + px * 2.0,
        (lerp(5.5, 0.0, local) + t3 * 54) * motion + py * 1.1,
        lerp(1.02, 1.19, local) + t3 * 0.32 * motion,
        t3 * 5.5
      );
      setLayerTransform(
        els.h3Near,
        (lerp(-3.0, -8.5, local) - t3 * 68) * motion + px * 3.8,
        (lerp(-1.5, -4.5, local) - t3 * 28) * motion + py * 1.8,
        lerp(1.02, 1.22, local) + t3 * 0.42 * motion,
        t3 * 8.0
      );

      const b3 = beatAlpha(p, 0.398, 0.42, 0.518, 0.54);
      setBeat(els.beat3, b3, (1 - b3) * 28, lerp(0.97, 1, b3));
    } else {
      setBeat(els.beat3, 0, 0, 1);
    }

    const t4out = Math.max(t4, smoothstep(invLerp(0, 0.06, x)));

    // ---- SCENE 4: FREESTYLE MOUNTAIN POLO & SARFARANGA RALLY ----
    const s4Active = p >= 0.54 && p < 0.80 && x < 0.06;
    const s4Clip = p < 0.60 ? `inset(0 ${((1 - t3) * 100).toFixed(2)}% 0 0)` : 'none';
    setSceneActive(scenes[4], s4Active, 16, s4Clip);
    if (s4Active) {
      const local = invLerp(0.58, 0.74, p);
      setLayerTransform(
        els.h4Scene,
        lerp(-2.4, 2.6, local) * motion - px * 0.9,
        lerp(1.0, -1.5, local) * motion - py * 0.5,
        lerp(1.02, 1.15, local),
        0
      );
      setLayerTransform(
        els.h4Mid,
        lerp(-4.5, 4.0, local) * motion + px * 2.0,
        (lerp(4.8, -0.5, local) + t4out * 58) * motion + py * 1.1,
        lerp(1.02, 1.18, local),
        0
      );
      setLayerTransform(
        els.h4Near,
        (lerp(-2.5, -7.5, local) - t4out * 26) * motion + px * 3.8,
        (lerp(-1.5, -6.5, local) - t4out * 82) * motion + py * 1.9,
        lerp(1.02, 1.20, local),
        t4out * 6.5
      );

      const b4 = beatAlpha(p, 0.598, 0.62, 0.718, 0.74);
      setBeat(els.beat4, b4, (1 - b4) * 28, lerp(0.97, 1, b4));
    } else {
      setBeat(els.beat4, 0, 0, 1);
    }

    // ---- COLD DESERT, DEOSAI, KACHURA LAKE ----
    const extra = (n, sceneEl, nearEl, beatEl, start, clipOf, drift) => {
      const last = n === 9;
      const tIn = smoothstep(invLerp(start, start + 0.06, x));
      const on = x > start && (last ? p < 0.80 : x < start + 0.20);
      setSceneActive(scenes[n], on, 17, tIn < 1 ? clipOf(tIn) : 'none');
      const local = invLerp(start + 0.02, start + 0.16, x);
      const out = last ? t4 : smoothstep(invLerp(start + 0.14, start + 0.20, x));
      if (on) {
        setLayerTransform(
          sceneEl,
          lerp(drift, -drift, local) * motion - px * 0.85,
          lerp(1.2, -1.2, local) * motion - py * 0.5,
          lerp(1.02, 1.14, local) + out * 0.2 * motion,
          0
        );
        setLayerTransform(
          nearEl,
          lerp(drift * 2, -drift * 2, local) * motion + px * 3,
          (lerp(9, 1.5, tIn) + local * 2.5 + out * 60) * motion + py * 1.6,
          lerp(1.06, 1.22, local) + out * 0.4 * motion,
          out * 7
        );
      }
      const b = on ? Math.min(smoothstep(invLerp(start + 0.055, start + 0.08, x)), last ? 1 - smoothstep(invLerp(0.74, 0.76, p)) : 1 - smoothstep(invLerp(start + 0.125, start + 0.145, x))) : 0;
      setBeat(beatEl, b, (1 - b) * 28, lerp(0.97, 1, b));
    };
    // a dune edge sweeps in, the meadow opens like a flower, the lake fills from below
    extra(7, els.dunesScene, els.dunesNear, els.beat7, 0, (t) => `polygon(${(130 - t * 130).toFixed(2)}% 0, 100% 0, 100% 100%, ${(100 - t * 130).toFixed(2)}% 100%)`, 2.4);
    extra(8, els.deosaiScene, els.deosaiNear, els.beat8, 0.14, (t) => `circle(${(t * 120).toFixed(2)}% at 50% 88%)`, 1.6);
    extra(9, els.lakeScene, els.lakeNear, els.beat9, 0.28, (t) => `polygon(0 ${(112 - t * 130).toFixed(2)}%, 100% ${(100 - t * 100).toFixed(2)}%, 100% 100%, 0 100%)`, 2.2);

    // ---- SCENE 5: INDEPENDENCE DAY - AUGUST 14, 1948 & NOVEMBER 1 ----
    const s5Active = p >= 0.74 && p < 0.91;
    const s5Clip = p < 0.80 ? `inset(${((1 - t4) * 100).toFixed(2)}% 0 0 0)` : 'none';
    setSceneActive(scenes[5], s5Active, 18, s5Clip);
    if (s5Active) {
      const local = invLerp(0.78, 0.88, p);
      setLayerTransform(
        els.h5Scene,
        lerp(2.2, -2.2, local) * motion - px * 0.85,
        lerp(1.2, -1.2, local) * motion - py * 0.5,
        lerp(1.02, 1.14, local),
        0
      );
      setLayerTransform(
        els.h5Mid,
        lerp(4.5, -3.5, local) * motion + px * 2.0,
        lerp(5.0, -0.5, local) * motion + py * 1.1,
        lerp(1.02, 1.18, local),
        0
      );
      setLayerTransform(
        els.h5Near,
        lerp(-2.5, -7.5, local) * motion + px * 3.8,
        lerp(1.5, 4.5, local) * motion + py * 1.8,
        lerp(1.02, 1.20, local),
        0
      );

      const b5 = beatAlpha(p, 0.798, 0.818, 0.868, 0.888);
      setBeat(els.beat5, b5, (1 - b5) * 28, lerp(0.97, 1, b5));
    } else {
      setBeat(els.beat5, 0, 0, 1);
    }

    // ---- SCENE 6: CLOSING FINALE (PARTING GRANITE FORT PIERS) ----
    const s6Active = p >= 0.88;
    const s6Visible = p >= 0.91;
    setSceneActive(scenes[6], s6Active, 20, 'none');
    if (s6Active) {
      const local = invLerp(0.91, 1.0, p);
      els.s6Scene.style.visibility = s6Visible ? 'visible' : 'hidden';
      els.s6Mid.style.visibility = s6Visible ? 'visible' : 'hidden';

      if (s6Visible) {
        setLayerTransform(
          els.s6Scene,
          -px * 0.8,
          lerp(2.2, -1.4, local) * motion - py * 0.5,
          lerp(1.12, 1.01, local),
          0
        );
        setLayerTransform(
          els.s6Mid,
          px * 1.9,
          lerp(7.5, 0.0, local) * motion + py * 1.0,
          lerp(1.14, 1.02, local),
          0
        );
      }

      // Parting left & right rough-hewn granite piers close cleanly across the seam, then swing open wide
      let pierOffset;
      if (p < 0.91) {
        const closeT = smoothstep(invLerp(0.88, 0.91, p));
        pierOffset = lerp(-18, 36, closeT);
      } else {
        const openT = smoothstep(invLerp(0.91, 0.955, p));
        pierOffset = lerp(36, -4.0, openT);
      }
      setLayerTransform(els.s6NearLeft, pierOffset + px * 2.8, py * 1.2, 1.10, 0);
      setLayerTransform(els.s6NearRight, -pierOffset + px * 2.8, py * 1.2, 1.10, 0);

      const b6 = beatAlpha(p, 0.935, 0.955, 1.02, 1.05);
      setBeat(els.beat6, b6, (1 - b6) * 24, lerp(0.97, 1, b6));
    } else {
      setBeat(els.beat6, 0, 0, 1);
    }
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
    } else {
      currentP = targetP;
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

  // Fine-pointer parallax
  if (!isCoarsePointer && !prefersReducedMotion && !isScreenshot) {
    window.addEventListener('pointermove', (e) => {
      targetPtrX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetPtrY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  // Brand top-left returns smoothly to top
  brandTopLink.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });

  // Native <dialog> handlers
  function openDialogById(id) {
    const dlg = document.getElementById(id);
    if (!dlg || typeof dlg.showModal !== 'function') return;
    document.querySelectorAll('dialog[open]').forEach((openDlg) => {
      if (openDlg !== dlg) openDlg.close();
    });
    if (dlg === index) {
      const position = currentP * (1 + EXTRA);
      const nearest = stops.reduce((best, stop, i) =>
        Math.abs(stop - position) < Math.abs(stops[best] - position) ? i : best, 0);
      chapters.forEach((button, i) => {
        if (i === nearest) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
    }
    dlg.showModal();
    if (dlg === index) grid.querySelector('[aria-current]').scrollIntoView({ block: 'nearest' });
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
    const beat0Imgs = [els.s1Scene, els.s1Mid, els.s1Near];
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
