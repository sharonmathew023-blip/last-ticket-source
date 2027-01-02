// Original reusable character models. All acting is a pure function of shot time.
import {referenceModels} from './reference-models.mjs';
import {sampleTransform} from './scene-plan-camera.mjs';
export const ACTIONS=['idle','walk','run','dance','jump','sit','wave','hold','point','reach','cry','ride','hug'];
export const FACES=['calm','smile','sad','shy','surprised','angry'];
export function actorPose(action,t,face='calm'){
 const phase=t*(action==='run'?11:action==='walk'?6.8:5.4);
 const swing=Math.sin(phase),step=Math.cos(phase),walking=action==='walk'||action==='run',dance=action==='dance';
 const jump=action==='jump'?Math.max(0,Math.sin(t*3.6)):0;
 const bob=walking?.07*Math.abs(swing):dance?.13*Math.abs(swing):.015*Math.sin(t*3);
 const hips=1.213+bob+jump*.95-(action==='sit'?.55:0);
 const legs=[-1,1].map(s=>{const p=s*swing,amp=action==='run'?.84:.49;
  return {thigh:walking?amp*p:action==='sit'?-1.42:action==='ride'?-.52:dance?.20*p:-.38*jump,
   shin:walking?Math.max(0,-p)*(action==='run'?1.03:.64):action==='sit'?1.45:action==='ride'?.78:dance?.25*Math.abs(p):jump*.62};
 });
 const arms=[-1,1].map(s=>{
  let x=walking?-s*swing*.5:0,z=s*.09,fore=walking?-.26:-.12;
  if(dance){x=-.7+.45*step;z=s*(.72+.4*swing*s);fore=-.55}
  if(action==='wave'&&s===1){z=1.75+.23*step;fore=-.65}
  if(action==='hold'||action==='hug'||action==='reach'){x=action==='reach'?-1.25:-1.0;z=s*(action==='hug'?.48:.14);fore=action==='hold'?-1.05:-.40}
  if(action==='point'&&s===1){x=-1.5;z=.20;fore=-.08}
  if(action==='cry'){x=-1.1;fore=-1.65;z=s*.2}
  if(jump){z=s*(.4+jump);x=-.42*jump}
  return {x,z,fore};
 });
 return {hips,legs,arms,lean:walking?-.08:dance?.10*swing:0,torsoRoll:dance?.12*swing:0,headPitch:face==='sad'?.18:face==='shy'?.12:.025*Math.sin(t*2),headRoll:face==='shy'?-.12:.035*Math.sin(t*2.1),blink:((t+1.7)%3.9)<.105};
}
export function createActor(T,library,def,instance){
 const root=new T.Group(),batches=new Map();root.name=instance.id;
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
 let seed=17;
 const rig=referenceModels({root,group,rng:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),
  box:(parent,x,y,z,w,h,d,color,angle=0)=>{
   if(!batches.has(parent))batches.set(parent,[]);batches.get(parent).push({size:[w,h,d],position:[x,y,z],rotation:[0,0,angle],color:'#'+color,texture:'pixel',material:'matte'});return {};
  }}).detailedCharacter(def.rig==='boy'?-1:1,root);
 for(const [g,boxes] of batches)library.populate(g,boxes);
 if(def.boxes.length)library.populate(root,def.boxes);
 root.position.set(...instance.position);root.rotation.set(...instance.rotation);root.scale.set(...instance.scale);root.updateMatrixWorld(true);
 const localCenter=new T.Vector3(0,2.15,0);
 return {group:root,rig,basePosition:root.position.clone(),baseScale:root.scale.clone(),localCenter,center:localCenter.clone().applyMatrix4(root.matrixWorld),offset:localCenter.clone(),spec:instance,
  pose(t){const p=actorPose(instance.action,t,instance.face);
   rig.hips.position.y=p.hips;rig.torso.rotation.set(p.lean,0,p.torsoRoll);rig.head.rotation.set(p.headPitch,0,p.headRoll);
   rig.legs.forEach((l,i)=>{l.thigh.rotation.x=p.legs[i].thigh;l.shin.rotation.x=p.legs[i].shin;l.foot.rotation.x=-p.legs[i].thigh-p.legs[i].shin});
   rig.arms.forEach((a,i)=>{a.upper.rotation.set(p.arms[i].x,0,p.arms[i].z);a.fore.rotation.x=p.arms[i].fore});
   const sad=instance.face==='sad'||instance.face==='angry'||instance.action==='cry';
   rig.smile.visible=!sad;rig.frown.visible=sad;rig.blush.visible=instance.face==='shy';rig.baby.visible=false;
   rig.eyes.forEach((e,i)=>{e.visible=!p.blink;e.scale.y=instance.face==='surprised'?1.18:1;rig.closed[i].visible=p.blink;rig.brows[i].rotation.z=sad?(i===0?-.25:.25):0});
   // Explicit joint keyframes override just the requested joints.
   const joints={head:rig.head,torso:rig.torso,left_arm:rig.arms[0].upper,right_arm:rig.arms[1].upper,left_forearm:rig.arms[0].fore,right_forearm:rig.arms[1].fore,left_leg:rig.legs[0].thigh,right_leg:rig.legs[1].thigh,left_shin:rig.legs[0].shin,right_shin:rig.legs[1].shin};
   for(const [name,keys] of Object.entries(instance.joints??{})){joints[name].rotation.set(...sampleTransform(keys,t+instance.start).rotation)}
  }};
}
