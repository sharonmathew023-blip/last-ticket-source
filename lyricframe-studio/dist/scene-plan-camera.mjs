// Deterministic cinematic camera tracks and aperture-space joins.
// Inspired by the user-supplied song-film engine's throughOpening approach.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Non-uniform monotone cubic interpolation: no overshoot, continuous velocity.
function component(keys,t,get){
 const n=keys.length;if(n===1||t<=keys[0].time)return get(keys[0]);if(t>=keys[n-1].time)return get(keys[n-1]);
 let i=0;while(t>keys[i+1].time)i++;
 const slope=j=>(get(keys[j+1])-get(keys[j]))/(keys[j+1].time-keys[j].time);
 const h=keys[i+1].time-keys[i].time,d=slope(i);
 const tangent=j=>{
  if(j===0)return slope(0);if(j===n-1)return slope(n-2);
  const a=slope(j-1),b=slope(j);if(a*b<=0)return 0;
  const h0=keys[j].time-keys[j-1].time,h1=keys[j+1].time-keys[j].time;
  const w0=2*h1+h0,w1=h1+2*h0;return (w0+w1)/(w0/a+w1/b);
 };
 const u=(t-keys[i].time)/h,u2=u*u,u3=u2*u,a=get(keys[i]),b=get(keys[i+1]);
 return clamp((2*u3-3*u2+1)*a+(u3-2*u2+u)*h*tangent(i)+(-2*u3+3*u2)*b+(u3-u2)*h*tangent(i+1),Math.min(a,b),Math.max(a,b));
}
export function sampleCamera(keys,t){
 const position=[0,1,2].map(i=>component(keys,t,k=>k.position[i]));
 let target=[0,1,2].map(i=>component(keys,t,k=>k.target[i]));
 if(Math.hypot(...target.map((x,i)=>x-position[i]))<.00001)target=[position[0],position[1],position[2]-1];
 return {position,target,fov:component(keys,t,k=>k.fov)};
}
export function aperturePose(T,group,portal,fov,aspect){
 group.updateMatrixWorld(true);
 const origin=new T.Vector3(...portal.offset).applyMatrix4(group.matrixWorld);
 const rotation=group.getWorldQuaternion(group.quaternion.clone());
 const halfHeight=portal.size[1]*group.scale.y/2,halfWidth=portal.size[0]*group.scale.x/2;
 // Stop sufficiently close that the actual aperture fully contains the view.
 const distance=.35*Math.min(halfHeight,halfWidth/aspect)/Math.tan(fov*Math.PI/360);
 const position=new T.Vector3(0,0,distance).applyQuaternion(rotation).add(origin);
 return {origin,rotation,position,quaternion:rotation.clone(),fov,distance};
}
export function throughOpening(T,pose,opening,portal){
 const inverse=opening.rotation.clone().invert();
 const spin=new T.Group();spin.rotation.y=portal.yaw;
 const quaternion=spin.quaternion.clone().multiply(inverse).multiply(pose.quaternion);
 const position=pose.position.clone().sub(opening.origin).applyQuaternion(inverse).multiplyScalar(portal.scale).applyQuaternion(spin.quaternion).add(new T.Vector3(...portal.entry));
 return {position,quaternion,fov:pose.fov};
}
export function blendPose(a,b,u){
 return {position:a.position.clone().lerp(b.position,u),quaternion:a.quaternion.clone().slerp(b.quaternion,u),fov:a.fov+(b.fov-a.fov)*u};
}

export function sampleTransform(keys,t,linearPosition=false){
 const out={};
 for(const name of ['position','rotation','scale'])if(keys[0][name])out[name]=[0,1,2].map(i=>component(keys,t,k=>k[name][i]));
 if(linearPosition&&keys.length>1&&t>keys[0].time&&t<keys.at(-1).time){let i=0;while(t>keys[i+1].time)i++;const a=keys[i],b=keys[i+1],u=(t-a.time)/(b.time-a.time);out.position=a.position.map((x,j)=>x+(b.position[j]-x)*u);}
 return out;
}

// A recurring prop uses one camera-space anchor at the cut, even if its
// world position, rotation or uniform scale differs in the next environment.
export function recurringMatchPose(T,instance,aspect,fov=40){
 const {group,matchCenter,matchRadius}=instance;
 group.updateMatrixWorld(true);
 const quaternion=group.getWorldQuaternion(group.quaternion.clone());
 const center=group.localToWorld(matchCenter.clone());
 const scale=Math.max(...group.scale.toArray().map(Math.abs));
 const radius=Math.max(.025,matchRadius*scale);
 const distance=radius*(1+1/Math.tan(fov*Math.PI/360)*Math.max(1,1/aspect));
 return {position:new T.Vector3(0,0,distance).applyQuaternion(quaternion).add(center),quaternion,fov};
}
