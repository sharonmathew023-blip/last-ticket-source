import {createBoxLibrary,dominantColor} from './scene-plan-objects.mjs';
import {drawPixelLyrics} from './pixel-font.mjs';
import {need,finite} from './scene-plan-schema.mjs';
// Scenes are built lazily. A cache of at most two keeps GPU work bounded, including after seeks.
export function createV2Player(canvas,plan,cues,{frameState,cameraAt,captionAt,smooth,duration}){
 const T=window.THREE,W=canvas.width,H=canvas.height,X=canvas.getContext('2d');
 need(T&&X,'3D/2D canvas is unavailable');
 const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H,false);
 const cam=new T.PerspectiveCamera(45,W/H,.1,160),library=createBoxLibrary(T),defs=new Map(plan.objects.map(o=>[o.id,o]));
 const cache=new Map(),targetPos=new T.Vector3(0,3.4,0),forward=new T.Vector3(),goal=new T.Vector3();
 let disposed=false;
 const cover=plan.shots.map(shot=>{
  const instance=shot.objects.find(o=>o.id===shot.transition.target);
  return dominantColor(defs.get(instance.object).boxes);
 });
 function getScene(i){
  if(cache.has(i)){const v=cache.get(i);cache.delete(i);cache.set(i,v);return v}
  const spec=plan.shots[i],scene=new T.Scene();scene.background=new T.Color(spec.background);
  scene.add(new T.HemisphereLight('#ffffff','#8a6a7a',2));
  const light=new T.DirectionalLight('#ffe0a8',1.6);light.position.set(4,8,9);scene.add(light);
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
  const f=frameState(plan,t),v=getScene(f.i),c=cameraAt(plan,t),spec=plan.shots[f.i];
  cam.position.set(c.x,c.y,c.z);cam.lookAt(targetPos);cam.updateMatrixWorld(true);
  for(const it of v.instances.values()){it.group.position.copy(it.basePosition);it.group.scale.copy(it.baseScale)}
  if(f.k>0){
   const target=plan.shots[f.door].transition.target;
   // If the same stable instance continues, it pulls back out of the matching cover.
   poseCover(v.instances.get(target),smooth(f.k));
  }
  R.render(v.scene,cam);X.drawImage(R.domElement,0,0);
  X.globalAlpha=smooth((f.k-.5)/.45);X.fillStyle=cover[f.door];X.fillRect(0,0,W,H);X.globalAlpha=1;
  const cue=captionAt(cues,t);if(cue)drawPixelLyrics(X,cue.text,t,cue,W,H);
 };
 draw.dispose=()=>{
  if(disposed)return;disposed=true;
  for(const v of cache.values())library.release(v.scene);cache.clear();library.dispose();R.dispose();R.forceContextLoss();
 };
 draw.stats=()=>({cachedScenes:cache.size});
 return draw;
}
