import {safeStageBlocking} from './scene-blocking.mjs?v=mobile5';
import {createCompanion,EXTRA_RIGS,drawHeartBattery} from './cinematic-extras.mjs?v=mobile5';
import {createBoxLibrary,dominantColor} from './scene-plan-objects.mjs';
import {drawPixelLyrics} from './pixel-font.mjs';
import {need,finite} from './scene-plan-schema.mjs';
import {createFilmPipeline,filmSettings,addFilmSky,createWorldParticles} from './scene-plan-cinema.mjs?v=mobile5';
import {createActor} from './scene-plan-actors.mjs?v=mobile5';
import {sampleTransform,sampleCamera,aperturePose,throughOpening,blendPose,recurringMatchPose} from './scene-plan-camera.mjs?v=mobile5';
// Scenes are built lazily. A cache of at most two keeps GPU work bounded, including after seeks.
export function createV2Player(canvas,plan,cues,{frameState,cameraAt,captionAt,smooth,duration,look='film'}){
 const T=window.THREE,W=canvas.width,H=canvas.height,X=canvas.getContext('2d');
 need(T&&X,'3D/2D canvas is unavailable');
 const R=new T.WebGLRenderer({antialias:look==='film',preserveDrawingBuffer:true,alpha:true});R.setSize(W,H,false);R.shadowMap.type=T.PCFShadowMap??1;R.toneMapping=T.NoToneMapping??0;
 const film=createFilmPipeline(T,R,W,H,look);
 const cam=new T.PerspectiveCamera(45,W/H,.01,320),portalCam=new T.PerspectiveCamera(45,W/H,.01,320),baseCam=new T.PerspectiveCamera(45,W/H,.01,320),library=createBoxLibrary(T,{film:look==='film'}),defs=new Map(plan.objects.map(o=>[o.id,o]));
 const cache=new Map(),targetPos=new T.Vector3(0,3.4,0),forward=new T.Vector3(),goal=new T.Vector3();
 let morph=null;
 // A reusable compositing buffer; render both worlds only during transitions.
 const mixCanvas=document.createElement('canvas');mixCanvas.width=W;mixCanvas.height=H;const M=mixCanvas.getContext('2d');
 const panCanvas=document.createElement('canvas');panCanvas.width=W;panCanvas.height=H;const P=panCanvas.getContext('2d');
 const morphCam=new T.PerspectiveCamera(45,W/H,.01,320);
 morphCam.updateMatrixWorld(true);
 const progressOf=f=>smooth(f.leaving?f.k*.5:1-f.k*.5);
 function blendLayer(p,kind='soft',center=[W*.5,H*.5]){
  if(p<=0)return;
  if(p>=1){X.drawImage(R.domElement,0,0);return;}
  if(kind==='soft'){X.save();X.globalAlpha=p;X.drawImage(R.domElement,0,0);X.restore();return;}
  M.clearRect(0,0,W,H);M.drawImage(R.domElement,0,0);M.save();M.globalCompositeOperation='destination-in';
  let g;
  if(kind==='iris'){
   const [x,y]=center,limit=Math.max(Math.hypot(x,y),Math.hypot(W-x,y),Math.hypot(x,H-y),Math.hypot(W-x,H-y));
   const feather=Math.min(W*.028,limit*p,limit*(1-p)),r=p*(limit+W*.028);
   g=M.createRadialGradient(x,y,Math.max(0,r-feather),x,y,Math.max(.01,r+feather));g.addColorStop(0,'#fff');g.addColorStop(1,'#ffffff00');
  }else{
   const feather=W*.065,edge=(W+2*feather)*p-feather;
   g=M.createLinearGradient(edge-feather,0,edge+feather,H*.10);g.addColorStop(0,'#fff');g.addColorStop(1,'#ffffff00');
  }
  M.fillStyle=g;M.fillRect(0,0,W,H);M.restore();X.drawImage(mixCanvas,0,0);
 }
 function projected(instance,camera){
  camera.updateMatrixWorld(true);
  const pos=instance.group.getWorldPosition(new T.Vector3()),screen=pos.clone().project(camera),local=camera.worldToLocal(pos.clone());
  const relative=camera.quaternion.clone().invert().multiply(instance.group.getWorldQuaternion(instance.group.quaternion.clone()));
  return {x:Math.max(-.92,Math.min(.92,screen.x)),y:Math.max(-.90,Math.min(.90,screen.y)),depth:Math.max(.8,-local.z),relative,scale:instance.group.scale.clone(),fov:camera.fov};
 }
 function whipComposite(p,source,dest,t,k){
  // Directional smear instead of a teleporting oversized block. At the
  // middle the source slides out and the destination slides in.
  const a=poseAt(source.spec,Math.min(t,source.spec.end)),b=poseAt(dest.spec,Math.max(t,dest.spec.time));
  applyPose(cam,a);renderWorld(source,cam,t,k);P.clearRect(0,0,W,H);P.drawImage(R.domElement,0,0);
  applyPose(cam,b);renderWorld(dest,cam,t,k);
  const shift=Math.round(W*p),blur=Math.round(Math.sin(Math.PI*p)*W*.028);
  M.clearRect(0,0,W,H);M.drawImage(panCanvas,-shift,0);M.drawImage(R.domElement,W-shift,0);
  X.drawImage(mixCanvas,0,0);X.save();
  // Draw an overscanned smearing pass so no empty canvas-edge pixels appear.
  X.filter=blur>0?'blur('+Math.max(1,blur*.35)+'px)':'none';
  X.drawImage(mixCanvas,-blur,-blur*.25,W+2*blur,H+blur*.5);
  X.restore();
 }

 let disposed=false,portalTarget=null,portalMesh=null,portalMaterial=null,portalGeometry=null;
 function portalResources(){
  if(portalTarget)return;
  portalTarget=new T.WebGLRenderTarget(W,H,{depthBuffer:true,...(film.hdr?{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter}:{})});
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
  const performanceTime=t;
  t=Math.min(v.spec.end,Math.max(v.spec.time,t));
  for(const it of v.instances.values()){
   const o=it.spec,pose=o.motion?sampleTransform(o.motion,t,o.blockedMotion):o;
   // Auto-added doorway is an edit device, not a permanent pillar in the
   // composition. Reveal it only as the approach starts.
   if(o.id==='visual_door'&&['portal','fly_through'].includes(v.spec.transition.move))it.group.visible=t>=v.spec.end-v.spec.transition.seconds/2-.001;
   it.group.position.set(...pose.position);it.group.rotation.set(...pose.rotation);it.group.scale.set(...pose.scale);
   it.group.updateMatrixWorld(true);
  }
  for(const it of v.instances.values())it.pose?.(performanceTime-v.spec.time,v.instances);
  for(const it of v.instances.values()){it.group.updateMatrixWorld(true);it.center.copy(it.localCenter).applyMatrix4(it.group.matrixWorld);it.offset.copy(it.center).sub(it.group.position);}
  for(const lamp of v.pointLights){lamp.owner.group.updateMatrixWorld(true);lamp.position.copy(lamp.localEmitter).applyMatrix4(lamp.owner.group.matrixWorld);}
  v.particles?.update(t);

 }

 const cover=plan.shots.map(shot=>{
  const instance=shot.objects.find(o=>o.id===shot.transition.target);
  return dominantColor(defs.get(instance.object).boxes);
 });
 function getScene(i){
  if(cache.has(i)){const v=cache.get(i);cache.delete(i);cache.set(i,v);return v}
  const authoredSpec=plan.shots[i],spec=safeStageBlocking(authoredSpec,defs),scene=new T.Scene();scene.background=new T.Color(spec.background);
  const lighting=spec.lighting,settings=filmSettings(spec,look),shadows=look!=='classic'&&(settings?lighting?.shadows!==false:!!lighting?.shadows);
  const sky=settings&&T.SphereGeometry?addFilmSky(T,scene,spec):null;
  const pointLights=[];

  scene.add(new T.HemisphereLight(lighting?.ambient?.color??'#ffffff','#8a6a7a',lighting?.ambient?.intensity??2));
  const light=new T.DirectionalLight(lighting?.key?.color??'#ffe0a8',lighting?.key?.intensity??1.6);light.position.set(...(lighting?.key?.position??[4,8,9]));scene.add(light);
  if(shadows){light.castShadow=true;const size=look==='film'?2048:512;light.shadow.mapSize.set(size,size);
   // Shadow frustum covers the physical stage; move the source along its authored direction.
   light.position.normalize().multiplyScalar(23);light.target.position.set(0,0,-1);scene.add(light.target);
   Object.assign(light.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.1,far:60});light.shadow.camera.updateProjectionMatrix();light.shadow.bias=-.0009;light.shadow.normalBias=.045;light.shadow.radius=2.6;
  }
  if(lighting?.rim){const l=new T.DirectionalLight(lighting.rim.color,lighting.rim.intensity);l.position.set(...lighting.rim.position);scene.add(l)}
  if(lighting?.fog){const f=lighting.fog;scene.fog=new T.Fog(f.color,f.near,f.far)}

  const instances=new Map();
  if(spec.ground!==null){
   const ground=new T.Group(),tiles=[],alternate='#'+new T.Color(spec.ground).multiplyScalar(.88).getHexString();
   if(spec.floorStyle||settings){
    const style=spec.floorStyle||'grass',wood=style==='wood',asphalt=style==='asphalt',sand=style==='sand',snow=style==='snow';
    const tones=wood?[.80,.89,.96,1.03,1.13]:asphalt?[.91,.95,1,1.04,1.07]:sand||snow?[.92,.96,1,1.03,1.06]:[.78,.88,.96,1.03,1.10,1.15];
    const palette=tones.map(n=>'#'+new T.Color(spec.ground).multiplyScalar(n).getHexString());
    const texture=wood?'wood':asphalt?'clay':sand?'clay':'pixel';
    tiles.push({size:[72,.55,72],position:[0,-.54,-10],color:palette[1],material:'matte',texture});
    const spacing=look==='film'?1:look==='balanced'?1.5:2;const dx=(wood?2.8:style==='stone'||style==='tile'?1.20:1.4)*spacing,dz=wood?.55*spacing:dx;
    for(let x=-14;x<=14;x+=dx)for(let z=-22;z<=10;z+=dz){
     const k=Math.abs(Math.floor(Math.sin(x*46.12+z*92.7)*13751))%palette.length;
     tiles.push({size:[dx-.018,.5,dz-.018],position:[x+(wood&&Math.floor(z/dz)%2?dx*.36:0),-.25,z],color:palette[k],material:'matte',texture});
    }
   }else for(let x=-10;x<=10;x+=2)for(let z=-16;z<=8;z+=2)tiles.push({size:[2,.5,2],position:[x,-.25,z],color:(x+z)%4?spec.ground:alternate,material:'matte'});
   library.populate(ground,tiles,false);scene.add(ground);
  }
  for(const o of spec.objects){const def=defs.get(o.object),instance=EXTRA_RIGS.includes(def.rig)?createCompanion(T,library,def,o):def.rig?createActor(T,library,def,{...o,start:spec.time},spec.end):library.build(def,o);instance.spec=o;scene.add(instance.group);instances.set(o.id,instance);
   if(settings&&T.PointLight&&pointLights.length<(look==='film'?3:1)){const b=def.boxes.find(b=>b.material==='emissive');if(b){const lamp=new T.PointLight(b.color,Math.min(10,2+b.size.reduce((a,x)=>a+x,0)*1.3),8,2);lamp.owner=instance;lamp.localEmitter=new T.Vector3(...b.position);pointLights.push(lamp);scene.add(lamp);}}
  }
  let scattered=0;for(const q of spec.scatter??[]){const g=new T.Group();scattered+=library.scatter(g,defs.get(q.object),q);scene.add(g);}
  const particles=look==='film'&&settings?createWorldParticles(T,spec.atmosphere):null;if(particles)scene.add(particles.mesh);

  if(shadows)scene.traverse(o=>{if(o.isMesh&&o!==sky&&o!==particles?.mesh){o.castShadow=true;o.receiveShadow=!o.userData.noReceiveShadow}});
  const v={scene,instances,spec,light,settings,shadows,sky,pointLights,particles,scattered};cache.set(i,v);
  while(cache.size>2){const key=cache.keys().next().value;const old=cache.get(key);releaseScene(old);cache.delete(key)}
  return v;
 }
 function releaseScene(v){v.light.shadow?.map?.dispose();if(v.sky){v.sky.geometry.dispose();v.sky.material.dispose();v.scene.remove(v.sky)}if(v.particles){v.scene.remove(v.particles.mesh);v.particles.dispose()}library.release(v.scene)}
 function renderWorld(v,camera,t,transition=0,portalDepth=false){
  R.shadowMap.enabled=v.shadows;
  const authored=v.spec.camera?sampleCamera(v.spec.camera,Math.max(v.spec.time,Math.min(v.spec.end,t))):null;
  const target=authored?new T.Vector3(...authored.target):targetPos;
  // In absence of explicit focus, keep the camera's intended subject in focus.
  const focus=v.settings?.focus??camera.position.distanceTo(target);
  return film.render(v.scene,camera,v,v.settings,Math.max(.25,focus),portalDepth?transition:0);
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
 function renderForeground(scene,camera){
  const previous=R.toneMapping,exposure=R.toneMappingExposure;
  try{R.toneMapping=T.ACESFilmicToneMapping??4;R.toneMappingExposure=.83;R.setClearColor(0,0);R.render(scene,camera)}
  finally{R.toneMapping=previous;R.toneMappingExposure=exposure;}
 }
 function clearMorph(){if(!morph)return;for(const mesh of morph.meshes)mesh.material.dispose();morph.geometry.dispose();morph=null;}
 function drawMorph(a,b,p,door,from,to){
  const aa=defs.get(a.spec.object).boxes,bb=defs.get(b.spec.object).boxes;
  if(morph?.door!==door){clearMorph();const scene=new T.Scene(),group=new T.Group(),geometry=new T.BoxGeometry(1,1,1),meshes=[];
   scene.add(group,new T.HemisphereLight('#ffffff','#826e91',2.0));
   const light=new T.DirectionalLight('#fff4db',2.2);light.position.set(5,8,9);scene.add(light);
   for(let i=0;i<Math.max(aa.length,bb.length);i++){const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color:'#ffffff',roughness:.65}));group.add(m);meshes.push(m)}
   morph={door,scene,group,geometry,meshes};
  }
  const edge=Math.sin(Math.PI*p),lift=smooth(edge),lerp=(x,y)=>x+(y-x)*p;
  // Keep individual voxels, rather than merging them into one enormous face.
  // Pair the supplied geometry by its authored order and interpolate size,
  // position, rotation and color. All shapes stay visible at the join.
  morph.meshes.forEach((m,i)=>{
   const x=aa[i],y=bb[i],u=x??y,z=y??x;
   m.position.set(...u.position).lerp(new T.Vector3(...z.position),p);
   m.scale.set(...(x?x.size:[.001,.001,.001])).lerp(new T.Vector3(...(y?y.size:[.001,.001,.001])),p);
   m.rotation.set(...u.rotation.map((v,j)=>v+(z.rotation[j]-v)*p));
   m.material.color.set(u.color).lerp(new T.Color(z.color),p);
  });
  const depth=lerp(from.depth,to.depth)*(1-lift*.40);
  const hh=depth*Math.tan(morphCam.fov*Math.PI/360),hw=hh*W/H;
  const sx=lerp(from.x,to.x)*(1-lift*.75),sy=lerp(from.y,to.y)*(1-lift*.7);
  morph.group.position.set(sx*hw,sy*hh,-depth);
  morph.group.quaternion.copy(from.relative).slerp(to.relative,p).slerp(from.relative.clone().set(0,0,0,1),lift*.8);
  morph.group.scale.copy(from.scale).lerp(to.scale,p);
  const extent=Math.max(.1,a.radius??1,b.radius??1);
  const maxScale=hw*.72/extent,baseScale=morph.group.scale.x;
  const aim=Math.min(maxScale,baseScale*(1+lift*.55));
  morph.group.scale.multiplyScalar((baseScale+(aim-baseScale)*lift)/Math.max(.001,baseScale));
  renderForeground(morph.scene,morphCam);X.drawImage(R.domElement,0,0);
 }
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
  need(!disposed,'Player has been disposed');need(finite(t),'Frame time must be finite');X.clearRect(0,0,W,H);t=Math.max(0,Math.min(duration(plan),t));
  const f=frameState(plan,t),v=getScene(f.i),spec=plan.shots[f.i],door=f.k>0?f.door:f.i,tr=plan.shots[door].transition;
  const outgoing=f.k===0||f.leaving;
  R.shadowMap.enabled=v.shadows;
  const base=poseAt(spec,t);reset(v,t);applyPose(cam,base);
  if(f.k>0&&['portal','fly_through'].includes(tr.move)){
   const source=outgoing?v:getScene(door),destination=outgoing?getScene(door+1):v;reset(source,t);reset(destination,t);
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
    try{R.shadowMap.enabled=destination.shadows;R.render(destination.scene,portalCam)}finally{R.setRenderTarget(null)}
    portalMesh.position.set(...p.offset);portalMesh.scale.set(...p.size,1);group.add(portalMesh);portalMesh.updateMatrixWorld(true);
    try{renderWorld(source,cam,t,f.k,true)}finally{group.remove(portalMesh)}
    X.drawImage(R.domElement,0,0);
    // The aperture covers the lens near the join. Blend its raw render into
    // the fully graded destination at the identical mapped camera pose.
    const reveal=smooth((e-.80)/.20);
    if(reveal>0){applyPose(cam,mapped);renderWorld(destination,cam,t,f.k);blendLayer(reveal);}
   }else{
    const join=throughOpening(T,opening,opening,p);applyPose(cam,blendPose(base,join,e));
    renderWorld(destination,cam,t,f.k);X.drawImage(R.domElement,0,0);
   }
  }else if(f.k>0&&['cross_dissolve','whip_pan'].includes(tr.move)){
   const source=getScene(door),destination=getScene(door+1),progress=progressOf(f);
   reset(source,t);reset(destination,t);
   if(tr.move==='whip_pan')whipComposite(progress,source,destination,t,f.k);
   else{
    applyPose(cam,poseAt(source.spec,Math.min(t,source.spec.end)));renderWorld(source,cam,t,f.k);X.drawImage(R.domElement,0,0);
    applyPose(cam,poseAt(destination.spec,Math.max(t,destination.spec.time)));renderWorld(destination,cam,t,f.k);blendLayer(progress);
   }
  }else if(f.k>0&&['tile_reveal','particle_dissolve','pass_in_front'].includes(tr.move)){
   const source=getScene(door),destination=getScene(door+1),progress=smooth(f.leaving?f.k*.5:1-f.k*.5);
   reset(source,t);reset(destination,t);
   applyPose(cam,poseAt(source.spec,Math.min(t,source.spec.end)));renderWorld(source,cam,t,f.k);X.drawImage(R.domElement,0,0);
   applyPose(cam,poseAt(destination.spec,Math.max(t,destination.spec.time)));renderWorld(destination,cam,t,f.k);
   if(tr.move==='pass_in_front'){
    // Move the actual prop through the foreground with bounded scale and
    // local lens blur; use a soft sweep underneath rather than a hard split.
    blendLayer(progress,'sweep');
    const it=source.instances.get(tr.target),parent=it.group.parent,foreground=new T.Scene();
    foreground.add(new T.HemisphereLight('#ffffff','#786b8a',2.3));
    foreground.add(it.group);cam.getWorldDirection(forward);const right=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion);
    const distance=3.8,halfHeight=distance*Math.tan(cam.fov*Math.PI/360),halfWidth=halfHeight*W/H;
    const screenX=(2*progress-1)*halfWidth*2.7;
    const factor=halfHeight*.9/Math.max(.15,it.radius??1.8);
    goal.copy(cam.position).addScaledVector(forward,distance).addScaledVector(right,screenX);
    it.group.position.copy(goal).addScaledVector(it.offset,-factor);it.group.scale.multiplyScalar(factor);it.group.updateMatrixWorld(true);
    try{renderForeground(foreground,cam);X.save();X.globalAlpha=Math.min(1,Math.sin(Math.PI*progress)*3);X.filter='blur('+Math.max(1,W*.006)+'px)';X.drawImage(R.domElement,0,0);X.restore()}finally{parent.add(it.group)}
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
   reset(source,t);reset(destination,t);
   const a=source.instances.get(tr.target),b=destination.instances.get(tr.nextTarget);
   // Render the original worlds independently with the morphing props
   // hidden. Reveal the new background through a soft expanding aperture,
   // then overlay the small, smoothly interpolating voxel object.
   const av=a.group.visible,bv=b.group.visible;
   applyPose(cam,poseAt(source.spec,Math.min(t,source.spec.end)));const from=projected(a,cam);
   a.group.visible=false;try{renderWorld(source,cam,t,f.k);X.drawImage(R.domElement,0,0)}finally{a.group.visible=av}
   applyPose(cam,poseAt(destination.spec,Math.max(t,destination.spec.time)));const to=projected(b,cam);
   b.group.visible=false;try{renderWorld(destination,cam,t,f.k);blendLayer(progress,'iris',[W*.5,H*.5])}finally{b.group.visible=bv}
   drawMorph(a,b,progress,door,from,to);
  }else if(f.k>0&&['match_cut','zoom_out'].includes(tr.move)){
   const source=getScene(door),destination=getScene(door+1),progress=progressOf(f),e=smooth(f.k);
   reset(source,Math.min(t,source.spec.end));reset(destination,Math.max(t,destination.spec.time));
   // Render both backgrounds at their own current-time camera. For the same
   // geometry, approach the same local-space camera anchor on BOTH sides.
   // The extra distance keeps the motif compact instead of obscuring faces.
   function matched(v,instance,time){
    const authored=poseAt(v.spec,time);
    if(instance?.rig&&['boy','girl'].includes(instance.spec.object)&&tr.move==='match_cut'){
     const cast=v.spec.objects.filter(o=>['boy','girl'].includes(o.object));const center=instance.center.clone();
     if(cast.length>1){for(const other of cast)if(other.id!==instance.spec.id)center.add(v.instances.get(other.id).center);center.multiplyScalar(1/cast.length)}
     const distance=cast.length>1?12.1:10.2,pos=center.clone().add(new T.Vector3(0,1.1,distance));
     baseCam.position.copy(pos);baseCam.lookAt(center.clone().add(new T.Vector3(0,.62,0)));
     return blendPose(authored,{position:pos,quaternion:baseCam.quaternion.clone(),fov:45},e);
    }
    if(!instance?.matchCenter)return authored;
    const anchor=recurringMatchPose(T,instance,W/H);
    const center=instance.group.localToWorld(instance.matchCenter.clone());
    anchor.position.sub(center).multiplyScalar(tr.move==='zoom_out'?1.30:1.60).add(center);
    return blendPose(authored,anchor,e);
   }
   const a=source.instances.get(tr.target),b=destination.instances.get(tr.nextTarget);
   applyPose(cam,matched(source,a,Math.min(t,source.spec.end)));renderWorld(source,cam,t,f.k);X.drawImage(R.domElement,0,0);
   applyPose(cam,matched(destination,b,Math.max(t,destination.spec.time)));renderWorld(destination,cam,t,f.k);
   // Even aligned objects may have a very different light or background.
   // Blend picture-only, not captions, through the boundary.
   blendLayer(progress,tr.move==='zoom_out'?'iris':'sweep');
  }else if(f.k>0&&tr.move==='fill_screen'){
   const source=getScene(door),destination=getScene(door+1),progress=progressOf(f),e=Math.sin(Math.PI*progress);
   reset(source,Math.min(t,source.spec.end));reset(destination,Math.max(t,destination.spec.time));
   const it=source.instances.get(tr.target),a=poseAt(source.spec,Math.min(t,source.spec.end)),b=poseAt(destination.spec,Math.max(t,destination.spec.time));
   applyPose(cam,a);renderWorld(source,cam,t,f.k);X.drawImage(R.domElement,0,0);
   let center=[W*.5,H*.5];
   if(it?.matchCenter){const q=it.group.localToWorld(it.matchCenter.clone()).project(cam);center=[Math.max(W*.15,Math.min(W*.85,(1+q.x)*W*.5)),Math.max(H*.16,Math.min(H*.84,(1-q.y)*H*.5))];}
   applyPose(cam,b);renderWorld(destination,cam,t,f.k);blendLayer(progress,'iris',center);
   // Sweep the actual object in front of the lens. No flat white flash,
   // and no dependency on the incoming scene having the same instance ID.
   if(it?.matchCenter&&e>.04){
    const parent=it.group.parent,foreground=new T.Scene();
    foreground.add(new T.HemisphereLight('#f9eee0','#786b8a',1.4));
    const light=new T.DirectionalLight('#fff2d7',1.3);light.position.set(2,5,6);foreground.add(light,it.group);
    const distance=4,hh=distance*Math.tan(cam.fov*Math.PI/360),hw=hh*W/H;
    const factor=Math.min(9,hh*(.55+e*.82)/Math.max(.15,it.matchRadius));
    const local=new T.Vector3((center[0]/W*2-1)*hw*(1-e),(1-center[1]/H*2)*hh*(1-e),-distance);
    const pos=cam.localToWorld(local);it.group.quaternion.copy(cam.quaternion);
    it.group.scale.setScalar(factor);
    it.group.position.copy(pos).sub(it.matchCenter.clone().multiplyScalar(factor).applyQuaternion(it.group.quaternion));
    it.group.updateMatrixWorld(true);
    try{renderForeground(foreground,cam);X.save();X.globalAlpha=smooth(Math.min(1,e*1.8));X.filter='blur('+Math.round(W*.003*e)+'px)';X.drawImage(R.domElement,0,0);X.restore()}finally{parent.add(it.group);}
   }
  }else if(tr.move==='cut'||f.k===0){
   renderWorld(v,cam,t,f.k);X.drawImage(R.domElement,0,0);
  }else{
   if(f.k>0)poseCover(v.instances.get(tr.target),smooth(f.k));
   renderWorld(v,cam,t,f.k);X.drawImage(R.domElement,0,0);
   X.globalAlpha=smooth((f.k-.5)/.45);X.fillStyle=cover[f.door];X.fillRect(0,0,W,H);X.globalAlpha=1;
  }
  if(look!=='classic'&&!v.settings&&spec.lighting?.shadows&&f.k<1)cinematicFinish(v,1-smooth(f.k));
  if(!v.particles&&spec.atmosphere)atmosphere(spec.atmosphere,t);
  const cue=captionAt(cues,t);if(cue)drawPixelLyrics(X,cue.text,t,cue,W,H,spec.caption);
  if(plan.hud?.kind==='heart-battery')drawHeartBattery(X,plan.hud.keys,t,W,H);
  if(spec.labels?.length){const u=Math.max(0,Math.min(.999,(t-spec.time)/(spec.end-spec.time)));const text=spec.labels[Math.floor(u*spec.labels.length)];X.save();X.font='bold '+Math.round(W*.041)+'px monospace';X.textAlign='center';X.textBaseline='middle';const width=Math.min(W*.88,X.measureText(text).width+W*.06);X.fillStyle='#2a1934d9';X.fillRect((W-width)/2,H*.91,width,H*.038);X.fillStyle='#ffda68';X.fillText(text,W/2,H*.929,W*.82);X.restore();}

 };
 draw.dispose=()=>{
  if(disposed)return;disposed=true;
  for(const v of cache.values())releaseScene(v);cache.clear();clearMorph();library.dispose();film.dispose();mixCanvas.width=mixCanvas.height=1;panCanvas.width=panCanvas.height=1;portalTarget?.dispose();portalGeometry?.dispose();portalMaterial?.dispose();R.dispose();R.forceContextLoss();
 };
 draw.stats=()=>({cachedScenes:cache.size,look,hdr:film.hdr,film:film.status,scattered:[...cache.values()].reduce((n,v)=>n+v.scattered,0),shadowMap:look==='film'?2048:look==='balanced'?512:0,blockedActors:[...cache.values()].reduce((n,v)=>n+v.spec.objects.filter(o=>o.blockedMotion&&['boy','girl'].includes(o.object)).length,0)});
 return draw;
}
