const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const load=file=>import(pathToFileURL(path.resolve(__dirname,'../dist',file)));
  const [{createCellModel},{organelles},THREE]=await Promise.all([load('cell-model.js'),load('cell-data.js'),load('vendor/three.module.js')]);
  const model=createCellModel(),expected=new Set(organelles.map(o=>o.id));
  assert.deepEqual(new Set(Object.keys(model.groups)),expected,'Every curriculum component needs its own model group');
  assert.deepEqual(new Set(Object.keys(model.markers)),expected,'Every component needs a label anchor');
  model.root.updateMatrixWorld(true);
  let triangles=0,maxExtent=0;
  const point=new THREE.Vector3(),matrix=new THREE.Matrix4(),instance=new THREE.Matrix4();
  for(const mesh of model.meshes){
    assert(expected.has(mesh.userData.organelle),'Mesh has no curriculum identity');
    assert(Number.isFinite(mesh.material.userData.baseOpacity)&&mesh.material.userData.glow.isColor,'Selection material metadata missing');
    const geometry=mesh.geometry,vertices=geometry.attributes.position;
    assert(vertices.array.every(Number.isFinite)&&geometry.attributes.normal.array.every(Number.isFinite),'Invalid geometry');
    const count=mesh.isInstancedMesh?mesh.count:1;
    triangles+=(geometry.index?geometry.index.count/3:vertices.count/3)*count;
    for(let i=0;i<count;i++){
      if(mesh.isInstancedMesh){mesh.getMatrixAt(i,instance);matrix.multiplyMatrices(mesh.matrixWorld,instance);}else matrix.copy(mesh.matrixWorld);
      for(let j=0;j<vertices.count;j++){
        point.fromBufferAttribute(vertices,j).applyMatrix4(matrix);
        assert(point.toArray().every(Number.isFinite),'Invalid world transform');
        const extent=(point.x/4.6)**2+(point.y/2.82)**2+(point.z/3.82)**2;
        if(mesh.userData.organelle!=='membrane'){maxExtent=Math.max(maxExtent,extent);assert(extent<1.045,mesh.userData.organelle+' protrudes beyond the cell boundary');}
        if(mesh.userData.organelle==='nucleolus')assert(((point.x+.85)/1.23)**2+((point.y-.25)/1.06)**2+((point.z+.35)/1.13)**2<.9,'Nucleolus lies outside the nucleus');
      }
    }
  }
  for(const id of expected)assert(model.meshes.some(mesh=>mesh.userData.organelle===id),id+' has no selectable geometry');
  for(const child of model.groups.mitochondrion.children){
    assert.equal(child.children.length,3,'Mitochondrial shell and folds need a common instance transform');
    assert(child.children.every(mesh=>mesh.userData.organelle==='mitochondrion'),'Mitochondrial picking identity lost');
  }
  assert(triangles<150000,'Overview exceeds the triangle budget');
  assert(model.meshes.length<150,'Overview exceeds the draw-call budget');
  const ribosomeBatches=model.groups.ribosome.children.filter(mesh=>mesh.isInstancedMesh);
  assert.equal(ribosomeBatches.length,4,'Attached and free ribosome subunits should batch separately');
  assert.equal(ribosomeBatches.filter(mesh=>mesh.userData.associatedWith==='rer').length,2,'RER context must retain attached ribosomes');
  assert(model.groups.nucleolus.children.every(mesh=>mesh.userData.associatedWith==='nucleus'),'Nuclear context must retain the nucleolus');
  const filaments=model.meshes.filter(mesh=>mesh.userData.filamentType),byType=Object.fromEntries(filaments.map(mesh=>[mesh.userData.filamentType,mesh]));
  assert.deepEqual(new Set(Object.keys(byType)),new Set(['microtubule','actin','intermediate']),'Filament systems must be distinguishable');
  assert(byType.actin.userData.filamentRadius<byType.intermediate.userData.filamentRadius&&byType.intermediate.userData.filamentRadius<byType.microtubule.userData.filamentRadius,'Relative filament thickness order changed');
  const intermediate=byType.intermediate.geometry.attributes.position;
  for(let i=0;i<intermediate.count;i++)assert(((intermediate.getX(i)+.85)/1.23)**2+((intermediate.getY(i)-.25)/1.06)**2+((intermediate.getZ(i)+.35)/1.13)**2>1,'Intermediate filament geometry enters the nucleus');
  const guide=model.selectionVisuals.cytosol;
  assert(guide.isPoints&&!guide.visible&&!model.meshes.includes(guide),'Cytosol selection should be a hidden UI guide, not a membrane');
  assert(guide.geometry.attributes.position.count>=80,'Cytosol needs a visible volume cue');
  for(let i=0;i<guide.geometry.attributes.position.count;i++){
    point.fromBufferAttribute(guide.geometry.attributes.position,i);
    assert((point.x/4.6)**2+(point.y/2.82)**2+(point.z/3.82)**2<.8,'Cytosol guide lies outside the indicated region');
    assert(((point.x+.85)/1.23)**2+((point.y-.25)/1.06)**2+((point.z+.35)/1.13)**2>1,'Cytosol guide enters the nucleus');
  }
  console.log(JSON.stringify({passed:true,components:expected.size,meshes:model.meshes.length,triangles,maxExtent:+maxExtent.toFixed(3)}));
})().catch(error=>{console.error(error);process.exitCode=1});
