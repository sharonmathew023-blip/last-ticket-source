// Scene plan: AI-written JSON (boxes only, never code) drawn with your three.js bundle.
import {drawPixelLyrics} from './pixel-font.mjs';
import {parseLyrics as parseStudioLyrics} from './director.mjs';
export const SCENE_PLAN_VERSION=1;
export const PLAN_LIMITS=Object.freeze({chars:1500000,seconds:900,shots:60,boxesPerShot:400,boxesTotal:6000});
const MOVES=['fill_screen'];
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const fields=(v,allowed,at)=>{
 need(plain(v),at+'must be an object');
 for(const key of Object.keys(v))need(allowed.includes(key),at+'unknown field '+JSON.stringify(key));
};
const num3=(v,min,max)=>Array.isArray(v)&&v.length===3&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max);
const hex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const validTime=n=>finite(n)&&n>=0&&n<=PLAN_LIMITS.seconds;
const label=(v,at)=>need(typeof v==='string'&&v.trim().length>0&&v.length<=80,at+'name must be 1 to 80 characters');
export const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
export function parseLyrics(text,audioDuration=0){
 need(typeof text==='string'&&text.trim(),'Paste your timed lyrics first');
 need(text.length<=120000,'Lyrics are too large');
 // Reuse Studio timestamp syntax, overlap checks, and audio-duration policy.
 return parseStudioLyrics(text,audioDuration).cues;
}
export function parsePlan(text,{cues=[]}={}){
 need(typeof text==='string','Paste scene plan JSON');
 need(text.length<=PLAN_LIMITS.chars,'Scene plan size exceeds '+PLAN_LIMITS.chars+' characters');
 const cleaned=text.trim().replace(/^```(?:json)?[ \t]*\r?\n/i,'').replace(/\r?\n[ \t]*```$/,'');
 let raw;try{raw=JSON.parse(cleaned)}catch{throw Error('That is not valid JSON')}
 fields(raw,['version','shots','lyrics'],'Plan: ');
 need(raw.version===undefined||raw.version===SCENE_PLAN_VERSION,'Unsupported scene plan version; expected 1');
 if(raw.lyrics!==undefined)need(typeof raw.lyrics==='string'&&raw.lyrics.length<=120000,'Plan: lyrics must be text');
 need(Array.isArray(raw.shots)&&raw.shots.length>0&&raw.shots.length<=PLAN_LIMITS.shots,'Need 1 to 60 shots');
 const warnings=[];let totalBoxes=0;
 const shots=raw.shots.map((s,i)=>{
  const at='Shot '+(i+1)+': ';
  fields(s,['time','end','background','object','transition'],at);
  need(validTime(s.time),at+'time is missing or outside 0 to 900 seconds');
  need(i!==0||s.time===0,at+'the first shot must start at 0');
  if(i)need(s.time>raw.shots[i-1].time,at+'time must go up');
  const end=s.end===undefined?(raw.shots[i+1]?.time??s.time+3):s.end;
  need(validTime(end)&&end>s.time,at+'end must be after time and within 900 seconds');
  need(hex(s.background),at+'background must look like #112233');
  need(plain(s.object),at+'object with boxes required');
  fields(s.object,['name','boxes'],at+'object: ');
  if(s.object.name!==undefined)label(s.object.name,at+'object: ');
  const b=s.object.boxes;
  need(Array.isArray(b)&&b.length>0&&b.length<=PLAN_LIMITS.boxesPerShot,at+'need 1 to 400 boxes');
  totalBoxes+=b.length;need(totalBoxes<=PLAN_LIMITS.boxesTotal,'Plan: too many boxes (6000 total limit)');
  const boxes=b.map((x,j)=>{
   const boxAt=at+'box '+(j+1)+': ';
   fields(x,['color','size','pos'],boxAt);
   need(hex(x.color),boxAt+'bad box color');
   need(num3(x.size,.01,50),boxAt+'bad box size; each dimension must be 0.01 to 50');
   need(num3(x.pos,-50,50),boxAt+'bad box pos; use three numbers from -50 to 50');
   return {color:x.color.toLowerCase(),size:[...x.size],pos:[...x.pos]};
  });
  const transition=s.transition===undefined?{move:'fill_screen',seconds:.6}:s.transition;
  fields(transition,['move','seconds'],at+'transition: ');
  need(MOVES.includes(transition.move),at+'unknown move');
  need(finite(transition.seconds)&&transition.seconds>=.2&&transition.seconds<=2,at+'seconds must be 0.2 to 2');
  return {time:s.time,end,background:s.background.toLowerCase(),object:{name:s.object.name??'Object '+(i+1),boxes},transition:{move:transition.move,seconds:transition.seconds}};
 });
 for(let i=1;i<shots.length;i++){
  const prev=shots[i-1],s=shots[i],at='Shot '+(i+1)+': ';
  need(prev.end<=s.time,at+'overlaps the shot before');
  if(prev.end<s.time)warnings.push('Gap from '+prev.end+'s to '+s.time+'s');
 }
 const lyricEnd=cues.at(-1)?.end??0;
 need(lyricEnd<=shots.at(-1).end+.000001,'Last lyric exceeds scene plan duration');
 return {version:SCENE_PLAN_VERSION,shots,warnings};
}
export const duration=p=>p.shots.at(-1).end;
export const captionAt=(cues,t)=>cues.find(q=>t>=q.start&&t<q.end)??null;
// k goes 0 to 1 to 0 around each swap; the screen is fully covered at 1
export function frameState(plan,t){
 need(finite(t),'Frame time must be finite');t=Math.max(0,Math.min(duration(plan),t));
 const a=plan.shots;let i=0;while(i<a.length-1&&t>=a[i+1].time)i++;
 const s=a[i],next=a[i+1],prev=a[i-1],end=next?next.time:duration(plan);
 let k=0,door=i,leaving=false;
 if(next){const d=Math.min(s.transition.seconds,end-s.time)/2;k=Math.max(0,1-(end-t)/d);leaving=k>0}
 if(prev){const d=Math.min(prev.transition.seconds,s.time-prev.time)/2,after=1-(t-s.time)/d;if(after>k){k=after;door=i-1;leaving=false}}
 k=Math.min(1,k);
 return{i,k,door,leaving,gap:!!next&&t>=s.end&&k===0,u:Math.max(0,Math.min(1,(t-s.time)/(end-s.time)))}}
// slow dolly in, gentle sway, extra push while leaving
export function cameraAt(plan,t){
 const f=frameState(plan,t);t=Math.max(0,Math.min(duration(plan),t));
 return{x:Math.sin(t*.6)*.7,y:4+Math.sin(t*.4)*.25,z:17-2*smooth(f.u)-(f.leaving?2*smooth(f.k):0)}}
export const buildPrompt=lyrics=>`You are planning a 9:16 voxel lyric video. Read my timed lyrics and work out what each line means.
For each line, invent one hero object that fits the meaning and can swallow the screen to lead into the next line.
Reply with JSON only:
{"version":1,"shots":[{"time":0,"end":3,"background":"#140b3d","object":{"name":"bulb","boxes":[{"color":"#fff6b0","size":[2,2,2],"pos":[0,3,0]}]},"transition":{"move":"fill_screen","seconds":0.6}}]}
Rules: version must equal 1. The first shot starts at 0, and the last end covers the last lyric. Use numeric time and end in seconds (maximum 900). Times rise and shots never overlap. transition = how that shot leaves. Only move: fill_screen.
Colors are 6-digit hex. Each dimension is a positive number (0.01 to 50). Each object: 1 to 150 boxes; x -3 to 3, y 0 to 7, z -2 to 2. At most 60 shots and 6000 boxes total. Use only the illustrated JSON fields. No code, text, logos or known characters.

Lyrics:
${lyrics}`;
export function createPlayer(canvas,plan,cues=[]){
 const T=window.THREE,W=canvas.width,H=canvas.height,X=canvas.getContext('2d');
 need(X,'Canvas 2D is unavailable');need(T,'3D engine is unavailable');
 const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H,false);
 const cam=new T.PerspectiveCamera(45,W/H,.1,100);
 // same nearest-neighbor block texels as the Studio renderer
 const tile=document.createElement('canvas');tile.width=tile.height=16;const tc=tile.getContext('2d');
 let seed=1987;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 tc.fillStyle='#f7f7f7';tc.fillRect(0,0,16,16);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){const v=rand();if(v>.47){const q=v>.87?255:Math.round(225+v*21);tc.fillStyle='rgb('+q+','+q+','+q+')';tc.fillRect(x,y,1,1)}}
 const map=new T.CanvasTexture(tile);map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false;
 const G=new T.BoxGeometry(1,1,1),mats={};
 const mesh=(p,color,size,pos)=>{const m=new T.Mesh(G,mats[color]??=new T.MeshStandardMaterial({color,map,roughness:.85}));m.scale.set(...size);m.position.set(...pos);p.add(m)};
 const shots=plan.shots.map(s=>{const scene=new T.Scene();scene.background=new T.Color(s.background);
  scene.add(new T.HemisphereLight('#ffffff','#8a6a7a',2));const l=new T.DirectionalLight('#ffe0a8',1.6);l.position.set(4,8,9);scene.add(l);
  for(let x=-10;x<=10;x+=2)for(let z=-16;z<=8;z+=2)mesh(scene,(x+z)%4?'#6a5a80':'#76668c',[2,.5,2],[x,-.25,z]);
  const boxes=s.object.boxes,mid=[0,1,2].map(n=>(Math.min(...boxes.map(b=>b.pos[n]-b.size[n]/2))+Math.max(...boxes.map(b=>b.pos[n]+b.size[n]/2)))/2);
  const obj=new T.Group(),inner=new T.Group();boxes.forEach(b=>mesh(inner,b.color,b.size,b.pos));inner.position.set(-mid[0],-mid[1],-mid[2]);obj.add(inner);scene.add(obj);
  const vol=b=>b.size[0]*b.size[1]*b.size[2],cover=boxes.reduce((a,b)=>vol(b)>vol(a)?b:a).color;
  return{scene,obj,mid,cover}});
 let disposed=false;
 const draw=t=>{
  need(!disposed,'Player has been disposed');need(finite(t),'Frame time must be finite');t=Math.max(0,Math.min(duration(plan),t));
  const f=frameState(plan,t),s=shots[f.i],c=cameraAt(plan,t),o=s.obj,[mx,my,mz]=s.mid;
  cam.position.set(c.x,c.y,c.z);cam.lookAt(0,3.4,0);
  o.visible=!f.gap;o.position.set(mx,my+Math.sin(t*3)*.12,mz);o.rotation.y=Math.sin(t*1.2)*.25;o.scale.setScalar(1);
  const e=smooth(f.k);
  if(f.leaving){o.scale.setScalar(1+e*e*6);o.position.set(mx*(1-e)+c.x*e*.6,my*(1-e)+3.6*e,mz*(1-e)+4*e);o.rotation.y*=1-e}
  else if(f.k>0)o.scale.setScalar(1-.3*e);
  R.render(s.scene,cam);X.drawImage(R.domElement,0,0);
  X.globalAlpha=smooth((f.k-.5)/.45);X.fillStyle=shots[f.door].cover;X.fillRect(0,0,W,H);X.globalAlpha=1;
  const cue=captionAt(cues,t);if(cue)drawPixelLyrics(X,cue.text,t,cue,W,H)};
 draw.dispose=()=>{
  if(disposed)return;disposed=true;
  G.dispose();map.dispose();for(const mat of Object.values(mats))mat.dispose();
  R.dispose();R.forceContextLoss();
 };
 return draw;
}
