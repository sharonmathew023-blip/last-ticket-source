import {EXTRA_RIGS,rigCost} from './cinematic-extras.mjs?v=unified4';
import {PLAN_LIMITS,need,fields,num3,hex,finite,validTime,label,identifier} from './scene-plan-schema.mjs';
import {ACTIONS,FACES} from './scene-plan-actors.mjs?v=unified4';
import {WARDROBES} from './storybook-sets.mjs?v=unified4';
export const MOVES=Object.freeze(['fill_screen','portal','fly_through','pass_in_front','match_cut','zoom_out','tile_reveal','particle_dissolve','morph','cross_dissolve','whip_pan','cut']);
const JOINTS=['head','torso','left_arm','right_arm','left_forearm','right_forearm','left_leg','right_leg','left_shin','right_shin'];
export const MATERIALS=Object.freeze(['matte','metal','emissive','glass']);
export const SCENE_PLAN_V2=2;
const MOVE='fill_screen';
export const TEXTURES=Object.freeze(['pixel','solid','clay','weave','wood']);
const vector=(value,min,max,at,defaultValue)=>{
 const v=value===undefined?defaultValue:value;
 need(num3(v,min,max),at+'must be three finite numbers from '+min+' to '+max);
 return [...v];
};
const range=(v,min,max,at)=>{need(finite(v)&&v>=min&&v<=max,at+'must be a number from '+min+' to '+max);return v};
function normalizeCamera(keys,s,at){
 if(keys===undefined)return undefined;
 need(Array.isArray(keys)&&keys.length>=1&&keys.length<=24,at+'camera needs 1 to 24 keys');
 return keys.map((k,i)=>{
  const where=at+'camera key '+(i+1)+': ';
  fields(k,['time','position','target','fov'],where);
  need(validTime(k.time)&&k.time>=s.time&&k.time<=s.end&&(i?k.time>keys[i-1].time:k.time===s.time),where+'key times must increase within the shot and start at shot time');
  const position=vector(k.position,-100,100,where+'position '),target=vector(k.target,-100,100,where+'target ');
  need(Math.hypot(...position.map((v,j)=>v-target[j]))>=.1,where+'camera position and target must differ');
  return {time:k.time,position,target,fov:range(k.fov??45,20,85,where+'fov ')};
 });
}
function normalizeKeys(keys,shot,at,base,joint=false){
 need(Array.isArray(keys)&&keys.length>0&&keys.length<=24,at+'need 1 to 24 keys');
 return keys.map((k,i)=>{
  fields(k,joint?['time','rotation']:['time','position','rotation','scale'],at);
  need(validTime(k.time)&&k.time>=shot.time&&k.time<=shot.end&&(i?k.time>keys[i-1].time:k.time===shot.time),at+'key times must increase within shot and begin at shot time');
  return joint?{time:k.time,rotation:vector(k.rotation,-Math.PI*2,Math.PI*2,at+'rotation ')}:{time:k.time,position:vector(k.position,-50,50,at+'position ',base.position),rotation:vector(k.rotation,-Math.PI*2,Math.PI*2,at+'rotation ',base.rotation),scale:vector(k.scale,.05,10,at+'scale ',base.scale)};
 });
}
function normalizeAtmosphere(a,at){
 fields(a,['kind','color','density'],at);need(['dust','rain','snow','fireflies','petals'].includes(a.kind),at+'unknown atmosphere');
 need(hex(a.color),at+'color must be hex');return {kind:a.kind,color:a.color,density:range(a.density??.5,0,1,at+'density ')};
}
function normalizeLighting(value,at){
 if(value===undefined)return undefined;
 fields(value,['key','rim','ambient','fog','shadows'],at);
 const result={};
 if(value.shadows!==undefined){need(typeof value.shadows==='boolean',at+'shadows must be boolean');result.shadows=value.shadows;}
 for(const [name,defaultPosition] of [['key',[4,8,9]],['rim',[-4,7,-6]],['ambient',null]]){
  const l=value[name];if(l===undefined)continue;
  fields(l,defaultPosition?['color','intensity','position']:['color','intensity'],at+name+': ');
  need(hex(l.color),at+name+' color must be six-digit hex');
  result[name]={color:l.color.toLowerCase(),intensity:range(l.intensity,0,5,at+name+' intensity ')};
  if(defaultPosition)result[name].position=vector(l.position,-50,50,at+name+' position ',defaultPosition);
 }
 if(value.fog!==undefined){
  const f=value.fog;fields(f,['color','near','far'],at+'fog: ');need(hex(f.color),at+'fog color must be six-digit hex');
  const near=range(f.near,0,150,at+'fog near '),far=range(f.far,.1,160,at+'fog far ');need(far>near,at+'fog far must exceed near');result.fog={color:f.color.toLowerCase(),near,far};
 }
 return result;
}
function normalizeCinema(c,at){
 if(c===false)return false;
 fields(c,['exposure','bloom','aperture','volume','ambientOcclusion','saturation','grain','vignette','focus','sky'],at);
 const out={};
 for(const [key,min,max] of [['exposure',.3,2.5],['bloom',0,1.5],['aperture',0,2],['volume',0,1.5],['ambientOcclusion',0,1],['saturation',.5,1.6],['grain',0,.15],['vignette',0,.8],['focus',.25,100]]){
  if(c[key]!==undefined)out[key]=range(c[key],min,max,at+key+' ');
 }
 if(c.sky!==undefined){need(hex(c.sky),at+'sky must be six-digit hex');out.sky=c.sky;}
 return out;
}
const region=(a,at)=>{need(Array.isArray(a)&&a.length===4&&a.every(x=>finite(x)&&x>=-60&&x<=60)&&a[0]<a[2]&&a[1]<a[3],at+'must be [minX,minZ,maxX,maxZ], within -60..60');return [...a]};
function normalizeScatter(s,defs,at){
 need(Array.isArray(s)&&s.length<=5,at+'scatter must contain at most 5 specs');let budget=0;
 return s.map((q,i)=>{
  const where=at+'scatter '+(i+1)+': ';fields(q,['object','count','region','avoid','scale','seed','y'],where);identifier(q.object,where+'object ');
  const def=defs.get(q.object);need(def&&!def.rig,where+'scatter needs a box definition');
  need(Number.isInteger(q.count)&&q.count>=1&&q.count<=350,where+'count must be 1..350');
  budget+=def.boxes.length*q.count;need(budget<=15000,at+'scatter budget exceeds 15000 boxes');
  const area=region(q.region,where+'region '),avoid=q.avoid===undefined?null:region(q.avoid,where+'avoid ');
  need(!avoid||avoid[0]>area[0]||avoid[1]>area[1]||avoid[2]<area[2]||avoid[3]<area[3],where+'avoid cannot cover the whole region');
  const scale=q.scale??[.8,1.2];need(Array.isArray(scale)&&scale.length===2&&scale.every(v=>finite(v)&&v>=.05&&v<=6)&&scale[1]>=scale[0],where+'scale must be [min,max] within .05..6');
  const seed=q.seed??7717+i;need(Number.isInteger(seed)&&seed>=0&&seed<=4294967295,where+'seed must be an unsigned integer');
  return {object:q.object,count:q.count,region:area,avoid,scale:[...scale],seed,y:range(q.y??0,-20,20,where+'y ')};
 });
}
function normalizePhysics(p,at){
 fields(p,['facing','leftHand','rightHand','gaze'],at);
 const out={};
 if(p.facing!==undefined){need(['path','authored'].includes(p.facing),at+'facing must be path or authored');out.facing=p.facing}
 for(const key of ['leftHand','rightHand','gaze'])if(p[key]!==undefined){
  const q=p[key];fields(q,['target','offset'],at+key+' ');identifier(q.target,at+'target ');
  out[key]={target:q.target,offset:vector(q.offset,-20,20,at+'offset ',[0,0,0])};
 }
 return out;
}
function normalizePortal(v,at){
 fields(v,['size','offset','entry','scale','yaw'],at);
 need(Array.isArray(v.size)&&v.size.length===2&&v.size.every(x=>finite(x)&&x>=.5&&x<=20),at+'size must be two numbers 0.5–20');
 return {size:[...v.size],offset:vector(v.offset,-50,50,at+'offset ',[0,0,0]),entry:vector(v.entry,-100,100,at+'entry '),scale:range(v.scale??1,.25,4,at+'scale '),yaw:range(v.yaw??0,-Math.PI*2,Math.PI*2,at+'yaw ')};
}
export function normalizeV2(raw,cues=[]){
 fields(raw,['version','objects','shots','lyrics','hud'],'Plan: ');
 need(raw.version===SCENE_PLAN_V2,'Unsupported scene plan version');
 if(raw.lyrics!==undefined)need(typeof raw.lyrics==='string'&&raw.lyrics.length<=120000,'Plan: lyrics must be text');
 need(Array.isArray(raw.objects)&&raw.objects.length>0&&raw.objects.length<=PLAN_LIMITS.definitions,'Plan: need 1 to 120 object definitions');
 const definitions=new Map();
 let total=0;
 for(const [i,def] of raw.objects.entries()){
  const at='Object definition '+(i+1)+': ';
  fields(def,['id','name','boxes','rig','wardrobe','characterSeed'],at);identifier(def.id,at);
  need(!definitions.has(def.id),at+'duplicate object id '+def.id);
  if(def.name!==undefined)label(def.name,at);
  const rig=def.rig;need(rig===undefined||['boy','girl',...EXTRA_RIGS].includes(rig),at+'unknown rig');
  need(def.wardrobe===undefined||rig&&WARDROBES.includes(def.wardrobe),at+'unknown wardrobe preset or wardrobe without rig');
  need(def.characterSeed===undefined||rig&&Number.isInteger(def.characterSeed)&&def.characterSeed>=0&&def.characterSeed<=4294967295,at+'characterSeed must be an unsigned integer on a rig');
  const rawBoxes=def.boxes??(rig?[]:null);
  need(Array.isArray(rawBoxes)&&(rawBoxes.length>0||rig)&&rawBoxes.length<=PLAN_LIMITS.boxesPerShot,at+'need 1 to 400 boxes or supported rig');
  total+=rawBoxes.length+rigCost(rig);need(total<=PLAN_LIMITS.boxesTotal,'Plan: too many unique boxes (6000 limit)');
  const boxes=rawBoxes.map((b,j)=>{
   const where=at+'box '+(j+1)+': ';
   fields(b,['size','position','rotation','color','material','texture'],where);
   need(hex(b.color),where+'color must be six-digit hex');
   const material=b.material===undefined?'matte':b.material;
   need(MATERIALS.includes(material),where+'unknown material');
   const texture=b.texture??'pixel';need(TEXTURES.includes(texture),where+'unknown texture');
   return {size:vector(b.size,.01,50,where+'size '),position:vector(b.position,-50,50,where+'position '),rotation:vector(b.rotation,-Math.PI*2,Math.PI*2,where+'rotation ',[0,0,0]),color:b.color.toLowerCase(),material,texture};
  });
  definitions.set(def.id,{id:def.id,name:def.name??def.id,boxes,...(rig?{rig}:{}),...(def.wardrobe?{wardrobe:def.wardrobe}:{}),...(def.characterSeed!==undefined?{characterSeed:def.characterSeed}:{})});
 }
 need(Array.isArray(raw.shots)&&raw.shots.length>0&&raw.shots.length<=PLAN_LIMITS.shots,'Plan: need 1 to 60 shots');
 const warnings=[],identities=new Map();let expandedTotal=0;
 const shots=raw.shots.map((s,i)=>{
  const at='Shot '+(i+1)+': ';
  fields(s,['time','end','background','ground','floorStyle','objects','transition','camera','lighting','atmosphere','caption','cinema','scatter','labels'],at);
  need(validTime(s.time)&&validTime(s.end)&&s.end>s.time,at+'time and end must be numeric, increasing and within 0 to 900 seconds');
  need(i!==0||s.time===0,at+'first shot must start at 0');
  if(i){
   const prev=raw.shots[i-1];need(s.time>prev.time,at+'time must go up');
   need(prev.end<=s.time,at+'overlaps the shot before');
   if(prev.end<s.time)warnings.push('Gap from '+prev.end+'s to '+s.time+'s');
  }
  need(hex(s.background),at+'background must look like #112233');
  const ground=s.ground===undefined?'#6a5a80':s.ground;
  need(ground===null||hex(ground),at+'ground must be six-digit hex or null');
  const floorStyle=s.floorStyle;need(floorStyle===undefined||['grass','wood','tile','asphalt','sand','stone','snow'].includes(floorStyle),at+'unknown floor style');
  need(Array.isArray(s.objects)&&s.objects.length>0&&s.objects.length<=PLAN_LIMITS.instancesPerShot,at+'need 1 to 40 object instances');
  const ids=new Set();let shotBoxes=0;
  const objects=s.objects.map((o,j)=>{
   const where=at+'instance '+(j+1)+': ';
   fields(o,['id','object','position','rotation','scale','motion','action','face','joints','physics'],where);identifier(o.id,where);
   need(!ids.has(o.id),where+'duplicate instance id '+o.id);ids.add(o.id);
   const object=o.object===undefined?o.id:o.object;identifier(object,where+'object ');
   const definition=definitions.get(object);need(definition,where+'unknown object definition '+object);
   need(!identities.has(o.id)||identities.get(o.id)===object,where+'instance '+o.id+' must keep the same object definition throughout the story');identities.set(o.id,object);
   shotBoxes+=definition.boxes.length+rigCost(definition.rig);need(shotBoxes<=PLAN_LIMITS.expandedBoxesPerShot,at+'expanded box budget exceeds 800');
   const item={id:o.id,object,position:vector(o.position,-50,50,where+'position ',[0,0,0]),rotation:vector(o.rotation,-Math.PI*2,Math.PI*2,where+'rotation ',[0,0,0]),scale:vector(o.scale,.05,10,where+'scale ',[1,1,1])};
   if(o.motion!==undefined)item.motion=normalizeKeys(o.motion,s,where+'motion: ',item);
   if(definition.rig){
    item.action=o.action??'idle';item.face=o.face??'calm';
    need(ACTIONS.includes(item.action),where+'unknown action');need(FACES.includes(item.face),where+'unknown face');
    if(o.physics!==undefined)item.physics=normalizePhysics(o.physics,where+'physics: ');
    if(o.joints!==undefined){fields(o.joints,JOINTS,where+'joints: ');item.joints=Object.fromEntries(Object.entries(o.joints).map(([name,keys])=>[name,normalizeKeys(keys,s,where+name+': ',null,true)]));}
   }else need(o.action===undefined&&o.face===undefined&&o.joints===undefined&&o.physics===undefined,where+'acting requires a rig');
   return item;
  });
  for(const o of objects)for(const name of ['leftHand','rightHand','gaze']){
   const target=o.physics?.[name]?.target;
   if(target)need(ids.has(target)&&target!==o.id,at+o.id+' '+name+' must target another object in this shot');
  }
  const cinema=s.cinema===undefined?undefined:normalizeCinema(s.cinema,at+'cinema: ');
  const scatter=s.scatter===undefined?[]:normalizeScatter(s.scatter,definitions,at);
  expandedTotal+=shotBoxes;need(expandedTotal<=PLAN_LIMITS.expandedBoxesTotal,'Plan: expanded box budget exceeds 24000');
  const tr=s.transition===undefined?{move:MOVE,seconds:.6,target:objects[0].id}:s.transition;
  fields(tr,['move','seconds','target','portal','nextTarget'],at+'transition: ');
  need(MOVES.includes(tr.move),at+'unknown move');
  need(finite(tr.seconds)&&tr.seconds>=.2&&tr.seconds<=2,at+'seconds must be 0.2 to 2');
  identifier(tr.target,at+'transition target ');need(ids.has(tr.target),at+'transition target must name an instance in this shot');
  const transition={move:tr.move,seconds:tr.seconds,target:tr.target};
  if(['portal','fly_through'].includes(tr.move)){
   need(i<raw.shots.length-1,at+'portal requires a following shot');
   need(s.end===raw.shots[i+1].time,at+'portal requires adjacent shots without a gap');
   need(tr.portal!==undefined,at+'portal geometry is required');
   transition.portal=normalizePortal(tr.portal,at+'portal: ');
   const target=objects.find(o=>o.id===tr.target);
   need(!target.motion&&!definitions.get(target.object).rig,at+'portal target must be static geometry');
   need(target.scale[0]>=.2&&target.scale[1]>=.2,at+'portal target x/y scale must be at least 0.2');
  }else need(tr.portal===undefined,at+'portal geometry only belongs to a portal transition');
  if(['match_cut','zoom_out','morph'].includes(tr.move)){
   need(i<raw.shots.length-1,at+'matching transition requires following shot');
   identifier(tr.nextTarget,at+'next target ');need(raw.shots[i+1]?.objects?.some?.(o=>o.id===tr.nextTarget),at+'nextTarget must be an instance in following shot');transition.nextTarget=tr.nextTarget;
   if(tr.move==='morph'){
    const from=definitions.get(objects.find(o=>o.id===tr.target).object),to=definitions.get(raw.shots[i+1].objects.find(o=>o.id===tr.nextTarget).object??tr.nextTarget);
    need(from&&!from.rig&&to&&!to.rig&&Math.max(from.boxes.length,to.boxes.length)<=120,at+'morph requires two geometry objects of at most 120 boxes');
   }
  }else need(tr.nextTarget===undefined,at+'nextTarget only applies to matching transitions');
  let caption;
  if(s.caption!==undefined){fields(s.caption,['placement'],at+'caption: ');need(['top','bottom'].includes(s.caption.placement),at+'caption placement must be top or bottom');caption={placement:s.caption.placement};}
  const atmosphere=s.atmosphere===undefined?null:normalizeAtmosphere(s.atmosphere,at+'atmosphere: ');
  let labels;
  if(s.labels!==undefined){need(Array.isArray(s.labels)&&s.labels.length<=5,at+'at most five action labels');labels=s.labels.map((x,j)=>{need(typeof x==='string'&&x.length>0&&x.length<=64,at+'label '+(j+1)+' must be 1–64 characters');return x})}
  const camera=normalizeCamera(s.camera,s,at),lighting=normalizeLighting(s.lighting,at+'lighting: ');
  return {time:s.time,end:s.end,background:s.background.toLowerCase(),ground:ground?.toLowerCase()??null,...(floorStyle?{floorStyle}:{}),objects,transition,...(camera?{camera}:{}),...(lighting?{lighting}:{}),...(atmosphere?{atmosphere}:{}),...(caption?{caption}:{}),...(cinema!==undefined?{cinema}:{}),...(scatter.length?{scatter}:{}),...(labels?.length?{labels}:{})};
 });
 need((cues.at(-1)?.end??0)<=shots.at(-1).end+.000001,'Last lyric exceeds scene plan duration');
 let hud;
 if(raw.hud!==undefined){fields(raw.hud,['kind','keys'],'HUD: ');need(raw.hud.kind==='heart-battery','HUD: supported kind is heart-battery');need(Array.isArray(raw.hud.keys)&&raw.hud.keys.length>0&&raw.hud.keys.length<=120,'HUD: need 1–120 keys');hud={kind:'heart-battery',keys:raw.hud.keys.map((key,i)=>{fields(key,['time','value'],'HUD key: ');need(validTime(key.time)&&key.time<=shots.at(-1).end&&(i?key.time>raw.hud.keys[i-1].time:key.time===0),'HUD: key time must start at zero and increase within film');return{time:key.time,value:range(key.value,0,100,'HUD value ')}})};}
 return {version:SCENE_PLAN_V2,objects:[...definitions.values()],shots,warnings,...(hud?{hud}:{})};
}
export function buildV2Prompt(lyrics){
 return `You are the cinematic director of a voxel-style lyric video. Read the timed lyrics for meaning and plan a coherent story with stable recurring characters or symbols, unique invented objects, meaningful environments, actual expressive character performances, and movement-led transitions. Do not use a static character and camera-only zoom as the action. Give visible actors meaningful movement or gestures on every story beat. Use original box geometry only, no existing game characters/assets, copyrighted music, code, or remote files. The website is a renderer, not an AI. Return ONLY valid JSON (no commentary), following this exact version 2 contract:
{"version":2,"objects":[{"id":"hero","rig":"boy","boxes":[]},{"id":"lantern","name":"Paper lantern","boxes":[{"size":[0.7,0.8,0.7],"position":[0,0.4,0],"color":"#ffdf91","material":"emissive"},{"size":[0.85,0.13,0.85],"position":[0,0,0],"color":"#825536","material":"matte"}]}],"shots":[{"time":0,"end":3,"background":"#1b2454","ground":"#6a5a80","objects":[{"id":"performer","object":"hero","position":[-1,0,-1],"action":"walk","face":"smile","motion":[{"time":0,"position":[-1,0,-1]},{"time":1.5,"position":[0,0,-0.3]},{"time":3,"position":[1,0,0.3]}]},{"id":"hero_lamp","object":"lantern","position":[1.8,0,-0.5]}],"camera":[{"time":0,"position":[0,3.4,11],"target":[0,2.4,0],"fov":45}],"transition":{"move":"cut","seconds":0.2,"target":"performer"}}]}
Rules:
- Optional root HUD: "hud":{"kind":"heart-battery","keys":[{"time":0,"value":1},{"time":3,"value":99}]}; absolute seconds and 0–100 values. Optional shot labels are an array of up to five short action labels, separate from lyrics. Companion rigs heart-mascot, goat, parrot can be used as reusable rig definitions with empty boxes and animated instance actions.
- One whole story, first shot starts at 0. Cover the last lyric's end. Nonoverlapping, chronological numeric time/end, max 900 seconds and 60 shots. Captions remain independently timed in the Studio.
- Each root object definition is a reusable shape. Invent props and environments with original box combinations. A shot places instances by id and object definition, position, optional rotation XYZ radians and scale XYZ. Reuse the SAME instance id AND definition across shots when it recurs; move it with position/rotation. Y is up, floor y=0, camera initially positive Z looking toward [0,3.4,0]. Design for vertical framing; keep focal objects around x -3 to 3 and z -3 to 3, avoid covering the lyric band.
- Box position is relative to its definition origin; size dimensions are positive (0.01–50), positions are -50 to 50. Optional rotation XYZ radians. Material: matte, emissive, metal, glass. Optional texture: pixel, clay, weave, wood. Color: six-digit hex. Use enough detail without excess geometry: <=120 definitions, <=400 boxes per definition, <=6000 unique boxes, <=40 instances and <=800 expanded boxes per shot, <=24000 expanded boxes total. Ground hex or null. Optional floorStyle: grass, wood, tile, asphalt, sand, stone, snow. Treat interiors, streets, stages and landscapes as different physical environments; use distinct structures, surfaces and background depth, not the same flat green floor.
- Optional shot camera is an array of 1–24 keys {"time":0,"position":[0,3.4,12],"target":[0,3.4,0],"fov":45}. Absolute seconds, first key at shot time, increasing within shot. Position and target range -100 to 100, FOV 20–85. Smooth interpolation. Keep the camera outside solids. Frame expressive details and varied shot sizes.
- Optional shot lighting: {"key":{"color":"#ffd6a0","intensity":2,"position":[4,8,9]},"rim":{"color":"#91c8ff","intensity":1.5,"position":[-4,7,-6]},"ambient":{"color":"#bdcfff","intensity":1},"fog":{"color":"#425779","near":8,"far":30}}. Optional shadows:true for richer GPU lighting. Intensity 0–5; fog near < far <=160. Match warmth and atmosphere to lyric mood.
- Use original reusable character definitions {"id":"hero","rig":"boy","boxes":[]} and {"id":"partner","rig":"girl","boxes":[]}. Rig counts as 240 boxes; use at most two in detailed scenes. For a rig instance set action to one of idle,walk,run,dance,jump,sit,wave,hold,point,reach,cry,ride,hug,read,talk,shrug,peek and face to calm,smile,sad,shy,surprised,angry. Walk/run need actual shot-time motion keys with position values (feet on ground); do not leave people standing on vehicles or nodding in place. Any instance may have "motion":[{"time":0,"position":[-2,0,0]},{"time":3,"position":[2,0,0]}], optional rotation and scale per key; absolute times, first at shot start. For detailed acting, optional joints map named head,torso,left_arm,right_arm,left_forearm,right_forearm,left_leg,right_leg,left_shin,right_shin to up to 24 {"time":0,"rotation":[0,0,0]} keys. Joint values in radians, absolute shot time. Character faces look toward +Z.
- Cinematic optics: optional "cinema":{"exposure":1.05,"bloom":0.42,"aperture":0.4,"volume":0.35,"ambientOcclusion":0.65,"saturation":1.12,"focus":9,"sky":"#83bbf8"}. Film look uses HDR, shadowed light scattering and depth-based focus; focus is distance in world units (omit for autofocus), exposure .3–2.5, aperture 0–2, volume 0–1.5, bloom 0–1.5. Default film look without this field. cinema:false disables effects.
- For rich natural scenery, use procedural scatter of a reusable small box definition, e.g. "scatter":[{"object":"wildflower","count":130,"region":[-8,-14,8,3],"avoid":[-2,-4,2,4],"seed":15,"scale":[0.7,1.3],"y":0}]. Each region is [minX,minZ,maxX,maxZ], count 1–350, at most five specs per shot and 15000 scattered boxes. Do not fill paths or block faces. Combine layers of near foreground, detailed middle ground, distant scenery, and sky.
- For grounded motion and actual interactions, walk/run actors face their motion path and lock feet during stance. Optional per-actor "physics":{"facing":"authored","rightHand":{"target":"lantern","offset":[0,1,0]},"gaze":{"target":"partner","offset":[0,2.8,0]}}. leftHand/rightHand/gaze targets are other instance IDs in the same shot; offsets are target-local; keep targets within physically reachable arm length. Set facing:"path" (default) to turn with travel trajectory. For actions let eye contact, body, props and hands tell the story, not idle movements.
- Optional caption {"placement":"bottom"} (default top). Choose safe space away from faces.
- Optional atmosphere {"kind":"petals","color":"#ffb7a2","density":0.6}, also dust, rain, snow, fireflies. Plan light/color/atmosphere distinctly across emotional beats.
- A transition leads OUT of its shot. Supported moves: fill_screen, portal, fly_through, pass_in_front, match_cut, zoom_out, tile_reveal, particle_dissolve, morph, cross_dissolve, whip_pan, cut. morph requires nextTarget and two non-rig objects with at most 120 boxes; their ordered boxes interpolate. match_cut/zoom_out require nextTarget (instance ID in next shot). fly_through uses the same portal geometry contract. Prefer match_cut targeting the same recurring character ID in the following shot for continuous performance framing, cuts on movement, whip_pan or gentle cross_dissolve. Use a prop match/zoom or portal only when it has narrative purpose. A repeated heart alone is not a reason to zoom into it every shot. Target is an instance in the departing shot; seconds 0.2–2. For a true portal, build a hollow original box frame with clear opening in its local XY plane facing +Z. Use {"move":"portal","seconds":1.4,"target":"doorway","portal":{"size":[3,4],"offset":[0,0,0.4],"entry":[0,3,10],"scale":1,"yaw":0}}. Size is local width/height 0.5–20; offset is local aperture center; entry is the corresponding world position in the next scene; scale is camera travel multiplier .25–4; yaw is destination orientation in radians. Keep the source camera in front of the open frame, target the opening, and destination geometry beyond the entry in the viewing direction. Do not use solid boxes over the aperture. Portal requires adjacent shots and is not the last transition. Vary transitions and let objects tell the story.
- Use only documented fields. Build creative narratives through camera, moving props, consistent actors, atmosphere and composition. The Studio supplies exact audio/lyric timing.
Lyrics:
${lyrics}`;
}
