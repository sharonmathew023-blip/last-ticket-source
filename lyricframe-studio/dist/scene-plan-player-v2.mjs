import {createBoxLibrary,dominantColor} from './scene-plan-objects.mjs';
import {drawPixelLyrics} from './pixel-font.mjs';
import {need,finite} from './scene-plan-schema.mjs';
import {sampleCamera,aperturePose,throughOpening,blendPose} from './scene-plan-camera.mjs';
// Scenes are built lazily. A cache of at most two keeps GPU work bounded, including after seeks.
export function createV2Player(canvas,plan,cues,{frameState,cameraAt,captionAt,smooth,duration}){
 const T=window.THREE,W=canvas.width,H=canvas.height,X=canvas.getContext('2d');
 need(T&&X,'3D/2D canvas is unavailable');
 const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H,false);
 const cam=new T.PerspectiveCamera(45,W/H,.01,320),portalCam=new T.PerspectiveCamera(45,W/H,.01,320),baseCam=new T.PerspectiveCamera(45,W/H,.01,320),library=createBoxLibrary(T),defs=new Map(plan.objects.map(o=>[o.id,o]));
 const cache=new Map(),targetPos=new T.Vector3(0,3.4,0),forward=new T.Vector3(),goal=new T.Vector3();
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
 function reset(v){for(const it of v.instances.values()){it.group.position.copy(it.basePosition);it.group.scale.copy(it.baseScale);it.group.updateMatrixWorld(true)}}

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
  if(lighting?.rim){const l=new T.DirectionalLight(lighting.rim.color,lighting.rim.intensity);l.position.set(...lighting.rim.position);scene.add(l)}
  if(lighting?.fog){const f=lighting.fog;scene.fog=new T.Fog(f.color,f.near,f.far)}

  const instances=new Map();
  if(spec.ground!==null){
   const ground=new T.Group(),tiles=[],alternate='#'+new T.Color(spec.ground).multiplyScalar(.88).getHexString();
   for(let x=-10;x<=10;x+=2)for(let z=-16;z<=8;z+=2)tiles.push({size:[2,.5,2],position:[x,-.25,z],color:(x+z)%4?spec.ground:alternate,material:'matte'});
   library.populate(ground,tiles);scene.add(ground);
  }
  for(const o of spec.objects){const instance=library.build(defs.get(o.object),o);scene.add(instance.group);instances.set(o.id,instance)}
  const v={scene,instances};cache.set(i,v);
  while(cache.size>2){const key=cache.keys().next().value;library.release(cache.get(key).scene);cache.delete(key)}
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
 const draw=t=>{
  need(!disposed,'Player has been disposed');need(finite(t),'Frame time must be finite');t=Math.max(0,Math.min(duration(plan),t));
  const f=frameState(plan,t),v=getScene(f.i),spec=plan.shots[f.i],door=f.k>0?f.door:f.i,tr=plan.shots[door].transition;
  const outgoing=f.k===0||f.leaving;
  const base=poseAt(spec,t);reset(v);applyPose(cam,base);
  if(tr.move==='portal'){
   const source=outgoing?v:getScene(door),destination=outgoing?getScene(door+1):v;reset(source);reset(destination);
   const p=tr.portal,group=source.instances.get(tr.target).group;
   // The final departing pose is evaluated with the exact boundary FOV.
   const endFov=plan.shots[door].camera?sampleCamera(plan.shots[door].camera,plan.shots[door].end).fov:45;
   const opening=aperturePose(T,group,p,endFov,W/H);
   const e=smooth(f.k);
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
  }else{
   if(f.k>0)poseCover(v.instances.get(tr.target),smooth(f.k));
   R.render(v.scene,cam);X.drawImage(R.domElement,0,0);
   X.globalAlpha=smooth((f.k-.5)/.45);X.fillStyle=cover[f.door];X.fillRect(0,0,W,H);X.globalAlpha=1;
  }
  const cue=captionAt(cues,t);if(cue)drawPixelLyrics(X,cue.text,t,cue,W,H);
 };
 draw.dispose=()=>{
  if(disposed)return;disposed=true;
  for(const v of cache.values())library.release(v.scene);cache.clear();library.dispose();portalTarget?.dispose();portalGeometry?.dispose();portalMaterial?.dispose();R.dispose();R.forceContextLoss();
 };
 draw.stats=()=>({cachedScenes:cache.size});
 return draw;
}
