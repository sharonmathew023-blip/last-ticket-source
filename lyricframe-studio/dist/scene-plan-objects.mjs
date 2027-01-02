import {scatterInstances} from './scene-plan-scatter.mjs';
// A universal voxel object library: JSON supplies geometry, not executable code.
export function createPixelTexture(T,kind='pixel'){
 const tile=document.createElement('canvas');tile.width=tile.height=32;const ctx=tile.getContext('2d');
 let seed=1987;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 ctx.fillStyle=kind==='solid'?'#ffffff':'#f7f7f7';ctx.fillRect(0,0,32,32);
 if(kind==='solid'){const map=new T.CanvasTexture(tile);map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false;return map;}
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){const v=rand();if(v>.47){const q=v>.91?255:Math.round(213+v*32);ctx.fillStyle='rgb('+q+','+q+','+q+')';ctx.fillRect(x,y,1,1)}}
 if(kind!=='pixel'){
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
   const grain=rand();let v;
   if(kind==='wood')v=215+32*Math.sin(x*1.7+Math.sin(y*.45)*.7)+grain*8;
   else if(kind==='weave')v=210+25*((x+y)%2)+8*((x%4<2)===(y%4<2))+grain*9;
   else v=218+18*Math.sin(x*.41+y*.22)+grain*12;
   const q=Math.max(0,Math.min(255,Math.round(v)));ctx.fillStyle='rgb('+q+','+q+','+q+')';ctx.fillRect(x,y,1,1);
  }
 }
 const map=new T.CanvasTexture(tile);map.magFilter=T.NearestFilter;map.minFilter=T.LinearFilter??T.NearestFilter;map.generateMipmaps=false;
 return map;
}
export function dominantColor(boxes){
 const vol=b=>b.size[0]*b.size[1]*b.size[2];
 return boxes.length?boxes.reduce((a,b)=>vol(b)>vol(a)?b:a).color:"#ffc991";
}
export function createBoxLibrary(T,{film=false}={}){
 const geometry=new T.BoxGeometry(1,1,1),rounded=film?bevelCube(T):geometry,maps=new Map(),materials=new Map(),dummy=new T.Group();
 function materialFor(color,kind='matte',texture='pixel'){
  const key=kind+color+texture;
  if(!materials.has(key)){
   if(!maps.has(texture))maps.set(texture,createPixelTexture(T,texture));
   const options={color,map:maps.get(texture),roughness:film?.71:.85,metalness:0};
   if(film&&texture!=='pixel'){options.bumpMap=maps.get(texture);options.bumpScale=texture==='weave'?.013:.022;}
   if(kind==='metal')Object.assign(options,{metalness:film?.47:.65,roughness:.31});
   if(kind==='emissive')Object.assign(options,{emissive:color,emissiveIntensity:film?2.65:.75});
   if(kind==='glass')Object.assign(options,{transparent:true,opacity:.52,roughness:.25,depthWrite:false});
   materials.set(key,new T.MeshStandardMaterial(options));
  }
  return materials.get(key);
 }
 function put(group,b,detail){
  const m=new T.Mesh(detail?rounded:geometry,materialFor(b.color,b.material,b.texture));m.position.set(...b.position);m.rotation.set(...(b.rotation??[0,0,0]));m.scale.set(...b.size);group.add(m);return m;
 }
 function populate(group,boxes,detail=film){
  const batches=new Map();
  for(const b of boxes){
   if(b.material==='glass'){put(group,b,detail);continue} // transparent boxes need ordinary depth sorting
   const key=(b.material??'matte')+b.color+(b.texture??'pixel');if(!batches.has(key))batches.set(key,[]);batches.get(key).push(b);
  }
  for(const batch of batches.values()){
   if(batch.length===1){put(group,batch[0],detail);continue}
   const m=new T.InstancedMesh(detail?rounded:geometry,materialFor(batch[0].color,batch[0].material,batch[0].texture),batch.length);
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
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],localLo=[Infinity,Infinity,Infinity],localHi=[-Infinity,-Infinity,-Infinity],world=new T.Matrix4(),corner=new T.Vector3();
  // The existing trimmed Three bundle exports Group and Matrix4, but not Box3.
  // Transform the eight corners of every original box to compute actual world bounds.
  for(const b of def.boxes){
   dummy.position.set(...b.position);dummy.rotation.set(...b.rotation);dummy.scale.set(...b.size);dummy.updateMatrix();
   world.multiplyMatrices(group.matrixWorld,dummy.matrix);
   for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5]){
    corner.set(x,y,z).applyMatrix4(dummy.matrix);
    for(const [j,value] of [corner.x,corner.y,corner.z].entries()){localLo[j]=Math.min(localLo[j],value);localHi[j]=Math.max(localHi[j],value);}
    corner.set(x,y,z).applyMatrix4(world);
    for(const [j,value] of [corner.x,corner.y,corner.z].entries()){lo[j]=Math.min(lo[j],value);hi[j]=Math.max(hi[j],value)}
   }
  }
  const center=new T.Vector3(...lo.map((v,j)=>(v+hi[j])*.5));
  const matchCenter=new T.Vector3(...localLo.map((v,j)=>(v+localHi[j])*.5)),matchRadius=Math.hypot(...localHi.map((v,j)=>(v-localLo[j])*.5));
  return {group,matchCenter,matchRadius,basePosition:group.position.clone(),baseScale:group.scale.clone(),center,localCenter:center.clone().applyMatrix4(group.matrixWorld.clone().invert()),radius:Math.max(...hi.map((v,j)=>v-lo[j]))/2,offset:center.clone().sub(group.position),color:dominantColor(def.boxes)};
 }
 function scatter(group,def,spec){
  // Flatten each deterministic copy into a shared batch. Thousands of leaves/flowers
  // use a handful of instanced meshes instead of thousands of scene graph objects.
  const instances=scatterInstances(spec),all=[],v=new T.Vector3(),pivot=new T.Group();
  for(const it of instances){const yaw=it.rotation[1],scale=it.scale[0],c=Math.cos(yaw),s=Math.sin(yaw);
   pivot.rotation.set(0,yaw,0);
   for(const b of def.boxes){
    dummy.rotation.set(...b.rotation);dummy.quaternion.premultiply(pivot.quaternion);
    v.set(b.position[0]*scale,b.position[1]*scale,b.position[2]*scale);
    all.push({...b,position:[it.position[0]+c*v.x+s*v.z,it.position[1]+v.y,it.position[2]-s*v.x+c*v.z],size:b.size.map(x=>x*scale),rotation:[dummy.rotation.x,dummy.rotation.y,dummy.rotation.z]});
   }
  }
  populate(group,all,false);return all.length;
 }
 function release(group){group.traverse(o=>{if(o.isInstancedMesh)o.dispose()});group.clear()}
 function dispose(){geometry.dispose();if(rounded!==geometry)rounded.dispose();for(const m of maps.values())m.dispose();maps.clear();for(const m of materials.values())m.dispose();materials.clear()}
 return {populate,build,scatter,release,dispose};
}

// A small physical bevel with analytical rounded normals. Dense foliage keeps original
// 12-triangle cubes; close objects and characters get restrained edge highlights.
export function bevelCube(T){
 const g=new T.BoxGeometry(1,1,1,4,4,4),p=g.attributes.position,n=g.attributes.normal;
 for(let i=0;i<p.count;i++){
  const a=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.abs(x)>.49?Math.sign(x)*.5:Math.abs(x)>.01?Math.sign(x)*.464:0);
  const b=a.map(x=>Math.max(-.464,Math.min(.464,x))),d=a.map((x,j)=>x-b[j]),l=Math.hypot(...d)||1;
  p.setXYZ(i,b[0]+d[0]/l*.036,b[1]+d[1]/l*.036,b[2]+d[2]/l*.036);n.setXYZ(i,d[0]/l,d[1]/l,d[2]/l);
 }
 g.computeBoundingSphere();return g;
}
