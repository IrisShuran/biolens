const assert=require('node:assert/strict'),path=require('node:path');const {pathToFileURL}=require('node:url');
(async()=>{
  const {createSmoothERGraph,createFusedTubuleGeometry,createCytoskeletonPaths}=await import(pathToFileURL(path.resolve(__dirname,'../dist/cell-networks.js')));
  const graph=createSmoothERGraph([-2.60,-.40,.90]),degrees=graph.nodes.map(()=>0),neighbors=graph.nodes.map(()=>[]);
  for(const [a,b] of graph.edges){degrees[a]++;degrees[b]++;neighbors[a].push(b);neighbors[b].push(a);}
  assert(degrees.every((n,i)=>i===graph.attachment?n===1:n===2||n===3),'ER has an unintended multiway junction or loose end');
  const visit=(adjacency)=>{const found=new Set([0]),pending=[0];while(pending.length)for(const next of adjacency[pending.pop()])if(!found.has(next)){found.add(next);pending.push(next)}return found.size;};
  assert.equal(visit(neighbors),graph.nodes.length,'ER graph is disconnected');
  const cycles=graph.edges.length-graph.nodes.length+1;assert(cycles>=3,'Peripheral ER should contain connected polygonal spaces');
  const g=createFusedTubuleGeometry(graph),edges=new Map(),adj=Array.from({length:g.attributes.position.count},()=>[]);
  assert(g.attributes.position.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite),'Invalid ER surface');
  for(let i=0;i<g.index.count;i+=3)for(let j=0;j<3;j++){
    const a=g.index.array[i+j],b=g.index.array[i+(j+1)%3],key=Math.min(a,b)+':'+Math.max(a,b);
    edges.set(key,(edges.get(key)||0)+1);adj[a].push(b);adj[b].push(a);
  }
  assert([...edges.values()].every(n=>n===2),'ER surface has a hole or non-manifold junction');
  assert.equal(visit(adj),adj.length,'Fused ER membrane or lumen is disconnected');
  assert.equal(g.attributes.position.count-edges.size+g.index.count/3,2-2*cycles,'Surface topology differs from the intended network');
  const paths=createCytoskeletonPaths();assert(paths.microtubules.length&&paths.actin.length&&paths.intermediate.length,'A filament system is missing');
  for(const points of paths.microtubules){const d=Math.hypot(...points[0].map((v,i)=>v-paths.origin[i]));assert(d<.12,'Microtubule does not start near the organizing region');}
  for(const points of paths.actin)for(const p of points){const r=(p[0]/4.6)**2+(p[1]/2.82)**2+(p[2]/3.82)**2;assert(r>.76&&r<1.045,'Actin leaves the cortical region');}
  for(const points of paths.intermediate)for(const p of points)assert(((p[0]+.85)/1.23)**2+((p[1]-.25)/1.06)**2+((p[2]+.35)/1.13)**2>1,'Cytoplasmic intermediate filament enters the nucleus');
  console.log(JSON.stringify({passed:true,erJunctions:degrees.filter(n=>n===3).length,polygonalSpaces:cycles,erTriangles:g.index.count/3,filamentSystems:3}));
})().catch(e=>{console.error(e);process.exitCode=1});
