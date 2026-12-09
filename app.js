(() => {
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Sticky topbar state + hero subtle scroll parallax
  const topbar = document.getElementById('topbar');
  const heroBg = document.getElementById('heroBg');

  function onScroll() {
    const y = window.scrollY;
    topbar.classList.toggle('is-scrolled', y > 36);
    if (!prefersReducedMotion && heroBg && y < window.innerHeight * 1.4) {
      heroBg.style.transform = `translate3d(0, ${(y * 0.22).toFixed(1)}px, 0) scale(${(1 + y * 0.00012).toFixed(4)})`;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Scroll-reveal observer
  const revealEls = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -4% 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  // Interactive thumbnail preview switchers (kept strictly per independent site section)
  document.querySelectorAll('.thumb-strip').forEach((strip) => {
    const buttons = strip.querySelectorAll('.thumb');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const img = document.getElementById(targetId);
        if (!img) return;
        img.src = btn.getAttribute('data-src');
        img.alt = btn.getAttribute('data-alt') || img.alt;
        buttons.forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });
  });

  // Subtle floating high-altitude snow/gold motes in hero canvas
  const canvas = document.getElementById('heroCanvas');
  if (canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext('2d');
    let cw = 0;
    let ch = 0;
    const motes = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = canvas.clientWidth;
      ch = canvas.clientHeight;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    for (let i = 0; i < 38; i++) {
      motes.push({
        x: Math.random() * (cw || 1440),
        y: Math.random() * (ch || 900),
        r: 1.2 + Math.random() * 2.4,
        vx: -0.25 + Math.random() * 0.5,
        vy: 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      });
    }

    function loop() {
      ctx.clearRect(0, 0, cw, ch);
      for (const m of motes) {
        m.phase += 0.015;
        m.x += m.vx + Math.sin(m.phase) * 0.25;
        m.y += m.vy;
        if (m.y > ch + 10) m.y = -10;
        if (m.x < -10) m.x = cw + 10;
        if (m.x > cw + 10) m.x = -10;
        ctx.fillStyle = 'rgba(244, 238, 227, 0.42)';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }
})();
