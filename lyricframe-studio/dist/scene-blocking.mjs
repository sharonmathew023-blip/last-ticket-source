import {sampleTransform} from './scene-plan-camera.mjs?v=mobile5';
// Deterministic, bounded actor clearance against actual solid voxel geometry.
// Routes are prepared once per shot, not integrated in real time, so seeking
// and offline export use the same foot tracks. Intentional contacts are exempt.
const HUMAN=new Set(['boy','girl']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const inside=(p,r)=>p[0]>r[0]&&p[0]<r[2]&&p[1]>r[1]&&p[1]<r[3];
function hits(a,b,r){
 let low=0,high=1;
 for(let i=0;i<2;i++){
  const d=b[i]-a[i];if(Math.abs(d)<1e-8){if(a[i]<=r[i]||a[i]>=r[i+2])return false;continue}
  const x=(r[i]-a[i])/d,y=(r[i+2]-a[i])/d;low=Math.max(low,Math.min(x,y));high=Math.min(high,Math.max(x,y));if(high<=low)return false;
 }return high>low;
}
export function obstaclesFor(shot,definitions,actor){
 const boxes=[],radius=.62*Math.max(actor.scale?.[0]||1,actor.scale?.[2]||1),floor=actor.position[1],height=3.25*(actor.scale?.[1]||1);
 const contact=new Set(['leftHand','rightHand'].map(k=>actor.physics?.[k]?.target).filter(Boolean));
 for(const o of shot.objects){
  const def=definitions.get(o.object);if(!def||def.rig||o.id==='visual_door')continue;
  if(actor.action==='sit'&&/seat|bench|bed|carriage/.test(o.id+' '+o.object))continue;
  if(['ride','climb'].includes(actor.action)&&/scooter|tricycle|bicycle|boxes|cradle/.test(o.object))continue;
  for(const b of def.boxes){
   const scale=o.scale||[1,1,1],yaw=o.rotation?.[1]||0,c=Math.cos(yaw),s=Math.sin(yaw),bx=b.position[0]*scale[0],bz=b.position[2]*scale[2];
   const a=Math.abs(Math.cos((b.rotation?.[1]||0)+yaw)),q=Math.abs(Math.sin((b.rotation?.[1]||0)+yaw));
   const w=b.size[0]*scale[0],h=b.size[1]*scale[1],d=b.size[2]*scale[2];
   // Narrow handheld/attached props may intentionally touch hands, not the body.
   if(contact.has(o.id)&&(Math.max(w,h,d)<1.30||['push','pour'].includes(actor.action)))continue;
   const y=o.position[1]+b.position[1]*scale[1];
   if(y+h*.5<=floor+.26||y-h*.5>=floor+height)continue;
   if(h<.13&&Math.max(w,d)<.5)continue;
   const x=o.position[0]+bx*c+bz*s,z=o.position[2]-bx*s+bz*c;
   const ex=(a*w+q*d)*.5+radius+.04,ez=(q*w+a*d)*.5+radius+.04;
   // Avoid costly far-off geometry; tracks in this shot stay within authored bounds plus a small detour.
   if(Math.abs(x-actor.position[0])>ex+9||Math.abs(z-actor.position[2])>ez+9)continue;
   let minX=x-ex,maxX=x+ex,minZ=z-ez,maxZ=z+ez;
   if(o.motion?.length&&!contact.has(o.id)&&!/^story_(?:wings|petrol_can)$/.test(o.id)){
    for(const k of o.motion){const dx=k.position[0]-o.position[0],dz=k.position[2]-o.position[2];minX=Math.min(minX,x-ex+dx);maxX=Math.max(maxX,x+ex+dx);minZ=Math.min(minZ,z-ez+dz);maxZ=Math.max(maxZ,z+ez+dz)}
   }
   boxes.push([minX,minZ,maxX,maxZ]);
  }
 }
 return boxes;
}
const clear=(p,rects)=>!rects.some(r=>inside(p,r));
const visible=(a,b,rects)=>!rects.some(r=>hits(a,b,r));
function nearest(p,rects){
 if(clear(p,rects))return p;
 for(let r=.22;r<=4.4;r+=.22){let best=null;
  for(let i=0;i<32;i++){const a=i*Math.PI/16,q=[p[0]+r*Math.cos(a),p[1]+r*Math.sin(a)];if(clear(q,rects)&&(!best||dist(p,q)<dist(p,best)))best=q}
  if(best)return best;
 }return null;
}
function route(a,b,rects){
 if(visible(a,b,rects))return [a,b];
 // Visibility graph around corners of colliders near this particular segment.
 // A small fixed cap keeps large procedural city scenes bounded.
 const near=rects.filter(r=>hits(a,b,r)||dist([(r[0]+r[2])/2,(r[1]+r[3])/2],a)<4||dist([(r[0]+r[2])/2,(r[1]+r[3])/2],b)<4)
 .sort((r,q)=>dist([(r[0]+r[2])/2,(r[1]+r[3])/2],a)-dist([(q[0]+q[2])/2,(q[1]+q[3])/2],a)).slice(0,20);
 const points=[a,b];for(const r of near)for(const x of [r[0]-.18,r[2]+.18])for(const z of [r[1]-.18,r[3]+.18])if(clear([x,z],rects))points.push([x,z]);
 const costs=points.map(()=>Infinity),prev=points.map(()=>-1),used=new Set();costs[0]=0;
 while(used.size<points.length){let j=-1;for(let i=0;i<points.length;i++)if(!used.has(i)&&(j<0||costs[i]<costs[j]))j=i;
  if(j<0||!Number.isFinite(costs[j]))break;if(j===1){const out=[];for(let k=j;k>=0;k=prev[k])out.unshift(points[k]);return out}used.add(j);
  for(let i=0;i<points.length;i++)if(!used.has(i)&&costs[j]+dist(points[j],points[i])<costs[i]&&visible(points[j],points[i],rects)){costs[i]=costs[j]+dist(points[j],points[i]);prev[i]=j}
 }
 // Blocked route: stop at last reachable point instead of ghosting through.
 let t=1;while(t>.01&&!visible(a,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],rects))t-=.05;
 return [a,[a[0]+(b[0]-a[0])*Math.max(0,t),a[1]+(b[1]-a[1])*Math.max(0,t)]];
}
export function safeActorBlocking(shot,definitions,actor){
 if(!HUMAN.has(definitions.get(actor.object)?.rig))return actor;
 const obstacles=obstaclesFor(shot,definitions,actor);if(!obstacles.length)return actor;
 const keys=actor.motion?.length?actor.motion:[{time:shot.time,position:actor.position,rotation:actor.rotation,scale:actor.scale}];
 const desired=keys.map(k=>[k.position[0],k.position[2]]);
 const sampled=keys.flatMap((k,i)=>i===0?[desired[0]]:Array.from({length:12},(_,j)=>{const pose=sampleTransform(keys,keys[i-1].time+(k.time-keys[i-1].time)*(j+1)/12);return [pose.position[0],pose.position[2]]}));
 if(sampled.every(p=>clear(p,obstacles))&&sampled.slice(1).every((p,i)=>visible(sampled[i],p,obstacles)))return actor;
 const first=nearest(desired[0],obstacles);if(!first)return actor;
 const corrected=[];let last=first;
 const make=(k,p,time=k.time)=>({...k,time,position:[p[0],k.position[1],p[1]]});
 corrected.push(make(keys[0],first));
 for(let i=1;i<keys.length;i++){
  const a=keys[i-1],b=keys[i],goal=nearest(desired[i],obstacles)||last,points=route(last,goal,obstacles);
  let total=0;const lengths=[0];for(let j=1;j<points.length;j++){total+=dist(points[j-1],points[j]);lengths.push(total)}
  for(let j=1;j<points.length;j++){const u=total>1e-5?lengths[j]/total:j/(points.length-1);if(u<=1e-5&&j<points.length-1)continue;
   const k={...b,position:[0,a.position[1]+(b.position[1]-a.position[1])*u,0],rotation:a.rotation.map((v,n)=>v+(b.rotation[n]-v)*u),scale:a.scale.map((v,n)=>v+(b.scale[n]-v)*u)};
   corrected.push(make(k,points[j],a.time+(b.time-a.time)*u));
  }last=points.at(-1);
 }
 return {...actor,position:[first[0],actor.position[1],first[1]],...(actor.motion?{motion:corrected}:{}),blockedMotion:true};
}

// Preserve intentional attached props/companions when the safety route bends.
export function safeStageBlocking(shot,definitions){
 const actors=shot.objects.map(a=>safeActorBlocking(shot,definitions,a));
 return {...shot,objects:actors.map((o,index)=>{
  if(o.blockedMotion||!o.motion?.length||!/^story_(?:wings|heart-mascot|goat|scooter|tricycle|bicycle)$/.test(o.id))return o;
  for(let i=0;i<actors.length;i++){const a=shot.objects[i],b=actors[i];if(!b.blockedMotion||!a.motion?.length||a.motion.length!==o.motion.length)continue;
   const offset=o.motion[0].position.map((v,j)=>v-a.motion[0].position[j]);
   if(!a.motion.every((k,j)=>Math.abs(k.time-o.motion[j].time)<.001&&k.position.every((v,h)=>Math.abs(o.motion[j].position[h]-v-offset[h])<.01)))continue;
   const motion=b.motion.map(k=>({...k,position:k.position.map((v,j)=>v+offset[j]),scale:o.scale}));
   return {...o,position:motion[0].position,motion,blockedMotion:true};
  }return o;
 })};
}
