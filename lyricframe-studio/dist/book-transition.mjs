// Book match transition: the book is drawn in its own layer, so it cannot jump when the world changes.
const T=window.THREE; // your trimmed bundle, loaded by a script tag
export function createBookTransition(canvas){
const W=canvas.width,H=canvas.height,X=canvas.getContext('2d');
const R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setSize(W,H,false);
const cam=new T.PerspectiveCamera(45,W/H,.1,100);cam.position.set(0,4,14);cam.lookAt(0,2,0);
const G=new T.BoxGeometry(1,1,1),mats={};
const box=(p,c,w,h,d,x,y,z)=>{const m=new T.Mesh(G,mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.9}));m.scale.set(w,h,d);m.position.set(x,y,z);p.add(m);return m};
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
const scene=()=>{const s=new T.Scene();s.add(new T.HemisphereLight('#ffffff','#8a6a7a',2.2));const l=new T.DirectionalLight('#ffe0a8',1.6);l.position.set(4,8,9);s.add(l);return s};
const flower=(p,x,y,z,s)=>{const g=group(p,x,y,z);g.scale.setScalar(s);box(g,'#3e9b3a',.15,1,.15,0,-.5,0);for(let i=0;i<10;i++){const a=i*Math.PI/5;box(g,'#ffcc1f',.28,.28,.12,Math.cos(a)*.42,Math.sin(a)*.42,0)}box(g,'#6b3a12',.55,.55,.2,0,0,.05);return g};
const heart=(p,x,y,z,u)=>{const g=group(p,x,y,z);['.x.x.','xxxxx','.xxx.','..x..'].forEach((r,j)=>[...r].forEach((v,i)=>v==='x'&&box(g,'#ff3d7f',u,u,u,(i-2)*u,(1.5-j)*u,0)));return g};
const night=scene();night.background=new T.Color('#140b3d');
const stars=Array.from({length:240},(_,i)=>box(night,['#ffffff','#7fd6ff','#ff7ab8'][i%3],.09,.09,.09,((i*7.31)%16)-8,((i*3.77)%24)-9,-3-(i%9)));
const field=scene();field.background=new T.Color('#b9a2e8');box(field,'#6cbf3f',40,1,30,0,-3,-6);
for(let i=0;i<110;i++){const x=((i*5.3)%18)-9,z=-3-((i*2.9)%12);flower(field,x,-1.2+(i%3)*.3,z,.8)}
box(field,'#fff4c4',3,3,.2,-2,8,-14);
const girl=group(field,0,0,-1.6);box(girl,"#ffd21f",2.6,3.6,1,0,.9,0);const head=group(girl,0,4.1,0);
box(head,'#b97852',2.8,2.6,2,0,0,0);box(head,'#1d100c',3.1,.7,2.3,0,1.5,0);for(const s of[-1,1]){box(head,'#1d100c',.5,3.8,1.8,s*1.6,-.7,-.1);box(head,'#fff',.65,.7,.05,s*.65,.15,1.02);box(head,'#24130c',.45,.55,.05,s*.65,.1,1.06);box(head,'#fff',.14,.14,.05,s*.65+.1,.25,1.1);box(head,'#ff8fa3',.45,.2,.05,s,-.5,1.02)}
box(head,'#8c2430',.8,.18,.08,0,-.75,1.02);flower(head,1.35,1.2,1.2,.8);
const top=scene(),book=group(top,0,.7,2);box(book,'#e0a820',5.4,3.4,.25,0,0,0);
for(const s of[-1,1])box(book,'#fff3d2',2.5,3.1,.2,s*1.27,0,.2);box(book,'#c79a55',.07,3.1,.05,0,0,.33);box(book,'#ff3d7f',.25,1,.1,.3,-1.9,.2);
const hearts=Array.from({length:8},(_,i)=>heart(book,-2.1+i*.6,.55+Math.sin(i)*.2,.42,.085));
const blooms=Array.from({length:6},(_,i)=>flower(book,-1.9+i*.76,-.65,.55,.45));
const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
const shot=(s,a)=>{R.render(s,cam);X.globalAlpha=a;X.drawImage(R.domElement,0,0);X.globalAlpha=1};
function draw(t){
const k=ease((t-1.6)/.9);
stars.forEach((m,i)=>m.position.y=((i*3.77-t*(1+i%4)*.7)%24+24)%24-9);
girl.position.y=-3*(1-ease((t-1.6)/1.2));head.rotation.z=Math.sin(t*3)*.08;
hearts.forEach((h,i)=>h.scale.setScalar(Math.max(.001,ease((t-.2-i*.15)*5))));
blooms.forEach((f,i)=>f.scale.setScalar(Math.max(.001,.45*ease((t-2.1-i*.12)*4))));
book.rotation.set(-.35,Math.sin(t*1.3)*.07,Math.sin(t)*.03);
shot(night,1);if(k>0)shot(field,k);shot(top,1)};
draw.dispose=()=>{G.dispose();Object.values(mats).forEach(m=>m.dispose());R.dispose();R.forceContextLoss();};
return draw;
}
