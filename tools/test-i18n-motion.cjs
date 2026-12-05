/* Offline translation/state tests; these do not replace browser visual QA. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../dist/i18n.js'), 'utf8');
function events(object = {}) {
  const handlers = {};
  return Object.assign(object, {
    addEventListener(name, fn) { (handlers[name] ||= []).push(fn); },
    emit(name, event = {}) { for (const fn of handlers[name] || []) fn(event); },
    dispatchEvent(event) { this.emit(event.type, event); }
  });
}
function element() {
  return events({ nodeType: 1, childNodes: [], attributes: {}, isConnected: true,
    hasAttribute(name) { return name in this.attributes; },
    getAttribute(name) { return this.attributes[name] ?? null; },
    setAttribute(name, value) { this.attributes[name] = value; },
    closest() { return null; }
  });
}
function boot({ reduced = false, animate = true, hidden = false, home = true } = {}) {
  const window = events({ innerHeight: 700, scrollY: 900, BioEnglish: { '线粒体': 'Mitochondria' } });
  const media = events({ matches: reduced }); window.matchMedia = () => media;
  const html = element(), main = element(), copy = element(), paragraph = element(), header = element();
  main.id = home ? 'homeMain' : 'mapMain';
  const text = { nodeType: 3, nodeValue: '线粒体', parentElement: paragraph };
  paragraph.childNodes = [text]; copy.childNodes = [paragraph]; main.childNodes = [copy];
  paragraph.getBoundingClientRect = () => {
    const top = 160 + (html.lang === 'en' ? 120 : 0) - (window.scrollY - 900);
    return { top, bottom: top + 100, height: 100 };
  };
  copy.getBoundingClientRect = paragraph.getBoundingClientRect;
  main.getBoundingClientRect = () => ({ top: 0, bottom: 1000, height: 1000 });
  header.getBoundingClientRect = () => ({ top: 0, bottom: 76, height: 76 });
  main.querySelectorAll = selector => selector === 'h1,h2,h3,p' ? [paragraph] : [copy];
  const animations = [], scrolls = [];
  if (animate) for (const part of [copy, main]) part.animate = (keyframes, options) => {
    const animation = { keyframes, options, cancel() { this.cancelled = true; }, finish() { this.onfinish?.(); } };
    animations.push(animation); return animation;
  };
  window.scrollBy = options => { scrolls.push(options); window.scrollY += options.top; };
  const buttons = ['zh', 'en'].map(language => {
    const button = element(); button.dataset = { language };
    button.closest = selector => selector.includes('[data-language]') ? button : null;
    return button;
  });
  header.childNodes = buttons; html.childNodes = [header, main];
  const document = events({ nodeType: 9, childNodes: [html], documentElement: html, hidden,
    readyState: 'complete', querySelector: selector => selector === 'body > header' ? header : main,
    getElementById: () => null, querySelectorAll: selector => selector === '[data-language]' ? buttons : []
  });
  const location = { href: 'https://example.test/index.html?lang=zh#homeDnaStory', origin: 'https://example.test' };
  const stored = new Map(), history = { state: { lesson: 3 }, replaceState(state, title, url) { location.href = String(url); } };
  vm.runInNewContext(source, { window, document, parent: window, location, history, URL,
    localStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) },
    MutationObserver: class { observe() {} disconnect() {} }, Event: class { constructor(type) { this.type = type; } }
  });
  return { window, document, main, copy, paragraph, text, buttons, animations, scrolls, media, location, stored,
    api: window.BioI18n, click(language) { document.activeElement = buttons[language === 'en' ? 1 : 0]; document.emit('click', { target: document.activeElement }); }
  };
}
const page = boot();
assert.equal(page.animations.length, 0, 'initial translation never fades the page');
const simulation = { progress: 64, playing: false, prediction: 'C' };
page.main.simulation = simulation;
let calls = 0; page.api.subscribe(() => calls++);
page.click('en');
assert.equal(page.text.nodeValue, 'Mitochondria', 'translation applies synchronously');
assert.equal(page.buttons[1].attributes['aria-pressed'], 'true');
assert.equal(page.document.activeElement, page.buttons[1]);
assert.equal(page.main.simulation, simulation, 'the model and its state are never replaced');
assert.equal(page.paragraph.getBoundingClientRect().top, 160, 'different line lengths preserve the reading block');
assert.equal(page.scrolls[0].behavior, 'instant');
assert.equal(page.animations.length, 1); assert.equal(page.animations[0].options.duration, 180);
assert(page.animations[0].keyframes.every(frame => Object.keys(frame).every(key => key === 'opacity')));
assert.equal(new URL(page.location.href).hash, '#homeDnaStory');
assert.equal(new URL(page.location.href).searchParams.get('lang'), 'en');
page.click('zh');
assert(page.animations[0].cancelled); assert.equal(page.text.nodeValue, '线粒体');
assert.equal(page.window.scrollY, 900); assert.equal(calls, 2);
page.click('en'); page.click('zh'); page.click('en');
assert.equal(page.api.language, 'en'); assert.equal(page.stored.get('biolens.language'), 'en');
assert.equal(page.animations.filter(animation => !animation.cancelled).length, 1);
page.animations.at(-1).finish(); assert(page.animations.at(-1).cancelled, 'finished effects release their override');
const count = page.animations.length; page.click('en'); assert.equal(page.animations.length, count, 'active language is a no-op');
page.api.setLanguage('zh'); assert.equal(page.text.nodeValue, '线粒体'); assert.equal(page.animations.length, count, 'public API stays synchronous without decorative motion');
for (const config of [{ reduced: true }, { animate: false }, { hidden: true }]) {
  const fallback = boot(config); fallback.click('en'); assert.equal(fallback.api.language, 'en'); assert.equal(fallback.animations.length, 0);
}
const changing = boot(); changing.click('en'); changing.media.matches = true; changing.media.emit('change');
assert(changing.animations[0].cancelled); assert.equal(changing.api.language, 'en');
for (const event of ['bioworldchange', 'pagehide']) {
  const interrupted = boot(); interrupted.click('en'); interrupted.window.emit(event); assert(interrupted.animations[0].cancelled);
}
const tab = boot(); tab.click('en'); tab.document.hidden = true; tab.document.emit('visibilitychange'); assert(tab.animations[0].cancelled);
const top = boot(); top.window.scrollY = 0; top.click('en'); assert.equal(top.scrolls.length, 0, 'top of page remains at top');
const map = boot({ home: false }); map.click('en'); assert.equal(map.animations.length, 1);
const message = boot(); message.window.emit('message', { origin: 'https://example.test', data: { type: 'biolens-language', language: 'en' }, source: message.window });
assert.equal(message.api.language, 'en'); assert.equal(message.animations.length, 0, 'frame synchronization never starts decorative feedback');
message.window.emit('message', { origin: 'https://untrusted.test', data: { type: 'biolens-language', language: 'zh' }, source: message.window });
assert.equal(message.api.language, 'en', 'foreign-origin messages remain ignored');
console.log('Passed: immediate reversible translation, stable reading position, retained focus/model state/URL fragment, rapid switching, synchronous API, opacity-only feedback, cleanup, reduced-motion and unsupported-animation fallbacks.');
