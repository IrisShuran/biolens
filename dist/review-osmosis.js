// AP Biology 2.7 · Initial water flux across a membrane impermeable to sucrose.
const RT = 0.0831 * 298; // L·bar/mol, i = 1
const start = () => ({ plant: false, inside: .30, outside: .10, pressure: 0, after: false });
const fixed = n => (Math.abs(n) < .005 ? 0 : n).toFixed(2).replace('-', '−');
const balancePressure = s => (s.inside - s.outside) * RT;

function potentials(s) {
  const psiIn = -s.inside * RT + s.pressure;
  const psiOut = -s.outside * RT;
  const difference = psiOut - psiIn;
  return { psiIn, psiOut, difference, flow: Math.abs(difference) < 1e-8 ? 0 : Math.sign(difference) };
}

function formatDifference(difference, flow) {
  if (flow && Math.abs(difference) < .005) return difference.toPrecision(2).replaceAll('-', '−');
  return fixed(difference);
}

// A fixed field keeps the same particles visible while the user changes concentration.
function particles(count, inside, plant) {
  const marks = [];
  for (let i = 1; marks.length < count && i < 1000; i++) {
    const x = (i * .754877666 % 1 - .5) * (inside ? 200 : 560);
    const y = (i * .56984029 % 1 - .5) * (inside ? 188 : 320);
    if (inside ? Math.hypot(x, y) > 93 || (plant ? Math.abs(x - 10) < 42 && Math.abs(y) < 14 : Math.hypot(x + 31, y - 16) < 36)
               : plant ? Math.abs(x) < 162 && Math.abs(y) < 138 : Math.hypot(x, y) < 147) continue;
    marks.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${2.6 + i % 3 * .45}"/>`);
  }
  return `<g fill="#ffcb76" stroke="#ffebaf" stroke-width=".75">${marks.join('')}</g>`;
}

function scene(s, flow, label, t, preview) {
  const plant = s.plant;
  const effect = s.after ? flow : 0;
  const shrink = plant && effect < 0 && s.outside > s.inside;
  const scale = plant ? (shrink ? .77 : 1) : 1 + effect * .21;
  const vacuoleScale = effect > 0 ? 1.04 : effect < 0 ? .8 : .92;
  const edge = (plant ? 131 : 106) * scale;
  const path = plant
    ? '<rect x="-131" y="-108" width="262" height="216" rx="48"/>'
    : '<circle r="106"/>';
  const arrow = (dir, y) => {
    const a = dir > 0 ? 228 : edge - 17;
    const b = dir > 0 ? edge - 17 : 228;
    return `<g transform="translate(0 ${y})" stroke="#adf8ff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path class="osm-flow" d="M${a} 0 H${b}" stroke-dasharray="7 8"/>
      <path d="M${b + 10 * dir} -8 L${b} 0 l${10 * dir} 8"/>
    </g>`;
  };
  const arrows = preview ? '' : flow ? arrow(flow, 0) : arrow(1, -15) + arrow(-1, 15);
  return `<svg class="osm-model" viewBox="0 0 560 320" role="img" aria-label="${label}">
    <defs>
      <radialGradient id="osm-cyt" cx=".38" cy=".29" r=".75">
        <stop stop-color="#43cabb" stop-opacity=".62"/><stop offset=".62" stop-color="#0d817e" stop-opacity=".65"/><stop offset=".96" stop-color="#09505b"/><stop offset="1" stop-color="#5edbc2"/>
      </radialGradient>
      <radialGradient id="osm-core" cx=".33" cy=".25" r=".8">
        <stop stop-color="#c2d3fa"/><stop offset=".55" stop-color="#688fc0"/><stop offset="1" stop-color="#2d487b"/>
      </radialGradient>
    </defs>
    <g transform="translate(280 160)">
      ${particles(Math.round(s.outside * 180), false, plant)}
      ${plant ? '<rect x="-140" y="-117" width="280" height="234" rx="57" stroke="#59886b" stroke-width="15" fill="#194a48"/><rect x="-140" y="-117" width="280" height="234" rx="57" stroke="#c6e395" stroke-width="6" fill="none"/>' : ''}
      <g style="--osm-scale:${scale}" class="osm-membrane">
        <g fill="url(#osm-cyt)" stroke="#94f5dc" stroke-width="3">${path}</g>
        <g fill="none" stroke="#97f9e1" stroke-width="5" stroke-dasharray="1 4" transform="scale(.956)" opacity=".53">${path}</g>
        ${plant ? `<rect x="-92" y="-87" width="200" height="168" rx="53" transform="scale(${vacuoleScale})" fill="#13496a" fill-opacity=".68" stroke="#8acadd" stroke-width="2"/>
          <text x="10" y="7" text-anchor="middle" font-size="17" fill="#e5fcff">${t('液泡','Vacuole')}</text>
          <g fill="#72c887" stroke="#c4e988" stroke-width="1.6">
            <ellipse cx="-110" cy="-43" rx="8" ry="20"/><ellipse cx="69" cy="92" rx="19" ry="7"/><ellipse cx="-44" cy="-95" rx="17" ry="6"/>
          </g>` : ''}
        <g transform="${plant ? 'translate(-94,51) scale(.69)' : 'translate(-31,16)'}">
          <circle r="31" fill="url(#osm-core)" stroke="#b6caff" stroke-width="2"/><circle cx="6" cy="5" r="12" fill="#404785" opacity=".82"/>
          <path d="M-21 -5 Q-13 -24 5 -19" stroke="#d0eaff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".55"/>
        </g>
        ${particles(Math.round(s.inside * 90), true, plant)}
      </g>
      ${arrows}<g transform="scale(-1 1)">${arrows}</g>
      <g fill="#b9f5ff" font-size="18" text-anchor="middle" font-weight="600">
        <text x="-206" y="-34">H₂O</text><text x="206" y="-34">H₂O</text>
      </g>
    </g></svg>`;
}

// Illustrative, independent data. Each sample starts at 10.0 g.
const masses = [11.2, 10.8, 10.3, 9.7, 9.3, 9.0];
const changes = masses.map(m => Math.round((m - 10) * 10));
function graph(values, t) {
  const x = i => 57 + i * 77;
  const y = p => 145 - p * 7;
  const known = values.map((value, i) => value !== null ? `${x(i)},${y(value)}` : '');
  const complete = known.every(Boolean);
  return `<svg viewBox="0 0 480 300" role="img" aria-label="${t('蔗糖浓度与质量变化率，数据见表格','Sucrose concentration and mass change. Values are in the table.')}">
    <g font-size="15" fill="currentColor">
      <text x="16" y="20">${t('质量变化率','Mass change')} (%)</text>
      ${[-15,-10,-5,0,5,10,15].map(n => `<path d="M57 ${y(n)}H450" stroke="${n ? '#d6e3e1' : '#426b70'}" stroke-dasharray="${n ? '4 4':'none'}"/>
        <text x="45" y="${y(n) + 5}" text-anchor="end">${n}</text>`).join('')}
      <path d="M57 35V250H450" fill="none" stroke="#426b70"/>
      ${values.map((v, i) => `<text x="${x(i)}" y="271" text-anchor="middle">${(i / 10).toFixed(1)}</text>`).join('')}
      <text x="250" y="295" text-anchor="middle">${t('外液蔗糖浓度','External sucrose concentration')} (mol/L)</text>
    </g>
    ${complete ? `<polyline points="${known.join(' ')}" fill="none" stroke="#077d70" stroke-width="3"/>` : ''}
    ${values.map((v, i) => v === null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="6" fill="#077d70" stroke="white" stroke-width="2"/>`).join('')}
  </svg>`;
}

export function mount(root, en, preview = false) {
  const t = (zh, english) => en ? english : zh;
  let state = start();
  const answers = ['', '', ''];
  let checked = false;
  const get = name => root.querySelector(`[data-osm="${name}"]`);
  const calcRow = (key, title, value) => `<label class="lab-field osm-field">
    <span>${title} <output data-osm="${key}Value"></output></span>
    <input data-osm="${key}" type="range" min="${key === 'pressure' ? '0' : '0.05'}" max="${key === 'pressure' ? '10' : '0.45'}" step="${key === 'pressure' ? 'any' : '.01'}" value="${value}" aria-label="${title}">
  </label>`;
  function draw() {
    const { psiIn, psiOut, difference, flow } = potentials(state);
    const { plant, after, inside, outside, pressure } = state;
    const direction = flow > 0 ? t('水净流入','Net flow in') : flow < 0 ? t('水净流出','Net flow out') : t('水无净移动','No net flow');
    // A plant cell can have different water potentials at equal solute concentrations.
    const solutionLabel = plant
      ? inside > outside ? t('外液蔗糖浓度较低','Lower sucrose concentration outside')
        : inside < outside ? t('外液蔗糖浓度较高','Higher sucrose concentration outside')
          : t('内外蔗糖浓度相同','Equal sucrose concentrations')
      : inside > outside ? t('外液低渗','Hypotonic solution')
        : inside < outside ? t('外液高渗','Hypertonic solution')
          : t('外液等渗','Isotonic solution');
    const result = !flow
      ? t('水仍双向移动，细胞体积保持稳定。','Water moves both ways. Cell volume stays steady.')
      : plant
        ? flow > 0 ? t('水进入液泡，膨压升高。细胞壁限制膨胀。','Water enters the vacuole. Turgor rises, and the wall limits expansion.')
          : outside > inside ? t('细胞失水。膨压降至零后继续失水，可能出现质壁分离。','Water leaves. Further loss after turgor reaches zero can pull the membrane away from the wall.')
          : t('膨压使水流出，膨压随之降低。水势相等时不再有净流动。','Turgor drives water out and falls until the water potentials balance.')
        : flow > 0 ? t('细胞吸水膨胀。若持续吸水，细胞可能破裂。','The cell swells. Continued influx may cause lysis.')
          : t('细胞失水，体积缩小。','The cell loses water and shrinks.');
    for (const key of ['inside','outside','pressure']) {
      const unit = key === 'pressure' ? 'bar' : 'M';
      get(key + 'Value').textContent = fixed(state[key]) + ' ' + unit;
      get(key).setAttribute('aria-valuetext', fixed(state[key]) + ' ' + unit);
    }
    get('plantTools').hidden = !plant;
    get('balance').disabled = outside > inside;
    get('balance').textContent = outside > inside ? t('正膨压无法抵消外流','Positive pressure cannot stop this outflow') : t('设为平衡膨压','Set balancing pressure');
    for (const [key, selected] of [['plant', plant], ['animal', !plant], ['after', after], ['before', !after]]) {
      get(key).setAttribute('aria-pressed', String(selected));
    }
    const cell = plant ? t('植物细胞','Plant cell') : t('动物细胞','Animal cell');
    get('model').innerHTML = scene(state, flow, preview ? cell : cell + ' · ' + direction + (after ? ' · ' + result : ''), t, preview);
    get('tone').textContent = preview ? cell : solutionLabel;
    get('direction').textContent = preview ? t('比较两侧水势','Compare water potentials') : direction;
    get('interpretation').hidden = preview;
    root.querySelector('.osm-key span:last-child').hidden = preview;
    get('in').textContent = fixed(psiIn);
    get('out').textContent = fixed(psiOut);
    get('diff').textContent = formatDifference(difference, flow);
    get('equation').textContent = `Ψ${t('内','in')} = −1 × 0.0831 × 298 × ${inside.toFixed(2)} + ${fixed(pressure)} ≈ ${fixed(psiIn)} bar`;
    get('equationOut').textContent = `Ψ${t('外','out')} = −1 × 0.0831 × 298 × ${outside.toFixed(2)} + 0 ≈ ${fixed(psiOut)} bar`;
    get('interpretation').textContent = (flow ? t('水由高水势一侧净流向低水势一侧。','Net flow is from higher to lower water potential. ') : t('内外水势相等。','The water potentials are equal. ')) + result;
  }

  function drawPlot() {
    const right = (i, expected) => answers[i].trim() !== '' && Math.abs(Number(answers[i]) - expected) < 1e-7;
    const filled = [right(0, changes[2]), right(1, changes[3])];
    const values = changes.map((v, i) => (i === 2 || i === 3) && !filled[i - 2] ? null : v);
    get('graph').innerHTML = graph(values, t);
    get('zero').disabled = !filled.every(Boolean);
    const feedback = get('hint');
    for (const [i, key] of ['a', 'b', 'zero'].entries()) {
      const valid = i < 2 ? filled[i] : right(2, .25);
      get(key).setAttribute('aria-invalid', String(checked && !valid && !get(key).disabled));
    }
    if (!filled.every(Boolean)) {
      feedback.textContent = checked
        ? t('先用末质量减去 10.0 g，再除以 10.0 g 并乘以 100%。失去质量时要保留负号。','Subtract 10.0 g from the final mass, divide by 10.0 g, then multiply by 100%. Use a minus sign for mass loss.')
        : t('算出两组质量变化率，正确的数据点会出现在图中。','Calculate both missing percentages. Correct points appear on the graph.');
    } else {
      feedback.textContent = right(2, .25)
        ? t('正确。0.25 M 时估计质量变化为零，说明在这组条件下组织与外液的水势近似相等。','Correct. At about 0.25 M, zero mass change suggests that the tissue and solution have similar water potentials under these conditions.')
        : checked ? t('在 +3% 与 −3% 之间做线性插值，找出曲线与 0% 水平线的交点。','Interpolate between +3% and −3%. Where does the line cross 0%?')
          : t('两点正确。用相邻数据点之间的直线估算质量变化为零时的外液浓度。','Both points are correct. Estimate the concentration at zero mass change using the line between adjacent points.');
    }
  }

  function render() {
    root.innerHTML = `<div class="lab-grid osm-grid">
      <div class="lab-scene osm-scene">
        <div class="osm-scene-head"><span data-osm="tone"></span><strong data-osm="direction"></strong></div>
        <div data-osm="model"></div>
        <div class="osm-key"><span>${t('不透膜的蔗糖','Nonpenetrating sucrose')}</span><span>${t('初始水流','Initial water flow')}</span></div>
        <div class="lab-segment osm-phases" role="group" aria-label="${t('观察阶段','Observation phase')}">
          <button type="button" data-osm="before">${t('初始状态','Initial state')}</button>
          <button type="button" data-osm="after">${t('变化趋势','Predicted change')}</button>
        </div>
      </div>
      <div class="lab-controls">
        <h2>${t('细胞内外的条件','Cell and solution')}</h2>
        <div class="lab-segment" role="group" aria-label="${t('细胞类型','Cell type')}">
          <button type="button" data-osm="animal">${t('动物细胞','Animal cell')}</button>
          <button type="button" data-osm="plant">${t('植物细胞','Plant cell')}</button>
        </div>
        ${calcRow('inside', t('胞内蔗糖浓度','Sucrose inside'), state.inside)}
        ${calcRow('outside', t('外液蔗糖浓度','Sucrose outside'), state.outside)}
        <div data-osm="plantTools" hidden>
          ${calcRow('pressure', t('初始膨压','Initial turgor'), state.pressure)}
          <button class="osm-link" type="button" data-osm="balance"></button>
        </div>
        <div class="lab-stats osm-stats">
          <div><span>Ψ${t('内','in')}</span><strong data-osm="in"></strong></div>
          <div><span>Ψ${t('外','out')}</span><strong data-osm="out"></strong></div>
          <div><span>${t('外 − 内','Out − in')}</span><strong data-osm="diff"></strong></div>
        </div>
        <p class="lab-note">${t('初始水势单位为 bar，温度为 25 °C，外液压强势为 0。箭头表示初始净移动方向，形态变化是定性示意。','Initial water potentials are in bar at 25 °C. External pressure potential is zero. Arrows show the initial direction of net water movement. Shape changes are qualitative.')}</p>
        <button type="button" class="osm-link" data-osm="reset">${t('重置细胞条件','Reset cell conditions')}</button>
      </div>
    </div>
    <div class="lab-readout osm-readout">
      <p data-osm="interpretation" aria-live="polite"></p>
      <details><summary>${t('查看水势计算','Show water potential calculations')}</summary>
        <p>Ψ = Ψs + Ψp &nbsp; · &nbsp; Ψs = −iCRT</p>
        <p data-osm="equation"></p><p data-osm="equationOut"></p>
        <p>${t('蔗糖不解离，i = 1。C 的单位为 mol/L，R = 0.0831 L·bar/(mol·K)，T = 298 K。一般显示两位小数，接近零的非零水势差会显示更多位数。','Sucrose does not dissociate, so i = 1. C is in mol/L, R = 0.0831 L·bar/(mol·K), and T = 298 K. The display normally uses two decimal places and shows more digits for small nonzero differences.')}</p>
      </details>
    </div>
    <section class="osm-practice" aria-labelledby="osm-plot-title">
      <h3 id="osm-plot-title">${t('从质量变化估算平衡浓度','Estimate the equilibrium concentration')}</h3>
      <p>${t('六份植物组织样品的初始质量均为 10.0 g，在不同浓度的蔗糖溶液中浸泡相同时间。下表是这道独立练习的教学示例数据。','Six plant tissue samples, each initially 10.0 g, were soaked for the same amount of time in sucrose solutions of different concentrations. The table shows illustrative data for this separate exercise.')}</p>
      <div class="osm-plot-grid">
        <table><thead><tr><th scope="col">${t('蔗糖','Sucrose')} (M)</th><th scope="col">${t('末质量','Final mass')} (g)</th><th scope="col">${t('变化','Change')} (%)</th></tr></thead>
          <tbody>${masses.map((mass,i) => `<tr><th scope="row">${(i/10).toFixed(2)}</th><td>${mass.toFixed(1)}</td>
          <td>${i === 2 || i === 3 ? `<input type="number" step="any" aria-label="${(i/10).toFixed(2)} M ${t('质量变化率','mass change')} (%)" data-osm="${i === 2 ? 'a' : 'b'}">` : (changes[i] > 0 ? '+' : '') + changes[i]}</td></tr>`).join('')}</tbody>
        </table>
        <div data-osm="graph"></div>
      </div>
      <div class="osm-answers">
        <label>${t('质量变化为零时的浓度','Concentration at zero mass change')} (M) <input data-osm="zero" type="number" step="any" min="0" max=".5" disabled></label>
        <button type="button" class="lab-action" data-osm="check">${t('检查答案','Check answers')}</button>
        <button type="button" class="osm-link" data-osm="clear">${t('重新练习','Try again')}</button>
      </div>
      <p class="lab-note" data-osm="hint" aria-live="polite"></p>
    </section>`;
    ['a','b','zero'].forEach((key, i) => { get(key).value = answers[i]; });
    draw();
    drawPlot();
  }
  function input(event) {
    const key = event.target.dataset.osm;
    if (['inside', 'outside', 'pressure'].includes(key)) {
      state[key] = Number(event.target.value);
      draw();
    } else {
      const at = ['a','b','zero'].indexOf(key);
      if (at < 0) return;
      answers[at] = event.target.value;
      checked = false;
      drawPlot();
    }
  }
  function click(event) {
    switch (event.target.closest('button')?.dataset.osm) {
      case 'plant': state.plant = true; break;
      case 'animal': state.plant = false; state.pressure = 0; get('pressure').value = 0; break;
      case 'after': state.after = true; break;
      case 'before': state.after = false; break;
      case 'balance': state.pressure = balancePressure(state); get('pressure').value = state.pressure; break;
      case 'reset':
        state = start();
        for (const key of ['inside','outside','pressure']) get(key).value = state[key];
        break;
      case 'check': checked = true; drawPlot(); return;
      case 'clear':
        checked = false;
        ['a','b','zero'].forEach((key, i) => { answers[i] = ''; get(key).value = ''; });
        drawPlot();
        get('a').focus();
        return;
      default: return;
    }
    draw();
  }
  root.addEventListener('input', input);
  root.addEventListener('click', click);
  render();
  return {
    reveal() { preview = false; draw(); },
    language(isEnglish) {
      const expanded = root.querySelector('.osm-readout details').open;
      en = isEnglish;
      render();
      root.querySelector('.osm-readout details').open = expanded;
    },
    destroy() {
      root.removeEventListener('input', input);
      root.removeEventListener('click', click);
      root.replaceChildren();
    }
  };
}
