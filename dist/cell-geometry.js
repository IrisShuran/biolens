import * as THREE from './vendor/three.module.js';

// Teaching geometry, not reconstructed ultrastructure or measured dimensions.
// Membrane relationships: https://www.ncbi.nlm.nih.gov/books/NBK9896/
// Cisternae: https://openstax.org/books/biology-2e/pages/4-4-the-endomembrane-system-and-proteins

const sacDefaults = {
  radius: 1.6, width: .45, start: .35, end: 3.85,
  flatten: .86, thickness: .09, xSign: -1, warp: .07, phase: 0,
};

/** Surface samples also anchor ribosomes on the cytoplasmic face of an ER sac. */
export function cisternaPoint(options, u, v, side = 1) {
  const o = {...sacDefaults, ...options}, a = o.start + (o.end - o.start) * u;
  const endTaper = u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** .30;
  const width = o.width * endTaper * (1 + .10 * Math.sin(5 * Math.PI * u + o.phase));
  const r = o.radius + v * width / 2 + .035 * Math.sin(a * 3 + o.phase);
  const x = o.xSign * Math.sin(a) * r, z = Math.cos(a) * r * o.flatten;
  const fold = o.warp * (Math.sin(a * 2.4 + o.phase) + .4 * v * v * Math.cos(a * 4) * endTaper);
  const halfHeight = o.thickness / 2 * Math.sqrt(Math.max(0, 1 - v * v)) * endTaper;
  return [x, fold + side * halfHeight, z];
}

/** One closed, softly folded sac: top and bottom share their boundary vertices. */
export function createCisternaGeometry(options = {}) {
  const columns = 40, rows = 10, positions = [], indices = [];
  const top = [], bottom = [];
  for (let i = 0; i <= columns; i++) {
    top[i] = []; bottom[i] = [];
    if(i===0||i===columns){
      const cap=positions.length/3;positions.push(...cisternaPoint(options,i/columns,0,1));
      top[i]=Array(rows+1).fill(cap);bottom[i]=Array(rows+1).fill(cap);continue;
    }
    for (let j = 0; j <= rows; j++) {
      const u = i / columns, v = j / rows * 2 - 1;
      top[i][j] = positions.length / 3; positions.push(...cisternaPoint(options, u, v, 1));
      if (i === 0 || i === columns || j === 0 || j === rows) bottom[i][j] = top[i][j];
      else {bottom[i][j] = positions.length / 3; positions.push(...cisternaPoint(options, u, v, -1));}
    }
  }
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
    const a=top[i][j], b=top[i+1][j], c=top[i][j+1], d=top[i+1][j+1];
    const e=bottom[i][j], f=bottom[i+1][j], g=bottom[i][j+1], h=bottom[i+1][j+1];
    for(const triangle of [[a,c,b],[c,d,b],[e,f,g],[g,f,h]])if(new Set(triangle).size===3)indices.push(...triangle);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.userData.form = 'flattened-membrane-sac';
  return geometry;
}

export function organicShellPoint(radii, theta, phi, distortion = .025) {
  const s = Math.sin(theta), lobes = 1 + distortion * Math.sin(3 * phi + .45) * s * s + distortion * .45 * Math.cos(5 * phi - theta) * s;
  return [radii[0] * s * Math.cos(phi) * lobes, radii[1] * Math.cos(theta) * (1 + distortion * .4 * Math.sin(phi) * s), radii[2] * s * Math.sin(phi) * lobes];
}

/** Low-amplitude asymmetry; the clipped top is a teaching cutaway, not a cell opening. */
export function createOrganicShellGeometry({radii=[1,1,1],cut=0,distortion=.025,widthSegments=36,heightSegments=24,holes=[]} = {}) {
  const geometry = new THREE.SphereGeometry(1,widthSegments,heightSegments,0,Math.PI*2,cut,Math.PI-cut);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++)p.setXYZ(i,...organicShellPoint(radii,Math.acos(Math.max(-1,Math.min(1,p.getY(i)))),Math.atan2(p.getZ(i),p.getX(i)),distortion));
  if(holes.length){
    const old=geometry.index.array,indices=[];
    for(let i=0;i<old.length;i+=3){
      const ids=[old[i],old[i+1],old[i+2]];
      const center=ids.reduce((sum,index)=>sum.add(new THREE.Vector3().fromBufferAttribute(p,index)),new THREE.Vector3()).multiplyScalar(1/3);
      if(!holes.some(h=>center.distanceTo(new THREE.Vector3(...h.center))<h.radius))indices.push(...ids);
    }
    geometry.setIndex(indices);
  }
  geometry.computeVertexNormals();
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
