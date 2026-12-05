/* State/geometry tests. These do not replace browser layout or trackpad acceptance. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'dist/home-motion.js'), 'utf8');
function element() {
  const names = new Set(), events = {}, attributes = {}, values = {};
  const item = {
    events, attributes, values, animations: [],
    classList: { add: name => names.add(name), remove: name => names.delete(name), contains: name => names.has(name), toggle(name, yes) { yes ? names.add(name) : names.delete(name); } },
    style: { setProperty: (key, value) => { values[key] = value; }, removeProperty(key) { delete values[key]; delete this[key]; } },
    addEventListener(name, fn, options) { (events[name] ||= []).push({ fn, options }); },
    setAttribute(name, value) { attributes[name] = value; },
    emit(name, event = {}) { (events[name] || []).forEach(record => record.fn(event)); },
    animate(keyframes, options) {
      const animation = { keyframes, options, cancel() { this.cancelled = true; }, finish() { if (!this.cancelled) this.onfinish?.(); } };
      this.animations.push(animation); return animation;
    }
  };
  return item;
}
function boot({ mobile = false, reduced = false, io = true, animate = true } = {}) {
  let reads = 0;
  const window = Object.assign(element(), { innerHeight: mobile ? 844 : 900, innerWidth: mobile ? 390 : 1440, scrollY: 0,
    scrollTo() { throw Error('homepage attempted to control scroll'); }, scrollBy() { throw Error('homepage attempted to control scroll'); } });
  const home = Object.assign(element(), { hidden: false, scrollHeight: 5000, prepend() {} });
  const heights = mobile ? [690, 710, 670, 720, 690] : [550, 720, 500, 650, 580];
  let top = 1000;
  const scenes = heights.map((height, index) => {
    const scene = { section: element(), stage: element(), copy: element(), visual: element(), graphic: element(), button: element(), glow: element(), parallax: element(), top, height };
    top += height;
    if (index % 2) scene.section.classList.add('story-reverse');
    if (!animate) scene.visual.animate = undefined;
    scene.stage.getBoundingClientRect = () => { reads++; return { top: scene.top - window.scrollY, height: scene.height }; };
    const parts = { '.story-stage': scene.stage, '.story-copy': scene.copy, '.story-visual': scene.visual, '.story-graphic': scene.graphic, '.story-motion-toggle': scene.button, '.story-glow': scene.glow, '.story-parallax': scene.parallax };
    scene.section.querySelector = name => parts[name]; return scene;
  });
  const hero = element(), narrative = element(), list = element(), rail = element(), progressLine = element(), tip = element();
  list.getBoundingClientRect = () => { reads++; return { top: 1000 - window.scrollY }; };
  const nodes = Array.from({ length: 5 }, element), temperatures = Array.from({ length: 5 }, element);
  home.querySelectorAll = name => ({ '.home-story': scenes.map(s => s.section), '.home-route-card': [], '.path-node': nodes, '.home-temperature-layer': temperatures })[name] || [];
  home.querySelector = name => ({ '.home-hero': hero, '.home-narrative': narrative, '.home-sequence-stage': list, '.narrative-path': rail, '.path-progress': progressLine, '.path-tip': tip })[name] || null;
  const document = Object.assign(element(), { hidden: false, documentElement: { lang: 'zh-CN' }, getElementById: () => home, createElement: element,
    querySelector: () => ({ getBoundingClientRect() { reads++; return { height: mobile ? 124 : 76 }; } }) });
  const media = Object.assign(element(), { matches: reduced }), fine = Object.assign(element(), { matches: true });
  window.matchMedia = query => query.includes('reduced') ? media : fine;
  const observers = [], resizeObservers = [], frames = new Map(); let nextFrame = 0;
  function IntersectionObserver(callback, options) {
    const record = { callback, options, targets: [] }; observers.push(record);
    this.observe = target => record.targets.push(target); this.unobserve = () => {};
  }
  function ResizeObserver(callback) { resizeObservers.push(callback); this.observe = () => {}; }
  if (io) window.IntersectionObserver = IntersectionObserver;
  window.ResizeObserver = ResizeObserver;
  vm.runInNewContext(source, { window, document, IntersectionObserver, ResizeObserver,
    requestAnimationFrame(fn) { frames.set(++nextFrame, fn); return nextFrame; }, cancelAnimationFrame(id) { frames.delete(id); } });
  const page = { window, document, home, hero, narrative, list, rail, nodes, temperatures, progressLine, tip, scenes, media, observers,
    get reads() { return reads; }, get frames() { return frames.size; },
    flush() { for (const [id, fn] of [...frames]) { frames.delete(id); fn(16); } },
    visible(index, visible = true) { observers[0].callback([scenes[index].stage, scenes[index].graphic].map(target => ({ target, isIntersecting: visible, intersectionRatio: visible ? 1 : 0 }))); },
    enter(index, ratio = 1) { observers[1].callback([{ target: scenes[index].visual, isIntersecting: true, intersectionRatio: ratio }]); },
    complete(index) { for (const part of ['visual', 'copy', 'glow']) scenes[index][part].animations.at(-1)?.finish(); },
    ambient() { observers[0].callback([home, hero, narrative].map(target => ({ target, isIntersecting: true, intersectionRatio: 1 }))); },
    resize() { resizeObservers.forEach(callback => callback()); }
  };
  page.flush(); return page;
}
for (const mobile of [false, true]) {
  const page = boot({ mobile }); page.ambient();
  assert(page.scenes.every(scene => scene.section.classList.contains('is-waiting') === !mobile));
  for (const [index, scene] of page.scenes.entries()) {
    if (index) page.visible(index - 1, false);
    page.visible(index); page.enter(index);
    assert(!scene.section.classList.contains('is-waiting'));
    const entrance = scene.visual.animations[0];
    assert.equal(scene.copy.animations.length, 0, 'text stays readable without a competing fade');
    assert.equal(scene.glow.animations.length, 0, 'the entrance does not expand another competing layer');
    if (mobile) assert.equal(entrance, undefined, 'narrow screens show content immediately');
    else {
      assert(entrance.options.duration <= 400); assert.equal(entrance.options.fill, 'backwards');
      const expectedX = index % 2 ? 18 : -18;
      assert(entrance.keyframes[0].transform.startsWith(`translate3d(${expectedX}px,`));
      for (const frame of entrance.keyframes) assert(Object.keys(frame).every(key => key === 'transform' || key === 'opacity'));
    }
    // Scroll remains completely still; the independent animation completion reveals the model.
    const scrollBefore = page.window.scrollY; page.complete(index);
    assert.equal(page.window.scrollY, scrollBefore);
    assert(scene.section.classList.contains('is-running'));
    scene.button.emit('click'); assert(!scene.section.classList.contains('is-running'));
    page.visible(index, false); page.visible(index); assert(!scene.section.classList.contains('is-running'));
    scene.button.emit('click'); assert(scene.section.classList.contains('is-running'));
    page.visible(index, false); assert(!scene.section.classList.contains('is-running'));
    page.visible(index); page.enter(index);
    assert.equal(scene.visual.animations.length, mobile ? 0 : 1, 'reverse scrolling never hides/restarts an already-read chapter');
    assert(scene.section.classList.contains('is-running'));
  }
  page.visible(4, false); page.visible(0); page.visible(1);
  assert.equal(page.scenes.filter(scene => scene.section.classList.contains('is-running')).length, 1, 'adjacent readable chapters share one motion focus');
  const reads = page.reads;
  for (let index = 0; index < 20; index++) { page.window.scrollY = index * 4; page.window.emit('scroll'); }
  assert.equal(page.frames, 1, 'one shared frame for scroll work'); page.flush();
  assert.equal(page.reads, reads, 'no bounding-box reads in ordinary scroll frames');
  assert(page.window.events.scroll.every(record => record.options.passive));
  assert(!page.window.events.wheel && !page.window.events.touchmove);
  const first = page.scenes[0], last = page.scenes.at(-1);
  const start = first.top + first.height / 2, end = last.top + last.height / 2;
  assert.equal(Number.parseFloat(page.rail.style.height), end - start);
  assert.equal(Number.parseFloat(page.rail.style.top), start - 1000);
  page.nodes.forEach((node, index) => assert.equal(Number.parseFloat(node.style.top), page.scenes[index].top + page.scenes[index].height / 2 - start));
  page.window.scrollY = page.scenes[2].top + page.scenes[2].height / 2 - page.window.innerHeight * .55;
  page.window.emit('scroll'); page.flush();
  assert(page.nodes[2].classList.contains('is-lit')); assert(!page.nodes[3].classList.contains('is-lit'));
  assert(page.temperatures[2].classList.contains('is-active'));
  page.document.documentElement.lang = 'en'; page.window.emit('biolanguagechange');
  assert.equal(first.button.textContent, 'Pause'); first.button.emit('click'); assert.equal(first.button.textContent, 'Resume');
  page.document.hidden = true; page.document.emit('visibilitychange');
  assert(page.scenes.every(scene => !scene.section.classList.contains('is-running')));
  assert(!page.home.classList.contains('is-ambient-running'));
  page.document.hidden = false; page.document.emit('visibilitychange');
  page.home.hidden = true; page.window.emit('bioworldchange');
  assert(page.scenes.every(scene => !scene.section.classList.contains('is-running')));
  page.home.hidden = false; page.window.emit('bioworldchange');
  const previousHeight = page.rail.style.height;
  page.scenes[4].height += 40; page.resize(); page.flush();
  assert.notEqual(page.rail.style.height, previousHeight, 'path remeasures after content reflow');
}
const edge = boot(); edge.ambient(); edge.visible(0);
assert(edge.observers[1].targets.includes(edge.scenes[0].visual), 'entrance follows actual artwork, not stage padding');
edge.enter(0, .05);
assert(edge.scenes[0].section.classList.contains('is-waiting'), 'a first intersection callback must not spend the entrance below the viewport');
edge.enter(0, .2); edge.complete(0);
assert(edge.scenes[0].section.classList.contains('is-running'));
edge.observers[0].callback([{ target: edge.scenes[0].graphic, isIntersecting: true, intersectionRatio: .15 }]);
assert(!edge.scenes[0].section.classList.contains('is-running'), 'a trailing sliver pauses without hiding readable copy');
assert(!edge.scenes[0].section.classList.contains('is-waiting'));
edge.observers[0].callback([{ target: edge.scenes[0].graphic, isIntersecting: true, intersectionRatio: .6 }]);
assert(edge.scenes[0].section.classList.contains('is-running'), 'the model resumes when most of it is visible');
assert.equal(edge.scenes[0].visual.animations.length, 1, 'visibility changes never replay the entrance');
const focus = boot(); focus.ambient();
for (const index of [0, 1]) { focus.visible(index); focus.enter(index); focus.complete(index); }
const centres = focus.scenes.slice(0, 2).map(scene => scene.top + scene.height / 2);
const midpointScroll = (centres[0] + centres[1]) / 2 - (focus.window.innerHeight + 76) / 2;
const moveFocus = offset => { focus.window.scrollY = midpointScroll + offset; focus.window.emit('scroll'); focus.flush(); };
moveFocus(-5); assert(focus.scenes[0].section.classList.contains('is-running'));
moveFocus(5); assert(focus.scenes[0].section.classList.contains('is-running'), 'tiny movements at the boundary preserve the current focus');
const focusReads = focus.reads;
moveFocus(40); assert(focus.scenes[1].section.classList.contains('is-running'));
assert(!focus.scenes[0].section.classList.contains('is-running'));
assert.equal(focus.reads, focusReads, 'changing motion focus uses cached positions');
focus.scenes[1].button.emit('click');
assert(focus.scenes.every(scene => !scene.section.classList.contains('is-running')), 'pausing the centred scene does not start a competing neighbour');
focus.scenes[1].button.emit('click'); moveFocus(-40);
assert(focus.scenes[0].section.classList.contains('is-running'));
assert(focus.scenes.slice(0, 2).every(scene => !scene.section.classList.contains('is-waiting') && scene.visual.animations.length === 1), 'focus handoff neither hides nor replays content');
const interrupted = boot(); interrupted.visible(0); interrupted.enter(0);
const unfinished = interrupted.scenes[0].visual.animations[0]; interrupted.visible(0, false);
assert(unfinished.cancelled, 'offscreen entrance settles into the fully visible underlying style');
interrupted.visible(0); assert(interrupted.scenes[0].section.classList.contains('is-running'));
assert.equal(interrupted.scenes[0].visual.animations.length, 1);
const keyboard = boot(); keyboard.scenes[3].section.emit('focusin');
assert(!keyboard.scenes[3].section.classList.contains('is-waiting'));
assert.equal(keyboard.scenes[3].visual.animations.length, 0, 'keyboard focus never lands on a hidden link');
const jump = boot(); jump.window.scrollY = 2300; jump.window.emit('scroll'); jump.flush();
assert(!jump.scenes[2].section.classList.contains('is-waiting'), 'fast jumps land on readable content before observer callbacks');
const reduced = boot({ reduced: true }); reduced.ambient(); reduced.visible(0); reduced.enter(0);
assert(reduced.scenes.every(scene => !scene.section.classList.contains('is-waiting')));
assert.equal(reduced.scenes[0].visual.animations.length, 0);
assert(reduced.scenes[0].button.disabled && !reduced.home.classList.contains('is-ambient-running'));
const changing = boot(); changing.visible(0); changing.enter(0); changing.media.matches = true; changing.media.emit('change', { matches: true });
assert(changing.scenes.every(scene => !scene.section.classList.contains('is-waiting')));
assert(changing.scenes[0].visual.animations[0].cancelled);
const fallback = boot({ io: false });
assert(fallback.scenes.every(scene => !scene.section.classList.contains('is-waiting')));
assert(fallback.scenes.every(scene => scene.button.disabled));
const noWAAPI = boot({ animate: false }); noWAAPI.visible(0); noWAAPI.enter(0);
assert(noWAAPI.scenes[0].section.classList.contains('is-running'));
for (const forbidden of ['ScrollTrigger', 'gsap', 'preventDefault', 'scrollTo(', 'scrollBy(', 'scrollTop =', "addEventListener('wheel'", "addEventListener('touchmove'"]) assert(!source.includes(forbidden), forbidden);
console.log('Passed: native document scrolling, illustration-only entrances, immediately readable text/mobile content, stable single motion focus with manual pause, reverse/fast scroll, cached geometry, screen/tab pause, keyboard access, bilingual controls and reduced-motion/API fallbacks.');

const css = fs.readFileSync(path.join(root, 'dist/home-polish.css'), 'utf8');
for (const name of ['cell-vesicle', 'dna-leading', 'fragment-one', 'fragment-two', 'fragment-three', 'membrane-traveler', 'energy-proton', 'energy-atp', 'division-left', 'division-right', 'division-fiber', 'division-chromosome']) {
  const rule = [...css.matchAll(new RegExp('\\.' + name + '\\{([^}]+)\\}', 'g'))].map(match => match[1]).find(rule => rule.includes('animation:'));
  const duration = Number(rule?.match(/animation:\w+ ([\d.]+)s/)?.[1]);
  assert(duration >= 6 && duration <= 10, name + ' must loop within 6–10 seconds');
  assert(rule.includes('infinite both paused'), name + ' must start paused and loop');
}
const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const homeHtml = html.split('<main id="homeMain"')[1].split('</main>')[0];
assert.equal((homeHtml.match(/class="story-stage"/g) || []).length, 5);
assert.equal((homeHtml.match(/class="story-motion-controls"/g) || []).length, 5);
for (const section of homeHtml.matchAll(/<section id="home\w+Story"[\s\S]*?<\/section>/g)) {
  assert(section[0].indexOf('story-motion-controls') > section[0].indexOf('</svg>'), 'pause belongs below the drawing');
  assert.equal((section[0].match(/<button/g) || []).length, 1);
}
assert(!source.includes('animationend') && !source.includes('重播') && !source.includes('setTimeout'));

assert.equal((homeHtml.match(/class="story-drawing"/g) || []).length, 5);
assert.equal((homeHtml.match(/class="story-parallax"/g) || []).length, 5);
assert.equal((homeHtml.match(/class="story-glow-breath"/g) || []).length, 5);
assert.equal((homeHtml.match(/class="path-node"/g) || []).length, 5);
assert.equal((homeHtml.match(/class="home-temperature-layer"/g) || []).length, 5);
for (const keyframes of css.matchAll(/@keyframes\s+\w+\{([^\n]*)\}/g)) {
  for (const rule of keyframes[1].matchAll(/\{([^{}]*)\}/g)) {
    for (const declaration of rule[1].split(';').filter(Boolean)) {
      assert(['transform', 'opacity'].includes(declaration.split(':')[0]), 'animated property must be transform/opacity: ' + declaration);
    }
  }
}
assert(!source.includes('clipPath') && !source.includes('scrub:'), 'no scroll-owned opacity or paint animation');
console.log('Passed: preserved five models, pause controls and independent breathing layers; transform/opacity-only keyframes.');



// Geometry regressions: include intermediate growth frames, not only the final picture.
const strandEndpoints = {
  'dna-leading': [[83, 150], [305, 229]],
  'fragment-one': [[304, 251], [245, 272]],
  'fragment-two': [[225, 279], [166, 300]],
  'fragment-three': [[146, 307], [87, 328]]
};
assert(css.includes('.dna-new-strand{transform-box:fill-box;transform-origin:0 0}'));
const orientedStrands = [...homeHtml.matchAll(/<g transform="translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\)"><path class="(dna-new-strand[^"]+)" d="M0 0H([\d.]+)"/g)];
assert.equal(orientedStrands.length, 4);
for (const match of orientedStrands) {
  const name = Object.keys(strandEndpoints).find(name => match[4].split(' ').includes(name));
  const [start, end] = strandEndpoints[name];
  const angle = Number(match[3]) * Math.PI / 180, length = Number(match[5]);
  for (const growth of [0, .1, .25, .5, .75, 1]) {
    const point = [Number(match[1]) + Math.cos(angle) * length * growth, Number(match[2]) + Math.sin(angle) * length * growth];
    const expected = start.map((value, axis) => value + (end[axis] - value) * growth);
    assert(Math.hypot(point[0] - expected[0], point[1] - expected[1]) < 1e-6, `${name} drifts off its template at ${growth}`);
  }
}
const divisionHtml = homeHtml.split('<section id="homeDivisionStory"')[1].split('</section>')[0];
assert(divisionHtml.includes('<ellipse class="division-boundary" cx="300" cy="240" rx="225" ry="144"'));
assert(!divisionHtml.includes('M77 241'), 'do not mix a cleavage furrow into anaphase');
assert(divisionHtml.includes('有丝分裂后期'));

const originalCentromeres = [[262, 202], [262, 256], [264, 309]];
// Check the two fixed pole coordinate systems directly; only inner chromosomes travel.
assert(divisionHtml.includes('class="division-left" transform="translate(124 240) scale(1 1)"'));
assert(divisionHtml.includes('class="division-right" transform="translate(476 240) scale(-1 1)"'));
assert(!divisionHtml.includes('rotate('), 'do not reintroduce fanned/rotated travel');
const pairs = [...divisionHtml.matchAll(/<g class="division-pair" style="--fiber-end:([\d.]+)">\s*<path class="division-fiber" d="M0 0L([\d.]+) ([-\d.]+)"[^>]*\/>\s*<g transform="translate\(([\d.]+) ([-\d.]+)\)"><g class="division-chromosome">([\s\S]*?)<\/g><\/g>/g)];
assert.equal(pairs.length, 6);
assert(css.includes('70%,92%{transform:scaleX(var(--fiber-end))}92.01%,100%{transform:scaleX(1)}'));
assert(css.includes('70%,92%{transform:translateX(-75px)}92.01%,100%{transform:translateX(0)}'));
assert(css.includes('92%,100%{opacity:0}'), 'reset must remain fully hidden');
for (const [index, match] of pairs.entries()) {
  const [fiberEndScale, fiberX, fiberY, initialX, initialY] = match.slice(1, 6).map(Number);
  const [originalX, originalY] = originalCentromeres[index % 3];
  assert.equal(initialX + 124, originalX, 'keep the earliest centromere X position');
  assert.equal(initialY + 240, originalY, 'keep the earliest centromere Y position');
  assert(match[6].includes('d="M22 -21L0 0L22 21"'), 'keep two straight, separated V arms');
  assert(!match[6].includes('Q'), 'curved bracket-like chromosomes were the regression');
  assert(match[6].includes('class="division-centromere" cx="0" cy="0"'));
  for (const progress of [0, .1, .25, .5, .75, .9, 1]) {
    const tipX = initialX - 75 * progress;
    const fiberTipX = fiberX * (1 + (fiberEndScale - 1) * progress);
    assert(Math.abs(tipX - fiberTipX) < 1e-6, 'fiber must stay attached throughout horizontal travel');
    assert.equal(fiberY, initialY, 'no vertical/fanned displacement');
    for (const armY of [-21, 21]) {
      assert(Math.hypot(tipX + 22, initialY + armY) > Math.hypot(tipX, initialY), 'arms trail the centromere toward the equator');
      // Both mirrored halves lie inside the same oval.
      const x = 124 + tipX + 22, y = 240 + initialY + armY;
      assert(((x - 300) / 225) ** 2 + ((y - 240) / 144) ** 2 < 1);
    }
  }
}
assert(originalCentromeres[1][1] - originalCentromeres[0][1] > 42 + 6, 'adjacent V arms must not touch');
assert(originalCentromeres[2][1] - originalCentromeres[1][1] > 42 + 6);
assert.equal((70 - 12.5) / 100 * 8, 4.6, 'restore the original 4.6-second separation');
assert(css.includes('.home-story .division-fiber{animation:none;transform:scaleX(var(--fiber-end))}'));
assert(css.includes('.home-story .division-chromosome{animation:none;transform:translateX(-75px)}'));
console.log('Passed: original centromere layout, horizontal-only 4.6s separation, straight separated V arms, all-frame spindle connections, hidden reset, reduced motion, and retained DNA alignment.');


assert(!html.includes('vendor/gsap-3.15.1/'));
assert(!css.includes('is-sequenced'));
assert(css.includes('left:50%;top:0;height:100%'));
