// Scene plan: AI-written JSON (boxes only, never code) drawn with your three.js bundle.
import {drawPixelLyrics} from './pixel-font.mjs';
const MOVES=['fill_screen'];
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const num3=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=50);
const hex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
export const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
export function parseLyrics(text){
 let last=0;
 return text.split('\n').map(l=>l.trim()).filter(Boolean).map((l,i)=>{
  const m=l.match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s+(.+)$/);
  need(m,'Lyric line '+(i+1)+': use start-end words');
  const c={start:+m[1],end:+m[2],text:m[3]};
  need(c.end>c.start,'Lyric line '+(i+1)+': end must be after start');
  need(c.start>=last,'Lyric line '+(i+1)+': overlaps the line before');last=c.end;return c})}
export function parsePlan(text){
 let plan;try{plan=JSON.parse(text.trim().replace(/^```(?:json)?|```$/g,''))}catch{throw Error('That is not valid JSON')}
 need(Array.isArray(plan?.shots)&&plan.shots.length>0&&plan.shots.length<=60,'Need 1 to 60 shots');
 plan.warnings=[];
 plan.shots.forEach((s,i)=>{const at='Shot '+(i+1)+': ',prev=plan.shots[i-1];
  need(s&&Number.isFinite(s.time)&&s.time>=0,at+'time is missing');
  need(!prev||s.time>prev.time,at+'time must go up');
  if(s.end!==undefined)need(Number.isFinite(s.end)&&s.end>s.time,at+'end must be after time');
  if(prev?.end!==undefined){need(prev.end<=s.time,at+'overlaps the shot before');if(prev.end<s.time)plan.warnings.push('Gap from '+prev.end+'s to '+s.time+'s')}
  need(hex(s.background),at+'background must look like #112233');
  const b=s.object?.boxes;need(Array.isArray(b)&&b.length>0&&b.length<=400,at+'need 1 to 400 boxes');
  b.forEach(x=>need(x&&hex(x.color)&&num3(x.size)&&num3(x.pos),at+'bad box'));
  s.transition??={move:'fill_screen',seconds:.6};
  need(MOVES.includes(s.transition.move),at+'unknown move');
  need(s.transition.seconds>=.2&&s.transition.seconds<=2,at+'seconds must be 0.2 to 2')});
 return plan}
export const duration=p=>{const s=p.shots.at(-1);return s.end??s.time+3};
// k goes 0 to 1 to 0 around each swap; the screen is fully covered at 1
export function frameState(plan,t){
 const a=plan.shots;let i=0;while(i<a.length-1&&t>=a[i+1].time)i++;
 const s=a[i],next=a[i+1],prev=a[i-1],end=next?next.time:duration(plan);
 let k=0,door=i,leaving=false;
 if(next){const d=Math.min(s.transition.seconds,end-s.time)/2;k=Math.max(0,1-(end-t)/d);leaving=k>0}
 if(prev){const d=Math.min(prev.transition.seconds,s.time-prev.time)/2,after=1-(t-s.time)/d;if(after>k){k=after;door=i-1;leaving=false}}
 k=Math.min(1,k);
 return{i,k,door,leaving,gap:s.end!==undefined&&t>=s.end&&k===0,u:Math.max(0,Math.min(1,(t-s.time)/(end-s.time)))}}
// slow dolly in, gentle sway, extra push while leaving
export function cameraAt(plan,t){
 const f=frameState(plan,t);
 return{x:Math.sin(t*.6)*.7,y:4+Math.sin(t*.4)*.25,z:17-2*smooth(f.u)-(f.leaving?2*smooth(f.k):0)}}
export const buildPrompt=lyrics=>`You are planning a 9:16 voxel lyric video. Read my timed lyrics and work out what each line means.
For each line, invent one hero object that fits the meaning and can swallow the screen to lead into the next line.
Reply with JSON only:
{"shots":[{"time":0,"end":3,"background":"#140b3d","object":{"name":"bulb","boxes":[{"color":"#fff6b0","size":[2,2,2],"pos":[0,3,0]}]},"transition":{"move":"fill_screen","seconds":0.6}}]}
Rules: time and end = line start and end in seconds. Times rise and shots never overlap. transition = how that shot leaves. Only move: fill_screen.
Colors are 6-digit hex. Each object: 20 to 150 boxes, x -3 to 3, y 0 to 7, z -2 to 2. No text, logos or known characters.

Lyrics:
${lyrics}`;
export function createPlayer(canvas,plan,cues=[]){
 const T=window.THREE,W=canvas.width,H=canvas.height,X=canvas.getContext('2d');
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
 return t=>{
  const f=frameState(plan,t),s=shots[f.i],c=cameraAt(plan,t),o=s.obj,[mx,my,mz]=s.mid;
  cam.position.set(c.x,c.y,c.z);cam.lookAt(0,3.4,0);
  o.visible=!f.gap;o.position.set(mx,my+Math.sin(t*3)*.12,mz);o.rotation.y=Math.sin(t*1.2)*.25;o.scale.setScalar(1);
  const e=smooth(f.k);
  if(f.leaving){o.scale.setScalar(1+e*e*6);o.position.set(mx*(1-e)+c.x*e*.6,my*(1-e)+3.6*e,mz*(1-e)+4*e);o.rotation.y*=1-e}
  else if(f.k>0)o.scale.setScalar(1-.3*e);
  R.render(s.scene,cam);X.drawImage(R.domElement,0,0);
  X.globalAlpha=smooth((f.k-.5)/.45);X.fillStyle=shots[f.door].cover;X.fillRect(0,0,W,H);X.globalAlpha=1;
  const cue=cues.find(q=>t>=q.start&&t<q.end);if(cue)drawPixelLyrics(X,cue.text,t-cue.start,'love',W,H)}}
