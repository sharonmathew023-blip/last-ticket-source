import {PLAN_LIMITS,need,fields,num3,hex,finite,validTime,label,identifier} from './scene-plan-schema.mjs';
export const MATERIALS=Object.freeze(['matte','metal','emissive','glass']);
export const SCENE_PLAN_V2=2;
const MOVE='fill_screen';
export const TEXTURES=Object.freeze(['pixel','clay','weave','wood']);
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
function normalizeLighting(value,at){
 if(value===undefined)return undefined;
 fields(value,['key','rim','ambient','fog'],at);
 const result={};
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
function normalizePortal(v,at){
 fields(v,['size','offset','entry','scale','yaw'],at);
 need(Array.isArray(v.size)&&v.size.length===2&&v.size.every(x=>finite(x)&&x>=.5&&x<=20),at+'size must be two numbers 0.5–20');
 return {size:[...v.size],offset:vector(v.offset,-50,50,at+'offset ',[0,0,0]),entry:vector(v.entry,-100,100,at+'entry '),scale:range(v.scale??1,.25,4,at+'scale '),yaw:range(v.yaw??0,-Math.PI*2,Math.PI*2,at+'yaw ')};
}
export function normalizeV2(raw,cues=[]){
 fields(raw,['version','objects','shots','lyrics'],'Plan: ');
 need(raw.version===SCENE_PLAN_V2,'Unsupported scene plan version');
 if(raw.lyrics!==undefined)need(typeof raw.lyrics==='string'&&raw.lyrics.length<=120000,'Plan: lyrics must be text');
 need(Array.isArray(raw.objects)&&raw.objects.length>0&&raw.objects.length<=PLAN_LIMITS.definitions,'Plan: need 1 to 120 object definitions');
 const definitions=new Map();
 let total=0;
 for(const [i,def] of raw.objects.entries()){
  const at='Object definition '+(i+1)+': ';
  fields(def,['id','name','boxes'],at);identifier(def.id,at);
  need(!definitions.has(def.id),at+'duplicate object id '+def.id);
  if(def.name!==undefined)label(def.name,at);
  need(Array.isArray(def.boxes)&&def.boxes.length>0&&def.boxes.length<=PLAN_LIMITS.boxesPerShot,at+'need 1 to 400 boxes');
  total+=def.boxes.length;need(total<=PLAN_LIMITS.boxesTotal,'Plan: too many unique boxes (6000 limit)');
  const boxes=def.boxes.map((b,j)=>{
   const where=at+'box '+(j+1)+': ';
   fields(b,['size','position','rotation','color','material','texture'],where);
   need(hex(b.color),where+'color must be six-digit hex');
   const material=b.material===undefined?'matte':b.material;
   need(MATERIALS.includes(material),where+'unknown material');
   const texture=b.texture??'pixel';need(TEXTURES.includes(texture),where+'unknown texture');
   return {size:vector(b.size,.01,50,where+'size '),position:vector(b.position,-50,50,where+'position '),rotation:vector(b.rotation,-Math.PI*2,Math.PI*2,where+'rotation ',[0,0,0]),color:b.color.toLowerCase(),material,texture};
  });
  definitions.set(def.id,{id:def.id,name:def.name??def.id,boxes});
 }
 need(Array.isArray(raw.shots)&&raw.shots.length>0&&raw.shots.length<=PLAN_LIMITS.shots,'Plan: need 1 to 60 shots');
 const warnings=[],identities=new Map();let expandedTotal=0;
 const shots=raw.shots.map((s,i)=>{
  const at='Shot '+(i+1)+': ';
  fields(s,['time','end','background','ground','objects','transition','camera','lighting'],at);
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
  need(Array.isArray(s.objects)&&s.objects.length>0&&s.objects.length<=PLAN_LIMITS.instancesPerShot,at+'need 1 to 40 object instances');
  const ids=new Set();let shotBoxes=0;
  const objects=s.objects.map((o,j)=>{
   const where=at+'instance '+(j+1)+': ';
   fields(o,['id','object','position','rotation','scale'],where);identifier(o.id,where);
   need(!ids.has(o.id),where+'duplicate instance id '+o.id);ids.add(o.id);
   const object=o.object===undefined?o.id:o.object;identifier(object,where+'object ');
   const definition=definitions.get(object);need(definition,where+'unknown object definition '+object);
   need(!identities.has(o.id)||identities.get(o.id)===object,where+'instance '+o.id+' must keep the same object definition throughout the story');identities.set(o.id,object);
   shotBoxes+=definition.boxes.length;need(shotBoxes<=PLAN_LIMITS.expandedBoxesPerShot,at+'expanded box budget exceeds 800');
   return {id:o.id,object,position:vector(o.position,-50,50,where+'position ',[0,0,0]),rotation:vector(o.rotation,-Math.PI*2,Math.PI*2,where+'rotation ',[0,0,0]),scale:vector(o.scale,.05,10,where+'scale ',[1,1,1])};
  });
  expandedTotal+=shotBoxes;need(expandedTotal<=PLAN_LIMITS.expandedBoxesTotal,'Plan: expanded box budget exceeds 24000');
  const tr=s.transition===undefined?{move:MOVE,seconds:.6,target:objects[0].id}:s.transition;
  fields(tr,['move','seconds','target','portal'],at+'transition: ');
  need([MOVE,'portal'].includes(tr.move),at+'unknown move (fill_screen or portal)');
  need(finite(tr.seconds)&&tr.seconds>=.2&&tr.seconds<=2,at+'seconds must be 0.2 to 2');
  identifier(tr.target,at+'transition target ');need(ids.has(tr.target),at+'transition target must name an instance in this shot');
  const transition={move:tr.move,seconds:tr.seconds,target:tr.target};
  if(tr.move==='portal'){
   need(i<raw.shots.length-1,at+'portal requires a following shot');
   need(s.end===raw.shots[i+1].time,at+'portal requires adjacent shots without a gap');
   need(tr.portal!==undefined,at+'portal geometry is required');
   transition.portal=normalizePortal(tr.portal,at+'portal: ');
   const target=objects.find(o=>o.id===tr.target);
   need(target.scale[0]>=.2&&target.scale[1]>=.2,at+'portal target x/y scale must be at least 0.2');
  }else need(tr.portal===undefined,at+'portal geometry only belongs to a portal transition');
  const camera=normalizeCamera(s.camera,s,at),lighting=normalizeLighting(s.lighting,at+'lighting: ');
  return {time:s.time,end:s.end,background:s.background.toLowerCase(),ground:ground?.toLowerCase()??null,objects,transition,...(camera?{camera}:{}),...(lighting?{lighting}:{})};
 });
 need((cues.at(-1)?.end??0)<=shots.at(-1).end+.000001,'Last lyric exceeds scene plan duration');
 return {version:SCENE_PLAN_V2,objects:[...definitions.values()],shots,warnings};
}
export function buildV2Prompt(lyrics){
 return `You are the cinematic director of a voxel-style lyric video. Read the timed lyrics for meaning and plan a coherent story with stable recurring characters or symbols, unique invented objects, meaningful environments, and object-led transitions. Use original box geometry only, no existing game characters/assets, copyrighted music, code, or remote files. The website is a renderer, not an AI. Return ONLY valid JSON (no commentary), following this exact version 2 contract:
{"version":2,"objects":[{"id":"lantern","name":"Paper lantern","boxes":[{"size":[2,2,2],"position":[0,0,0],"color":"#ffdf91","material":"emissive"},{"size":[2.2,0.25,2.2],"position":[0,-1.1,0],"color":"#825536","material":"matte"}]}],"shots":[{"time":0,"end":3,"background":"#1b2454","ground":"#6a5a80","objects":[{"id":"hero_lamp","object":"lantern","position":[0,3.4,0],"rotation":[0,0,0],"scale":[1,1,1]}],"transition":{"move":"fill_screen","seconds":0.6,"target":"hero_lamp"}}]}
Rules:
- One whole story, first shot starts at 0. Cover the last lyric's end. Nonoverlapping, chronological numeric time/end, max 900 seconds and 60 shots. Captions remain independently timed in the Studio.
- Each root object definition is a reusable shape. Invent props and environments with original box combinations. A shot places instances by id and object definition, position, optional rotation XYZ radians and scale XYZ. Reuse the SAME instance id AND definition across shots when it recurs; move it with position/rotation. Y is up, floor y=0, camera initially positive Z looking toward [0,3.4,0]. Design for vertical framing; keep focal objects around x -3 to 3 and z -3 to 3, avoid covering the lyric band.
- Box position is relative to its definition origin; size dimensions are positive (0.01–50), positions are -50 to 50. Optional rotation XYZ radians. Material: matte, emissive, metal, glass. Optional texture: pixel, clay, weave, wood. Color: six-digit hex. Use enough detail without excess geometry: <=120 definitions, <=400 boxes per definition, <=6000 unique boxes, <=40 instances and <=800 expanded boxes per shot, <=24000 expanded boxes total. Ground hex or null.
- Optional shot camera is an array of 1–24 keys {"time":0,"position":[0,3.4,12],"target":[0,3.4,0],"fov":45}. Absolute seconds, first key at shot time, increasing within shot. Position and target range -100 to 100, FOV 20–85. Smooth interpolation. Keep the camera outside solids. Frame expressive details and varied shot sizes.
- Optional shot lighting: {"key":{"color":"#ffd6a0","intensity":2,"position":[4,8,9]},"rim":{"color":"#91c8ff","intensity":1.5,"position":[-4,7,-6]},"ambient":{"color":"#bdcfff","intensity":1},"fog":{"color":"#425779","near":8,"far":30}}. Intensity 0–5; fog near < far <=160. Match warmth and atmosphere to lyric mood.
- A transition leads OUT of its shot. Supported moves: fill_screen and portal. Target is an instance in the departing shot; seconds 0.2–2. For a true portal, build a hollow original box frame with clear opening in its local XY plane facing +Z. Use {"move":"portal","seconds":1.4,"target":"doorway","portal":{"size":[3,4],"offset":[0,0,0.4],"entry":[0,3,10],"scale":1,"yaw":0}}. Size is local width/height 0.5–20; offset is local aperture center; entry is the corresponding world position in the next scene; scale is camera travel multiplier .25–4; yaw is destination orientation in radians. Keep the source camera in front of the open frame, target the opening, and destination geometry beyond the entry in the viewing direction. Do not use solid boxes over the aperture. Portal requires adjacent shots and is not the last transition. Vary transitions and let objects tell the story.
- The prototype does not have arbitrary character joint animation, audio sync, other transition types yet; do not invent schema fields.
Lyrics:
${lyrics}`;
}
