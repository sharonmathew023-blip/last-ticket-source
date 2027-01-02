// A universal voxel object library: JSON supplies geometry, not executable code.
export function createPixelTexture(T,kind='pixel'){
 const tile=document.createElement('canvas');tile.width=tile.height=16;const ctx=tile.getContext('2d');
 let seed=1987;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 ctx.fillStyle='#f7f7f7';ctx.fillRect(0,0,16,16);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){const v=rand();if(v>.47){const q=v>.87?255:Math.round(225+v*21);ctx.fillStyle='rgb('+q+','+q+','+q+')';ctx.fillRect(x,y,1,1)}}
 if(kind!=='pixel'){
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const grain=rand();let v;
   if(kind==='wood')v=215+32*Math.sin(x*1.7+Math.sin(y*.45)*.7)+grain*8;
   else if(kind==='weave')v=210+25*((x+y)%2)+8*((x%4<2)===(y%4<2))+grain*9;
   else v=232+12*Math.sin(x*.7+y*.31)+grain*10;
   const q=Math.max(0,Math.min(255,Math.round(v)));ctx.fillStyle='rgb('+q+','+q+','+q+')';ctx.fillRect(x,y,1,1);
  }
 }
 const map=new T.CanvasTexture(tile);map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false;
 return map;
}
export function dominantColor(boxes){
 const vol=b=>b.size[0]*b.size[1]*b.size[2];
 return boxes.length?boxes.reduce((a,b)=>vol(b)>vol(a)?b:a).color:"#ffc991";
}
export function createBoxLibrary(T){
 const geometry=new T.BoxGeometry(1,1,1),maps=new Map(),materials=new Map(),dummy=new T.Group();
 function materialFor(color,kind='matte',texture='pixel'){
  const key=kind+color+texture;
  if(!materials.has(key)){
   if(!maps.has(texture))maps.set(texture,createPixelTexture(T,texture));
   const options={color,map:maps.get(texture),roughness:.85,metalness:0};
   if(kind==='metal')Object.assign(options,{metalness:.65,roughness:.34});
   if(kind==='emissive')Object.assign(options,{emissive:color,emissiveIntensity:.75});
   if(kind==='glass')Object.assign(options,{transparent:true,opacity:.52,roughness:.25,depthWrite:false});
   materials.set(key,new T.MeshStandardMaterial(options));
  }
  return materials.get(key);
 }
 function put(group,b){
  const m=new T.Mesh(geometry,materialFor(b.color,b.material,b.texture));m.position.set(...b.position);m.rotation.set(...(b.rotation??[0,0,0]));m.scale.set(...b.size);group.add(m);return m;
 }
 function populate(group,boxes){
  const batches=new Map();
  for(const b of boxes){
   if(b.material==='glass'){put(group,b);continue} // transparent boxes need ordinary depth sorting
   const key=(b.material??'matte')+b.color+(b.texture??'pixel');if(!batches.has(key))batches.set(key,[]);batches.get(key).push(b);
  }
  for(const batch of batches.values()){
   if(batch.length===1){put(group,batch[0]);continue}
   const m=new T.InstancedMesh(geometry,materialFor(batch[0].color,batch[0].material,batch[0].texture),batch.length);
   for(let j=0;j<batch.length;j++){
    const b=batch[j];dummy.position.set(...b.position);dummy.rotation.set(...(b.rotation??[0,0,0]));dummy.scale.set(...b.size);dummy.updateMatrix();m.setMatrixAt(j,dummy.matrix);
   }
   m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();group.add(m);
  }
 }
 function build(def,instance){
  const group=new T.Group();group.name=instance.id;populate(group,def.boxes);
  group.position.set(...instance.position);group.rotation.set(...instance.rotation);group.scale.set(...instance.scale);group.updateMatrixWorld(true);
  // Filled-screen motion is centered on each actual object's bounds, not a hardcoded prop.
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],world=new T.Matrix4(),corner=new T.Vector3();
  // The existing trimmed Three bundle exports Group and Matrix4, but not Box3.
  // Transform the eight corners of every original box to compute actual world bounds.
  for(const b of def.boxes){
   dummy.position.set(...b.position);dummy.rotation.set(...b.rotation);dummy.scale.set(...b.size);dummy.updateMatrix();
   world.multiplyMatrices(group.matrixWorld,dummy.matrix);
   for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5]){
    corner.set(x,y,z).applyMatrix4(world);
    for(const [j,value] of [corner.x,corner.y,corner.z].entries()){lo[j]=Math.min(lo[j],value);hi[j]=Math.max(hi[j],value)}
   }
  }
  const center=new T.Vector3(...lo.map((v,j)=>(v+hi[j])*.5));
  return {group,basePosition:group.position.clone(),baseScale:group.scale.clone(),center,localCenter:center.clone().applyMatrix4(group.matrixWorld.clone().invert()),radius:Math.max(...hi.map((v,j)=>v-lo[j]))/2,offset:center.clone().sub(group.position),color:dominantColor(def.boxes)};
 }
 function release(group){group.traverse(o=>{if(o.isInstancedMesh)o.dispose()});group.clear()}
 function dispose(){geometry.dispose();for(const m of maps.values())m.dispose();maps.clear();for(const m of materials.values())m.dispose();materials.clear()}
 return {populate,build,release,dispose};
}
