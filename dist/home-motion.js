(() => {
  const home = document.getElementById('homeMain');
  if (!home) return;
  const cards = [...home.querySelectorAll('.home-route-card')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canObserve = 'IntersectionObserver' in window;
  const hero = home.querySelector('.home-hero');
  const narrative = home.querySelector('.home-narrative');
  const storyList = home.querySelector('.home-sequence-stage');
  const rail = home.querySelector('.narrative-path');
  const progressLine = home.querySelector('.path-progress');
  const pathTip = home.querySelector('.path-tip');
  const nodes = [...home.querySelectorAll('.path-node')];
  const temperatures = [...home.querySelectorAll('.home-temperature-layer')];
  const headerHeight = () => Math.ceil(document.querySelector('body > header')?.getBoundingClientRect().height || 76);
  let observer, homeInView = !canObserve, heroInView = false, narrativeInView = false;
  let frame = 0, needsMeasure = true, railStart = 0, railHeight = 1, currentTemperature = -1;
  let lastScroll = window.scrollY, cachedHeader = 76, cachedTravel = 1;
  const stories = [...home.querySelectorAll('.home-story')].map(section => ({
    section, stage: section.querySelector('.story-stage'), copy: section.querySelector('.story-copy'),
    visual: section.querySelector('.story-visual'), graphic: section.querySelector('.story-graphic'),
    parallax: section.querySelector('.story-parallax'), glow: section.querySelector('.story-glow'),
    button: section.querySelector('.story-motion-toggle'), entryAnimations: [],
    inView: false, graphicInView: false, ready: true,
    revealed: !canObserve || reduceMotion.matches, manuallyPaused: false
  }));

  function syncStory(story) {
    const running = canObserve && story.inView && story.graphicInView && story.revealed && story.ready &&
      !story.manuallyPaused && !reduceMotion.matches && !document.hidden && !home.hidden;
    story.section.classList.toggle('is-running', running);
    const english = document.documentElement.lang.startsWith('en');
    const disabled = reduceMotion.matches || !canObserve;
    const uiState = `${story.manuallyPaused}:${disabled}:${english}`;
    if (story.uiState !== uiState) {
      story.section.classList.toggle('is-user-paused', story.manuallyPaused);
      story.button.disabled = disabled;
      story.button.textContent = english ? (story.manuallyPaused ? 'Resume' : 'Pause') : (story.manuallyPaused ? '继续' : '暂停');
      story.button.setAttribute('aria-pressed', String(story.manuallyPaused));
      story.button.setAttribute('aria-label', english ? (story.manuallyPaused ? 'Resume this scene' : 'Pause this scene') : (story.manuallyPaused ? '继续此幕动画' : '暂停此幕动画'));
      story.uiState = uiState;
    }
  }
  function syncStories() {
    stories.forEach(syncStory);
    const enabled = canObserve && homeInView && !home.hidden && !document.hidden && !reduceMotion.matches;
    home.classList.toggle('is-ambient-running', enabled);
    hero?.classList.toggle('is-running', enabled && heroInView);
    narrative?.classList.toggle('is-path-running', enabled && narrativeInView && stories.some(story => story.section.classList.contains('is-running')));
  }
  function settle(story) {
    const animations = story.entryAnimations.splice(0);
    animations.forEach(animation => { animation.onfinish = null; animation.cancel(); });
    story.ready = true;
    syncStories();
  }
  function reveal(story, immediate = false) {
    if (story.revealed) { if (immediate) settle(story); return; }
    story.revealed = true;
    story.section.classList.remove('is-waiting');
    // Content has a fully visible underlying style. Cancelling never freezes a half-fade.
    if (immediate || reduceMotion.matches || !story.visual.animate || home.hidden || document.hidden) {
      settle(story); return;
    }
    story.ready = false;
    const mobile = window.innerWidth <= 700;
    const side = story.section.classList.contains('story-reverse') ? 1 : -1;
    const x = mobile ? 0 : side * 28;
    const options = { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' };
    story.entryAnimations = [
      story.visual.animate([{ transform: `translate3d(${x}px,${mobile ? 14 : 6}px,0)`, opacity: 0 }, { transform: 'translate3d(0,0,0)', opacity: 1 }], options),
      story.copy.animate([{ transform: `translate3d(${-x}px,${mobile ? 10 : 0}px,0)`, opacity: 0 }, { transform: 'translate3d(0,0,0)', opacity: 1 }], { ...options, duration: 660, delay: 40 }),
      story.glow.animate([{ transform: 'scale(.94)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { ...options, duration: 760 })
    ];
    story.entryAnimations.at(-1).onfinish = () => settle(story);
    syncStories();
  }
  stories.forEach(story => {
    story.section.classList.toggle('is-waiting', !story.revealed);
    story.button.addEventListener('click', () => { story.manuallyPaused = !story.manuallyPaused; syncStories(); });
    story.section.addEventListener('focusin', () => reveal(story, true));
  });
  // Layout reads happen only after layout changes. Scroll frames use these cached coordinates.
  function measure() {
    cachedHeader = headerHeight();
    cachedTravel = Math.max(1, home.scrollHeight - window.innerHeight);
    home.style.setProperty('--story-header', `${cachedHeader}px`);
    const scroll = window.scrollY;
    stories.forEach(story => {
      const rect = story.stage.getBoundingClientRect();
      story.metrics = { top: rect.top + scroll, height: rect.height, centre: rect.top + scroll + rect.height / 2 };
    });
    railStart = stories[0]?.metrics.centre || 0;
    railHeight = Math.max(1, (stories.at(-1)?.metrics.centre || railStart) - railStart);
    if (rail && storyList) {
      rail.style.top = `${railStart - (storyList.getBoundingClientRect().top + scroll)}px`;
      rail.style.height = `${railHeight}px`;
    }
    nodes.forEach((node, index) => { node.style.top = `${(stories[index]?.metrics.centre || railStart) - railStart}px`; });
    needsMeasure = false;
  }
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  function paint() {
    frame = 0;
    if (home.hidden || document.hidden) return;
    if (needsMeasure) measure();
    const scroll = window.scrollY, height = window.innerHeight;
    // A large jump lands on readable content immediately, even before the observer reports it.
    if (Math.abs(scroll - lastScroll) > height * .7) {
      stories.forEach(story => {
        if (story.metrics.top < scroll + height && story.metrics.top + story.metrics.height > scroll) reveal(story, true);
      });
    }
    lastScroll = scroll;
    const cursor = scroll + height * .55;
    let nearest = 0;
    stories.forEach((story, index) => {
      if (Math.abs(story.metrics.centre - cursor) < Math.abs(stories[nearest].metrics.centre - cursor)) nearest = index;
    });
    if (nearest !== currentTemperature) {
      temperatures.forEach((layer, index) => layer.classList.toggle('is-active', index === nearest));
      currentTemperature = nearest;
    }
    if (!homeInView || reduceMotion.matches) return;
    const lit = clamp(cursor - railStart, 0, railHeight);
    if (progressLine) progressLine.style.transform = `scaleY(${lit / railHeight})`;
    if (pathTip) pathTip.style.transform = `translate3d(0,${lit.toFixed(1)}px,0)`;
    rail?.style.setProperty('--path-start', `${clamp(scroll + cachedHeader - railStart, 0, lit).toFixed(1)}px`);
    rail?.style.setProperty('--path-travel', `${lit.toFixed(1)}px`);
    nodes.forEach((node, index) => {
      const passed = cursor >= stories[index].metrics.centre;
      node.classList.toggle('is-lit', passed);
      node.classList.toggle('is-current', passed && (index === stories.length - 1 || cursor < stories[index + 1].metrics.centre));
    });
    stories.forEach(story => {
      if (!story.inView || !story.ready || story.manuallyPaused) return;
      const offset = clamp((story.metrics.centre - (scroll + height / 2)) / height * 10, -6, 6);
      story.parallax.style.transform = `translate3d(0,${offset.toFixed(2)}px,0)`;
    });
    const depth = clamp(scroll / cachedTravel, 0, 1);
    home.style.setProperty('--far-offset', `${(depth * 8 - 4).toFixed(1)}px`);
    home.style.setProperty('--mid-offset', `${(depth * 48 - 24).toFixed(1)}px`);
  }
  function schedule(layoutChanged = false) {
    if (layoutChanged) needsMeasure = true;
    if (!frame) frame = requestAnimationFrame(paint);
  }
  if (canObserve) {
    const visibility = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const story = stories.find(item => item.stage === entry.target || item.graphic === entry.target);
        if (story) {
          if (entry.target === story.stage) {
            story.inView = entry.isIntersecting;
            if (!story.inView && story.entryAnimations.length) settle(story);
          } else story.graphicInView = entry.isIntersecting && entry.intersectionRatio > 0;
        }
        if (entry.target === home) homeInView = entry.isIntersecting;
        if (entry.target === hero) heroInView = entry.isIntersecting;
        if (entry.target === narrative) narrativeInView = entry.isIntersecting;
      });
      syncStories(); schedule();
    }, { threshold: [0, .01], rootMargin: `-${headerHeight()}px 0px 0px 0px` });
    [home, hero, narrative, ...stories.flatMap(story => [story.stage, story.graphic])].filter(Boolean).forEach(target => visibility.observe(target));
    const entrance = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const story = stories.find(item => item.stage === entry.target);
        if (story) reveal(story);
        entrance.unobserve(entry.target);
      });
    }, { threshold: .01, rootMargin: '0px 0px -6% 0px' });
    stories.forEach(story => entrance.observe(story.stage));
    home.classList.add('has-motion');
  }
  if ('ResizeObserver' in window) {
    const layoutObserver = new ResizeObserver(() => schedule(true));
    [home, hero, ...stories.map(story => story.stage)].filter(Boolean).forEach(target => layoutObserver.observe(target));
  }
  window.addEventListener('scroll', () => schedule(), { passive: true });
  window.addEventListener('resize', () => schedule(true), { passive: true });
  window.addEventListener('pageshow', () => schedule(true));
  window.addEventListener('biolanguagechange', () => { syncStories(); schedule(true); });
  window.addEventListener('bioworldchange', () => {
    if (home.hidden) stories.forEach(story => { if (story.entryAnimations.length) settle(story); });
    syncStories(); schedule(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stories.forEach(story => { if (story.entryAnimations.length) settle(story); });
    syncStories(); schedule();
  });
  reduceMotion.addEventListener?.('change', () => {
    if (reduceMotion.matches) {
      stories.forEach(story => { reveal(story, true); story.parallax.style.removeProperty('transform'); });
      home.style.removeProperty('--far-offset'); home.style.removeProperty('--mid-offset');
    }
    syncStories(); schedule(true);
  });
  document.fonts?.ready.then(() => schedule(true));
  syncStories(); schedule(true);

  // Move one composited light layer; never replace the native cursor or intercept input.
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (home) {
    const light = document.createElement('div');
    light.className = 'home-pointer-light';
    light.setAttribute('aria-hidden', 'true');
    home.prepend(light);
    let targetX = 0, targetY = 0, x = 0, y = 0, frame = 0, previousTime = 0, active = false;

    function stop() {
      active = false;
      light.classList.remove('is-active');
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
    }
    function tick(time) {
      frame = 0;
      if (!active || home.hidden || reduceMotion.matches || !finePointer.matches) { stop(); return; }
      const elapsed = previousTime ? Math.min(time - previousTime, 50) : 16.7;
      previousTime = time;
      const ease = 1 - Math.exp(-elapsed / 85);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      light.style.transform = `translate3d(${x - 300}px,${y - 300}px,0)`;
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > .2) frame = requestAnimationFrame(tick);
      else previousTime = 0;
    }
    home.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !finePointer.matches || reduceMotion.matches || home.hidden) return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!active) { x = targetX; y = targetY; active = true; }
      light.classList.add('is-active');
      if (!frame) frame = requestAnimationFrame(tick);
    }, { passive: true });
    home.addEventListener('pointerleave', stop);
    window.addEventListener('blur', stop);
    window.addEventListener('bioworldchange', stop);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
    reduceMotion.addEventListener?.('change', stop);
    finePointer.addEventListener?.('change', stop);
  }

  function revealAll() {
    cards.forEach(card => card.classList.add('is-revealed'));
  }

  function observeRoutes() {
    if (!home || home.hidden || observer || reduceMotion.matches || !('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: .04 });

    cards.forEach((card, index) => {
      card.style.setProperty('--reveal-delay', `${index * 85}ms`);
      card.classList.add('scroll-reveal');
      observer.observe(card);
    });
  }

  if (reduceMotion.matches) revealAll();
  else observeRoutes();
  window.addEventListener('bioworldchange', observeRoutes);
  reduceMotion.addEventListener?.('change', event => { if (event.matches) revealAll(); });
})();
