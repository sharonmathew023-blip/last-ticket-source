import {createBoxLibrary,dominantColor} from './scene-plan-objects.mjs';
import {drawPixelLyrics} from './pixel-font.mjs';
import {need,finite} from './scene-plan-schema.mjs';
import {createActor} from './scene-plan-actors.mjs';
import {sampleTransform,sampleCamera,aperturePose,throughOpening,blendPose} from './scene-plan-camera.mjs';
// Scenes are built lazily. A cache of at most two keeps GPU work bounded, including after seeks.
export function createV2Player(canvas,plan,cues,{frameState,cameraAt,captionAt,smooth,duration}){
 const T=window.THREE,W=canvas.width,H=canvas.height,X=canvas.getContext('2d');
 need(T&&X,'3D/2D canvas is unavailable');
 const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});R.setSize(W,H,false);
 const cam=new T.PerspectiveCamera(45,W/H,.01,320),portalCam=new T.PerspectiveCamera(45,W/H,.01,320),baseCam=new T.PerspectiveCamera(45,W/H,.01,320),library=createBoxLibrary(T),defs=new Map(plan.objects.map(o=>[o.id,o]));
 const cache=new Map(),targetPos=new T.Vector3(0,3.4,0),forward=new T.Vector3(),goal=new T.Vector3();
 let morph=null;
 let disposed=false,portalTarget=null,portalMesh=null,portalMaterial=null,portalGeometry=null;
 function portalResources(){
  if(portalTarget)return;
  portalTarget=new T.WebGLRenderTarget(W,H,{depthBuffer:true});
  portalGeometry=new T.PlaneGeometry(1,1);
  portalMaterial=new T.ShaderMaterial({
   uniforms:{picture:{value:portalTarget.texture},resolution:{value:new T.Vector2(W,H)}},
   vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:'uniform sampler2D picture; uniform vec2 resolution; void main(){gl_FragColor=texture2D(picture,gl_FragCoord.xy/resolution);\n#include <colorspace_fragment>\n}',
   toneMapped:false
  });
  portalMesh=new T.Mesh(portalGeometry,portalMaterial);
 }
 function applyPose(camera,pose){
  camera.position.copy(pose.position);camera.quaternion.copy(pose.quaternion);camera.fov=pose.fov;
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 }
 function poseAt(spec,t){
  const c=cameraAt(plan,t), authored=spec.camera?sampleCamera(spec.camera,t):null;
  baseCam.position.set(...(authored?authored.position:[c.x,c.y,c.z]));
  baseCam.lookAt(authored?new T.Vector3(...authored.target):targetPos);
  return {position:baseCam.position.clone(),quaternion:baseCam.quaternion.clone(),fov:authored?.fov??45};
 }
 function reset(v,t){
  t=Math.min(v.spec.end,Math.max(v.spec.time,t));
  for(const it of v.instances.values()){
   const o=it.spec,pose=o.motion?sampleTransform(o.motion,t):o;
   it.group.position.set(...pose.position);it.group.rotation.set(...pose.rotation);it.group.scale.set(...pose.scale);
   it.pose?.(t-v.spec.time);it.group.updateMatrixWorld(true);
   it.center.copy(it.localCenter).applyMatrix4(it.group.matrixWorld);it.offset.copy(it.center).sub(it.group.position);
  }
 }

 const cover=plan.shots.map(shot=>{
  const instance=shot.objects.find(o=>o.id===shot.transition.target);
  return dominantColor(defs.get(instance.object).boxes);
 });
 function getScene(i){
  if(cache.has(i)){const v=cache.get(i);cache.delete(i);cache.set(i,v);return v}
  const spec=plan.shots[i],scene=new T.Scene();scene.background=new T.Color(spec.background);
  const lighting=spec.lighting;
  scene.add(new T.HemisphereLight(lighting?.ambient?.color??'#ffffff','#8a6a7a',lighting?.ambient?.intensity??2));
  const light=new T.DirectionalLight(lighting?.key?.color??'#ffe0a8',lighting?.key?.intensity??1.6);light.position.set(...(lighting?.key?.position??[4,8,9]));scene.add(light);
  if(lighting?.shadows){light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.1,far:50});light.shadow.camera.updateProjectionMatrix();light.shadow.bias=-.001;light.shadow.normalBias=.04;}
  if(lighting?.rim){const l=new T.DirectionalLight(lighting.rim.color,lighting.rim.intensity);l.position.set(...lighting.rim.position);scene.add(l)}
  if(lighting?.fog){const f=lighting.fog;scene.fog=new T.Fog(f.color,f.near,f.far)}

  const instances=new Map();
  if(spec.ground!==null){
   const ground=new T.Group(),tiles=[],alternate='#'+new T.Color(spec.ground).multiplyScalar(.88).getHexString();
   for(let x=-10;x<=10;x+=2)for(let z=-16;z<=8;z+=2)tiles.push({size:[2,.5,2],position:[x,-.25,z],color:(x+z)%4?spec.ground:alternate,material:'matte'});
   library.populate(ground,tiles);scene.add(ground);
  }
  for(const o of spec.objects){const def=defs.get(o.object),instance=def.rig?createActor(T,library,def,{...o,start:spec.time}):library.build(def,o);instance.spec=o;scene.add(instance.group);instances.set(o.id,instance)}
  if(lighting?.shadows)scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  const v={scene,instances,spec,light};cache.set(i,v);
  while(cache.size>2){const key=cache.keys().next().value;const old=cache.get(key);old.light.shadow?.map?.dispose();library.release(old.scene);cache.delete(key)}
  return v;
 }
 function poseCover(instance,e){
  if(!instance)return;
  const factor=1+e*e*5;
  cam.getWorldDirection(forward);goal.copy(cam.position).addScaledVector(forward,2.3);
  // Approach the camera with the center of the selected object, preserving its own pivot.
  const desired=instance.center.clone().lerp(goal,e);
  instance.group.position.copy(desired).addScaledVector(instance.offset,-factor);
  instance.group.scale.copy(instance.baseScale).multiplyScalar(factor);
 }
 function clearMorph(){if(!morph)return;for(const mesh of morph.meshes)mesh.material.dispose();morph.geometry.dispose();morph=null;}
 function drawMorph(a,b,p,door){
  const aa=defs.get(a.spec.object).boxes,bb=defs.get(b.spec.object).boxes;
  if(morph?.door!==door){clearMorph();const scene=new T.Scene(),group=new T.Group(),geometry=new T.BoxGeometry(1,1,1),meshes=[];
   scene.add(group,new T.HemisphereLight('#ffffff','#826e91',2.2));
   const light=new T.DirectionalLight('#fff4db',2);light.position.set(5,8,9);scene.add(light);
   for(let i=0;i<Math.max(aa.length,bb.length);i++){const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color:'#ffffff',roughness:.65}));group.add(m);meshes.push(m)}
   morph={door,scene,group,geometry,meshes};
  }
  const edge=Math.sin(Math.PI*p),scale=1+edge*2.3;
  const from=outgoingPose(a),to=outgoingPose(b);
  morph.group.position.copy(from.center).lerp(to.center,p);cam.getWorldDirection(forward);
  morph.group.position.lerp(cam.position.clone().addScaledVector(forward,3),edge*.8);
  morph.group.quaternion.copy(from.q).slerp(to.q,p);morph.group.scale.copy(a.group.scale).lerp(b.group.scale,p).multiplyScalar(scale);
  morph.meshes.forEach((m,i)=>{
   const x=aa[i],y=bb[i],u=x??y,z=y??x;
   m.position.set(...u.position).lerp(new T.Vector3(...z.position),p);
   m.scale.set(...(x?x.size:[.001,.001,.001])).lerp(new T.Vector3(...(y?y.size:[.001,.001,.001])),p);
   m.rotation.set(...u.rotation.map((v,j)=>v+(z.rotation[j]-v)*p));
   m.material.color.set(u.color).lerp(new T.Color(z.color),p);
  });
  R.setClearColor(0,0);R.render(morph.scene,cam);X.drawImage(R.domElement,0,0);
 }
 function outgoingPose(i){return {center:i.group.position.clone(),q:i.group.quaternion.clone()};}
 // Seeded, time-derived screen atmosphere; captions are composed afterwards.
 const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
 function atmosphere(a,t){
  X.save();X.fillStyle=a.color;X.strokeStyle=a.color;const count=Math.round(95*a.density);
  for(let i=0;i<count;i++){
   const speed=a.kind==='rain'?.9:a.kind==='snow'?.05:.035;
   const x=((hash(i*3+1)+Math.sin(t*.8+i)*.025+t*(a.kind==='petals'?.018:0))%1+1)%1*W,y=((hash(i*3+2)+t*speed*(.5+hash(i+9)))%1+1)%1*H;
   const r=(.002+hash(i*3)*.004)*W;X.globalAlpha=(.18+.55*hash(i+5))*(a.kind==='fireflies'?.6+.4*Math.sin(t*3+i):1);
   if(a.kind==='rain'){X.lineWidth=Math.max(1,W*.002);X.beginPath();X.moveTo(x,y);X.lineTo(x-W*.016,y+H*.035);X.stroke()}
   else if(a.kind==='petals'){X.save();X.translate(x,y);X.rotate(t+i);X.fillRect(-r,-r,r*2,r);X.restore()}
   else{X.beginPath();X.arc(x,y,r,0,Math.PI*2);X.fill()}
  }
  X.restore();
 }
 function cinematicFinish(v,strength){
  // Localized lens glow on emissive geometry; soft screen-space approximation.
  X.save();X.globalAlpha=strength;X.globalCompositeOperation='screen';
  for(const it of v.instances.values()){
   const box=defs.get(it.spec.object).boxes.find(b=>b.material==='emissive');if(!box)continue;
   const q=it.center.clone().project(cam);if(q.z>1||q.z< -1||Math.abs(q.x)>1.25||Math.abs(q.y)>1.25)continue;
   const x=(q.x+1)*W/2,y=(1-q.y)*H/2,r=W*.19;
   const glow=X.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,box.color+'35');glow.addColorStop(.32,box.color+'1c');glow.addColorStop(1,box.color+'00');X.fillStyle=glow;X.fillRect(x-r,y-r,r*2,r*2);
  }
  X.restore();X.save();X.globalAlpha=strength;const g=X.createRadialGradient(W*.5,H*.48,Math.min(W,H)*.22,W*.5,H*.48,Math.hypot(W,H)*.52);g.addColorStop(0,'#00000000');g.addColorStop(1,'#190e2b46');X.fillStyle=g;X.fillRect(0,0,W,H);X.restore();
 }
 const draw=t=>{
  need(!disposed,'Player has been disposed');need(finite(t),'Frame time must be finite');t=Math.max(0,Math.min(duration(plan),t));
  const f=frameState(plan,t),v=getScene(f.i),spec=plan.shots[f.i],door=f.k>0?f.door:f.i,tr=plan.shots[door].transition;
  const outgoing=f.k===0||f.leaving;
  R.shadowMap.enabled=!!spec.lighting?.shadows;
  const base=poseAt(spec,t);reset(v,t);applyPose(cam,base);
  if(f.k>0&&['portal','fly_through'].includes(tr.move)){
   const source=outgoing?v:getScene(door),destination=outgoing?getScene(door+1):v;reset(source,Math.min(t,source.spec.end));reset(destination,Math.max(t,destination.spec.time));
   const p=tr.portal,group=source.instances.get(tr.target).group;
   // The final departing pose is evaluated with the exact boundary FOV.
   const endFov=plan.shots[door].camera?sampleCamera(plan.shots[door].camera,plan.shots[door].end).fov:45;
   const opening=aperturePose(T,group,p,endFov,W/H);
   const e=tr.move==='fly_through'?Math.pow(smooth(f.k),.65):smooth(f.k);
   if(outgoing){
    const outer=blendPose(base,opening,e);applyPose(cam,outer);
    const mapped=throughOpening(T,outer,opening,p);applyPose(portalCam,mapped);
    portalResources();
    // Render the live destination from the corresponding camera BEFORE the current world.
    R.setRenderTarget(portalTarget);
    try{R.render(destination.scene,portalCam)}finally{R.setRenderTarget(null)}
    portalMesh.position.set(...p.offset);portalMesh.scale.set(...p.size,1);group.add(portalMesh);portalMesh.updateMatrixWorld(true);
    try{R.render(source.scene,cam)}finally{group.remove(portalMesh)}
   }else{
    const join=throughOpening(T,opening,opening,p);applyPose(cam,blendPose(base,join,e));
    R.render(destination.scene,cam);
   }
   X.drawImage(R.domElement,0,0);
  }else if(f.k>0&&['tile_reveal','particle_dissolve','pass_in_front'].includes(tr.move)){
   const source=getScene(door),destination=getScene(door+1),progress=smooth(f.leaving?f.k*.5:1-f.k*.5);
   reset(source,Math.min(t,source.spec.end));reset(destination,Math.max(t,destination.spec.time));
   applyPose(cam,poseAt(source.spec,Math.min(t,source.spec.end)));R.render(source.scene,cam);X.drawImage(R.domElement,0,0);
   applyPose(cam,poseAt(destination.spec,Math.max(t,destination.spec.time)));R.render(destination.scene,cam);
   if(tr.move==='pass_in_front'){
    const edge=Math.round(progress*W);if(edge>0)X.drawImage(R.domElement,0,0,edge,H,0,0,edge,H);
    // The named physical prop moves in front of the lens, hiding the seam.
    const it=source.instances.get(tr.target),parent=it.group.parent,foreground=new T.Scene();
    foreground.add(new T.HemisphereLight('#ffffff','#786b8a',2.3));
    foreground.add(it.group);cam.getWorldDirection(forward);const right=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion);
    const factor=5/Math.max(.8,it.radius??1.8),screenX=(progress-.5)*12;
    goal.copy(cam.position).addScaledVector(forward,3).addScaledVector(right,screenX);
    it.group.position.copy(goal).addScaledVector(it.offset,-factor);it.group.scale.multiplyScalar(factor);it.group.updateMatrixWorld(true);
    try{R.setClearColor(0,0);R.render(foreground,cam);X.drawImage(R.domElement,0,0)}finally{parent.add(it.group)}
   }else{
    const size=Math.max(10,Math.round(W/(tr.move==='tile_reveal'?12:32)));
    for(let y=0;y<H;y+=size)for(let x=0;x<W;x+=size){
     const noise=hash(x/size+119*y/size+door*37),rank=tr.move==='tile_reveal'?.65*(x/W)+.35*noise:noise;
     if(rank<=progress){const w=Math.min(size,W-x),h=Math.min(size,H-y);X.drawImage(R.domElement,x,y,w,h,x,y,w,h);}
     else if(tr.move==='particle_dissolve'&&rank<progress+.035){X.fillStyle=cover[door];X.globalAlpha=.8;X.fillRect(x+size*.25,y+size*.25,size*.42,size*.42);X.globalAlpha=1;}
    }
   }
  }else if(f.k>0&&tr.move==='morph'){
   const source=getScene(door),destination=getScene(door+1),progress=smooth(f.leaving?f.k*.5:1-f.k*.5);
   reset(source,Math.min(t,source.spec.end));reset(destination,Math.max(t,destination.spec.time));
   const a=source.instances.get(tr.target),b=destination.instances.get(tr.nextTarget);
   const current=outgoing?a:b;current.group.visible=false;
   try{R.render(v.scene,cam);X.drawImage(R.domElement,0,0)}finally{current.group.visible=true}
   drawMorph(a,b,progress,door);
  }else if(f.k>0&&['match_cut','zoom_out'].includes(tr.move)){
   const it=v.instances.get(outgoing?tr.target:tr.nextTarget),e=smooth(f.k);
   if(it){
    const d=Math.max(.55,(it.radius??1.7)*(tr.move==='zoom_out'?1.0:2.25)),direction=new T.Vector3(0,0,1).applyQuaternion(base.quaternion);
    const pos=it.center.clone().addScaledVector(direction,d);
    baseCam.position.copy(pos);baseCam.lookAt(it.center);
    applyPose(cam,blendPose(base,{position:pos,quaternion:baseCam.quaternion.clone(),fov:40},e));
   }
   R.render(v.scene,cam);X.drawImage(R.domElement,0,0);
  }else if(tr.move==='cut'||f.k===0){
   R.render(v.scene,cam);X.drawImage(R.domElement,0,0);
  }else{
   if(f.k>0)poseCover(v.instances.get(tr.target),smooth(f.k));
   R.render(v.scene,cam);X.drawImage(R.domElement,0,0);
   X.globalAlpha=smooth((f.k-.5)/.45);X.fillStyle=cover[f.door];X.fillRect(0,0,W,H);X.globalAlpha=1;
  }
  if(spec.lighting?.shadows&&f.k<1)cinematicFinish(v,1-smooth(f.k));
  if(spec.atmosphere)atmosphere(spec.atmosphere,t);
  const cue=captionAt(cues,t);if(cue)drawPixelLyrics(X,cue.text,t,cue,W,H,spec.caption);
 };
 draw.dispose=()=>{
  if(disposed)return;disposed=true;
  for(const v of cache.values()){v.light.shadow?.map?.dispose();library.release(v.scene)}cache.clear();clearMorph();library.dispose();portalTarget?.dispose();portalGeometry?.dispose();portalMaterial?.dispose();R.dispose();R.forceContextLoss();
 };
 draw.stats=()=>({cachedScenes:cache.size});
 return draw;
}
