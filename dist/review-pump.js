// One illustrated Na⁺/K⁺-ATPase cycle, alongside a qualitative, cell-wide gradient model.
const steps = [
  ['结合 3 个 Na⁺', 'Bind 3 Na⁺',
    '泵向胞内开放，结合 3 个 Na⁺。下一步需要 ATP 提供能量。',
    'The pump opens to the cytoplasm and binds three Na⁺ ions. The next step requires ATP.'],
  ['ATP 水解，泵被磷酸化', 'Phosphorylate the pump',
    '1 个 ATP 水解，磷酸基团转移到泵上，ADP 离开。胞内侧关闭，Na⁺ 暂时被封在泵内。',
    'One ATP is hydrolyzed. A phosphate group attaches to the pump and ADP leaves. The inner gate closes, trapping Na⁺.'],
  ['向胞外释放 Na⁺', 'Release Na⁺ outside',
    '蛋白质改变构象，开口转向胞外。泵对 Na⁺ 的亲和力降低，3 个 Na⁺ 被释放。',
    'The protein changes shape and opens outward. Its affinity for Na⁺ falls, releasing three Na⁺ ions outside.'],
  ['结合 2 个 K⁺', 'Bind 2 K⁺',
    '朝向胞外的泵结合 2 个 K⁺，促使磷酸基团随后脱离。',
    'The outward-facing pump binds two K⁺ ions from outside. This triggers the subsequent release of phosphate.'],
  ['磷酸基团脱离', 'Release phosphate',
    '泵释放无机磷酸，胞外侧关闭。2 个 K⁺ 暂时留在泵中，蛋白质开始恢复原有构象。',
    'The pump releases inorganic phosphate and closes to the outside. Both K⁺ ions are enclosed as the protein returns to its original shape.'],
  ['向胞内释放 K⁺', 'Release K⁺ inside',
    '泵再次向胞内开放，对 K⁺ 的亲和力降低。2 个 K⁺ 进入细胞，这一轮净移出 1 个正电荷。',
    'The pump reopens inward and its affinity for K⁺ falls. Two K⁺ enter the cell. One net positive charge has moved out this cycle.']
];

const naSites = [[285,198],[335,198],[310,243]];
const kSites = [[284,220],[336,220]];
const sodium = [[239,383],[367,390],[299,418]];
const potassium = [[249,61],[385,76]];
const releasedNa = [[237,69],[372,47],[306,84]];
const releasedK = [[252,380],[341,397]];
const ion = (type, [x,y]) => `<g transform="translate(${x} ${y})">
  <circle r="22" fill="url(#bp-${type})" stroke="${type==='Na'?'#ffde97':'#b6ffef'}" stroke-width="1.6"/>
  <text y="6.5" text-anchor="middle" font-size="19" font-weight="750" fill="#092c38">${type}⁺</text>
</g>`;

// The two halves meet at only one gate at a time. The central binding pocket
// is occluded from both sides during the transitions at steps 2 and 5.
function lobe(inward, outward) {
  const t = outward ? 63 : 2, b = inward ? 67 : 2;
  return `M ${-t} 137 C ${-t} 97 -113 99 -114 149
    C -118 178 -98 180 -108 214 C -118 248 -143 268 -117 306
    C -98 334 ${-b} 326 ${-b} 288 Q ${-b} 269 -44 256
    C -70 245 -67 188 -44 176 Q ${-t} 161 ${-t} 137 Z`;
}

function diagram() {
  const lipids = Array.from({length: 30}, (_,i) => 9 + i * 20.8)
    .filter(x => Math.abs(x - 310) > 111 && Math.abs(x - 83) > 25 && Math.abs(x - 537) > 25)
    .map(x => `<g transform="translate(${x} 0)"><path d="M-4 166q-5 13 0 24t0 22M4 166q5 13 0 24t0 22" fill="none" stroke="#6da8ae" stroke-width="3.6" stroke-linecap="round"/><circle cy="158" r="9" fill="url(#bp-head)" stroke="#b5e7de" stroke-width=".8"/></g>`).join('');
  return `<svg viewBox="0 0 620 442" role="img" class="bp-svg">
  <defs>
    <radialGradient id="bp-Na" cx=".32" cy=".2" r=".85"><stop stop-color="#ffebb8"/><stop offset="1" stop-color="#f5af48"/></radialGradient>
    <radialGradient id="bp-K" cx=".33" cy=".2" r=".85"><stop stop-color="#b6ffef"/><stop offset="1" stop-color="#3ad5ba"/></radialGradient>
    <radialGradient id="bp-head" cx=".3" cy=".2" r=".8"><stop stop-color="#b1e1de"/><stop offset="1" stop-color="#517f8c"/></radialGradient>
    <linearGradient id="bp-protein" x1="0" y1="0" x2="1" y2=".8"><stop stop-color="#8bc3e7"/><stop offset=".38" stop-color="#5098bc"/><stop offset=".78" stop-color="#27618e"/><stop offset="1" stop-color="#144264"/></linearGradient>
    <linearGradient id="bp-core" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#508f96" stop-opacity=".4"/><stop offset=".5" stop-color="#163b4c"/><stop offset="1" stop-color="#508f96" stop-opacity=".4"/></linearGradient>
    <g id="bp-row">${lipids}</g>
    <g id="bp-channel" stroke="#8db5bf" stroke-width="1.4" fill="#305868"><rect x="-25" y="143" width="15" height="149" rx="8"/><rect x="10" y="143" width="15" height="149" rx="8"/></g>
  </defs>
  <g opacity=".43">${[[39,87],[143,113],[463,101],[574,71]].map(p=>ion('Na',p)).join('')}
    ${[[43,347],[132,370],[502,394],[570,334]].map(p=>ion('K',p)).join('')}</g>
  <rect y="159" width="620" height="117" fill="url(#bp-core)"/>
  <use href="#bp-row"/><use href="#bp-row" transform="translate(0 435) scale(1 -1)"/>
  <use href="#bp-channel" x="83"/><use href="#bp-channel" x="537"/>
  <g class="bp-leaks">
    <path d="M83 118V320m-11-12 11 12 11-12" fill="none" stroke="#ffc063" stroke-width="4"/>
    <path d="M537 320V118m-11 12 11-12 11 12" fill="none" stroke="#65ebcf" stroke-width="4"/>
    <g class="bp-na-leak">${ion('Na',[83,224])}</g><g class="bp-k-leak">${ion('K',[537,211])}</g>
  </g>
  <g transform="translate(310 0)" stroke-linejoin="round">
    ${[1,-1].map(sign=>`<g transform="scale(${sign} 1)">
      <path class="bp-lobe" fill="url(#bp-protein)" stroke="#a2d2eb" stroke-width="2.5"/>
      <path d="M-90 142Q-77 174 -92 210T-98 282 M-76 172Q-63 192 -78 235" fill="none" stroke="#b9e7ff" stroke-width="6" opacity=".24" stroke-linecap="round"/>
    </g>`).join('')}
  </g>
  <g class="bp-tag" transform="translate(411 303)">
    <circle r="19" fill="#f0d1ff" stroke="#f9eaff" stroke-width="2"/><text text-anchor="middle" y="7" font-weight="750" font-size="20" fill="#5c336f">P</text>
  </g>
  <text class="bp-energy" x="439" y="352" text-anchor="middle" fill="#ead4fc" font-weight="650" font-size="22"></text>
  <g class="bp-ions"></g>
  </svg>`;
}

export function mount(root, en) {
  let english = en, phase = 0, supply = true, strength = 10, timer = null;
  const t = (zh, eng) => english ? eng : zh;
  const $ = selector => root.querySelector(selector);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  root.innerHTML = `<div class="lab-grid bp-pump">
    <div class="lab-scene bp-scene">
      <div class="bp-legend"><span class="bp-out"></span><span class="bp-na"></span></div>
      ${diagram()}
      <div class="bp-legend"><span class="bp-in"></span><span class="bp-k"></span></div>
      <div class="bp-gradient"><div><span class="bp-meter-name"></span><strong class="bp-strength"></strong></div>
        <div class="bp-track" aria-hidden="true"><div></div></div>
      </div>
    </div>
    <div class="lab-controls bp-controls">
      <h2 class="bp-heading"></h2>
      <div class="lab-field">
        <strong class="bp-atp"></strong>
        <div class="lab-segment" role="group">
          <button type="button" data-pump="on"></button><button type="button" data-pump="off"></button>
        </div>
      </div>
      <div>
        <div class="bp-steps" aria-hidden="true">${'<i></i>'.repeat(6)}</div>
        <div class="bp-copy" aria-live="polite" aria-atomic="true">
          <div class="bp-count"></div>
          <strong class="bp-title"></strong><p class="bp-info"></p>
        </div>
      </div>
      <div class="bp-actions">
        <button type="button" data-pump="play" class="lab-action"></button>
        <button type="button" data-pump="step"></button>
        <button type="button" data-pump="reset"></button>
      </div>
      <div class="lab-readout bp-result"></div>
      <p class="lab-note bp-note"></p>
    </div>
  </div>`;

  const control = name => $(`[data-pump="${name}"]`);
  const waiting = () => !supply && phase === 0;
  const done = () => waiting() && strength <= 1;
  function drawPhase(animate) {
    const path = lobe(phase === 0 || phase === 5, phase === 2 || phase === 3);
    root.querySelectorAll('.bp-lobe').forEach(node=>node.setAttribute('d',path));
    $('.bp-tag').setAttribute('opacity', phase >= 1 && phase <= 3 ? 1 : 0);
    $('.bp-energy').textContent = [supply?'ATP':'', 'ADP', '', '', 'Pᵢ', ''][phase];
    const targets = [naSites, naSites, releasedNa, kSites, kSites, releasedK][phase];
    const sources = [sodium, null, naSites, potassium, null, kSites][phase];
    const ions = $('.bp-ions');
    ions.innerHTML = targets.map(p=>ion(phase < 3 ? 'Na' : 'K',p)).join('');
    if (animate && sources && !motion.matches) {
      [...ions.children].forEach((g,i)=>{
        const [x,y] = sources[i], [tx,ty] = targets[i];
        g.animate([{transform:`translate(${x}px,${y}px)`},{transform:`translate(${tx}px,${ty}px)`}],
          {duration:680,delay:100+i*65,fill:'backwards',easing:'ease-in-out'});
      });
    }
  }
  function update() {
    const stopped = waiting();
    const exhausted = done();
    const running = timer !== null;
    const title = stopped ? t('泵已停止','Pump stopped') : steps[phase][english?1:0];
    const info = stopped
      ? t('没有新的 ATP，泵无法开始下一次磷酸化。在这个模型中，Na⁺ 经通道净流入，K⁺ 经通道净流出。',
          'Without fresh ATP the pump cannot phosphorylate again. Here, Na⁺ leaks in and K⁺ leaks out through separate channels.')
      : steps[phase][english?3:2];
    const status = strength >= 8 ? t('强','Strong') : strength >= 4 ? t('中等','Moderate') : t('弱','Weak');
    const set = (selector, value) => {
      const node = $(selector);
      if (node.textContent !== value) node.textContent = value;
    };
    set('.bp-heading', t('钠钾泵的工作循环','The pump cycle'));
    set('.bp-atp', t('ATP 供应','ATP supply'));
    $('.bp-controls .lab-segment').setAttribute('aria-label', $('.bp-atp').textContent);
    control('on').textContent = t('供应','On');
    control('off').textContent = t('停止供应','Off');
    control('on').setAttribute('aria-pressed', String(supply));
    control('off').setAttribute('aria-pressed', String(!supply));
    set('.bp-count', stopped ? t('被动泄漏','Passive leak') : t(`第 ${phase+1} / 6 步`,`Step ${phase+1} of 6`));
    set('.bp-title',title);
    set('.bp-info',info);
    root.querySelectorAll('.bp-steps i').forEach((el,i)=>el.classList.toggle('bp-filled',!stopped && i<=phase));
    control('play').textContent = running ? t('暂停','Pause') : t('播放','Play');
    control('step').textContent = t('下一步','Step');
    control('reset').textContent = t('重置','Reset');
    const playButton = control('play');
    const stepButton = control('step');
    if (exhausted && [playButton, stepButton].includes(document.activeElement)) {
      control('on').focus({preventScroll:true});
    }
    playButton.disabled = stepButton.disabled = exhausted;
    set('.bp-out', t('细胞外','Outside'));
    set('.bp-in',t('细胞内','Inside'));
    set('.bp-na', t('Na⁺ 钠离子','Na⁺  Sodium'));
    set('.bp-k',t('K⁺ 钾离子','K⁺  Potassium'));
    set('.bp-meter-name',t('跨膜浓度梯度','Concentration gradients'));
    set('.bp-strength',status);
    $('.bp-track div').style.width = `${strength*10}%`;
    $('.bp-svg').setAttribute('aria-label',t('钠钾泵膜截面，上方为胞外，下方为胞内。','Pump cross section, outside above and cytoplasm below. ') + title);
    $('.bp-leaks').setAttribute('opacity', String(.4 + .06*strength));
    $('.bp-scene').classList.toggle('bp-flow', running);
    set('.bp-result', supply
      ? t('每轮消耗 1 个 ATP，泵出 3 个 Na⁺、泵入 2 个 K⁺。许多泵补偿持续的被动泄漏，维持胞外高 Na⁺、胞内高 K⁺。','Each cycle uses one ATP to pump 3 Na⁺ out and 2 K⁺ in. Many pumps offset ongoing passive leaks, keeping Na⁺ high outside and K⁺ high inside.')
      : !stopped ? t('这一轮已消耗 ATP，可完成到释放 K⁺ 为止。下一轮磷酸化需要新的 ATP。','ATP was already used for this cycle, so it can finish by releasing K⁺. The next phosphorylation step needs fresh ATP.')
      : exhausted ? t('梯度已经减弱。重新供应 ATP，观察许多泵如何逐渐重建梯度。','The gradients are weaker. Restore ATP to see the pumps gradually rebuild them.')
      : t('原有的梯度不会瞬间消失。失去泵的补偿后，被动泄漏会逐渐减小浓度差。','Existing gradients persist at first. Without pumping to offset passive leaks, concentration differences gradually decrease.'));
    set('.bp-note',t('膜两侧的箭头表示离子通过独立的漏通道移动。条带表示整个细胞的浓度差趋势，图标和时间均为示意。','The side arrows show ions moving through separate leak channels. The bar shows the cell-wide gradient trend. The icons and timing are illustrative.'));
  }

  function pause() {
    clearInterval(timer);
    timer = null;
  }
  function advance() {
    // A phosphorylated pump can finish this cycle after ATP supply is cut.
    if (!waiting()) {
      phase = (phase + 1) % steps.length;
      drawPhase(!waiting());
    }
    strength = Math.max(1,Math.min(10,strength + (supply ? 1 : -1)));
    if (done()) pause();
    update();
  }
  function play() {
    if (timer === null && !done()) timer = setInterval(advance, 1750);
  }
  function handle(event) {
    const action = event.target.closest('[data-pump]')?.dataset.pump;
    if (!action) return;
    if (action === 'step') {
      pause();
      advance();
      return;
    }
    if (action === 'reset') {
      pause();
      phase = 0;
      supply = true;
      strength = 10;
      drawPhase(false);
    } else if (action === 'play') {
      if (timer === null) play();
      else pause();
    } else {
      if (supply === (action === 'on')) return;
      supply = action === 'on';
      if (phase === 0) $('.bp-energy').textContent = supply ? 'ATP' : '';
      play();
    }
    update();
  }
  function hide() {
    if (document.hidden) { pause(); update(); }
  }
  root.addEventListener('click',handle);
  document.addEventListener('visibilitychange',hide);
  drawPhase(false);
  update();
  return {
    language(isEnglish) { english = isEnglish; update(); },
    destroy() {
      pause();
      root.removeEventListener('click',handle);
      document.removeEventListener('visibilitychange',hide);
      root.replaceChildren();
    }
  };
}
