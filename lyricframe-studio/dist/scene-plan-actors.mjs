// Original reusable character models. All acting is a pure function of shot time.
import {referenceModels} from './reference-models.mjs?v=mobile5';
import {wardrobeColors,castAppearance} from './storybook-sets.mjs?v=mobile5';
import {sampleTransform} from './scene-plan-camera.mjs?v=mobile5';
import {solveTwoBone,pathTrack,footfall,ballisticJump,secondaryResponse} from './scene-plan-physics.mjs?v=mobile5';
export const ACTIONS=['idle','walk','run','dance','jump','sit','wave','hold','point','reach','cry','ride','hug','talk','listen','read','offer','receive','shy','wonder','hold-hands','sing','work','sway','shrug','peek','clap','cheer','crouch','turn','push','pour','climb','search','relax'];
export const FACES=['calm','smile','sad','shy','surprised','angry'];
export function actorPose(action,t,face='calm',duration=3,absolute=t,side=0){
 const u=Math.max(0,Math.min(1,t/Math.max(.1,duration)));
 // Quick anticipation and readable accented moves; shot-local timing and
 // different lead sides make repeated semantic poses feel less mechanical.
 const phaseSeed=(absolute-t)*.713+side*1.37,accent=1-(1-Math.min(1,u*3.3))**2,
 gesture=Math.sin(Math.PI*u)*.55+accent*.45*(.5+.5*Math.sin(t*6.1+phaseSeed)),
 phase=t*(action==='run'?14:action==='walk'?8.8:action==='dance'?9.4:7.2)+phaseSeed;
 const swing=Math.sin(phase),step=Math.cos(phase),walking=action==='walk'||action==='run',dance=action==='dance';
 const flight=action==='jump'?ballisticJump(t):{height:0,crouch:0,stretch:0},jump=flight.height/.62;
 const bob=walking?.07*Math.abs(swing):dance?.17*Math.abs(swing):action==='sway'?.05*Math.abs(swing):.035*Math.sin(absolute*3);
 const hips=1.213+bob+flight.height-flight.crouch-(action==='sit'?.29:action==='crouch'?.48*accent:0);
 const legs=[-1,1].map(s=>{const p=s*swing,amp=action==='run'?.84:.49;
  return {thigh:walking?amp*p:action==='sit'?-1.42:action==='ride'?-.52:action==='crouch'?-.8:action==='climb'?-.65+.52*p:dance?.20*p:-.38*jump,
   shin:walking?Math.max(0,-p)*(action==='run'?1.03:.64):action==='sit'?1.45:action==='ride'?.78:action==='crouch'?1.1:action==='climb'?.9+.5*p:dance?.25*Math.abs(p):jump*.62};
 });
 const arms=[-1,1].map(s=>{
  let x=walking?-s*swing*.5:0,z=s*.09,fore=walking?-.26:-.12;
  if(dance){x=-.55+.50*step;z=s*(.74+.42*swing*s);fore=-.48-.16*Math.abs(swing)}
  if(action==='wave'&&s===(side? -1:1)){z=s*(1.55+.38*step);fore=-.65+.28*swing}
  if(action==='hold'||action==='hug'||action==='reach'){x=action==='reach'?-1.25:-1.0;z=s*(action==='hug'?.48:.14);fore=action==='hold'?-1.05:-.40}
  if(action==='point'&&s===1){x=-1.5;z=.20;fore=-.08}
  if(action==='cry'){x=-1.1+.19*swing;fore=-1.65+.24*step;z=s*.2}
  if(action==='talk'){x=s===1-side*2?-.35-.78*gesture+.28*swing:-.27;z=s*(.18+.55*gesture);fore=-.45-.34*gesture+.13*step}
  if(action==='listen'){x=-.25-.25*gesture;z=s*.14;fore=-.26-.28*gesture}
  if(action==='read'){x=-.88-.09*swing;z=s*.21;fore=-1.09+.14*step}
  if(action==='offer'||action==='receive'){x=-.32-1.05*gesture;z=s*(.18+.30*gesture);fore=-.20-.72*gesture}
  if(action==='shy'){x=s===1?-.42-1.0*gesture:-.25;z=s*.16;fore=s===1?-1.2*gesture:-.38}
  if(action==='wonder'){x=-.36-.68*gesture;z=s*(.15+.60*gesture);fore=-.22-.36*gesture}
  if(action==='hold-hands'){x=-.38-.38*gesture;z=s*(.28+.56*gesture);fore=-.35-.40*gesture}
  if(action==='sing'){x=-.76+.20*swing;z=s*(.55+.3*gesture);fore=-.55-.26*step}
  if(action==='work'){x=-.58+.48*swing;z=s*.25;fore=-.73+.24*step}
  if(action==='sway'){x=-.28+.23*swing*s;z=s*(.31+.2*step);fore=-.38-.14*swing}
  if(action==='hug'){x=-.62-.45*gesture;z=s*(.65-.38*gesture);fore=-.6-.45*gesture}

  if(action==='shrug'){x=-.5-.42*Math.sin(absolute*2.2);fore=-1.3;z=s*(.9+.35*step)}
  if(action==='peek'){x=-.55;fore=-1.27;z=s*(s===1?.42:.09)}
  if(action==='sit'){x=-.42+.07*Math.sin(absolute*2+s);fore=-.91;z=s*.10}
  if(action==='clap'){x=-1.06-.20*swing;z=s*(.15+.36*(1-Math.abs(swing)));fore=-1.22}
  if(action==='cheer'){x=-1.95-.32*step;z=s*(.70+.30*swing);fore=-.48}
  if(action==='crouch'){x=-.42;fore=-.84;z=s*.27}
  if(action==='turn'){x=-.40+.26*swing;z=s*.52;fore=-.35}
  if(action==='push'){x=-1.48;fore=-.25+.13*swing;z=s*.14}
  if(action==='pour'){x=s===1?-1.42-.45*gesture:-.40;z=s===1?.48:-.19;fore=s===1?-1.0+.65*gesture:-.45}
  if(action==='climb'){x=-1.74+s*.55*swing;fore=-.65;z=s*.25}
  if(action==='search'){x=s===1?-1.62:-.35;z=s*.23;fore=s===1?-1.3:-.42}
  if(action==='relax'){x=-.16+.05*swing;z=s*.18;fore=-.18}
  if(jump){z=s*(.4+jump);x=-.42*jump}
  return {x,z,fore};
 });
 const conversational=['talk','listen','read','offer','receive','shy','wonder','hold-hands','sing','work','sway','hug','wave','cry','peek','shrug','sit'].includes(action);
 const lean=action==='push'?.23:action==='crouch'?.34:action==='climb'?.20:action==='pour'?.12:walking?-.08:dance?.12*swing:action==='read'?.14+.08*gesture:action==='cry'?.20+.06*swing:conversational?.04+.10*gesture:0;
 const torsoRoll=action==='peek'?.10*Math.sin(absolute*1.9):action==='shrug'?.065*Math.sin(absolute*2.2):dance?.16*swing:conversational?.055*Math.sin(absolute*3.8+side):0;
 const torsoYaw=action==='turn'?.55*Math.sin(phase*.5):action==='pour'?.35*gesture:action==='search'?.32*Math.sin(phase*.4):dance?.18*swing:conversational?.12*Math.sin(absolute*2.2+side):0;
 const headPitch=action==='peek'?.16+.08*Math.sin(absolute*2):action==='read'?.28+.05*swing:action==='wonder'?-.18-.16*gesture:action==='listen'?.11*Math.sin(absolute*4.2):face==='sad'?.18+.08*gesture:face==='shy'?.12+.16*gesture:.065*Math.sin(absolute*2);
 return {hips,legs,arms,lean,torsoRoll,torsoYaw,headPitch,headYaw:action==='search'?.53*Math.sin(phase*.4):action==='turn'?.35*Math.sin(phase*.5):action==='shy'?(side?-.33:.33)*gesture:action==='wonder'?.25*Math.sin(absolute*2.1):.075*Math.sin(absolute*2.4+side),headRoll:face==='shy'?-.12-.12*gesture:.07*Math.sin(absolute*2.1),blink:((absolute+1.7+side*.31)%3.9)<.105,gesture};
}
export function createActor(T,library,def,instance,shotEnd=instance.start+3){
 const root=new T.Group(),batches=new Map();root.name=instance.id;
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
 let seed=17;const wardrobe=def.wardrobe||'railway';let appearance=castAppearance(def.characterSeed,def.rig);
 if(wardrobe==='tamil-festival'){
  const girl=def.rig==='girl';appearance={...appearance,hair:girl?'long':'quiff',outfit:girl?'dress':'shirt',accessory:girl?'hairclip':'none',headWidth:appearance?.headWidth??1,colors:{...appearance?.colors,...(girl?{'351e32':'241f26','542836':'3c3036','713d42':'4c4047'}:{'251b2a':'211b24','43282a':'332b35','633633':'493943'})}};
 }
 const colors={...wardrobeColors(wardrobe,def.rig),...appearance?.colors};
 const rig=referenceModels({root,group,rng:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),
  box:(parent,x,y,z,w,h,d,color,angle=0)=>{
   if(!batches.has(parent))batches.set(parent,[]);batches.get(parent).push({size:[w,h,d],position:[x,y,z],rotation:[0,0,angle],color:'#'+(colors[color]||color),texture:['215ac5','e42561','20365d','461d53','3e9df6','ff6d76','fff5d9'].includes(color)?'weave':'solid',material:['ffb628','ffe879','ffa423'].includes(color)?'metal':'matte'});return {};
  }}).detailedCharacter(def.rig==='boy'?-1:1,root,wardrobe,appearance);
 for(const [g,boxes] of batches)library.populate(g,boxes);
 root.traverse(o=>{if(o.isMesh)o.userData.noReceiveShadow=true;});
 if(def.boxes.length)library.populate(root,def.boxes);
 root.position.set(...instance.position);root.rotation.set(...instance.rotation);root.scale.set(...instance.scale);root.updateMatrixWorld(true);
 const localCenter=new T.Vector3(0,2.15,0),path=pathTrack(instance,shotEnd),walk=['walk','run','dance','hold-hands','hug','sway','shy','offer','receive','wave','talk','listen','push','climb','turn','search'].includes(instance.action),travel=walk&&path.total>.035,down=new T.Vector3(0,-1,0);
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
  pose(t,context){const absolute=t+instance.start,p=actorPose(instance.action,t,instance.face,shotEnd-instance.start,absolute,def.rig==='girl'?1:0);
   if(travel&&!authored)root.rotation.y=path.yaw(path.distance(absolute));
   const response=secondaryResponse(path,absolute),gait=travel?path.distance(absolute)/((instance.action==='run'?1.19:.86)*Math.max(.15,root.scale.z))*Math.PI*2:t*5.4;
   rig.hips.position.x=travel?.055*Math.sin(gait):0;
   rig.hips.position.z=0;
   rig.hips.scale.set(1,1,1);
   if(travel){
    p.hips=(instance.action==='run'?1.06:1.10)+.055*Math.cos(gait*2)+(instance.action==='dance'?.045*Math.abs(Math.sin(gait)):0);
    if(['walk','run'].includes(instance.action)){p.lean=instance.action==='run'?.16:.075;p.torsoRoll=.07*Math.sin(gait);p.arms.forEach((a,i)=>{a.x=(i?1:-1)*Math.sin(gait)*.52;a.fore=-.37})}
   }
   if(instance.action==='jump'){const j=ballisticJump(t);rig.hips.scale.y=1-.09*j.crouch/.25+.035*j.stretch;}

   rig.hips.position.y=p.hips;rig.torso.rotation.set(p.lean,p.torsoYaw,p.torsoRoll);rig.head.rotation.set(p.headPitch,p.headYaw,p.headRoll);
   rig.legs.forEach((l,i)=>{l.thigh.rotation.set(p.legs[i].thigh,0,0);l.shin.rotation.set(p.legs[i].shin,0,0);l.foot.rotation.set(-p.legs[i].thigh-p.legs[i].shin,0,0)});
   rig.arms.forEach((a,i)=>{a.upper.rotation.set(p.arms[i].x,0,p.arms[i].z);a.fore.rotation.set(p.arms[i].fore,0,0);a.hand.rotation.set(0,0,0)});
   const sad=instance.face==='sad'||instance.face==='angry'||instance.action==='cry';
   rig.smile.visible=!sad;rig.frown.visible=sad;
   const speaking=['talk','sing','read'].includes(instance.action);
   rig.smile.scale.y=speaking?.58+.50*Math.abs(Math.sin(absolute*(instance.action==='sing'?8:6.7))):1;
   rig.smile.scale.x=speaking?.94+.10*Math.sin(absolute*4.3):1;rig.blush.visible=instance.face==='shy'||instance.face==='smile';rig.baby.visible=false;
   rig.eyes.forEach((e,i)=>{e.visible=!p.blink;e.scale.y=instance.face==='surprised'?1.18:1;rig.closed[i].visible=p.blink;rig.brows[i].rotation.z=sad?(i===0?-.25:.25):0});
   // Actual target constraints are solved after FK. Static actors lock both soles to their local floor.
   root.updateMatrixWorld(true);
   if(travel){
    rig.legs.forEach(l=>{const q=footfall(path,absolute,l.s,instance.action==='run',authored);orient(l.thigh,l.shin,new T.Vector3(...q.position),.513,.501,[0,0,1],l.foot);});
   }else if(instance.action==='sit'){
    rig.legs.forEach(l=>{const goal=root.localToWorld(new T.Vector3(l.s*.23,.201,.57));orient(l.thigh,l.shin,goal,.513,.501,[0,0,1],l.foot);});
   }else if(['idle','wave','hold','point','reach','cry','hug','talk','listen','read','offer','receive','shy','wonder','hold-hands','sing','work','sway','shrug','peek','clap','cheer','crouch','turn','push','pour','search','relax'].includes(instance.action)){
    rig.legs.forEach(l=>{const goal=root.localToWorld(new T.Vector3(l.s*.23,.201,.035));orient(l.thigh,l.shin,goal,.513,.501,[0,0,1],l.foot);});
   }
   for(const [i,name] of ['leftHand','rightHand'].entries()){const link=physics[name],target=pointFor(link,context);if(!target)continue;const a=rig.arms[i],q=a.upper.quaternion.clone(),r=a.fore.quaternion.clone();orient(a.upper,a.fore,target,.487,.414,[a.s*.9,-.15,.65]);
    const weight=['offer','receive','hug','hold-hands','reach','pour'].includes(instance.action)?Math.min(1,.20+p.gesture*1.35):instance.action==='work'?.82:1;
    a.upper.quaternion.copy(q.slerp(a.upper.quaternion,weight));a.fore.quaternion.copy(r.slerp(a.fore.quaternion,weight));}
   const gaze=pointFor(physics.gaze,context);
   if(gaze){const local=rig.head.parent.worldToLocal(gaze).sub(rig.head.position);rig.head.rotation.y=Math.max(-.73,Math.min(.73,Math.atan2(local.x,local.z)+p.headYaw*.45));rig.head.rotation.x=Math.max(-.42,Math.min(.42,-Math.atan2(local.y,Math.hypot(local.x,local.z))+p.headPitch*.32));}
   rig.trails.forEach((braid,i)=>{const sign=i?1:-1;braid.rotation.set(.08*Math.sin(gait-.5)-response.z*.20-p.torsoRoll*.35,sign*.08*Math.sin(gait),sign*.07*Math.sin(gait-.7)-response.x*.16)});
   rig.bag.rotation.x=.07*Math.sin(gait-.7)-response.z*.15;
   // Explicit joint keyframes override just the requested joints.

   for(const [name,keys] of Object.entries(instance.joints??{})){joints[name].rotation.set(...sampleTransform(keys,t+instance.start).rotation)}
  }};
}
