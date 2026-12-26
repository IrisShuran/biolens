import { topics } from './review-topics.js';
import { mount as water } from './review-water.js';
import { mount as size } from './review-size.js';
import { mount as osmosis } from './review-osmosis.js';
import { mount as pump } from './review-pump.js';

const requested = new URL(location.href).searchParams.get('topic');
const key = Object.hasOwn(topics, requested) ? requested : 'water';
const topic = topics[key];
const ids = Object.keys(topics);
const next = ids[(ids.indexOf(key) + 1) % ids.length];
const el = id => document.getElementById(id);
const i18n = window.BioI18n;
i18n.register(document, {
  '跳到实验': 'Skip to the lab', '生物，看得见': 'See biology in action',
  '全站导航': 'Site navigation', '学习首页': 'Learning home', '课程地图': 'Learning map',
  '选择语言': 'Choose language', '复习专题': 'Review topics', '简答练习 ↓': 'Written practice ↓',
  '当前位置': 'You are here', '关联课程': 'Related lesson', '下一专题': 'Next topic',
  '返回学习首页': 'Back to learning home', '查看课程地图': 'View the learning map',
  '先预测': 'Predict first', '简答练习 · 自评': 'Written practice · Self-check',
  '直接观察模型 →': 'Explore without answering →',
  '写下你的解释': 'Write your explanation',
  '用观察到的现象或计算结果支持你的判断。': 'Support your claim with an observation or a calculation.',
  '作答仅留在当前页面，离开前请自行保存。': 'Your notes stay on this page. Copy them before leaving.',
  '对照答题要点': 'Check your answer against the key points', '考点回顾': 'Review notes',
  '继续学习': 'Keep learning',
  'BioLens · 原创练习与教学示意，非官方 AP 试题。': 'BioLens · Original exercises and teaching models. These are not official AP questions.',
  '用水分子、细胞大小、渗透和钠钾泵模型练习预测、计算与解释。': 'Practice prediction, calculation and explanation with models of water, cell size, osmosis and the sodium–potassium pump.'
});

let en = i18n.language === 'en';
let selection = null;
const t = pair => pair[en ? 1 : 0];
const experiment = el('experiment');
// In these two labs the starting diagram would otherwise give away the prediction.
const preview = key === 'water' || key === 'osmosis';
el('observe').hidden = !preview;
const lab = { water, size, osmosis, pump }[key](experiment, en, preview);
function reveal() {
  if (el('observe').hidden) return;
  el('observe').hidden = true;
  lab.reveal();
}
el('observe').addEventListener('click', () => {
  reveal();
  experiment.querySelector('button').focus({preventScroll:true});
  experiment.scrollIntoView({block:'nearest'});
});
experiment.addEventListener('input', reveal, {once:true});
experiment.addEventListener('click', reveal, {once:true});

for (const id of ids) {
  const a = document.createElement('a');
  a.href = 'review.html?topic=' + id;
  if (id === key) a.setAttribute('aria-current', 'page');
  const code = document.createElement('span');
  code.textContent = topics[id].code;
  a.append(code, document.createElement('strong'));
  el('topics').querySelector('.review-topics').append(a);
}
topic.choices.forEach((_, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.letter = 'ABC'[i];
  b.addEventListener('click', () => {
    selection = i;
    reveal();
    showPrediction();
  });
  el('choices').append(b);
});
topic.criteria.forEach(() => {
  const label = document.createElement('label');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.addEventListener('change', showProgress);
  label.append(box, document.createElement('span'));
  el('criteria').append(label);
});
topic.concepts.forEach(() => el('concepts').append(document.createElement('li')));

function showPrediction() {
  Array.from(el('choices').children).forEach((b, i) => {
    b.textContent = t(topic.choices[i]);
    b.setAttribute('aria-pressed', String(selection === i));
  });
  if (selection === null) return;
  const correct = selection === topic.answer;
  const feedback = el('feedback');
  feedback.hidden = false;
  feedback.classList.toggle('retry', !correct);
  const lead = correct ? t(['预测正确。', 'Correct. ']) : t(['再想一想。', 'Take another look. ']);
  feedback.textContent = lead + t(topic.reason);
}

function showProgress() {
  const count = el('criteria').querySelectorAll(':checked').length;
  el('progress').textContent = (en ? 'Points covered ' : '已涵盖要点 ') + count + ' / ' + topic.criteria.length;
}

function render() {
  document.title = t(topic.name) + ' · AP Biology ' + topic.code + ' · BioLens';
  el('topics').querySelectorAll('strong').forEach((node, i) => node.textContent = t(topics[ids[i]].name));
  el('currentTopic').textContent = t(topic.name);
  el('unit').textContent = t(topic.unit) + ' · ' + t(topic.name);
  el('topicCode').textContent = 'AP Biology · ' + topic.code;
  el('instruction').textContent = t(topic.instruction);
  el('question').textContent = t(topic.title);
  el('prompt').textContent = t(topic.prompt);
  showPrediction();
  el('practiceTitle').textContent = t(topic.practice);
  el('task').textContent = t(topic.task);
  el('objective').textContent = 'AP BIOLOGY  /  ' + topic.objective;
  el('criteria').querySelectorAll('span').forEach((node, i) => node.textContent = t(topic.criteria[i]));
  Array.from(el('concepts').children).forEach((node, i) => node.textContent = t(topic.concepts[i]));
  el('connection').href = topic.link[0];
  el('connection').querySelector('strong').textContent = topic.link[en ? 2 : 1];
  el('next').href = 'review.html?topic=' + next;
  el('next').querySelector('strong').textContent = topics[next].code + '  ' + t(topics[next].name) + ' →';
  showProgress();
}
render();
i18n.subscribe(language => {
  en = language === 'en';
  lab.language(en);
  render();
});
window.addEventListener('pagehide', event => {
  if (!event.persisted) lab.destroy();
});
