import * as THREE from './vendor/three.module.js';

// Teaching geometry, not reconstructed ultrastructure or measured dimensions.
// Membrane relationships: https://www.ncbi.nlm.nih.gov/books/NBK9896/
// Cisternae: https://openstax.org/books/biology-2e/pages/4-4-the-endomembrane-system-and-proteins

/** A closed, flattened curved sac, rather than a thick round tube. */
export function createCisternaGeometry({
  radius = 1.6, width = .45, start = .35, end = 3.85,
  flatten = .86, thickness = .075, xSign = -1, warp = .025,
} = {}) {
  const shape = new THREE.Shape(), steps = 36;
  const point = (angle, r) => [xSign * Math.sin(angle) * r, Math.cos(angle) * r * flatten];
  for (let i = 0; i <= steps; i++) {
    const p = point(start + (end - start) * i / steps, radius + width / 2);
    if (i === 0) shape.moveTo(...p); else shape.lineTo(...p);
  }
  for (let i = steps; i >= 0; i--) shape.lineTo(...point(start + (end - start) * i / steps, radius - width / 2));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness, bevelEnabled: true, bevelSize: .025,
    bevelThickness: .025, bevelSegments: 2, steps: 1,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, thickness / 2, 0);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + warp * Math.sin(p.getX(i) * 1.7) * Math.cos(p.getZ(i)));
  geometry.computeVertexNormals();
  geometry.userData.form = 'flattened-membrane-sac';
  return geometry;
}

/** A closed planar contour with narrow inward folds continuous with its boundary.
 * Sweeping it below the cut plane produces one connected inner membrane.
 * The folds are deliberately simplified; they are neither a helix nor loose plates.
 */
export function createCristaContour(rx = .89, rz = .39) {
  const points = [], openings = [.58, 1.18, 1.83, 2.48, 3.92, 4.55, 5.18];
  const boundary = a => [rx * Math.cos(a), rz * Math.sin(a)];
  const appendArc = (from, to) => {
    const count = Math.max(1, Math.ceil((to - from) / .09));
    for (let i = 1; i <= count; i++) points.push(boundary(from + (to - from) * i / count));
  };
  points.push(boundary(0));
  let previous = 0;
  openings.forEach((angle, index) => {
    const halfOpening = .046, from = angle - halfOpening, to = angle + halfOpening;
    appendArc(previous, from);
    const a = boundary(from), b = boundary(to), side = Math.sign(Math.sin(angle));
    const middleX = (a[0] + b[0]) / 2, halfWidth = (a[0] - b[0]) / 2;
    const tipZ = side * (.045 + (index % 2) * .025);
    for (let i = 1; i <= 4; i++) points.push([a[0], a[1] + (tipZ - a[1]) * i / 4]);
    for (let i = 1; i <= 8; i++) {
      const t = Math.PI * i / 8;
      points.push([middleX + halfWidth * Math.cos(t), tipZ - side * Math.abs(halfWidth) * Math.sin(t)]);
    }
    for (let i = 1; i <= 4; i++) points.push([b[0], tipZ + (b[1] - tipZ) * i / 4]);
    previous = to;
  });
  appendArc(previous, Math.PI * 2);
  points.pop(); // last point coincides with the first; indices close the seam
  return points;
}

export function createMitochondrionGeometry() {
  const radii = [1.02, .37, .50], cut = Math.PI * .39;
  // The same modest bend applies to the shell, rim and folded inner membrane.
  const bend = (x, y, z) => {
    const amount = Math.max(0, 1 - (x / radii[0]) ** 2);
    return [x, y + .025 * amount, z + .065 * amount];
  };
  const outer = new THREE.SphereGeometry(1, 36, 20, 0, Math.PI * 2, cut, Math.PI - cut);
  const p = outer.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...bend(p.getX(i) * radii[0], p.getY(i) * radii[1], p.getZ(i) * radii[2]));
  outer.computeVertexNormals();

  const contour = createCristaContour(), count = contour.length, rows = 14;
  const positions = [], indices = [];
  for (let row = 0; row < rows; row++) {
    const theta = cut + (Math.PI - cut) * row / rows;
    for (const [x, z] of contour) positions.push(...bend(x * Math.sin(theta), .285 * Math.cos(theta), z * Math.sin(theta)));
  }
  const pole = positions.length / 3;
  positions.push(...bend(0, -.285, 0));
  for (let row = 0; row < rows - 1; row++) {
    for (let column = 0; column < count; column++) {
      const a = row * count + column, b = row * count + (column + 1) % count;
      const c = a + count, d = b + count;
      indices.push(a, b, c, b, d, c);
    }
  }
  for (let column = 0; column < count; column++) indices.push((rows - 1) * count + column, (rows - 1) * count + (column + 1) % count, pole);
  const inner = new THREE.BufferGeometry();
  inner.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  inner.setIndex(indices);
  inner.computeVertexNormals();
  inner.userData.form = 'continuous-folded-inner-membrane';
  inner.userData.folds = 7;
  const rimPoints = [];
  for (let i = 0; i <= 64; i++) {
    const a = i / 64 * Math.PI * 2;
    rimPoints.push(new THREE.Vector3(...bend(radii[0] * Math.sin(cut) * Math.cos(a), radii[1] * Math.cos(cut), radii[2] * Math.sin(cut) * Math.sin(a))));
  }
  const rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPoints), 64, .012, 5, false);
  return {outer, inner, rim};
}
