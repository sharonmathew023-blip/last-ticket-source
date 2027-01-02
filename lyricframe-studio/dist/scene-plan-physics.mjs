// Deterministic kinematic constraints. No frame-history dependence, so seeks, preview
// and offline render evaluate the same footfall, contact and secondary motion.
import {sampleTransform} from './scene-plan-camera.mjs?v=mobile5';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>Math.hypot(...a);
const unit=a=>{const n=norm(a);return n>1e-8?mul(a,1/n):[0,-1,0]};
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export function solveTwoBone(target,l1,l2,pole=[0,0,1]){
 const distance=norm(target),dir=unit(target),d=clamp(distance,Math.abs(l1-l2)+.0001,l1+l2-.0001);
 const end=mul(dir,d);let bend=sub(pole,mul(dir,dot(pole,dir)));
 if(norm(bend)<1e-5){const fallback=Math.abs(dir[2])<.9?[0,0,1]:[1,0,0];bend=sub(fallback,mul(dir,dot(fallback,dir)))}
 bend=unit(bend);
 const along=(l1*l1+d*d-l2*l2)/(2*d),away=Math.sqrt(Math.max(0,l1*l1-along*along));
 const knee=add(mul(dir,along),mul(bend,away));
 return {knee,end,reached:Math.abs(d-distance)<.001};
}
export function pathTrack(instance,end){
 const start=instance.start??0,keys=instance.motion??[{time:start,position:instance.position,rotation:instance.rotation,scale:instance.scale}];
 const points=[];let total=0;function addPoint(t){const p=sampleTransform(keys,t,instance.blockedMotion);if(points.length){const previous=points.at(-1).pose.position;total+=Math.hypot(p.position[0]-previous[0],p.position[2]-previous[2]);}points.push({t,d:total,pose:p})}
 addPoint(start);
 for(let i=1;i<keys.length;i++)for(let j=1;j<=24;j++)addPoint(mix(keys[i-1].time,keys[i].time,j/24));
 if(points.at(-1).t<end)addPoint(end);
 function locate(v,key){let a=0,b=points.length-1;while(a+1<b){const mid=(a+b)>>1;if(points[mid][key]<=v)a=mid;else b=mid}return [points[a],points[b]]}
 function distance(t){if(t<=start)return 0;if(t>=end)return total;const [a,b]=locate(t,'t');return mix(a.d,b.d,(t-a.t)/Math.max(.00001,b.t-a.t))}
 function atDistance(d){if(total<.00001)return points[0].pose;d=clamp(d,0,total);const [a,b]=locate(d,'d');return sampleTransform(keys,mix(a.t,b.t,(d-a.d)/Math.max(.00001,b.d-a.d)),instance.blockedMotion)}
 function yaw(d){const a=atDistance(d-.035).position,b=atDistance(d+.035).position;return Math.hypot(b[0]-a[0],b[2]-a[2])>.001?Math.atan2(b[0]-a[0],b[2]-a[2]):atDistance(d).rotation[1]}
 return {total,distance,atDistance,yaw,pose:t=>sampleTransform(keys,clamp(t,start,end),instance.blockedMotion),start,end};
}
function anchor(path,d,side,authored){
 const p=path.atDistance(d),yaw=authored?p.rotation[1]:path.yaw(d),x=side*.23*p.scale[0],z=.06*p.scale[2];
 return [p.position[0]+Math.cos(yaw)*x+Math.sin(yaw)*z,p.position[1]+.201*p.scale[1],p.position[2]-Math.sin(yaw)*x+Math.cos(yaw)*z];
}
// One planted anchor is constant for an entire stance phase, even when root speed varies.
// Swing trajectories are smooth and lifted; step frequency follows distance, never real time.
export function footfall(path,t,side,run=false,authored=false){
 const p=path.pose(t),stride=(run?1.19:.86)*Math.max(.15,path.pose(path.start).scale[2]),stance=run?.52:.65;
 const d=path.distance(t),offset=side>0?.5:0,cycle=Math.floor(d/stride+offset),phase=d/stride+offset-cycle;
 const contactD=(cycle-offset+stance*.5)*stride;
 const a=anchor(path,contactD,side,authored),b=anchor(path,contactD+stride,side,authored);
 if(phase<=stance)return {position:a,planted:true,lift:0,phase};
 const u=clamp((phase-stance)/(1-stance),0,1),q=ease(u),lift=(run?.32:.18)*p.scale[1]*Math.sin(Math.PI*u)**1.5;
 const position=a.map((v,i)=>mix(v,b[i],q));position[1]+=lift;
 return {position,planted:false,lift,phase};
}
export function ballisticJump(t){
 // Anticipation, ballistic flight (constant gravity), impact compression and recovery.
 const phase=((t%1.55)+1.55)%1.55;
 if(phase<.22)return {height:0,crouch:.22*ease(phase/.22),stretch:0};
 if(phase<.98){const u=(phase-.22)/.76;return {height:4*.62*u*(1-u),crouch:0,stretch:.10*Math.sin(Math.PI*u)}}
 if(phase<1.35){const u=(phase-.98)/.37;return {height:0,crouch:.25*Math.sin(Math.PI*(1-u)/2)*(1-ease(u)),stretch:0}}
 return {height:0,crouch:0,stretch:0};
}
export function secondaryResponse(path,t){
 // Finite convolution of trajectory acceleration with a critically damped / oscillating kernel.
 // Recomputed from absolute time (not persistent Verlet state).
 let ax=0,az=0;
 for(let i=0;i<8;i++){
  const lag=i*.065,at=t-lag,prev=path.pose(at-.065).position,now=path.pose(at).position,next=path.pose(at+.065).position;
  const w=Math.exp(-lag*7)*Math.cos(lag*12)*.10;
  ax+=(next[0]-2*now[0]+prev[0])*w/.065**2;az+=(next[2]-2*now[2]+prev[2])*w/.065**2;
 }
 return {x:clamp(ax,-1.5,1.5),z:clamp(az,-1.5,1.5)};
}
