/* Canvas lifecycle and card input tests; no browser pixels or trackpad acceptance claimed. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const riverSource = fs.readFileSync(path.join(root, 'dist/home-river.js'), 'utf8');
const feedbackSource = fs.readFileSync(path.join(root, 'dist/visual-system.js'), 'utf8');
function element() {
  const classes = new Set(), handlers = {}, attributes = {}, values = {};
  return {
    handlers, attributes, values, children: [],
    classList: { add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name), toggle(name, value) { value ? classes.add(name) : classes.delete(name); } },
    style: { setProperty: (key, value) => { values[key] = value; }, removeProperty: key => { delete values[key]; } },
    addEventListener(name, fn, options) { (handlers[name] ||= []).push({ fn, options }); },
    emit(name, event = {}) { (handlers[name] || []).forEach(({ fn }) => fn(event)); },
    setAttribute(name, value) { attributes[name] = value; },
    appendChild(item) { this.children.push(item); }, remove() { this.removed = true; }
  };
}
function clock() {
  const frames = new Map(); let sequence = 0, now = 100;
  return {
    frames, raf(fn) { frames.set(++sequence, fn); return sequence; }, caf(id) { frames.delete(id); },
    step(ms = 1000 / 60) { now += ms; const current = [...frames]; frames.clear(); current.forEach(([, fn]) => fn(now)); },
    pump(count, ms) { for (let i = 0; i < count; i++) this.step(ms); }, get now() { return now; }
  };
}
function context2d() {
  return {
    globalAlpha: 1, clears: 0, draws: [], strokes: 0, colours: [], maxAlpha: 0,
    clearRect() { this.clears++; this.draws = []; },
    setTransform() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
    stroke() { this.strokes++; this.maxAlpha = Math.max(this.maxAlpha, this.globalAlpha); },
    createRadialGradient() { return { addColorStop: (_, colour) => this.colours.push(colour) }; },
    drawImage(...args) { this.draws.push({ x: args[5], y: args[6], gold: args[1] === 64, alpha: this.globalAlpha }); this.maxAlpha = Math.max(this.maxAlpha, this.globalAlpha); }
  };
}
function river({ width = 1440, height = 900, dpr = 2, protectedAreas = [], available = true } = {}) {
  const timer = clock(), home = Object.assign(element(), { hidden: false, insertBefore(child) { this.children.push(child); }, querySelector() { return null; } });
  const window = Object.assign(element(), { innerWidth: width, innerHeight: height, devicePixelRatio: dpr, scrollY: 1000 });
  const media = Object.assign(element(), { matches: false }), canvases = [], pulses = [];
  const document = Object.assign(element(), { hidden: false, getElementById: () => home, createElement(tag) {
    assert.equal(tag, 'canvas'); const canvas = element(), ctx = context2d(); canvas.getContext = () => available ? ctx : null; canvas.ctx = ctx; canvases.push(canvas); return canvas;
  } });
  vm.runInNewContext(riverSource, { window, document, matchMedia: () => media, requestAnimationFrame: fn => timer.raf(fn), cancelAnimationFrame: id => timer.caf(id) });
  const layout = { originX: width * .72, startY: 100, bendY: 800, endY: 5000, nodes: [1250, 1500, 1800], protected: protectedAreas, onNode: index => pulses.push({ index, at: timer.now }) };
  window.BioRiver?.setLayout(layout);
  return { timer, home, window, document, media, canvases, pulses, layout, api: window.BioRiver, ctx: canvases[0].ctx };
}
const desktop = river();
assert(desktop.home.classList.contains('has-river'));
assert.equal(desktop.canvases.length, 2, 'one viewport canvas and one small pre-rendered atlas');
assert(desktop.ctx.draws.length >= 60 && desktop.ctx.draws.length <= 100);
const goldRatio = desktop.ctx.draws.filter(p => p.gold).length / desktop.ctx.draws.length;
assert(goldRatio >= .16 && goldRatio <= .24, 'roughly 80% mint and 20% dim gold');
assert(desktop.ctx.maxAlpha <= .65, 'brightness ceiling before the additional .48 CSS opacity');
assert.equal(desktop.timer.frames.size, 0, 'background is stopped until an onscreen state enables it');
desktop.api.setActive(true);
const startClears = desktop.ctx.clears;
desktop.timer.pump(360);
assert(desktop.ctx.clears - startClears <= 183, 'draw frequency capped at 30fps on a 60Hz clock');
assert(desktop.pulses.length > 0, 'flow crossing a visible node triggers a pulse');
for (let index = 0; index < 3; index++) {
  const times = desktop.pulses.filter(p => p.index === index).map(p => p.at);
  for (let n = 1; n < times.length; n++) assert(times[n] - times[n - 1] >= 5400, 'no rapid node flashing');
}
desktop.api.setActive(false); assert.equal(desktop.timer.frames.size, 0);
let clears = desktop.ctx.clears; desktop.timer.pump(60); assert.equal(desktop.ctx.clears, clears, 'paused state has no idle redraw');
desktop.api.setActive(true); desktop.document.hidden = true; desktop.document.emit('visibilitychange'); assert.equal(desktop.timer.frames.size, 0);
desktop.document.hidden = false; desktop.document.emit('visibilitychange'); assert.equal(desktop.timer.frames.size, 1);
desktop.media.matches = true; desktop.media.emit('change'); assert.equal(desktop.timer.frames.size, 0); assert.equal(desktop.ctx.draws.length, 0);
desktop.media.matches = false; desktop.media.emit('change'); assert.equal(desktop.timer.frames.size, 1);
desktop.api.setScroll(6000); assert.equal(desktop.timer.frames.size, 0); assert.equal(desktop.ctx.draws.length, 0, 'no stale river image leaks into the course library');
const baseline = river(), masked = river({ protectedAreas: [{ left: -10000, right: 10000, top: 0, bottom: 6000, dim: .07 }] });
const intensity = ctx => ctx.draws.reduce((sum, p) => sum + p.alpha, 0);
assert(intensity(masked.ctx) < intensity(baseline.ctx) * .08, 'text areas suppress at least 92% of the river');
const mobile = river({ width: 390, height: 844, dpr: 3 }); assert(mobile.ctx.draws.length >= 60 && mobile.ctx.draws.length <= 70);
assert(mobile.canvases[0].width <= 488, 'mobile pixel ratio is capped');
const large = river({ width: 3840, height: 2160, dpr: 3 });
assert(large.canvases[0].width * large.canvases[0].height <= 3205000, 'no full-page or uncapped high-DPI bitmap');
const fallback = river({ available: false }); assert(!fallback.api && !fallback.home.classList.contains('has-river'));
assert(!riverSource.includes('getBoundingClientRect'), 'the river never reads DOM geometry in animation frames');
for (const forbidden of ['scrollTo', 'preventDefault', 'wheel', 'touchmove']) assert(!riverSource.includes(forbidden));
console.log('Passed: bounded particle pool and brightness, colour ratio, frame/pixel caps, masking, node pulse throttling, pause/offscreen/hidden/reduced gates, and Canvas fallback.');

function feedback({ reduced = false, fine = true, enhanced = true } = {}) {
  const timer = clock(); let reads = 0;
  const cards = Array.from({ length: 3 }, element), legacy = element();
  for (const card of [...cards, legacy]) card.getBoundingClientRect = () => { reads++; return { top: 40, left: 20, width: 480, height: 280 }; };
  const root = { querySelectorAll: () => cards }, window = Object.assign(element(), { scrollY: 0 });
  const fineMQ = Object.assign(element(), { matches: fine }), reduceMQ = Object.assign(element(), { matches: reduced });
  const document = Object.assign(element(), { hidden: false, getElementById: id => enhanced && id === 'mapMain' ? root : null,
    createElement: element, querySelectorAll: () => enhanced ? [...cards, legacy] : [legacy] });
  vm.runInNewContext(feedbackSource, { window, document, matchMedia: query => query.includes('reduced') ? reduceMQ : fineMQ,
    requestAnimationFrame: fn => timer.raf(fn), cancelAnimationFrame: id => timer.caf(id) });
  return { timer, cards, legacy, document, window, fineMQ, reduceMQ, get reads() { return reads; } };
}
const ui = feedback(), card = ui.cards[0];
assert(card.classList.contains('has-card-feedback')); assert.equal(card.children[0].attributes['aria-hidden'], 'true');
card.emit('pointerenter', { pointerType: 'mouse', clientX: 120, clientY: 100 });
const boundsReads = ui.reads;
for (let n = 0; n < 30; n++) card.emit('pointermove', { pointerType: 'mouse', clientX: 150 + n, clientY: 110 });
assert.equal(ui.timer.frames.size, 1); assert.equal(ui.reads, boundsReads, 'pointer movement uses the cached card bounds');
ui.timer.step(); assert.equal(ui.timer.frames.size, 0, 'no idle pointer-follow loop');
assert(card._bioGlow.style.transform.includes('translate3d('));
ui.window.scrollY = 150; card.emit('pointermove', { pointerType: 'mouse', clientX: 120, clientY: 100 }); ui.timer.step();
assert(card._bioGlow.style.transform.includes(',30px,0)'), 'scroll offset is accounted for without a layout read');
card.emit('pointerleave'); assert(!card.classList.contains('is-pointer-active'));
card.emit('focusin'); assert(card._bioGlow.style.transform.includes('60px,-40px'), 'keyboard focus has a centred glow');
card.emit('pointerenter', { pointerType: 'mouse', clientX: 100, clientY: 100 }); ui.document.hidden = true; ui.document.emit('visibilitychange');
assert.equal(ui.timer.frames.size, 0); assert(!card.classList.contains('is-pointer-active'));
assert.equal(card.handlers.pointermove.length, 1, 'enhanced cards do not keep the old repainting pointer handler');
assert(!ui.legacy._bioGlow); ui.legacy.emit('pointermove', { clientX: 30, clientY: 60 }); assert.equal(ui.legacy.values['--bio-pointer-x'], '10px');
for (const config of [{ reduced: true }, { fine: false }]) {
  const page = feedback(config); page.cards[0].emit('pointerenter', { pointerType: 'mouse', clientX: 100, clientY: 100 }); assert.equal(page.timer.frames.size, 0);
}
const lesson = feedback({ enhanced: false }); lesson.legacy.emit('pointermove', { clientX: 35, clientY: 70 }); assert.equal(lesson.legacy.values['--bio-pointer-x'], '15px');
const css = fs.readFileSync(path.join(root, 'dist/card-feedback.css'), 'utf8');
assert(css.includes('.learning-map-page .has-card-feedback{position:relative'), 'the root gateway overrides its old static positioning');
assert(css.includes(':focus-within') && css.includes('prefers-reduced-motion'));
console.log('Passed: course-map card coverage, composited pointer/focus glow, coalesced input, scroll correction, no duplicate legacy handler, and touch/reduced/hidden behavior.');


// Integration: the native page controller owns visibility and pause; the river owns no scrolling.
{
  const timer = clock(), records = [], activeStates = [], layouts = [], media = Object.assign(element(), { matches: false });
  const home = Object.assign(element(), { hidden: false, scrollHeight: 3000, prepend() {} });
  const hero = element(), heroButton = element(), shell = element(), heroCopy = element(), narrative = element(), list = element(), node = element(), ring = element();
  const scene = { section: element(), stage: element(), copy: element(), visual: element(), graphic: element(), glow: element(), button: element(), parallax: element() };
  const rect = (left, top, width, height) => ({ left, right: left + width, top, bottom: top + height, width, height });
  hero.getBoundingClientRect = () => rect(70, 76, 1160, 700);
  shell.getBoundingClientRect = () => rect(760, 110, 560, 560);
  heroCopy.getBoundingClientRect = () => rect(70, 140, 570, 420);
  scene.stage.getBoundingClientRect = () => rect(70, 776, 1160, 600);
  scene.copy.getBoundingClientRect = () => rect(720, 876, 480, 360);
  scene.visual.getBoundingClientRect = () => rect(90, 856, 500, 400);
  list.getBoundingClientRect = () => rect(0, 776, 1440, 600);
  const pulses = []; ring.animate = (frames, options) => { const job = { frames, options, cancel() { this.cancelled = true; } }; pulses.push(job); return job; };
  node.querySelector = () => ring;
  const parts = { '.story-stage': scene.stage, '.story-copy': scene.copy, '.story-visual': scene.visual, '.story-graphic': scene.graphic, '.story-motion-toggle': scene.button, '.story-parallax': scene.parallax, '.story-glow': scene.glow };
  scene.section.querySelector = name => parts[name];
  home.querySelectorAll = name => ({ '.home-story': [scene.section], '.home-route-card': [], '.path-node': [node], '.home-temperature-layer': [] })[name] || [];
  home.querySelector = name => ({ '.home-hero': hero, '.hero-motion-toggle': heroButton, '.home-narrative': narrative, '.home-sequence-stage': list, '.narrative-path': element(), '.path-progress': element(), '.path-tip': element(), '.home-cell-shell': shell, '.home-hero-copy': heroCopy })[name] || null;
  function IO(callback) { records.push(callback); this.observe = () => {}; this.unobserve = () => {}; }
  const window = Object.assign(element(), { innerWidth: 1440, innerHeight: 900, scrollY: 0, IntersectionObserver: IO,
    matchMedia: query => query.includes('reduced') ? media : Object.assign(element(), { matches: true }),
    BioRiver: { setLayout: data => layouts.push(data), setActive: state => activeStates.push(state), setScroll() {} } });
  const document = Object.assign(element(), { hidden: false, documentElement: { lang: 'zh-CN' }, getElementById: () => home, createElement: element,
    querySelector: () => ({ getBoundingClientRect: () => ({ height: 76 }) }) });
  vm.runInNewContext(fs.readFileSync(path.join(root, 'dist/home-motion.js'), 'utf8'), { window, document, IntersectionObserver: IO,
    requestAnimationFrame: fn => timer.raf(fn), cancelAnimationFrame: id => timer.caf(id) });
  timer.step(); assert.equal(layouts.length, 1); assert.equal(layouts[0].protected.length, 4);
  assert.equal(layouts[0].protected[0].dim, .07); assert.equal(layouts[0].protected[1].dim, .22);
  records[0]([home, hero, narrative].map(target => ({ target, isIntersecting: true, intersectionRatio: 1 })));
  assert(!hero.classList.contains('is-running'), 'a visible heading does not run an offscreen cell');
  records[0]([{ target: shell, isIntersecting: true, intersectionRatio: 1 }]);
  assert(hero.classList.contains('is-running') && activeStates.at(-1));
  heroButton.emit('click'); assert(!hero.classList.contains('is-running') && !activeStates.at(-1));
  assert.equal(heroButton.textContent, '继续预览');
  heroButton.emit('click'); assert(activeStates.at(-1));
  media.matches = true; media.emit('change', { matches: true }); assert(!activeStates.at(-1) && heroButton.disabled);
  media.matches = false; media.emit('change', { matches: false });
  document.documentElement.lang = 'en'; window.emit('biolanguagechange'); assert.equal(heroButton.textContent, 'Pause preview');
  heroButton.emit('click'); assert.equal(heroButton.textContent, 'Resume preview');
  records[0]([scene.stage, scene.graphic].map(target => ({ target, isIntersecting: true, intersectionRatio: 1 })));
  layouts.at(-1).onNode(0); assert.equal(pulses.length, 1); assert.equal(pulses[0].options.duration, 1400);
  scene.button.emit('click'); assert(pulses[0].cancelled && !activeStates.at(-1));
  const count = layouts.length; timer.step(); const remeasured = layouts.length;
  window.scrollY = 20; window.emit('scroll'); timer.step(); assert.equal(layouts.length, remeasured, 'scroll does not rebuild river geometry');
  assert(remeasured >= count);
  document.hidden = true; document.emit('visibilitychange'); assert(!activeStates.at(-1));
  console.log('Passed: hero bilingual pause, river state integration, cached protected geometry, model-linked node pulses and manual/reduced/background pause.');
}

const homeCSS = fs.readFileSync(path.join(root, 'dist/home-polish.css'), 'utf8');
const riverOpacity = Number(homeCSS.match(/\.home-river\{[^}]*opacity:([\d.]+)/)?.[1]);
assert(riverOpacity > 0 && riverOpacity <= .5, 'the whole river layer stays below half the foreground opacity');
