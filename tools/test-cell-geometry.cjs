const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const path = require('node:path');

(async () => {
  const {createCristaContour, createMitochondrionGeometry, createCisternaGeometry} =
    await import(pathToFileURL(path.resolve(__dirname, '../dist/cell-geometry.js')));
  const contour = createCristaContour();
  const cross = (a,b,c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  for (let i = 0; i < contour.length; i++) {
    for (let j = i + 2; j < contour.length; j++) {
      if (i === 0 && j === contour.length - 1) continue;
      const a=contour[i], b=contour[(i+1)%contour.length];
      const c=contour[j], d=contour[(j+1)%contour.length];
      assert(!(cross(a,b,c)*cross(a,b,d)<-1e-12 && cross(c,d,a)*cross(c,d,b)<-1e-12), 'Inner membrane contour crosses itself');
    }
  }
  assert(contour.some(([x,z]) => (x/.89)**2+(z/.39)**2<.12), 'Membrane must fold into the interior');
  const geometry = createMitochondrionGeometry();
  for (const [name,g] of Object.entries({...geometry, cisterna:createCisternaGeometry()})) {
    assert(g.attributes.position.array.every(Number.isFinite), name+' has invalid vertices');
    assert(g.attributes.normal.array.every(Number.isFinite), name+' has invalid normals');
    assert(g.attributes.position.count < 20000, name+' exceeds the overview geometry budget');
    g.computeBoundingBox();
    assert(g.boundingBox.min.distanceTo(g.boundingBox.max)>0, name+' collapsed');
  }
  const inner=geometry.inner, positions=inner.attributes.position, indices=inner.index.array;
  const adjacency=Array.from({length:positions.count},()=>[]),edges=new Map();
  for(let i=0;i<indices.length;i+=3){
    const triangle=[indices[i],indices[i+1],indices[i+2]];
    assert(new Set(triangle).size===3,'Degenerate membrane triangle');
    for(let j=0;j<3;j++){
      const a=triangle[j],b=triangle[(j+1)%3];
      assert(a<positions.count&&b<positions.count,'Invalid membrane index');
      adjacency[a].push(b);adjacency[b].push(a);
      const key=Math.min(a,b)+':'+Math.max(a,b);edges.set(key,(edges.get(key)||0)+1);
    }
  }
  const visited=new Set([0]),queue=[0];
  while(queue.length)for(const next of adjacency[queue.pop()])if(!visited.has(next)){visited.add(next);queue.push(next)}
  assert.equal(visited.size,positions.count,'Cristae must connect to the boundary membrane');
  const boundary=new Map();
  for(const [key,count] of edges){
    assert(count<=2,'Non-manifold inner membrane edge');
    if(count===1){const [a,b]=key.split(':').map(Number);boundary.set(a,(boundary.get(a)||0)+1);boundary.set(b,(boundary.get(b)||0)+1)}
  }
  assert(boundary.size>0,'Intentional cutaway must remain open');
  assert([...boundary.values()].every(count=>count===2),'Cutaway boundary must be a closed loop');
  assert.equal(boundary.size,contour.length,'Unexpected gaps within the membrane');
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),bend=Math.max(0,1-(x/1.02)**2);
    const y=positions.getY(i)-.025*bend,z=positions.getZ(i)-.065*bend;
    assert((x/1.02)**2+(y/.37)**2+(z/.50)**2<1,'Inner membrane protrudes through the outer shell');
  }
  const sac=createCisternaGeometry();sac.computeBoundingBox();
  const size=sac.boundingBox.getSize(sac.boundingBox.min.clone());
  assert(size.y<Math.min(size.x,size.z)*.1,'Cisternae should read as flattened sacs');
  const sacEdges=new Map();
  for(let i=0;i<sac.index.count;i+=3)for(let j=0;j<3;j++){
    const a=sac.index.array[i+j],b=sac.index.array[i+(j+1)%3],key=Math.min(a,b)+':'+Math.max(a,b);
    sacEdges.set(key,(sacEdges.get(key)||0)+1);
  }
  assert([...sacEdges.values()].every(count=>count===2),'ER sac has an open seam or non-manifold junction');
  assert.equal(sac.attributes.position.count-sacEdges.size+sac.index.count/3,2,'ER sac must enclose one compartment');
  console.log('Passed: noncrossing folds, connected inner membrane, single cutaway boundary, shell containment, finite geometry and normals, flattened sacs and overview geometry budget.');
})().catch(error=>{console.error(error);process.exitCode=1});
