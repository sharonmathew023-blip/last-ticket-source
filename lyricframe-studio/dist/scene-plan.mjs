// Scene plan: AI-written JSON (boxes only, never code) drawn with your three.js bundle.
const MOVES=['fill_screen'];
const num3=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=50);
const hex=c=>/^#[0-9a-f]{6}$/i.test(c);
export function parsePlan(text){
 const plan=JSON.parse(text.replace(/^\s*```(json)?|```\s*$/g,''));
 const need=(ok,msg)=>{if(!ok)throw Error(msg)};
 need(Array.isArray(plan.shots)&&plan.shots.length>0&&plan.shots.length<=60,'Need 1 to 60 shots');
 let last=-1;
 plan.shots.forEach((s,i)=>{const at='Shot '+(i+1)+': ';
  need(s&&Number.isFinite(s.time)&&s.time>last,at+'time must go up');last=s.time;
  need(hex(s.background),at+'background must look like #112233');
  const b=s.object?.boxes;need(Array.isArray(b)&&b.length>0&&b.length<=400,at+'need 1 to 400 boxes');
  b.forEach(x=>need(x&&hex(x.color)&&num3(x.size)&&num3(x.pos),at+'bad box'));
  s.transition??={move:'fill_screen',seconds:.6};
  need(MOVES.includes(s.transition.move),at+'unknown move');
  need(s.transition.seconds>=.2&&s.transition.seconds<=2,at+'seconds must be 0.2 to 2')});
 return plan}
export const buildPrompt=lyrics=>`You are planning a 9:16 voxel lyric video. Read my timed lyrics and work out what each line means.
For each line, invent one hero object that fits the meaning and can swallow the screen to lead into the next line.
Reply with JSON only:
{"shots":[{"time":0,"background":"#140b3d","object":{"name":"bulb","boxes":[{"color":"#fff6b0","size":[2,2,2],"pos":[0,3,0]}]},"transition":{"move":"fill_screen","seconds":0.6}}]}
Rules: time = line start in seconds, always rising. transition = how that shot leaves. Only move: fill_screen.
Colors are 6-digit hex. Each object: 20 to 150 boxes, x -3 to 3, y 0 to 7, z -2 to 2. No text, logos or known characters.

Lyrics:
${lyrics}`;
export function createPlayer(canvas,plan){
 const T=window.THREE,W=canvas.width,H=canvas.height,X=canvas.getContext('2d');
 const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H,false);
 const cam=new T.PerspectiveCamera(45,W/H,.1,100);cam.position.set(0,4,16);cam.lookAt(0,3.2,0);
 const G=new T.BoxGeometry(1,1,1),mats={};
 const mesh=(p,color,size,pos)=>{const m=new T.Mesh(G,mats[color]??=new T.MeshStandardMaterial({color,roughness:.85}));m.scale.set(...size);m.position.set(...pos);p.add(m)};
 const shots=plan.shots.map(s=>{const scene=new T.Scene();scene.background=new T.Color(s.background);
  scene.add(new T.HemisphereLight('#ffffff','#8a6a7a',2));const l=new T.DirectionalLight('#ffe0a8',1.6);l.position.set(4,8,9);scene.add(l);
  mesh(scene,'#6a5a80',[40,.5,30],[0,-.25,-5]);
  const obj=new T.Group();s.object.boxes.forEach(b=>mesh(obj,b.color,b.size,b.pos));scene.add(obj);
  return{...s,scene,obj}});
 return t=>{
  let i=0;while(i<shots.length-1&&t>=shots[i+1].time)i++;
  const s=shots[i],next=shots[i+1],prev=shots[i-1];
  // k goes 0 to 1 to 0 around each swap; the screen is fully covered at 1
  let k=0,door=s;
  if(next){const h=next.time-s.time,d=Math.min(s.transition.seconds,h)/2;k=Math.max(0,1-(next.time-t)/d)}
  if(prev){const d=Math.min(prev.transition.seconds,s.time-prev.time)/2,after=1-(t-s.time)/d;if(after>k){k=after;door=prev}}
  s.obj.position.set(0,Math.sin(t*5)*.12,0);s.obj.rotation.y=Math.sin(t*1.5)*.2;s.obj.scale.setScalar(1);
  if(door===s&&k>0){const e=k*k;s.obj.scale.setScalar(1+e*5);s.obj.position.set(0,-e*15,e*2)}
  R.render(s.scene,cam);X.drawImage(R.domElement,0,0);
  X.globalAlpha=Math.max(0,Math.min(1,(k-.6)/.35));X.fillStyle=door.object.boxes[0].color;X.fillRect(0,0,W,H);X.globalAlpha=1}}
