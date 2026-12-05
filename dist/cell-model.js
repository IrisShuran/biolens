import * as THREE from './vendor/three.module.js';
import {organelles} from './cell-data.js';
import {createCisternaGeometry,cisternaPoint,createMitochondrionGeometry,createOrganicShellGeometry,organicShellPoint} from './cell-geometry.js';
import {createSmoothERGraph,createFusedTubuleGeometry,createCytoskeletonPaths,createCentrioleGeometry,createFilamentBundleGeometry} from './cell-networks.js';

// All dimensions, counts, cutaways and colours are illustrative, not measurements.
// https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells
// https://openstax.org/books/biology-2e/pages/4-4-the-endomembrane-system-and-proteins
// Internal granules are illustrative contents, not diagnostic organelle markers.
const palette=Object.fromEntries(organelles.map(o=>[o.id,o.color]));
const V=point=>new THREE.Vector3(...point);

export function createCellModel(){
  const root=new THREE.Group(),groups={},meshes=[],markers={},selectionVisuals={};
  const makeGroup=(id,position=[0,0,0],parent=root)=>{
    const group=new THREE.Group();group.userData.organelle=id;group.position.set(...position);parent.add(group);
    if(!groups[id])groups[id]=group;return group;
  };
  const material=(color,opacity=1)=>{
    const m=new THREE.MeshStandardMaterial({color,roughness:.69,metalness:0,transparent:opacity<1,opacity,side:THREE.DoubleSide,depthWrite:opacity>=1});
    m.userData.baseOpacity=opacity;m.userData.glow=new THREE.Color(color);return m;
  };
  const add=(group,geometry,color=palette[group.userData.organelle],position=[0,0,0],scale=[1,1,1],opacity=1,role='structure')=>{
    const mesh=new THREE.Mesh(geometry,material(color,opacity));mesh.position.set(...position);mesh.scale.set(...scale);
    mesh.userData.organelle=group.userData.organelle;mesh.userData.role=role;
    if(group.userData.associatedWith)mesh.userData.associatedWith=group.userData.associatedWith;
    group.add(mesh);meshes.push(mesh);return mesh;
  };
  const tube=(group,points,radius,color,opacity=1,role='structure')=>add(group,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(V)),Math.max(24,points.length*5),radius,6,false),color,[0,0,0],[1,1,1],opacity,role);
  const blob=(group,position,radii,color,opacity=1,distortion=.04)=>add(group,createOrganicShellGeometry({radii,distortion,widthSegments:20,heightSegments:14}),color,position,[1,1,1],opacity);
  const rim=(group,radii,cut,color,radius=.012,distortion=.025,role='structure')=>{
    const points=Array.from({length:72},(_,i)=>V(organicShellPoint(radii,cut,i/72*Math.PI*2,distortion)));
    return add(group,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),96,radius,5,true),color,[0,0,0],[1,1,1],1,role);
  };
  const mark=(id,point)=>{markers[id]=point;};

  // Membrane: two fine cut edges suggest a bilayer; thickness is exaggerated.
  const membrane=makeGroup('membrane'),cellRadii=[4.6,2.82,3.82],cellCut=Math.PI*.38;
  add(membrane,createOrganicShellGeometry({radii:cellRadii,cut:cellCut,distortion:.045,widthSegments:56,heightSegments:32}), '#77bda8',[0,0,0],[1,1,1],.13,'context-shell');
  add(membrane,createOrganicShellGeometry({radii:[4.54,2.77,3.77],cut:cellCut,distortion:.045,widthSegments:48,heightSegments:28}), '#90cab7',[0,0,0],[1,1,1],.045,'context-shell');
  rim(membrane,cellRadii,cellCut,'#8bd2b9',.016,.045,'membrane-rim');
  rim(membrane,[4.54,2.77,3.77],cellCut,'#639d90',.012,.045,'membrane-rim');
  mark('membrane',[3.55,.72,1.9]);

  // Cytosol stays behind structures, with sparse, static soluble contents.
  const cytosol=makeGroup('cytosol');
  add(cytosol,createOrganicShellGeometry({radii:[4.39,2.65,3.61],cut:Math.PI*.52,distortion:.035}), '#417f72',[0,0,0],[1,1,1],.075,'context-shell');
  for(let i=0;i<13;i++){
    const a=i*2.399,r=1.8+(i%4)*.37;
    blob(cytosol,[Math.cos(a)*r,-1.25-(i%3)*.14,Math.sin(a)*r*.81],[.018,.018,.018],'#a2c4b6',.30);
  }
  mark('cytosol',[-.7,-1.8,2.1]);

  // Nuclear envelope: two membranes, local pore openings and a visible cutaway.
  const nuclearPosition=[-.85,.25,-.35],nucleus=makeGroup('nucleus',nuclearPosition);
  const nuclearRadii=[1.23,1.06,1.13],nuclearCut=Math.PI*.31;
  const pores=[[.32,1.28],[.97,1.45],[1.65,1.20],[2.5,1.52],[3.7,1.38],[4.8,1.55]];
  const holes=pores.map(([phi,theta])=>({center:organicShellPoint(nuclearRadii,theta,phi,.018),radius:.10}));
  add(nucleus,createOrganicShellGeometry({radii:nuclearRadii,cut:nuclearCut,distortion:.018,widthSegments:64,heightSegments:40,holes}), '#a28bd5',[0,0,0],[1,1,1],.38);
  add(nucleus,createOrganicShellGeometry({radii:[1.175,1.01,1.077],cut:nuclearCut,distortion:.018,widthSegments:56,heightSegments:36,holes:holes.map(h=>({center:h.center.map(v=>v*.956),radius:.095}))}), '#8c7bb8',[0,0,0],[1,1,1],.18);
  rim(nucleus,nuclearRadii,nuclearCut,'#c0addd',.014,.018);
  rim(nucleus,[1.175,1.01,1.077],nuclearCut,'#8f7caf',.010,.018);
  for(const pore of holes){
    const mesh=add(nucleus,new THREE.TorusGeometry(.105,.018,6,18),'#c3b5dd',pore.center);
    const normal=V([pore.center[0]/nuclearRadii[0]**2,pore.center[1]/nuclearRadii[1]**2,pore.center[2]/nuclearRadii[2]**2]).normalize();
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
  }
  [
    [[-.70,-.30,-.25],[-.45,-.10,-.45],[-.10,-.25,-.50],[.35,-.08,-.35],[.60,-.20,-.05]],
    [[-.50,-.40,.35],[-.25,-.28,.20],[.05,-.37,.40],[.45,-.20,.45],[.72,-.10,.25]],
    [[-.60,.12,-.35],[-.20,.24,-.22],[.05,.06,-.10],[.40,.10,-.30],[.55,.22,-.50]],
    [[-.75,-.15,.18],[-.40,-.05,.40],[-.10,-.16,.48],[.10,-.12,.20],[.35,-.29,.02]],
  ].forEach(points=>tube(nucleus,points,.014,'#a48cbc',.75));
  mark('nucleus',[-.85,1.13,-.35]);
  // A non-membrane-bound condensate, not another vesicle inside the nucleus.
  const nucleolus=makeGroup('nucleolus',[-.60,.54,.12]);
  nucleolus.userData.associatedWith='nucleus';
  blob(nucleolus,[0,0,0],[.30,.27,.29],'#c67da9',1,.10);
  mark('nucleolus',[-.60,.85,.12]);

  // RER: uneven closed sacs with cytoplasmic ribosomes and envelope connections.
  const rer=makeGroup('rer'),ribosome=makeGroup('ribosome'),ribosomePositions=[],erCenter=[-1.10,0,0];
  const erLayers=[
    {radius:1.57,width:.56,start:.23,end:3.90,phase:.1,y:-.68},
    {radius:1.65,width:.62,start:.38,end:3.73,phase:.8,y:-.36},
    {radius:1.57,width:.57,start:.45,end:3.87,phase:1.7,y:-.04},
    {radius:1.60,width:.52,start:.54,end:3.45,phase:2.5,y:.28},
  ];
  erLayers.forEach((layer,k)=>{
    const options={...layer,warp:.075,thickness:.11};
    add(rer,createCisternaGeometry(options),palette.rer,[erCenter[0],layer.y,erCenter[2]]);
    for(let i=0;i<8;i++){
      const u=.12+i*.102,v=i%2?.36:-.34,p=cisternaPoint(options,u,v,1);
      ribosomePositions.push([p[0]+erCenter[0],p[1]+layer.y+.052,p[2]+erCenter[2]]);
    }
    if(k>0){
      const p=cisternaPoint(options,.16,-.85,0);
      const start=[p[0]+erCenter[0],p[1]+layer.y,p[2]+erCenter[2]];
      const theta=Math.acos(Math.max(-1,Math.min(1,(start[1]-nuclearPosition[1])/nuclearRadii[1])));
      const end=organicShellPoint(nuclearRadii,theta,2.65,.018).map((v,index)=>v+nuclearPosition[index]);
      tube(rer,[start,[(start[0]+end[0])/2-.03,(start[1]+end[1])/2+.035,(start[2]+end[2])/2],end],.056,palette.rer);
    }
  });
  // Inter-saccular tubules connect the stack instead of leaving four loose shelves.
  for(let k=0;k<erLayers.length-1;k++){
    const a=erLayers[k],b=erLayers[k+1],p=cisternaPoint({...a,warp:.075,thickness:.11},.73,.7,0),q=cisternaPoint({...b,warp:.075,thickness:.11},.73,.7,0);
    tube(rer,[[p[0]+erCenter[0],p[1]+a.y,p[2]+erCenter[2]],[(p[0]+q[0])/2+erCenter[0]-.02,(a.y+b.y)/2,(p[2]+q[2])/2+erCenter[2]],[q[0]+erCenter[0],q[1]+b.y,q[2]+erCenter[2]]],.045,palette.rer);
  }
  mark('rer',[-2.65,.59,.45]);

  // Smooth ER is an anastomosing tubular network, continuous with the RER.
  const ser=makeGroup('ser');
  const erJunction=cisternaPoint({...erLayers[1],warp:.075,thickness:.11},.17,.92,0);
  const erAnchor=[erJunction[0]+erCenter[0],erJunction[1]+erLayers[1].y,erJunction[2]+erCenter[2]];
  const smoothGraph=createSmoothERGraph(erAnchor);
  const serSurface=add(ser,createFusedTubuleGeometry(smoothGraph),palette.ser);
  serSurface.userData.network=smoothGraph;
  mark('ser',[-2.80,.25,1.70]);

  // Instanced two-subunit silhouettes avoid both bead rows and excessive draw calls.
  const freeRibosomes=[[-.6,-1.0,1.72],[.1,-.62,1.4],[.5,-1.1,.6],[1.1,-.7,-1.5],[-1.5,-.88,2.5],[2.9,-.85,1.05],[-2.0,-1.2,-1.5],[.55,-.55,-2.0],[-.85,-1.0,-2.3],[2.2,-1.1,-.2]];
  for(const [positions,associatedWith] of [[ribosomePositions,'rer'],[freeRibosomes,null]])for(const small of [false,true]){
    const instances=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),material('#e8d8ab'),positions.length);
    const dummy=new THREE.Object3D();
    positions.forEach((p,i)=>{
      dummy.position.set(p[0]+(small?.034:0),p[1]+(small?.035:0),p[2]);dummy.rotation.y=i*.73;
      dummy.scale.set(...(small?[.034,.025,.030]:[.052,.037,.045]));dummy.updateMatrix();instances.setMatrixAt(i,dummy.matrix);
    });
    instances.userData.organelle='ribosome';instances.userData.role='structure';
    if(associatedWith)instances.userData.associatedWith=associatedWith;
    instances.instanceMatrix.needsUpdate=true;ribosome.add(instances);meshes.push(instances);
  }
  mark('ribosome',[-1.50,-.70,2.48]);

  // Golgi sacs vary in length, curl and spacing; small buds sit near their ends.
  const golgi=makeGroup('golgi',[1.60,-.03,-.75]);
  for(let k=0;k<5;k++){
    add(golgi,createCisternaGeometry({radius:1.12-k*.065,width:[.38,.46,.48,.42,.34][k],start:[-1.16,-1.28,-1.2,-1.12,-.95][k],end:[1.18,1.22,1.12,1.18,.98][k],flatten:.66,thickness:.105,xSign:1,warp:.08,phase:k*.42}), '#e9b17b',[k*.025,k*.22-.44,k*.035]);
  }
  mark('golgi',[1.78,.91,-.36]);

  // Each mitochondrion owns its shell, inner membrane and cut rim in local space.
  const mito=makeGroup('mitochondrion');
  [[1.55,-.76,1.88],[2.78,-.28,-1.55],[-2.68,-1.05,-.85]].forEach((position,index)=>{
    const instance=makeGroup('mitochondrion',position,mito);instance.rotation.set(.02,[.0,.82,-.55][index],index===2?.10:-.04);
    const geometry=createMitochondrionGeometry();
    add(instance,geometry.outer,'#df927c');add(instance,geometry.inner,'#eec294');add(instance,geometry.rim,'#e7a58b');
  });
  mark('mitochondrion',[1.60,-.29,1.98]);

  // Single-membrane compartments, with different illustrative contents, not invented crystals.
  const lysosome=makeGroup('lysosome',[-.30,-1.03,2.38]);
  add(lysosome,createOrganicShellGeometry({radii:[.38,.35,.37],cut:Math.PI*.34,distortion:.06}), '#afc46f',[0,0,0],[1,1,1],.82);
  rim(lysosome,[.38,.35,.37],Math.PI*.34,'#c0d28a',.009,.06);
  for(let i=0;i<7;i++){const a=i*2.399,r=.10+(i%2)*.07;blob(lysosome,[Math.cos(a)*r,-.08+(i%3)*.03,Math.sin(a)*r],[.048,.04,.05],i%2?'#bac57c':'#869d59');}
  mark('lysosome',[-.30,-.50,2.38]);
  const peroxisome=makeGroup('peroxisome',[.73,-1.23,2.73]);
  add(peroxisome,createOrganicShellGeometry({radii:[.29,.28,.29],distortion:.05}), '#73bbc7',[0,0,0],[1,1,1],.48);
  for(let i=0;i<6;i++){const a=i*2.399;blob(peroxisome,[Math.cos(a)*.12,-.02+(i%3)*.045,Math.sin(a)*.12],[.027,.025,.027],'#b6dadd');}
  mark('peroxisome',[.73,-.80,2.73]);

  // Transport vesicles have a membrane boundary and small internal cargo.
  const vesicle=makeGroup('vesicle');
  [[.35,.02,-1.65],[2.62,.10,-.38],[3.38,-.03,.78],[.38,-.48,.96]].forEach((p,i)=>{
    const radius=.14+(i%2)*.035;
    const shell=blob(vesicle,p,[radius,radius*.92,radius],'#d6bf85',.56);
    if(i===1)shell.userData.associatedWith='golgi';
    for(let j=0;j<3;j++){
      const content=blob(vesicle,[p[0]+Math.cos(j*2.1)*radius*.36,p[1]-.025,p[2]+Math.sin(j*2.1)*radius*.36],[.024,.024,.024],'#f0dfb0');
      if(i===1)content.userData.associatedWith='golgi';
    }
  });
  // A short budding neck associates the nearby vesicle with the Golgi membrane.
  tube(vesicle,[[2.40,.01,-.33],[2.50,.05,-.36],[2.62,.10,-.38]],.042,'#d6bf85',.75).userData.associatedWith='golgi';
  mark('vesicle',[3.38,.34,.78]);

  // Three distinct filament systems in a common interphase animal-cell layout.
  const cytoskeleton=makeGroup('cytoskeleton');
  const paths=createCytoskeletonPaths();
  for(const [type,list,radius,color] of [['microtubule',paths.microtubules,.026,'#c9ad7c'],['actin',paths.actin,.009,'#76c7b1'],['intermediate',paths.intermediate,.012,'#94b6cb']]){
    const mesh=add(cytoskeleton,createFilamentBundleGeometry(list,radius),color,[0,0,0],[1,1,1],type==='actin'?.26:.31);
    mesh.userData.filamentType=type;mesh.userData.filamentRadius=radius;
  }
  for(let i=0;i<2;i++){
    const barrel=add(cytoskeleton,createCentrioleGeometry(),'#c9ad7c',[paths.origin[0]+(i?.13:-.10),paths.origin[1],paths.origin[2]], [1,1,1],.70);
    if(i)barrel.rotation.x=Math.PI/2;
    barrel.userData.subpart='microtubule-organizing-region';
  }
  mark('cytoskeleton',[-1.3,-1.5,1.9]);
  root.updateMatrixWorld(true);
  // UI-only volume samples. Exclusion boxes keep the guides out of membrane-bound
  // organelles; the dots are not molecule counts and form no enclosing boundary.
  const excluded=meshes.filter(mesh=>!['membrane','cytosol','cytoskeleton','ribosome'].includes(mesh.userData.organelle)).map(mesh=>new THREE.Box3().setFromObject(mesh).expandByScalar(.045));
  const halton=(value,base)=>{let fraction=1,result=0;while(value){fraction/=base;result+=fraction*(value%base);value=Math.floor(value/base);}return result;};
  const guides=[];
  for(let i=1;i<6000&&guides.length<330;i++){
    const point=new THREE.Vector3((halton(i,2)-.5)*8.4,-2.3+halton(i,3)*3.1,(halton(i,5)-.5)*6.8);
    if((point.x/4.6)**2+(point.y/2.82)**2+(point.z/3.82)**2>.78||excluded.some(box=>box.containsPoint(point)))continue;
    guides.push(...point.toArray());
  }
  const guideGeometry=new THREE.BufferGeometry();guideGeometry.setAttribute('position',new THREE.Float32BufferAttribute(guides,3));
  const pixels=new Uint8Array(16*16*4);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const index=(y*16+x)*4,r=Math.hypot((x-7.5)/7.5,(y-7.5)/7.5);
    pixels[index]=pixels[index+1]=pixels[index+2]=255;pixels[index+3]=Math.round(255*Math.max(0,Math.min(1,(1-r)*2)));
  }
  const pointMap=new THREE.DataTexture(pixels,16,16);pointMap.minFilter=pointMap.magFilter=THREE.LinearFilter;pointMap.needsUpdate=true;
  const guide=new THREE.Points(guideGeometry,new THREE.PointsMaterial({color:'#91e1ca',map:pointMap,size:.16,sizeAttenuation:true,transparent:true,opacity:.95,alphaTest:.01,depthWrite:false,toneMapped:false}));
  guide.visible=false;guide.userData.role='selection-guide';root.add(guide);selectionVisuals.cytosol=guide;
  return {root,groups,meshes,markers,selectionVisuals};
}
