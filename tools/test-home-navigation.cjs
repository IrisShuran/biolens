/* Runs the actual inline world router without rendering the protected preview. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
const source = html.match(/window\.showBioWorld=[\s\S]*?(?=<\/script>)/)[0];
function boot(hash = '') {
  const anchors = ['homeCellStory', 'homeMembraneStory', 'homeDnaStory', 'homeEnergyStory', 'homeDivisionStory', 'homeLearningMap'];
  const views = ['homeMain', 'cellMain', 'dnaMain', 'mitoMain', 'atpMain'];
  const records = [], handlers = {}, nodes = new Map();
  for (const id of [...views, ...anchors, 'worldHome']) nodes.set(id, {
    id, hidden: id !== 'homeMain', setAttribute() {},
    scrollIntoView(options) { records.push({ kind: 'anchor', id, options }); },
    contains(node) { return this.id === 'homeMain' && (anchors.includes(node.id) || node.id === 'homeMain'); }
  });
  const location = { hash, pathname: '/index.html', search: '?lang=en' };
  const history = { state: { lesson: 2 }, replaceState(state, title, url) { location.hash = new URL(url, 'https://example.test').hash; } };
  const window = { addEventListener(name, fn) { handlers[name] = fn; }, dispatchEvent() {}, scrollTo(options) { records.push({ kind: 'top', options }); } };
  const context = vm.createContext({ window, document: { getElementById: id => nodes.get(id) || null }, location, history, Event: class {} });
  Object.defineProperty(context, 'showBioWorld', { get: () => window.showBioWorld });
  vm.runInContext(source, context);
  return { window, nodes, location, history, records, handlers };
}
for (const id of ['homeCellStory', 'homeMembraneStory', 'homeDnaStory', 'homeEnergyStory', 'homeDivisionStory', 'homeLearningMap']) {
  const page = boot('#' + id);
  assert.equal(page.location.hash, '#' + id, 'reload preserves a valid home fragment');
  assert.equal(page.records.at(-1).kind, 'anchor'); assert.equal(page.records.at(-1).id, id);
  assert.equal(page.records.at(-1).options.behavior, 'instant');
  assert.equal(page.nodes.get('homeMain').hidden, false);
  assert.equal(page.location.search, '?lang=en'); assert.equal(page.history.state.lesson, 2);
  page.nodes.get('worldHome').onclick();
  assert.equal(page.location.hash, ''); assert.equal(page.records.at(-1).kind, 'top', 'Home explicitly returns to the first screen');
}
for (const world of ['cell', 'dna', 'mito', 'atp']) {
  const page = boot('#' + world);
  assert.equal(page.location.hash, '#' + world);
  assert.equal(page.nodes.get(world + 'Main').hidden, false); assert.equal(page.nodes.get('homeMain').hidden, true);
  assert.equal(page.records.at(-1).kind, 'top');
}
for (const hash of ['', '#unknown', '#play']) {
  const page = boot(hash); assert.equal(page.location.hash, ''); assert.equal(page.nodes.get('homeMain').hidden, false);
}
const back = boot('#dna'); back.location.hash = ''; back.handlers.hashchange(); assert.equal(back.nodes.get('homeMain').hidden, false);
console.log('Passed: six homepage deep links survive initial load/reload, normal Home returns to top, four lesson deep links and language/history state remain intact, invalid fragments fall back safely.');
