(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (still) return;

  document.querySelectorAll('.card').forEach((card) => {
    const shots = [...card.querySelectorAll('.shots img')];
    let timer = 0;
    let n = 0;

    /* flick through pictures from inside the site */
    const play = () => {
      if (timer) return;
      shots.forEach((s) => { if (s.dataset.src) { s.src = s.dataset.src; delete s.dataset.src; } });
      const step = () => {
        n = (n + 1) % shots.length;
        if (!shots[n].complete) return;
        card.classList.add('live');
        shots.forEach((s, i) => s.classList.toggle('show', i === n));
      };
      timer = setInterval(step, 1900);
      if (mouse) setTimeout(() => timer && step(), 350);
    };
    const stop = () => {
      clearInterval(timer);
      timer = 0;
      n = 0;
      card.classList.remove('live');
    };

    if (mouse) {
      card.addEventListener('pointerenter', play);
      card.addEventListener('focusin', play);
      card.addEventListener('focusout', stop);
      /* tilt toward the pointer, like touching a hanging frame */
      card.addEventListener('animationend', () => { card.style.animation = 'none'; card.style.transition = 'transform .35s ease-out'; });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) rotate(${(-x * 1.2).toFixed(2)}deg)`;
      });
      card.addEventListener('pointerleave', () => { stop(); card.style.transform = ''; });
    } else {
      new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), { threshold: 0.7 }).observe(card);
    }
  });
})();
