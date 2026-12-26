// The O–H bond angle is preserved. Distance and orientation are qualitative.
const atom = (type, x, y, below = false) => {
  const oxygen = type === 'O';
  const r = oxygen ? 44 : 27;
  return `<g transform="translate(${x} ${y})">
    <circle r="${r+6}" fill="${oxygen?'#ff8776':'#b6e6ff'}" opacity=".075"/>
    <circle r="${r}" fill="url(#water-${type})" stroke="${oxygen?'#ffac9d':'#b6ebff'}" stroke-width="1.4"/>
    <ellipse cx="${-r*.24}" cy="${-r*.55}" rx="${r*.35}" ry="${r*.16}" fill="#fff" opacity=".32" transform="rotate(-22)"/>
    <text class="water-symbol" fill="${oxygen?'white':'#15384b'}" font-size="${oxygen?30:22}" y="2">${type}</text>
    <text class="water-charge" fill="${oxygen?'#ffb397':'#c0edff'}" y="${(below?1:-1)*(r+21)}">δ${oxygen?'−':'+'}</text>
  </g>`;
};

function molecule(x, y, angles) {
  const points = angles.map(a => [80*Math.cos(a*Math.PI/180),80*Math.sin(a*Math.PI/180)]);
  return `<g transform="translate(${x} ${y})">
    ${points.map(([dx,dy]) => `<line x2="${dx}" y2="${dy}" stroke="#729ba4" stroke-width="17"/>
       <line x2="${dx}" y2="${dy}" stroke="#d2eae5" stroke-width="9"/>`).join('')}
    ${atom('O', 0, 0, angles[0] === 0)}
    ${points.map(([dx,dy])=>atom('H',dx,dy,dy>1)).join('')}
  </g>`;
}

export function mount(root, en, preview = false) {
  let turned = false, distance = 18, charges = true;
  const t = (zh, english) => en ? english : zh;
  const get = id => root.querySelector('[data-water="' + id + '"]');
  root.innerHTML = `<div class="lab-grid water-grid">
    <div class="lab-scene water-scene">
      <div class="water-mast"><strong>H₂O · H₂O</strong><span data-water="status" aria-live="polite"></span></div>
      <svg class="water-svg" viewBox="0 0 640 330" role="img" data-water="scene">
        <defs>
          <radialGradient id="water-O" cx=".33" cy=".24" r=".8">
            <stop stop-color="#ffc2a3"/><stop offset=".5" stop-color="#e96b54"/><stop offset=".83" stop-color="#a13432"/><stop offset="1" stop-color="#ce7060"/>
          </radialGradient>
          <radialGradient id="water-H" cx=".33" cy=".23" r=".8">
            <stop stop-color="#fff"/><stop offset=".42" stop-color="#d3f2ff"/><stop offset=".9" stop-color="#79acc4"/><stop offset="1" stop-color="#a6ddea"/>
          </radialGradient>
          <radialGradient id="water-halo"><stop stop-color="#68f7d7" stop-opacity=".24"/><stop offset="1" stop-color="#64dabe" stop-opacity="0"/></radialGradient>
        </defs>
        <g data-water="pair"></g>
      </svg>
      <div class="water-legend"><span data-water="solid"></span><span data-water="dash"></span></div>
    </div>
    <div class="lab-controls">
      <h2 data-water="heading"></h2>
      <div class="lab-field">
        <span data-water="orient"></span>
        <div class="lab-segment" data-water="options" role="group">
          <button type="button" data-water="align"></button>
          <button type="button" data-water="turn"></button>
        </div>
      </div>
      <label class="lab-field">
        <span class="water-row"><span data-water="distance"></span><output data-water="rangeText"></output></span>
        <input type="range" data-water="gap" min="0" max="100" value="18">
      </label>
      <label class="water-charges"><input type="checkbox" data-water="charges" checked><span data-water="label"></span></label>
      <button type="button" class="lab-action" data-water="reset"></button>
      <p class="lab-note" data-water="note"></p>
    </div>
  </div>
  <div class="lab-readout water-readout" data-water="result" role="status"></div>`;

  function update() {
    const far = distance > 44;
    const bonded = !turned && !far;
    const offset = 108 + distance * .78;
    const left = 320 - offset, right = 320 + offset;
    const status = preview ? t('观察部分电荷','Compare partial charges') : bonded ? t('可形成氢键','Hydrogen bond possible')
      : far ? t('相距较远','Too far apart') : t('取向不合适','Unfavorable orientation');
    const bond = bonded && !preview ? `<ellipse cx="360" cy="165" rx="115" ry="84" fill="url(#water-halo)"/>
      <line x1="${left+111}" x2="${right-48}" y1="165" y2="165" stroke="#ffcf7f" stroke-width="4" stroke-dasharray="7 6" stroke-linecap="round"/>` : '';
    get('pair').innerHTML = bond + molecule(left,165,[0,-104.5]) +
      molecule(right,165,turned ? [75.5,180] : [-52.25,52.25]);
    get('scene').classList.toggle('hide-charge',!charges);
    get('scene').setAttribute('aria-label',
      t('两个折线形水分子。','Two bent water molecules. ') + status +
      (charges ? t('。氧带部分负电，氢带部分正电。','. O is partially negative and H is partially positive.') : ''));
    get('status').textContent = status;
    get('result').hidden = preview;
    get('dash').hidden = preview;
    get('rangeText').textContent = far ? t('远','Far') : t('近','Near');
    get('gap').setAttribute('aria-valuetext', get('rangeText').textContent + ' · ' + distance + '/100');
    get('align').setAttribute('aria-pressed',String(!turned));
    get('turn').setAttribute('aria-pressed',String(turned));
    get('result').textContent = far
      ? t('两个分子拉开后，分子间的氢键不再显示。每个水分子内部的两条 O–H 极性共价键仍然完整。','Pulling the molecules apart removes the hydrogen bond in this model. Both polar covalent O–H bonds within each molecule remain intact.')
      : turned
        ? t('两个带部分正电的氢相对，不能在这对氢原子之间形成氢键。改变取向，让一个氢朝向另一个分子的氧。','The two facing hydrogens are both partially positive. They cannot form a hydrogen bond with each other. Turn one H toward the other molecule’s O.')
        : t('虚线连接一个分子的氢与另一个分子的氧。靠近并且取向合适时，水分子之间可以形成氢键。拉开它们，看看哪些键依然存在。','The dotted line connects H on one molecule to O on another. A hydrogen bond can form when they are close and aligned. Pull them apart and see which bonds remain.');
  }
  function language(english) {
    en = english;
    get('heading').textContent = t('分子的相对位置','Position and orientation');
    get('solid').textContent = t('极性共价键','Polar covalent bond');
    get('dash').textContent = t('氢键','Hydrogen bond');
    get('orient').textContent = t('右侧水分子的取向','Orientation of the right molecule');
    get('options').setAttribute('aria-label', get('orient').textContent);
    get('align').textContent = t('氢朝向氧','H facing O');
    get('turn').textContent = t('氢朝向氢','H facing H');
    get('distance').textContent = t('分子间距','Separation');
    get('label').textContent = t('显示部分电荷 δ⁺ 和 δ⁻','Show partial charges δ⁺ and δ⁻');
    get('reset').textContent = t('重置分子位置','Reset molecules');
    get('note').textContent = t('水分子键角约为 104.5°。间距仅用于比较远近，虚线的显示范围不代表真实成键阈值。','The bond angle is about 104.5°. Separation is illustrative. The dotted line does not indicate a measured bonding threshold.');
    update();
  }
  get('gap').oninput = event => { distance = Number(event.target.value); update(); };
  get('align').onclick = () => { turned = false; update(); };
  get('turn').onclick = () => { turned = true; update(); };
  get('charges').onchange = event => { charges = event.target.checked; update(); };
  get('reset').onclick = () => {
    turned = false;
    get('gap').value = distance = 18;
    get('charges').checked = charges = true;
    update();
  };
  language(en);
  return { language, reveal() { preview = false; update(); }, destroy() { root.replaceChildren(); } };
}
