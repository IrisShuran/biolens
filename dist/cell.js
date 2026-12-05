import * as THREE from './vendor/three.module.js';
import {organelles,secretion} from './cell-data.js';
import {createCellModel} from './cell-model.js';
const $=id=>document.getElementById(id),byId=Object.fromEntries(organelles.map(o=>[o.id,o]));
let renderer,scene,camera,root,selected='nucleus',tour=-1,tourStart=0,tourPlaying=false,lastFrame=0,ready=false,needsRender=true,framePending=false,viewportVisible=true;
let azimuth=.65,elevation=.73,distance=12.6;const groups={},markers={},meshes=[],labelNodes={},ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let cargo;
let selectionVisuals={};
const vec=p=>new THREE.Vector3(...p);
function mark(id,p){markers[id]=vec(p);const b=document.createElement('span');b.className='cell-label';b.textContent=byId[id].name;labelNodes[id]=b;$('cellLabels').append(b)}
function build(){
 const model=createCellModel();root=model.root;scene.add(root);
 Object.assign(groups,model.groups);meshes.push(...model.meshes);
 selectionVisuals=model.selectionVisuals;
 for(const [id,point] of Object.entries(model.markers))mark(id,point);
 cargo=new THREE.Mesh(new THREE.SphereGeometry(.13,16,12),new THREE.MeshStandardMaterial({color:'#fff7b3',emissive:'#9b8951',emissiveIntensity:.5}));
 root.add(cargo);cargo.visible=false;
 const key=document.createElement('div');key.id='cellFilamentKey';key.className='cell-selection-key';key.hidden=true;
 for(const [text,color] of [['微管','#c9ad7c'],['肌动蛋白微丝','#76c7b1'],['中间丝','#94b6cb']]){const item=document.createElement('span'),swatch=document.createElement('i'),label=document.createElement('span');swatch.style.background=color;label.textContent=text;item.append(swatch,label);key.append(item)}
 $('cellViewport').append(key);
 const hint=document.createElement('div');hint.id='cellCytosolKey';hint.className='cell-selection-key';hint.hidden=true;hint.textContent='青色点为选中提示；胞质溶胶没有独立包膜。';$('cellViewport').append(hint);
}
function scheduleFrame(){if(!framePending&&ready&&!document.hidden&&!$('cellMain').hidden&&viewportVisible){framePending=true;requestAnimationFrame(animate)}}
function invalidate(){needsRender=true;scheduleFrame()}
function cameraPosition(){const fittedDistance=distance*Math.max(1,1.1/camera.aspect);camera.position.set(fittedDistance*Math.cos(elevation)*Math.sin(azimuth),fittedDistance*Math.sin(elevation),fittedDistance*Math.cos(elevation)*Math.cos(azimuth));camera.lookAt(0,0,0);invalidate()}
function updateEmphasis(){
 const isolated=$('cellIsolate').checked;
 if(selectionVisuals.cytosol)selectionVisuals.cytosol.visible=selected==='cytosol';
 if($('cellFilamentKey'))$('cellFilamentKey').hidden=selected!=='cytoskeleton';
 if($('cellCytosolKey'))$('cellCytosolKey').hidden=selected!=='cytosol';
 for(const mesh of meshes){
   const active=mesh.userData.organelle===selected||mesh.userData.associatedWith===selected,base=mesh.material.userData.baseOpacity;
   mesh.material.opacity=isolated?(active?(mesh.userData.role==='context-shell'?Math.max(base,.28):base):Math.min(base,.045)):base;
   if(active&&selected==='cytosol'&&mesh.userData.role==='context-shell')mesh.material.opacity=base;
   if(active&&selected==='cytoskeleton'&&mesh.userData.filamentType)mesh.material.opacity=Math.max(mesh.material.opacity,.82);
   const transparent=mesh.material.opacity<1;
   if(mesh.material.transparent!==transparent){mesh.material.transparent=transparent;mesh.material.needsUpdate=true}
   mesh.material.depthWrite=mesh.material.opacity>=1;
   mesh.material.emissive.copy(mesh.material.userData.glow);mesh.material.emissiveIntensity=active&&selected!=='cytosol'?.16:0;
 }
 invalidate();
}
function select(id,manual=true){if(manual)pauseTour();selected=id;const o=byId[id];$('orgTag').textContent=o.tag;$('orgName').textContent=o.name;$('orgEnglish').textContent=o.en;$('orgShape').textContent=o.shape;$('orgJob').textContent=o.job;$('orgLink').textContent=o.link;$('orgNote').textContent=o.note;$('nucleusDNA').hidden=id!=='nucleus';$('mitoEnter').hidden=id!=='mitochondrion';$('membraneEnter').hidden=id!=='membrane';$('cellSelectionStatus').textContent='已选择：'+o.name;document.querySelectorAll('[data-org]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.org===id));if(ready)updateEmphasis()}
function directory(){const tags=[...new Set(organelles.map(o=>o.tag))];for(const tag of tags){const section=document.createElement('div');section.className='org-group';const h=document.createElement('h3');h.textContent=tag;const list=document.createElement('div');organelles.filter(o=>o.tag===tag).forEach(o=>{let b=document.createElement('button');b.dataset.org=o.id;b.textContent=o.name;b.style.setProperty('--org',o.color);b.onclick=()=>select(o.id);list.append(b)});section.append(h,list);$('organelleDirectory').append(section)}}
function pauseTour(){tourPlaying=false;$('cellTourPlay').textContent=tour===4?'重播旅程':'播放旅程';invalidate()}
function tourStep(i){tour=Math.max(0,Math.min(4,i));tourStart=performance.now();const step=secretion[tour];select(step.id,false);$('cellTourTitle').textContent=(tour+1)+' / 5 · '+step.title;$('cellTourText').textContent=step.text;$('orgLink').textContent=step.text;$('cellSelectionStatus').textContent=(tour+1)+' / 5 · '+step.cargo+' · '+byId[step.id].name;$('cellTourPrev').disabled=tour===0;$('cellTourNext').textContent=tour===4?'回到起点':'下一步';document.querySelectorAll('[data-tour]').forEach((b,j)=>b.setAttribute('aria-pressed',j===tour));if(ready){cargo.visible=true;cargo.position.copy(vec(step.from));cargo.material.color.set(tour===0?'#b9d9ff':'#fff1a6')}}
function tourControls(){['细胞核','粗面内质网','运输囊泡','高尔基体','细胞膜'].forEach((s,i)=>{const b=document.createElement('button');b.textContent='0'+(i+1)+' '+s;b.dataset.tour=i;b.onclick=()=>{pauseTour();tourStep(i)};$('cellTourSteps').append(b)});$('cellTourPlay').onclick=()=>{if(tourPlaying){pauseTour();return}tourStep(tour<0||tour===4?0:tour);tourStart=performance.now();tourPlaying=true;$('cellTourPlay').textContent='暂停旅程';invalidate();document.querySelector('.cell-workspace').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})};$('cellTourPrev').onclick=()=>{pauseTour();tourStep(tour-1)};$('cellTourNext').onclick=()=>{pauseTour();tourStep((tour+1)%5)};$('cellTourExit').onclick=()=>{pauseTour();tour=-1;if(cargo)cargo.visible=false;invalidate();document.querySelectorAll('[data-tour]').forEach(b=>b.setAttribute('aria-pressed','false'));$('cellTourTitle').textContent='自由探索';$('cellTourText').textContent='选择模型或图鉴中的结构查看详解。点击播放旅程可重新开始。'};tourStep(0);}
function quiz(){const choices=['分泌蛋白可能无法被正确分类并送达目的地','所有 DNA 的碱基序列立即改变','核糖体再也不能读取任何 mRNA'];$('cellQuizChoices').replaceChildren();$('cellQuizFeedback').textContent='';$('cellQuizRetry').hidden=true;choices.forEach((s,i)=>{let b=document.createElement('button');b.textContent=String.fromCharCode(65+i)+' · '+s;b.onclick=()=>{[...$('cellQuizChoices').children].forEach((x,j)=>{x.disabled=true;x.classList.toggle('correct',j===0);x.classList.toggle('wrong',j===i&&i!==0)});$('cellQuizFeedback').textContent=(i===0?'正确。':'再想一想。')+'高尔基体参与加工与分选；功能受损可影响分泌货物的去向，并不等于所有转录或翻译立即停止。';$('cellQuizRetry').hidden=false};$('cellQuizChoices').append(b)});$('cellQuizRetry').onclick=quiz}
function labels(){const rect=$('cellViewport').getBoundingClientRect(),occupied=[];const order=[selected,'nucleus','rer','golgi','mitochondrion'];Object.values(labelNodes).forEach(n=>n.hidden=true);if(!$('cellShowLabels').checked)return;for(const id of new Set(order)){const p=markers[id].clone().project(camera),x=(p.x*.5+.5)*rect.width,y=(-p.y*.5+.5)*rect.height;if(p.z>1||x<45||x>rect.width-45||y<45||y>rect.height-20)continue;if(occupied.some(q=>Math.abs(q[0]-x)<95&&Math.abs(q[1]-y)<32))continue;const label=labelNodes[id];label.hidden=false;label.style.left=x+'px';label.style.top=y+'px';label.classList.toggle('selected',id===selected);occupied.push([x,y])}}
function controls(){const canvas=$('cellCanvas');let down=null,moved=false;canvas.onpointerdown=e=>{down=[e.clientX,e.clientY];moved=false;canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(!down)return;const dx=e.clientX-down[0],dy=e.clientY-down[1];if(Math.abs(dx)+Math.abs(dy)>2)moved=true;azimuth-=dx*.006;elevation=Math.max(.15,Math.min(1.45,elevation+dy*.005));down=[e.clientX,e.clientY];cameraPosition()};canvas.onpointerup=e=>{down=null;if(moved)return;const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(meshes).filter(h=>!$('cellIsolate').checked||h.object.userData.organelle===selected||h.object.userData.associatedWith===selected);const hit=hits.find(h=>h.object.userData.role!=='context-shell')||hits.find(h=>h.object.userData.organelle==='cytosol')||hits[0];if(hit)select(hit.object.userData.organelle)};canvas.onpointercancel=()=>down=null;canvas.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(7,Math.min(19,distance+e.deltaY*.008));cameraPosition()},{passive:false});canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')azimuth-=.1;if(e.key==='ArrowRight')azimuth+=.1;if(e.key==='ArrowUp')elevation=Math.min(1.45,elevation+.1);if(e.key==='ArrowDown')elevation=Math.max(.15,elevation-.1);if(e.key==='+'||e.key==='=')distance=Math.max(7,distance-.7);if(e.key==='-')distance=Math.min(19,distance+.7);cameraPosition()};$('cellReset').onclick=()=>{azimuth=.65;elevation=.73;distance=12.6;cameraPosition()};$('cellIsolate').onchange=updateEmphasis;$('cellShowLabels').onchange=invalidate;}
function animate(t){
 framePending=false;
 if(!ready||document.hidden||$('cellMain').hidden||!viewportVisible){lastFrame=t;return}
 if(tour>=0&&cargo.visible&&tourPlaying){
   const u=Math.min(1,(t-tourStart)/4200),ease=u*u*(3-2*u);
   cargo.position.lerpVectors(vec(secretion[tour].from),vec(secretion[tour].to),ease);
   if(u>=1){if(tour<4){const nextStart=tourStart+4200;tourStep(tour+1);tourStart=nextStart}else pauseTour()}
 }
 if(needsRender||(tourPlaying&&t-lastFrame>=33)){renderer.render(scene,camera);labels();needsRender=false;lastFrame=t}
 if(tourPlaying)scheduleFrame();
}
export function initCell(){directory();tourControls();quiz();$('nucleusDNA').onclick=()=>{pauseTour();window.showBioWorld('dna')};$('mitoEnter').onclick=()=>{pauseTour();window.showBioWorld('mito')};select('nucleus',false);try{renderer=new THREE.WebGLRenderer({canvas:$('cellCanvas'),antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setClearColor('#102333');renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(42,1,.1,100);scene.add(new THREE.HemisphereLight('#e0f5ff','#34594f',1.5));const light=new THREE.DirectionalLight('#fff4dd',1.9);light.position.set(4,8,6);scene.add(light);const fill=new THREE.DirectionalLight('#a9c9ff',.55);fill.position.set(-5,2,-5);scene.add(fill);build();cameraPosition();ready=true;updateEmphasis();controls();new ResizeObserver(()=>{const r=$('cellViewport').getBoundingClientRect();if(r.width<1||r.height<1)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();cameraPosition()}).observe($('cellViewport'));$('cellLoading').hidden=true;$('cellCanvas').dataset.ready='true';invalidate();if(window.IntersectionObserver)new IntersectionObserver(entries=>{viewportVisible=entries[0].isIntersecting;if(viewportVisible)invalidate();else pauseTour()},{threshold:0}).observe($('cellViewport'))}catch(e){$('cellLoading').textContent='此设备暂时无法显示三维模型。仍可使用下方图鉴、旅程和详解学习。';console.error('Cell renderer failed',e)}document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseTour();else invalidate()});window.addEventListener('bioworldchange',()=>pauseTour());window.addEventListener('biolanguagechange',invalidate);}
