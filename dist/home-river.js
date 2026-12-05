/* One viewport-sized 2D background. Geometry comes from the native home controller. */
(() => {
  const home = document.getElementById('homeMain');
  if (!home) return;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext?.('2d');
  if (!context) return;
  canvas.className = 'home-river'; canvas.setAttribute('aria-hidden', 'true');
  home.insertBefore(canvas, home.querySelector('.home-hero'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const atlas = document.createElement('canvas'); atlas.width = 128; atlas.height = 64;
  const sprite = atlas.getContext('2d');
  if (!sprite) { canvas.remove(); return; }
  const colours = ['145,215,196', '217,184,121'];
  colours.forEach((colour, index) => {
    const x = index * 64 + 32, gradient = sprite.createRadialGradient(x, 32, 0, x, 32, 30);
    const core = index === 1 ? '244,217,158' : '237,244,245';
    gradient.addColorStop(0, `rgba(${core},1)`); gradient.addColorStop(.12, `rgba(${core},.85)`);
    gradient.addColorStop(.22, `rgba(${colour},.7)`);
    gradient.addColorStop(.55, `rgba(${colour},.22)`); gradient.addColorStop(1, `rgba(${colour},0)`);
    sprite.fillStyle = gradient; sprite.fillRect(index * 64, 0, 64, 64);
  });
  let geometry = null, particles = [], width = 0, height = 0, ratio = 1;
  let requested = false, frame = 0, lastPaint = 0, seconds = 0, scroll = window.scrollY, painted = false;
  let pulseTimes = [], seed = 731;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const smooth = value => { const t = clamp(value, 0, 1); return t * t * (3 - 2 * t); };
  function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  function range() {
    if (!geometry) return null;
    const top = Math.max(geometry.startY, scroll - 80), bottom = Math.min(geometry.endY, scroll + height + 80);
    return bottom > top && geometry.endY > scroll && geometry.startY < scroll + height ? { top, bottom } : null;
  }
  function canRun() { return requested && !!geometry && !!range() && !home.hidden && !document.hidden && !reduced.matches; }
  function stop() { if (frame) cancelAnimationFrame(frame); frame = 0; lastPaint = 0; }
  function sync() { if (!canRun()) stop(); else if (!frame) frame = requestAnimationFrame(tick); }
  function centre(y, time) {
    const bend = smooth((y - geometry.startY) / Math.max(1, geometry.bendY - geometry.startY));
    const target = width <= 700 ? width * .1 : width * .5;
    return geometry.originX + (target - geometry.originX) * bend + Math.sin(y * .003 + time * .06) * width * .006 * bend;
  }
  function dimAt(x, y) {
    let factor = 1;
    for (const rect of geometry.protected) {
      const distance = Math.max(rect.left - x, x - rect.right, rect.top - y, y - rect.bottom, 0);
      if (distance < 24) factor = Math.min(factor, rect.dim + (1 - rect.dim) * smooth(distance / 24));
    }
    return factor;
  }
  function fadeAt(y) { return smooth((y - geometry.startY) / 130) * smooth((geometry.endY - y) / 180); }
  function resetPool() {
    const count = width <= 700 ? 70 : 100, visible = range();
    seed = 731;
    particles = Array.from({ length: count }, (_, index) => ({
      y: visible ? visible.top + random() * (visible.bottom - visible.top) : geometry.startY,
      lane: (random() + random() - 1) * .98, gold: index % 5 === 0,
      radius: 3 + random() * 4, speed: 10 + random() * 18,
      tail: index % 3 === 0 ? 18 + random() * 38 : 0, age: 1,
      phase: random() * Math.PI * 2, period: 6 + random() * 4
    }));
  }
  function segment(x1, y1, x2, y2, alpha, colour, lineWidth) {
    if (alpha < .002) return;
    context.globalAlpha = Math.min(.4, alpha); context.strokeStyle = colour; context.lineWidth = lineWidth;
    context.beginPath(); context.moveTo(x1, y1); context.lineTo(x2, y2); context.stroke();
  }
  function render(dt) {
    const visible = range();
    if (!visible || home.hidden || document.hidden || reduced.matches) {
      if (painted) { context.clearRect(0, 0, width, height); painted = false; }
      return;
    }
    context.clearRect(0, 0, width, height); painted = true;
    const channel = width * (width <= 700 ? .22 : .2);
    // Fine strands fill the channel; each short segment also respects text/model masks.
    const filaments = width <= 700 ? 8 : 12;
    for (let i = 0; i < filaments; i++) {
      const lane = (i / (filaments - 1) * 2 - 1) * .84, edge = (1 - Math.abs(lane)) ** 1.5;
      for (let y = visible.top; y < visible.bottom; y += 40) {
        const nextY = Math.min(y + 40, visible.bottom);
        const x1 = centre(y, seconds) + lane * channel * .5 + Math.sin(y * .009 + i + seconds * .12) * 5;
        const x2 = centre(nextY, seconds) + lane * channel * .5 + Math.sin(nextY * .009 + i + seconds * .12) * 5;
        const alpha = .16 * edge * fadeAt((y + nextY) / 2) * dimAt((x1 + x2) / 2, (y + nextY) / 2);
        segment(x1, y - scroll, x2, nextY - scroll, alpha, '#91d7c4', i % 3 === 0 ? 1.05 : .6);
      }
    }
    particles.forEach(particle => {
      const previous = particle.y;
      particle.y += particle.speed * dt; particle.age += dt;
      let recycled = false;
      if (particle.y < visible.top || particle.y > visible.bottom) {
        // A scroll jump redistributes the existing pool; it never allocates a new pool per frame.
        particle.y = visible.top + random() * Math.max(1, visible.bottom - visible.top);
        particle.age = 0; recycled = true;
      }
      const x = centre(particle.y, seconds) + particle.lane * channel * .5;
      const edge = (1 - Math.abs(particle.lane)) ** 1.5;
      const shimmer = .3 + .7 * (.5 + .5 * Math.sin(seconds * Math.PI * 2 / particle.period + particle.phase));
      const opacity = (particle.gold ? .28 : .62) * edge * shimmer * Math.min(1, particle.age) * fadeAt(particle.y);
      const alpha = opacity * dimAt(x, particle.y);
      if (particle.tail && !particle.gold) {
        for (let part = 0; part < 3; part++) {
          const fromY = particle.y - particle.tail * (part + 1) / 3, toY = particle.y - particle.tail * part / 3;
          const fromX = centre(fromY, seconds) + particle.lane * channel * .5, toX = centre(toY, seconds) + particle.lane * channel * .5;
          segment(fromX, fromY - scroll, toX, toY - scroll, opacity * .18 * (1 - part / 3) * dimAt((fromX + toX) / 2, (fromY + toY) / 2), '#91d7c4', .6);
        }
      }
      if (alpha > .002) {
        const radius = particle.radius;
        context.globalAlpha = Math.min(.65, alpha);
        context.drawImage(atlas, particle.gold ? 64 : 0, 0, 64, 64, Math.round(x - radius), Math.round(particle.y - scroll - radius), Math.round(radius * 2), Math.round(radius * 2));
      }
      if (dt && !recycled && !particle.gold) geometry.nodes.forEach((node, index) => {
        if (previous < node && particle.y >= node && node > scroll + 60 && node < scroll + height - 40 && seconds - pulseTimes[index] > 5.5) {
          pulseTimes[index] = seconds; geometry.onNode?.(index);
        }
      });
    });
    context.globalAlpha = 1;
  }
  function tick(time) {
    frame = 0;
    if (!canRun()) { lastPaint = 0; return; }
    if (!lastPaint || time - lastPaint >= 1000 / 30) {
      const dt = lastPaint ? Math.min((time - lastPaint) / 1000, .08) : 1 / 30;
      seconds += dt; lastPaint = time; render(dt);
    }
    frame = requestAnimationFrame(tick);
  }
  window.BioRiver = {
    setLayout(next) {
      geometry = next; scroll = window.scrollY;
      const nextWidth = window.innerWidth, nextHeight = window.innerHeight;
      const nextRatio = Math.min(window.devicePixelRatio || 1, nextWidth <= 700 ? 1.25 : 1.5, Math.sqrt(3200000 / Math.max(1, nextWidth * nextHeight)));
      const resized = width !== nextWidth || height !== nextHeight || ratio !== nextRatio;
      width = nextWidth; height = nextHeight; ratio = nextRatio;
      if (resized) {
        canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0); context.lineCap = 'round';
      }
      if (resized || !particles.length) resetPool();
      if (pulseTimes.length !== next.nodes.length) pulseTimes = next.nodes.map(() => -6);
      render(0); sync();
    },
    setActive(value) { requested = !!value; sync(); },
    setScroll(value) { scroll = value; if (!frame || !canRun()) render(0); sync(); }
  };
  home.classList.add('has-river');
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener?.('change', () => { if (reduced.matches) render(0); sync(); });
})();
