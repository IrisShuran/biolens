import * as THREE from './vendor/three.module.js';
import {organicShellPoint} from './cell-geometry.js';

// A small, static teaching sample of peripheral ER, not a reconstruction.
// Polygonal networks and three-way junctions:
// https://pmc.ncbi.nlm.nih.gov/articles/PMC6528812/
// The jittered polygons do not prescribe a universal polygon size or shape.
export function createSmoothERGraph(anchor){
  const radius=.36,nodes=[],edges=[],lookup=new Map(),edgeKeys=new Set();
  const centers=[[0,0],[1,0],[0,1],[-1,1],[-1,2]];
  for(const [q,r] of centers){
    const ring=[];
    for(let k=0;k<6;k++){
      const a=Math.PI/6+k*Math.PI/3;
      const x=Math.sqrt(3)*radius*(q+r/2)+radius*Math.cos(a);
      const z=1.5*radius*r+radius*Math.sin(a);
      const key=Math.round(x*1e5)+':'+Math.round(z*1e5);
      let index=lookup.get(key);
      if(index===undefined){index=nodes.length;lookup.set(key,index);nodes.push([-2.8+x+.045*Math.sin(index*1.71),-.53+.09*Math.sin(index*1.13),.82+z+.045*Math.cos(index*2.31)]);}
      ring.push(index);
    }
    for(let i=0;i<6;i++){
      const a=ring[i],b=ring[(i+1)%6],key=Math.min(a,b)+':'+Math.max(a,b);
      if(!edgeKeys.has(key)){edgeKeys.add(key);edges.push([a,b]);}
    }
  }
  const degree=nodes.map(()=>0);for(const [a,b] of edges){degree[a]++;degree[b]++;}
  let attachment=-1,distance=Infinity;
  for(let i=0;i<nodes.length;i++)if(degree[i]===2){const d=new THREE.Vector3(...nodes[i]).distanceTo(new THREE.Vector3(...anchor));if(d<distance){distance=d;attachment=i;}}
  nodes.push([...anchor]);edges.push([attachment,nodes.length-1]);
  return {nodes,edges,attachment:nodes.length-1};
}

/** Smooth union of capsule segments, meshed with indexed marching tetrahedra.
 * One boundary encloses a continuous lumen, including the Y junctions.
 * The membrane's molecular thickness is not represented at overview scale.
 */
export function createFusedTubuleGeometry(graph,{radius=.047,step=.032,smoothing=.042}={}){
  const margin=radius+smoothing+step*2;
  const lo=[0,1,2].map(axis=>Math.min(...graph.nodes.map(p=>p[axis]))-margin);
  const hi=[0,1,2].map(axis=>Math.max(...graph.nodes.map(p=>p[axis]))+margin);
  const size=lo.map((value,axis)=>Math.ceil((hi[axis]-value)/step)+1),[nx,ny,nz]=size;
  const segments=graph.edges.map(([a,b])=>{
    const p=graph.nodes[a],q=graph.nodes[b],d=q.map((v,i)=>v-p[i]);return {p,d,length:d.reduce((sum,v)=>sum+v*v,0)};
  });
  const field=(x,y,z)=>{
    let value=Infinity;
    for(const s of segments){
      const v=[x-s.p[0],y-s.p[1],z-s.p[2]],t=Math.max(0,Math.min(1,v.reduce((sum,a,i)=>sum+a*s.d[i],0)/s.length));
      const distance=Math.hypot(v[0]-s.d[0]*t,v[1]-s.d[1]*t,v[2]-s.d[2]*t)-radius;
      const h=Math.max(0,smoothing-Math.abs(value-distance))/smoothing;
      value=Math.min(value,distance)-h*h*smoothing*.25;
    }
    return value;
  };
  const index=(x,y,z)=>(z*ny+y)*nx+x,values=new Float32Array(nx*ny*nz);
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)values[index(x,y,z)]=field(lo[0]+x*step,lo[1]+y*step,lo[2]+z*step);
  const coordinates=id=>{const x=id%nx,y=Math.floor(id/nx)%ny,z=Math.floor(id/(nx*ny));return [lo[0]+x*step,lo[1]+y*step,lo[2]+z*step];};
  const positions=[],indices=[],cache=new Map();
  const intersection=(a,b)=>{
    const key=Math.min(a,b)+':'+Math.max(a,b);if(cache.has(key))return cache.get(key);
    const p=coordinates(a),q=coordinates(b),t=values[a]/(values[a]-values[b]);
    const id=positions.length/3;positions.push(...p.map((v,i)=>v+(q[i]-v)*t));cache.set(key,id);return id;
  };
  const triangle=(a,b,c,outward)=>{
    const p=new THREE.Vector3().fromArray(positions,a*3),q=new THREE.Vector3().fromArray(positions,b*3),r=new THREE.Vector3().fromArray(positions,c*3);
    if(new THREE.Vector3().subVectors(q,p).cross(new THREE.Vector3().subVectors(r,p)).dot(outward)<0)indices.push(a,c,b);else indices.push(a,b,c);
  };
  const tetrahedra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    const cube=[index(x,y,z),index(x+1,y,z),index(x+1,y+1,z),index(x,y+1,z),index(x,y,z+1),index(x+1,y,z+1),index(x+1,y+1,z+1),index(x,y+1,z+1)];
    for(const tet of tetrahedra){
      const inside=[],outside=[];for(const corner of tet)(values[cube[corner]]<0?inside:outside).push(cube[corner]);
      if(!inside.length||!outside.length)continue;
      const mean=ids=>ids.reduce((v,id)=>v.add(new THREE.Vector3(...coordinates(id))),new THREE.Vector3()).multiplyScalar(1/ids.length);
      const outward=mean(outside).sub(mean(inside));
      if(inside.length===1){const a=inside[0];triangle(...outside.map(b=>intersection(a,b)),outward);}
      else if(outside.length===1){const a=outside[0];triangle(...inside.map(b=>intersection(a,b)),outward);}
      else{
        const [a,b]=inside,[c,d]=outside,p=intersection(a,c),q=intersection(b,c),r=intersection(b,d),s=intersection(a,d);
        triangle(p,q,r,outward);triangle(p,r,s,outward);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  geometry.userData.form='fused-three-way-tubule-network';
  return geometry;
}

// Common interphase animal-cell organisation, not a layout shared by every cell.
// https://www.ncbi.nlm.nih.gov/books/NBK26809/
// https://openstax.org/books/biology-2e/pages/4-5-the-cytoskeleton
export function createCytoskeletonPaths(){
  const origin=[.70,-.88,-.55],microtubules=[],actin=[],intermediate=[];
  for(let i=0;i<9;i++){
    const angle=.18+i*Math.PI*2/9,end=organicShellPoint([4.17,2.50,3.46],1.94+.04*Math.sin(i),angle,.035);
    microtubules.push([[origin[0]+.07*Math.cos(angle),origin[1]+.035*Math.sin(i),origin[2]+.07*Math.sin(angle)],[(origin[0]+end[0])*.5,-1.33-.07*Math.cos(i),(origin[2]+end[2])*.5],end]);
  }
  const rings=[[],[]];
  const onCortex=point=>{const length=Math.sqrt((point[0]/4.28)**2+(point[1]/2.59)**2+(point[2]/3.55)**2);return point.map(value=>value/length);};
  for(let row=0;row<2;row++)for(let i=0;i<12;i++)rings[row].push(organicShellPoint([4.28,2.59,3.55],1.56+row*.57+.045*Math.sin(i*1.7+row),i/12*Math.PI*2+.035*Math.sin(i*2.3),.035));
  for(let row=0;row<2;row++)for(let i=0;i<12;i++){
    const a=rings[row][i],b=rings[row][(i+1)%12],m=a.map((v,k)=>(v+b[k])*.5);
    m[0]*=1.018;m[2]*=1.018;actin.push([a,onCortex(m),b]);
  }
  for(let i=0;i<12;i++){
    const a=rings[0][i],b=rings[1][i],m=a.map((v,k)=>(v+b[k])*.5);m[1]+=.035*Math.sin(i);actin.push([a,onCortex(m),b]);
  }
  const perinuclear=angle=>organicShellPoint([1.50,1.30,1.38],1.95+.06*Math.sin(angle),angle,.018).map((value,axis)=>value+[-.85,.25,-.35][axis]);
  for(let i=0;i<6;i++){
    const angle=i/6*Math.PI*2,a=perinuclear(angle),mid=perinuclear(angle+Math.PI/6),b=perinuclear(angle+Math.PI/3);
    intermediate.push([a,mid,b]);
    if(i%2===0){const end=organicShellPoint([3.80,2.38,3.20],2.08,angle,.025);intermediate.push([a,[a[0]*.7+end[0]*.3,-1.5,a[2]*.7+end[2]*.3],end]);}
  }
  return {microtubules,actin,intermediate,origin};
}

export function createCentrioleGeometry(){
  const positions=[],indices=[];
  for(let group=0;group<9;group++)for(let rod=0;rod<3;rod++){
    const angle=group*Math.PI*2/9,offset=(rod-1)*.016;
    const geometry=new THREE.CylinderGeometry(.007,.007,.22,5,1,true);
    geometry.translate(.070*Math.cos(angle)+offset*Math.cos(angle+.8),0,.070*Math.sin(angle)+offset*Math.sin(angle+.8));
    const base=positions.length/3;positions.push(...geometry.attributes.position.array);indices.push(...Array.from(geometry.index.array,index=>index+base));geometry.dispose();
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

export function createFilamentBundleGeometry(paths,radius){
  const positions=[],normals=[],indices=[];
  for(const points of paths){
    const geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point))),Math.max(24,points.length*5),radius,6,false);
    const base=positions.length/3;positions.push(...geometry.attributes.position.array);normals.push(...geometry.attributes.normal.array);
    indices.push(...Array.from(geometry.index.array,index=>index+base));geometry.dispose();
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setIndex(indices);return geometry;
}
