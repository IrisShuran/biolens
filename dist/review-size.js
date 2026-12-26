// AP Biology 2.2. The size parameter is the original cube edge or sphere diameter.
// The same orthographic scale is used before and after separating the eight cells.
const startYaw = -0.57;
const startPitch = 0.42;
const signs = [-1, 1];
const corners = signs.flatMap(x => signs.flatMap(y => signs.map(z => [x, y, z])));
const number = n => String(Number(n.toFixed(3)));

function measurements(size, sphere, split) {
  const n = split ? 8 : 1;
  const d = size / (split ? 2 : 1);
  const r = d / 2;
  const area = n * (sphere ? 4 * Math.PI * r ** 2 : 6 * d ** 2);
  const volume = n * (sphere ? 4 * Math.PI * r ** 3 / 3 : d ** 3);
  return { n, length: sphere ? r : d, area, volume, ratio: area / volume };
}

// Rotate a 3D point around the vertical axis and then tilt towards the viewer.
function projection(yaw, pitch) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const u = Math.cos(pitch), v = Math.sin(pitch);
  return ([x, y, z]) => {
    const depth = z * c - x * s;
    return [x * c + z * s, y * u + depth * v, depth * u - y * v];
  };
}

function path(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
}

function cube(ctx, rotate, radius, position) {
  const project = p => rotate(p).map(v => v * radius);
  for (let axis = 0; axis < 3; axis++) {
    for (const side of signs) {
      const normal = [0, 0, 0];
      normal[axis] = side;
      const [nx, ny, nz] = rotate(normal);
      if (nz < 0.001) continue;
      // A face that pointed towards the centre of the original cube is newly exposed.
      const fresh = side * position[axis] < 0;
      const point = (a, b) => {
        const p = normal.slice();
        p[(axis + 1) % 3] = a;
        p[(axis + 2) % 3] = b;
        return project(p);
      };
      const vertices = [point(-1, -1), point(1, -1), point(1, 1), point(-1, 1)];
      path(ctx, vertices);
      const light = (0.52 - 0.32 * ny - 0.16 * nx + 0.09 * nz);
      const fill = ctx.createLinearGradient(-radius, -radius, radius * 0.7, radius * 1.25);
      fill.addColorStop(0, fresh ? '#f8ce81' : '#96f2d7');
      fill.addColorStop(0.56, fresh ? '#d69349' : '#2cb7a9');
      fill.addColorStop(1, fresh ? '#945321' : '#096c77');
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.fillStyle = 'rgba(1,33,52,' + (1 - light) + ')';
      ctx.fill();

      // Fine projected lines make the faces legible during rotation.
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = fresh ? '#fff2cb42' : '#b3fff541';
      ctx.lineWidth = 0.7;
      const divisions = radius > 50 ? 6 : 3;
      ctx.beginPath();
      for (let i = 1; i < divisions; i++) {
        const t = 2 * i / divisions - 1;
        ctx.moveTo(...point(t, -1));
        ctx.lineTo(...point(t, 1));
        ctx.moveTo(...point(-1, t));
        ctx.lineTo(...point(1, t));
      }
      ctx.stroke();
      ctx.restore();
      path(ctx, vertices);
      ctx.strokeStyle = fresh ? '#ffe1a4' : '#9ef4dd';
      ctx.lineWidth = 1.35;
      ctx.stroke();
    }
  }
}

function ball(ctx, rotate, radius) {
  const fill = ctx.createRadialGradient(-0.38 * radius, -0.5 * radius, 0, 0, 0, radius);
  fill.addColorStop(0, '#affce1');
  fill.addColorStop(0.38, '#58d4bb');
  fill.addColorStop(0.82, '#137e82');
  fill.addColorStop(0.965, '#115566');
  fill.addColorStop(1, '#5ac6be');
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, 2 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#aff9e2';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  const arc = (point, color) => {
    ctx.beginPath();
    let visible = false;
    for (let i = 0; i <= 80; i++) {
      const [x, y, z] = rotate(point(i * Math.PI / 40));
      if (z >= 0) {
        if (visible) ctx.lineTo(x * radius, y * radius);
        else ctx.moveTo(x * radius, y * radius);
      }
      visible = z >= 0;
    }
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI / 5;
    arc(t => [Math.cos(t) * Math.cos(a), Math.sin(t), Math.cos(t) * Math.sin(a)], '#ddfff964');
  }
  for (const y of [-0.8, -0.45, 0, 0.45, 0.8]) {
    const k = Math.sqrt(1 - y * y);
    arc(t => [Math.cos(t) * k, y, Math.sin(t) * k], y === 0 ? '#ffdc99' : '#ddfff964');
  }
}

export function mount(root, en) {
  let sphere = false, split = false, size = 2, yaw = startYaw, pitch = startPitch;
  let drag = null, animation = 0, separation = 0;
  const t = (zh, english) => en ? english : zh;
  root.innerHTML = `
    <div class="lab-grid size-lab">
      <div class="lab-scene size-scene">
        <div class="size-top"><strong data-count></strong><span data-measure></span></div>
        <canvas class="size-view" tabindex="0" role="img"></canvas>
        <div class="size-foot">
          <span class="size-scale"><i></i>1 μm</span>
          <span data-tip></span>
          <button type="button" data-reset></button>
        </div>
      </div>
      <div class="lab-controls size-controls">
        <h2 data-heading></h2>
        <div class="lab-field">
          <span data-shape></span>
          <div class="lab-segment" role="group">
            <button type="button" data-cube></button>
            <button type="button" data-ball></button>
          </div>
        </div>
        <div class="lab-field">
          <label class="size-range"><span><span data-length></span><output></output></span>
            <input type="range">
          </label>
          <div class="size-ends" aria-hidden="true"><span></span><span></span></div>
        </div>
        <button type="button" class="lab-action" data-compare></button>
        <p class="lab-note" data-guide></p>
      </div>
    </div>
    <div class="lab-stats size-stats" aria-live="polite" aria-atomic="true">
      <div><span></span><strong></strong><small></small></div>
      <div><span></span><strong></strong><small></small></div>
      <div><span></span><strong></strong><small></small></div>
    </div>
    <div class="lab-readout size-readout"></div>`;
  const find = selector => root.querySelector(selector);
  const set = (name, value) => { find('[data-' + name + ']').textContent = value; };
  const slider = find('input');
  const canvas = find('canvas');
  const ctx = canvas.getContext('2d');
  const scaleBar = find('.size-scale i');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || !ctx) return;
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.round(w * pixelRatio), ph = Math.round(h * pixelRatio);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.translate(w / 2, h / 2);
    // Fit the whole separated model. The scale bar always reflects any change in zoom.
    const extent = Math.min(w - 20, h - 8) * (0.64 + 0.09 * size);
    const side = extent / (sphere ? 1.62 : 1.99);
    scaleBar.style.width = (side / size) + 'px';
    const rotate = projection(yaw, pitch);
    const cells = split ? corners : [[0, 0, 0]];
    const gap = side * (0.25 + 0.07 * separation);
    const radius = split ? side / 4 : side / 2;
    const queue = cells.map(p => ({ p, projected: rotate(p) }));
    queue.sort((a, b) => a.projected[2] - b.projected[2]);
    for (const { p, projected } of queue) {
      ctx.save();
      ctx.translate(projected[0] * gap, projected[1] * gap);
      if (sphere) ball(ctx, rotate, radius);
      else cube(ctx, rotate, radius, p);
      ctx.restore();
    }
  }

  function update() {
    const { n, length, area, volume, ratio } = measurements(size, sphere, split);
    const dimension = sphere ? t('半径', 'Radius') : t('边长', 'Edge');
    const unit = ' μm';
    set('count', split ? t('8 个独立细胞', '8 separate cells') : t('1 个细胞', '1 cell'));
    set('measure', dimension + ' ' + number(length) + unit);
    set('tip', t('拖动或用方向键旋转', 'Drag or use arrow keys to rotate'));
    set('reset', t('重置', 'Reset'));
    set('heading', t('形状与尺寸', 'Shape and size'));
    set('shape', t('细胞形状', 'Cell shape'));
    find('.lab-segment').setAttribute('aria-label', t('细胞形状', 'Cell shape'));
    set('cube', t('立方体', 'Cube'));
    set('ball', t('球体', 'Sphere'));
    find('[data-cube]').setAttribute('aria-pressed', String(!sphere));
    find('[data-ball]').setAttribute('aria-pressed', String(sphere));
    const label = sphere ? t('原细胞半径', 'Original radius') : t('原细胞边长', 'Original edge length');
    set('length', label);
    slider.min = sphere ? '0.5' : '1';
    slider.max = sphere ? '2' : '4';
    slider.step = sphere ? '0.25' : '0.5';
    slider.value = String(sphere ? size / 2 : size);
    slider.setAttribute('aria-label', label);
    slider.setAttribute('aria-valuetext', slider.value + unit);
    find('output').textContent = slider.value + unit;
    find('.size-ends span:first-child').textContent = slider.min + unit;
    find('.size-ends span:last-child').textContent = slider.max + unit;
    set('compare', split ? t('还原为 1 个细胞', 'Return to 1 cell') : t('换成 8 个小细胞', 'Compare with 8 smaller cells'));
    set('guide', split && !sphere
      ? t('琥珀色标出原来相接、分开后才接触外界的面。旋转模型，看看每个小立方体有几个这样的面。', 'Amber faces were inside the large cube. Rotate the model to see how many are newly exposed on each small cube.')
      : t('保持总体积不变。8 个小细胞彼此分开，每个的' + dimension + '是原来的一半。', 'Total volume stays fixed. Each separate cell has half the original ' + (sphere ? 'radius.' : 'edge length.')));
    canvas.setAttribute('aria-label', [
      find('[data-count]').textContent, find(sphere ? '[data-ball]' : '[data-cube]').textContent,
      find('[data-measure]').textContent, find('[data-tip]').textContent
    ].join(' · '));
    const values = [
      [t('总表面积', 'Total surface area'), area, 'μm²', sphere ? '4πr²' : '6a²'],
      [t('总体积', 'Total volume'), volume, 'μm³', sphere ? '4πr³ / 3' : 'a³'],
      [t('表面积与体积比', 'Surface-to-volume ratio'), ratio, 'μm⁻¹', sphere ? '3 / r' : '6 / a']
    ];
    root.querySelectorAll('.size-stats > div').forEach((el, i) => {
      const [name, value, units, formula] = values[i];
      const display = number(value);
      const approx = Math.abs(Number(display) - value) > 1e-8;
      el.querySelector('span').textContent = name;
      el.querySelector('strong').textContent = (approx ? '≈ ' : '') + display + ' ' + units;
      el.querySelector('small').textContent = (i === 2 ? 'SA/V = ' : split ? n + ' × ' : '') + formula;
    });
    const baseline = measurements(size, sphere, false);
    const legend = (sphere ? t('r 为每个球体的半径', 'Each sphere has radius r') : t('a 为每个立方体的边长', 'Each cube has edge length a')) + ' = ' + number(length) + unit;
    const explanation = split
      ? t('总体积不变，总表面积变为原来的 2 倍，单位体积可用于交换的表面积也翻倍。实际交换速率还受浓度差和膜通透性等因素影响。',
          'At the same total volume, both total surface area and the surface available per unit volume double. The actual exchange rate also depends on the concentration gradient and membrane permeability.')
      : t('试着增大细胞。体积按长度的三次方增长，表面积只按二次方增长，所以每单位体积可用于交换的表面积会减少。',
          'Increase the size. Volume grows with the cube of length, but surface area grows with its square. Larger cells therefore have less surface available for exchange per unit volume.');
    const readout = find('.size-readout');
    const summary = document.createElement('strong');
    summary.textContent = split
      ? 'SA/V  ' + number(baseline.ratio) + ' → ' + number(ratio) + ' μm⁻¹'
      : legend;
    readout.replaceChildren(summary, document.createTextNode(explanation));
    if (split) {
      const detail = document.createElement('small');
      detail.textContent = legend;
      readout.append(detail);
    }
    draw();
  }

  function compare() {
    cancelAnimationFrame(animation);
    split = !split;
    separation = split && !reduceMotion.matches ? 0 : 1;
    update();
    if (separation === 1) return;
    const start = performance.now();
    function advance(time) {
      const progress = Math.min(1, Math.max(0, time - start) / 380);
      separation = 1 - (1 - progress) ** 3;
      draw();
      if (progress < 1) animation = requestAnimationFrame(advance);
    }
    animation = requestAnimationFrame(advance);
  }
  find('[data-cube]').onclick = () => { sphere = false; update(); };
  find('[data-ball]').onclick = () => { sphere = true; update(); };
  find('[data-compare]').onclick = compare;
  slider.oninput = () => { size = Number(slider.value) * (sphere ? 2 : 1); update(); };
  find('[data-reset]').onclick = () => {
    cancelAnimationFrame(animation);
    sphere = split = false;
    size = 2;
    yaw = startYaw;
    pitch = startPitch;
    update();
  };
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, yaw, pitch, id: e.pointerId };
  };
  canvas.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    yaw = drag.yaw + (e.clientX - drag.x) * 0.013;
    pitch = drag.pitch + (e.clientY - drag.y) * 0.013;
    draw();
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onkeydown = e => {
    if (e.key === 'ArrowLeft') yaw -= 0.15;
    else if (e.key === 'ArrowRight') yaw += 0.15;
    else if (e.key === 'ArrowUp') pitch -= 0.15;
    else if (e.key === 'ArrowDown') pitch += 0.15;
    else return;
    e.preventDefault();
    draw();
  };
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  update();
  return {
    language(isEnglish) { en = isEnglish; update(); },
    destroy() {
      cancelAnimationFrame(animation);
      observer.disconnect();
      root.replaceChildren();
    }
  };
}
