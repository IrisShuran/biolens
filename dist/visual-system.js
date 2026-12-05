(() => {
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const roots = [document.getElementById('homeMain'), document.getElementById('mapMain')].filter(Boolean);
  const enhanced = new Set();
  let active = null, bounds = null, measuredScroll = 0, frame = 0, targetX = 0, targetY = 0;
  const stop = () => {
    active?.classList.remove('is-pointer-active');
    active = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
  const paint = () => {
    frame = 0;
    if (!active || document.hidden || !finePointer.matches || reduced.matches) { stop(); return; }
    const y = targetY - bounds.top + (window.scrollY - measuredScroll);
    active._bioGlow.style.transform = `translate3d(${Math.round(targetX - bounds.left - 180)}px,${Math.round(y - 180)}px,0)`;
  };
  roots.forEach(root => root.querySelectorAll('.home-route-card,.home-module-grid>a,.map-root,.map-branch,.map-quick,.bio-related>a').forEach(card => {
    enhanced.add(card);
    card.classList.add('has-card-feedback');
    const surface = document.createElement('span'), glow = document.createElement('span');
    surface.className = 'card-feedback-surface'; glow.className = 'card-cursor-glow';
    surface.setAttribute('aria-hidden', 'true'); surface.appendChild(glow); card.appendChild(surface);
    card._bioGlow = glow;
    card.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || !finePointer.matches || reduced.matches || document.hidden) return;
      stop(); active = card; bounds = card.getBoundingClientRect(); measuredScroll = window.scrollY;
      targetX = event.clientX; targetY = event.clientY; card.classList.add('is-pointer-active');
      if (!frame) frame = requestAnimationFrame(paint);
    }, { passive: true });
    card.addEventListener('pointermove', event => {
      if (active !== card || event.pointerType !== 'mouse') return;
      targetX = event.clientX; targetY = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    }, { passive: true });
    card.addEventListener('pointerleave', () => { if (active === card) stop(); });
    card.addEventListener('focusin', () => {
      if (reduced.matches || !finePointer.matches) return;
      const rect = card.getBoundingClientRect();
      glow.style.transform = `translate3d(${Math.round(rect.width / 2 - 180)}px,${Math.round(rect.height / 2 - 180)}px,0)`;
    });
  }));
  window.addEventListener('blur', stop);
  window.addEventListener('resize', stop, { passive: true });
  window.addEventListener('bioworldchange', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  reduced.addEventListener?.('change', stop); finePointer.addEventListener?.('change', stop);
  // Other learning pages retain their existing card treatment.
  if (!finePointer.matches || reduced.matches) return;
  document.querySelectorAll('.home-demo-track li,.home-route-card,.home-module-grid>a,.routes article,.topics article,.connections article,.bio-related a').forEach(card => {
    if (enhanced.has(card)) return;
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--bio-pointer-x', `${event.clientX - rect.left}px`);
      card.style.setProperty('--bio-pointer-y', `${event.clientY - rect.top}px`);
    }, { passive: true });
    card.addEventListener('pointerleave', () => { card.style.removeProperty('--bio-pointer-x'); card.style.removeProperty('--bio-pointer-y'); });
  });
})();
