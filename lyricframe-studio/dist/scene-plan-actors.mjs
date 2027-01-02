// Original reusable character models. All acting is a pure function of shot time.
import {referenceModels} from './reference-models.mjs?v=cinema2';
import {wardrobeColors,castAppearance} from './storybook-sets.mjs?v=cinema2';
import {sampleTransform} from './scene-plan-camera.mjs';
import {solveTwoBone,pathTrack,footfall,ballisticJump,secondaryResponse} from './scene-plan-physics.mjs';
export const ACTIONS=['idle','walk','run','dance','jump','sit','wave','hold','point','reach','cry','ride','hug','read','talk','shrug','peek'];
export const FACES=['calm','smile','sad','shy','surprised','angry'];
export function actorPose(action,t,face='calm'){
 const phase=t*(action==='run'?11:action==='walk'?6.8:5.4);
 const swing=Math.sin(phase),step=Math.cos(phase),walking=action==='walk'||action==='run',dance=action==='dance';
 const flight=action==='jump'?ballisticJump(t):{height:0,crouch:0,stretch:0},jump=flight.height/.62;
 const bob=walking?.07*Math.abs(swing):dance?.17*Math.abs(swing):.015*Math.sin(t*3);
 const hips=1.213+bob+flight.height-flight.crouch-(action==='sit'?.29:0);
 const legs=[-1,1].map(s=>{const p=s*swing,amp=action==='run'?.84:.49;
  return {thigh:walking?amp*p:action==='sit'?-1.42:action==='ride'?-.52:dance?.20*p:-.38*jump,
   shin:walking?Math.max(0,-p)*(action==='run'?1.03:.64):action==='sit'?1.45:action==='ride'?.78:dance?.25*Math.abs(p):jump*.62};
 });
 const arms=[-1,1].map(s=>{
  let x=walking?-s*swing*.5:0,z=s*.09,fore=walking?-.26:-.12;
  if(dance){x=-.55+.50*step;z=s*(.74+.42*swing*s);fore=-.48-.16*Math.abs(swing)}
  if(action==='wave'&&s===1){z=1.75+.23*step;fore=-.65}
  if(action==='hold'||action==='hug'||action==='reach'){x=action==='reach'?-1.25:-1.0;z=s*(action==='hug'?.48:.14);fore=action==='hold'?-1.05:-.40}
  if(action==='point'&&s===1){x=-1.5;z=.20;fore=-.08}
  if(action==='cry'){x=-1.1;fore=-1.65;z=s*.2}
  if(action==='read'){x=-.73;fore=-1.28;z=s*.13+Math.sin(t*2.4)*.07}
  if(action==='talk'){x=-.45-.34*Math.sin(t*4+s);fore=-.75-.28*Math.cos(t*3+s);z=s*(.29+.15*step)}
  if(action==='shrug'){x=-.5-.42*Math.sin(t*2.2);fore=-1.3;z=s*(.9+.35*step)}
  if(action==='peek'){x=-.55;fore=-1.27;z=s*(s===1?.42:.09)}
  if(action==='sit'){x=-.42+.07*Math.sin(t*2+s);fore=-.91;z=s*.10}
  if(jump){z=s*(.4+jump);x=-.42*jump}
  return {x,z,fore};
 });
 return {hips,legs,arms,lean:walking?-.08:dance?.10*swing:0,torsoRoll:dance?.12*swing:action==='peek'?.10*Math.sin(t*1.9):action==='shrug'?.065*Math.sin(t*2.2):0,headPitch:action==='read'?.30:action==='peek'?.16+.08*Math.sin(t*2):face==='sad'?.18:face==='shy'?.12:.025*Math.sin(t*2),headRoll:face==='shy'?-.12:.035*Math.sin(t*2.1),blink:((t+1.7)%3.9)<.105};
}
export function createActor(T,library,def,instance,shotEnd=instance.start+3){
 const root=new T.Group(),batches=new Map();root.name=instance.id;
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
 let seed=17;const wardrobe=def.wardrobe||'railway',appearance=castAppearance(def.characterSeed,def.rig),colors={...wardrobeColors(wardrobe,def.rig),...appearance?.colors};
 const rig=referenceModels({root,group,rng:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),
  box:(parent,x,y,z,w,h,d,color,angle=0)=>{
   if(!batches.has(parent))batches.set(parent,[]);batches.get(parent).push({size:[w,h,d],position:[x,y,z],rotation:[0,0,angle],color:'#'+(colors[color]||color),texture:['215ac5','e42561','20365d','461d53','3e9df6','ff6d76','fff5d9'].includes(color)?'weave':'solid',material:['ffb628','ffe879','ffa423'].includes(color)?'metal':'matte'});return {};
  }}).detailedCharacter(def.rig==='boy'?-1:1,root,wardrobe,appearance);
 for(const [g,boxes] of batches)library.populate(g,boxes);
 root.traverse(o=>{if(o.isMesh)o.userData.noReceiveShadow=true;});
 if(def.boxes.length)library.populate(root,def.boxes);
 root.position.set(...instance.position);root.rotation.set(...instance.rotation);root.scale.set(...instance.scale);root.updateMatrixWorld(true);
 const localCenter=new T.Vector3(0,2.15,0),path=pathTrack(instance,shotEnd),walk=instance.action==='walk'||instance.action==='run',travel=walk&&path.total>.035,down=new T.Vector3(0,-1,0);
 const joints={head:rig.head,torso:rig.torso,left_arm:rig.arms[0].upper,right_arm:rig.arms[1].upper,left_forearm:rig.arms[0].fore,right_forearm:rig.arms[1].fore,left_leg:rig.legs[0].thigh,right_leg:rig.legs[1].thigh,left_shin:rig.legs[0].shin,right_shin:rig.legs[1].shin};
 const physics=instance.physics??{},authored=physics.facing==='authored';
 function orient(upper,lower,target,l1,l2,pole,tip){
  upper.parent.updateWorldMatrix(true,false);
  const local=upper.parent.worldToLocal(target.clone()).sub(upper.position);
  const solved=solveTwoBone(local.toArray(),l1,l2,pole),knee=new T.Vector3(...solved.knee),end=new T.Vector3(...solved.end);
  upper.quaternion.setFromUnitVectors(down,knee.clone().normalize());
  lower.quaternion.setFromUnitVectors(down,end.sub(knee).applyQuaternion(upper.quaternion.clone().invert()).normalize());
  if(tip)tip.quaternion.copy(upper.quaternion.clone().multiply(lower.quaternion).invert());
 }
 function pointFor(link,context){const target=context?.get(link?.target);if(!target)return null;target.group.updateWorldMatrix(true,false);return target.group.localToWorld(new T.Vector3(...link.offset));}

 return {group:root,rig,basePosition:root.position.clone(),baseScale:root.scale.clone(),localCenter,center:localCenter.clone().applyMatrix4(root.matrixWorld),offset:localCenter.clone(),spec:instance,
  pose(t,context){const p=actorPose(instance.action,t,instance.face),absolute=t+instance.start;
   if(travel&&!authored)root.rotation.y=path.yaw(path.distance(absolute));
   const response=secondaryResponse(path,absolute),gait=travel?path.distance(absolute)/((instance.action==='run'?1.19:.86)*Math.max(.15,root.scale.z))*Math.PI*2:t*5.4;
   rig.hips.position.x=travel?.055*Math.sin(gait):0;
   rig.hips.position.z=0;
   rig.hips.scale.set(1,1,1);
   if(travel){p.hips=(instance.action==='run'?1.06:1.10)+.038*Math.cos(gait*2);p.lean=instance.action==='run'?.16:.075;p.torsoRoll=.07*Math.sin(gait);p.arms.forEach((a,i)=>{a.x=(i?1:-1)*Math.sin(gait)*.52;a.fore=-.37})}
   if(instance.action==='jump'){const j=ballisticJump(t);rig.hips.scale.y=1-.09*j.crouch/.25+.035*j.stretch;}

   rig.hips.position.y=p.hips;rig.torso.rotation.set(p.lean,0,p.torsoRoll);rig.head.rotation.set(p.headPitch,0,p.headRoll);
   rig.legs.forEach((l,i)=>{l.thigh.rotation.set(p.legs[i].thigh,0,0);l.shin.rotation.set(p.legs[i].shin,0,0);l.foot.rotation.set(-p.legs[i].thigh-p.legs[i].shin,0,0)});
   rig.arms.forEach((a,i)=>{a.upper.rotation.set(p.arms[i].x,0,p.arms[i].z);a.fore.rotation.set(p.arms[i].fore,0,0);a.hand.rotation.set(0,0,0)});
   const sad=instance.face==='sad'||instance.face==='angry'||instance.action==='cry';
   rig.smile.visible=!sad;rig.frown.visible=sad;rig.blush.visible=instance.face==='shy'||instance.face==='smile';rig.baby.visible=false;
   rig.eyes.forEach((e,i)=>{e.visible=!p.blink;e.scale.y=instance.face==='surprised'?1.18:1;rig.closed[i].visible=p.blink;rig.brows[i].rotation.z=sad?(i===0?-.25:.25):0});
   // Actual target constraints are solved after FK. Static actors lock both soles to their local floor.
   root.updateMatrixWorld(true);
   if(travel){
    rig.legs.forEach(l=>{const q=footfall(path,absolute,l.s,instance.action==='run',authored);orient(l.thigh,l.shin,new T.Vector3(...q.position),.513,.501,[0,0,1],l.foot);});
   }else if(instance.action==='sit'){
    rig.legs.forEach(l=>{const goal=root.localToWorld(new T.Vector3(l.s*.23,.201,.57));orient(l.thigh,l.shin,goal,.513,.501,[0,0,1],l.foot);});
   }else if(['idle','wave','hold','point','reach','cry','hug','read','talk','shrug','peek'].includes(instance.action)){
    rig.legs.forEach(l=>{const goal=root.localToWorld(new T.Vector3(l.s*.23,.201,.035));orient(l.thigh,l.shin,goal,.513,.501,[0,0,1],l.foot);});
   }
   for(const [i,name] of ['leftHand','rightHand'].entries()){const link=physics[name],target=pointFor(link,context);if(!target)continue;const a=rig.arms[i];a.upper.updateWorldMatrix(true,true);const rest=a.hand.getWorldPosition(new T.Vector3());const w=Math.min(1,Math.max(0,t/.24));const blend=w*w*(3-2*w);
    target.lerp(rest,1-blend);orient(a.upper,a.fore,target,.487,.414,[a.s*.9,-.15,.65]);}
   const gaze=pointFor(physics.gaze,context);
   if(gaze){const local=rig.head.parent.worldToLocal(gaze).sub(rig.head.position);rig.head.rotation.y=Math.max(-.73,Math.min(.73,Math.atan2(local.x,local.z)));rig.head.rotation.x=Math.max(-.42,Math.min(.42,-Math.atan2(local.y,Math.hypot(local.x,local.z))));}
   rig.trails.forEach((braid,i)=>{const sign=i?1:-1;braid.rotation.set(.10*Math.sin(gait-.5)-response.z*.20-p.torsoRoll*.35,sign*.08*Math.sin(gait),sign*.07*Math.sin(gait-.7)-response.x*.16)});
   rig.bag.rotation.x=.07*Math.sin(gait-.7)-response.z*.15;
   // Explicit joint keyframes override just the requested joints.

   for(const [name,keys] of Object.entries(instance.joints??{})){joints[name].rotation.set(...sampleTransform(keys,t+instance.start).rotation)}
  }};
}
