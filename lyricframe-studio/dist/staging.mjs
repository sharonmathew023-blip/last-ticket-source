// Phase 4: meaning selects a real set and a choreographed shot, not a train roof.
// All functions use lyric/scene time only, so preview, seeking and offline export agree.
import {clamp,mix,smooth} from './director.mjs?v=unified4';
const PI=Math.PI,TAU=PI*2;
export const LOCATIONS={room:'Room',station:'Station platform',street:'Street',garden:'Garden path',hill:'Hill overlook',courtyard:'Courtyard'};
const rail=/\b(train|railway|railroad|station|ticket|platform|rail|locomotive)\b|ട്രെയിൻ|റെയിൽ|ரயில்|स्टेशन/i;
const indoors=/\b(room|bedroom|house|home|parents|door|window|inside|classroom)\b|വീട്|മുറി|வீடு|घर/i;
const road=/\b(road|street|bike|car|bus|petrol|fuel|vehicle|vandi|vandila|theru|theruvellam)\b|തെരുവ്|റോഡ്|சாலை|सड़क/i;
const school=/\b(school|classroom|childhood|college)\b|പള്ളിക്കൂടം|பள்ளி|स्कूल/i;
const outside=/\b(garden|park|tree|flowers|forest|hill|valley|river)\b|മല|தோட்டம்/i;
export function locationFor(scene={},style='railway',prior=null){
 if(scene.promptLocation&&Object.hasOwn(LOCATIONS,scene.promptLocation))return scene.promptLocation;
 const key=scene.key||'reflect',text=scene.text||'';
 // Explicit places win, except that a metaphor about a train is not a roof shot.
 if(key==='fuel')return 'street';
 if(rail.test(text))return 'station';
 if(key==='memory'&&school.test(text))return 'courtyard';
 if(indoors.test(text))return 'room';
 if(road.test(text))return 'street';
 if(outside.test(text))return key==='hope'?'hill':'garden';
 if(key==='instrumental'||key==='reflect'){
  if(prior&&prior!==scene&&prior.key!=='instrumental'&&prior.key!=='reflect')return locationFor(prior,style);
  return style==='city'?'street':style==='valley'?'hill':'garden';
 }
 if(key==='dark'||key==='light'||key==='family'||key==='conflict')return 'room';
 if(key==='journey')return style==='railway'?'station':'street';
 if(key==='farewell')return style==='railway'?'station':'street';
 if(key==='waiting')return prior?.key==='farewell'&&style==='railway'?'station':'garden';
 if(key==='hope')return 'hill';
 if(key==='memory')return 'courtyard';
 if(key==='rain')return style==='city'?'street':'garden';
 return 'garden';
}
// Determine who is present and what each character physically does.
// x/z is scene-space blocking; yaw points the actor toward a partner or route.
const actor=(x,z,yaw,action,extra={})=>({x,z,yaw,action,visible:true,lift:0,...extra});
export function stagingAt(scene={},style='railway',t=0,beat=0,energy=.45,prior=null){
 const location=locationFor(scene,style,prior),start=scene.blockStart??scene.start??0,end=scene.blockEnd??scene.end??start+3;
 const elapsed=Math.max(0,t-start),duration=Math.max(.08,end-start),u=clamp(elapsed/duration),e=smooth(u),b=beat*TAU;
 const key=scene.key||'reflect',action=scene.motion||'reflect';
 let a=actor(-1.08,0,.24,action),c=actor(1.08,0,-.24,action);
 switch(action){
  case 'search':
   a=actor(mix(-1.45,.6,e),mix(-.6,.2,e),.92,'search');c.visible=false;break;
  case 'lantern':
   a=actor(mix(-.85,-.2,e),0,.2,'lantern');c.visible=false;break;
  case 'love':
   a=actor(mix(-1.65,-.64,e),-.06,mix(.94,.63,e),'love');
   c=actor(mix(1.65,.64,e),.04,mix(-.94,-.63,e),'love');break;
  case 'dance':{
   const side=Math.sin(b*.5),spread=.99+.30*Math.cos(b*.5);
   a=actor(-spread+.32*side,-.12+.28*Math.cos(b*.5),.32+.65*Math.sin(b*.5),'dance',{lift:.18*Math.max(0,Math.sin(b))});
   c=actor(spread+.32*side,.12-.28*Math.cos(b*.5),-.32-.65*Math.sin(b*.5),'dance',{lift:.18*Math.max(0,Math.sin(b+1.2))});break;}
  case 'sad':
   a=actor(-.25,-.05,-.35,'sad',{seat:true});c.visible=false;break;
  case 'journey':
   a=actor(mix(-1.85,1.45,e),mix(-1.1,.65,e),1.1,'journey');
   c=actor(mix(-3.0,.25,e),mix(-1.7,.15,e),1.1,'journey');break;
  case 'pump':
   a=actor(-.76,.12,.72,'pump');c=actor(1.58,-.4,-.85,'helper');break;
  case 'umbrella':
   a=actor(mix(-1.15,-.18,e),mix(-.6,.28,e),.42,'rainwalk');
   c=actor(mix(.45,1.43,e),mix(-.6,.28,e),.42,'rainwalk');break;
  case 'farewell':
   a=actor(-1.15,.2,.56,'wave');
   c=actor(mix(.72,2.8,e),mix(-.05,-3.6,e),mix(-.7,2.65,smooth(clamp(u*3))),'journey');break;
  case 'waiting':
   a=actor(-.25,0,.36,'waiting',{seat:true});c.visible=false;break;
  case 'memory':
   a=actor(-1.15+.28*Math.sin(b*.5),-.28,.5,'dance');
   c=actor(1.15+.28*Math.sin(b*.5),-.28,-.5,'dance');break;
  case 'letter':case 'gift':
   a=actor(mix(-1.5,-.88,e),0,.80,action,{role:u<.58?'give':'watch'});
   c=actor(mix(1.42,.88,e),-.08,-.80,action,{role:u<.35?'watch':'receive'});break;
  case 'family':
   a=actor(-.75,.45,1.40,'talk');c=actor(.75,.45,-1.40,'talk');break;
  case 'refuse':
   a=actor(mix(-.85,-1.75,e),.1,mix(.7,-1.05,e),'refuse');
   c=actor(mix(.85,1.75,e),-.1,mix(-.7,1.05,e),'refuse');break;
  case 'hope':
   a=actor(-1.02,mix(.12,-.52,e),mix(.4,-2.6,e),'hope');
   c=actor(1.02,mix(.12,-.52,e),mix(-.4,2.6,e),'hope');break;
  case 'shy':
   a=actor(mix(-1.40,.30,e),mix(-.05,-.80,e),.56,'shy');
   c=actor(.84,.38,-.45,'talk');break;
  default:
   a=actor(-.9,-.1,.48,'reflect');c=actor(.9,-.1,-.48,'reflect');break;
 }
 // Gaps keep the previous set. Avoid two people suddenly dancing during loneliness.
 if(key==='instrumental'&&prior&&['sorrow','waiting','farewell','dark','light'].includes(prior.key)){
  a=actor(-.25,0,.30,'reflect');c.visible=false;
 }
 // Custom casting is explicit, independent of which lyric is displayed.
 if(scene.promptCast==='boy'||scene.promptCast==='girl'){
  const solo=scene.promptCast==='boy'?0:1;
  // Use the active blocking (including seated pose and travel path) for the chosen actor.
  const active=(solo===1&&c.visible&&action==='farewell')?c:a;
  const centered={...active,visible:true};
  if(solo===0){a=centered;c.visible=false;}else{c=centered;a.visible=false;}
 }else if(scene.promptCast==='couple'&&!c.visible){
  c=actor(a.x+1.65,a.z+.12,-.30,'reflect');
 }
 const visible=[a,c].filter(p=>p.visible),cx=visible.reduce((n,p)=>n+p.x,0)/visible.length,cz=visible.reduce((n,p)=>n+p.z,0)/visible.length;
 let shot=scene.shot||'medium';
 // No framing both characters by default on solo shots; a longer cue gets a motivated insert.
 if(action==='search'||action==='journey'||action==='dance'||action==='farewell')shot='tracking';
 if(action==='hope')shot='wide';
 if(action==='family')shot='medium';
 if(action==='lantern'||action==='search')shot='close-up';
 if(action==='pump')shot='medium';
 if(action==='waiting'||action==='sad')shot=duration>=4&&u<.38?'medium':'close-up';
 if(duration>=4&&['love','letter','gift','shy','lantern'].includes(action))shot=u<.30?'medium':'close-up';
 if(scene.promptShot)shot=scene.promptShot;
 let angle=0;
 // Deliberate directional coverage: profile/two-shot, walking tracking and rear horizon.
 if(action==='journey')angle=-.48;
 else if(action==='farewell')angle=.52;
 else if(action==='family')angle=.22;
 else if(action==='hope')angle=.42;
 else if(action==='search'||action==='pump')angle=-.42;
 else if(action==='letter'||action==='gift'||action==='love')angle=.3;
 else if(action==='sad'||action==='waiting')angle=-.32;
 else if(action==='dance')angle=.36*Math.sin(u*PI*2);
 else if(action==='umbrella')angle=-.28;
 else if(action==='refuse')angle=.48;
 else if(action==='shy')angle=-.27;
 const gap=key==='instrumental',previousLoc=prior?locationFor(prior,style):location;
 // Cuts are the default. Emotional dips affect the incoming picture only, never old lyrics.
 let dip=0;
 const cueElapsed=t-(scene.start??0);
 if(!gap&&prior&&prior.key!=='instrumental'&&previousLoc!==location&&scene.transition==='dip'&&cueElapsed>=0&&cueElapsed<.16){
  dip=.48*(1-smooth(cueElapsed/.16));
 }
 return {location,actors:[a,c],shot,angle,center:{x:cx,z:cz},u,elapsed,dip,previousLoc};
}
