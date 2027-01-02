import {SCENES,clamp,mix,smooth} from './director.mjs?v=flex1';
import {drawPixelLyrics} from './pixel-font.mjs';
import {stagingAt} from './staging.mjs';
import {moodAt} from './mood.mjs';
import {MOTIF_WIDTH} from './transitions.mjs';
import {referenceModels} from './reference-models.mjs?v=story1';
const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos;

// Reference-style hyper-vibrant voxel sky & atmosphere palettes (sunny turquoise day + magenta-gold magical dusk)
const moods={
 day:['#29a2f5','#7ad8ff','#d6f6ff','#4dc42b','#fff8cc'],
 night:['#3c1670','#9c3da8','#f27cb2','#2e1b72','#ffe680'],
 gold:['#2fa9f7','#8be0ff','#ffe9a8','#59c932','#fff3a6'],
 blue:['#264d8c','#5a89c7','#9cc3e8','#346e78','#d4e8ff'],
 rain:['#264473','#567aa8','#88acc9','#2f6368','#d4e8ff'],
 sunset:['#5d218a','#c84b9e','#ff9f66','#3a247a','#ffe37d'],
 dream:['#522087','#b84ca8','#ff99c2','#3b2582','#fff0a6']
};
let seed=1;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const hsh=n=>{const x=sin(n*12.9898)*43758.5453;return x-Math.floor(x)};
const isTwilight=setting=>setting==='night'||setting==='dream'||setting==='sunset';

function sky(ctx,w,h,setting,t,style){
 const palette=moods[setting]||moods.day,twilight=isTwilight(setting);
 const g=ctx.createLinearGradient(0,0,0,h);
 g.addColorStop(0,palette[0]);g.addColorStop(.46,palette[1]);g.addColorStop(1,palette[2]);
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h);

 // Giant luminous full moon centered behind the temple in twilight/night/sunset; crisp warm sun in daytime
 if(twilight){
  const mx=w*.48,my=h*.175,mr=w*.145;
  const halo=ctx.createRadialGradient(mx,my,mr*.3,mx,my,mr*2.6);
  halo.addColorStop(0,'#fff8c4bb');halo.addColorStop(.42,'#ffcb5c66');halo.addColorStop(1,'#ff8ab800');
  ctx.fillStyle=halo;ctx.fillRect(mx-mr*2.6,my-mr*2.6,mr*5.2,mr*5.2);
  // Stepped pixel-voxel full moon disk
  const u=Math.max(2,Math.round(w*.011));
  const rad=Math.round(mr/u);
  for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){
   const d=Math.hypot(dx,dy);if(d>rad+.2)continue;
   ctx.fillStyle=d<rad*.74?'#fff9c8':d<rad*.92?'#ffe680':'#ffc952';
   ctx.fillRect(Math.round(mx+dx*u),Math.round(my+dy*u),u+1,u+1);
  }
  // Twinkling voxel stars across the upper violet sky
  for(let i=0;i<54;i++){
   const sx=((i*137.23)%97)/97*w,sy=((i*67.97)%100)/100*h*.42;
   ctx.globalAlpha=.35+.55*(.5+.5*sin(t*2.6+i*2.1));
   ctx.fillStyle=i%4===0?'#ffe58a':'#fff9f0';
   const s=Math.max(1.5,w*.004*(i%5===0?1.8:1));
   ctx.fillRect(Math.round(sx),Math.round(sy),Math.ceil(s),Math.ceil(s));
  }
  ctx.globalAlpha=1;
 }else if(setting!=='rain'&&setting!=='blue'){
  const sx=w*.78,sy=h*.14,sr=w*.11;
  const halo=ctx.createRadialGradient(sx,sy,sr*.2,sx,sy,sr*2.4);
  halo.addColorStop(0,'#fffbe0aa');halo.addColorStop(.5,'#ffe89a44');halo.addColorStop(1,'#ffffff00');
  ctx.fillStyle=halo;ctx.fillRect(sx-sr*2.4,sy-sr*2.4,sr*4.8,sr*4.8);
 }

 // Chunky 3D-shaded voxel clouds (pure white/sky-blue in day; pink-coral/magenta in twilight)
 if(setting!=='rain'){
  ctx.save();
  const u=Math.max(2,w*.015);
  const shape=['...####...','.########.','##########','##########','.########.'];
  for(let i=0;i<5;i++){
   const cx=((i*.27+t*.008)%1.42-.20)*w,cy=h*(.04+i%3*.085);
   ctx.globalAlpha=twilight?.82:.94;
   for(let j=0;j<shape.length;j++)for(let k=0;k<shape[j].length;k++){
    if(shape[j][k]!=='#')continue;
    ctx.fillStyle=twilight?(j<2?'#ffb5d0':j<4?'#e87ab0':'#b35494'):(j<3?'#ffffff':'#c7ebff');
    ctx.fillRect(Math.round(cx+k*u*1.55),Math.round(cy+j*u),Math.ceil(u*1.55)+1,Math.ceil(u)+1);
   }
  }
  ctx.restore();
 }
}

const scenePalette=setting=>moods[setting]||moods.day;
const emotionGrade={
 love:['#ffb3d9','#6b2266'],joy:['#fff099','#d47e1c'],sorrow:['#7aa8e8','#1b2f59'],rain:['#7bc2f0','#193857'],
 farewell:['#ff9f7a','#5c266e'],waiting:['#ffb985','#4d296b'],memory:['#f5b5ff','#5e2780'],dark:['#7c5ce0','#1b1045'],
 conflict:['#ff8f85','#4f1d38'],hope:['#ffe08a','#b5557a'],gift:['#ffc48a','#8a2e5a'],letter:['#ffe4a0','#4b467a'],
 family:['#ffdba8','#5c3f3d'],light:['#ffeb99','#a65836'],journey:['#8fe3ff','#255273'],fuel:['#ffd480','#5c3b38'],
 shy:['#ffc2d4','#6b3878'],reflect:['#c2e4ff','#364c73'],instrumental:['#a8e0ff','#2a4766']
};

function drawGrade(ctx,w,h,key,setting,mood){
 // Keep grading light so the crisp reference voxel colors stay vibrant and punchy
 const g=emotionGrade[key]||emotionGrade.reflect,alpha=(isTwilight(setting)?.20:.11)*(mood?.light||1);
 const grad=ctx.createLinearGradient(0,0,0,h);
 grad.addColorStop(0,g[0]);grad.addColorStop(.55,'#ffffff00');grad.addColorStop(1,g[1]);
 ctx.save();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=alpha;ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);ctx.restore();
}

function drawAtmosphere(ctx,w,h,t,setting,style,action,energy,shot){
 const twilight=isTwilight(setting),wide=shot==='wide'||shot==='medium';
 // Warm sunlight shafts in daytime; soft moonbeams in twilight
 if(['day','gold'].includes(setting)){
  for(let i=0;i<2;i++){
   ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.045+.015*sin(t*.3+i);
   ctx.fillStyle='#fff9d6';
   ctx.beginPath();ctx.moveTo(w*(.72+i*.08),0);ctx.lineTo(w*(.94+i*.08),0);ctx.lineTo(w*(.36-i*.10),h*.80);ctx.lineTo(w*(.16-i*.10),h*.80);ctx.closePath();ctx.fill();
   ctx.restore();
  }
 }
 // Magical fireflies, sparkles, and glowing golden floating water/sky glints in twilight
 if(twilight){
  for(let i=0;i<34;i++){
   const x=((hsh(i+21)*w+sin(t*.5+i)*w*.03)%w+w)%w;
   const y=h*(.12+hsh(i+31)*.78)-((t*14*(.5+hsh(i+5)))%(h*.35));
   const yy=((y%h)+h)%h;
   const r=Math.max(1.6,w*.005*(.7+.6*hsh(i+11)));
   const a=.35+.55*(.5+.5*sin(t*2.4+i*1.9));
   ctx.save();ctx.globalAlpha=a;ctx.fillStyle=i%3===0?'#ffb8e6':'#ffe878';
   ctx.fillRect(Math.round(x-r*.5),Math.round(yy-r*.5),Math.ceil(r),Math.ceil(r));
   ctx.restore();
  }
  // Sparkling golden reflections on the lower lotus pond water
  ctx.save();ctx.globalCompositeOperation='screen';
  for(let i=0;i<22;i++){
   const rx=w*(.06+hsh(i+81)*.88),ry=h*(.68+hsh(i+93)*.29);
   const rw=w*(.012+.024*hsh(i+17)),rh=Math.max(1.5,w*.004);
   ctx.globalAlpha=.18+.28*(.5+.5*sin(t*3.1+i*2.3));
   ctx.fillStyle=i%3===0?'#ff9ce0':'#ffe47a';
   ctx.fillRect(rx-rw*.5,ry,rw,rh);
  }
  ctx.restore();
 }else{
  // Drifting pink cherry-blossom petals & bright sunlit dust motes
  for(let i=0;i<22;i++){
   const sp=10+hsh(i+9)*16,x=((hsh(i)*w+t*sp)%w+w)%w,y=h*(.12+hsh(i+3)*.68)+sin(t*.6+i*1.5)*h*.016;
   const s=Math.max(2,w*(.004+hsh(i+7)*.004));
   ctx.save();ctx.globalAlpha=.42+.32*sin(t*1.6+i*2.1);ctx.translate(x,y);ctx.rotate(t*.9+i);
   ctx.fillStyle=i%3===0?'#fff7cc':i%2?'#ff9cc8':'#ffcce4';
   ctx.fillRect(-s*.5,-s*.3,s,s*.6);
   ctx.restore();
  }
 }
 if(setting==='rain'){
  ctx.save();ctx.strokeStyle='#d8f4ffaa';ctx.lineWidth=Math.max(1,w*.0024);
  for(let i=0;i<18;i++){
   const p=(t*(1.3+hsh(i+7))+hsh(i+3))%1,x=w*(.08+hsh(i+51)*.84),y=h*(.69+hsh(i+57)*.06);
   if(p>.35)continue;ctx.globalAlpha=(1-p/.35)*.55;
   ctx.beginPath();ctx.ellipse(x,y,w*(.008+p*.014),h*.004+p*.006,0,0,TAU);ctx.stroke();
  }
  ctx.restore();
 }
 if(energy>.76&&wide){ctx.save();ctx.globalAlpha=.04+.03*energy;ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);ctx.restore();}
}

function create3D(){
 const T=window.THREE;if(!T)throw Error('3D library unavailable');
 let renderer=null;
 const gpuCanvas=document.createElement('canvas'),softwareCanvas=document.createElement('canvas'),softwareCtx=softwareCanvas.getContext('2d');
 try{
  const gl=gpuCanvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  if(gl){
   renderer=new T.WebGLRenderer({canvas:gpuCanvas,context:gl,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
   renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.setSize(450,800,false);
  }
 }catch(e){console.warn('Using CPU 3D renderer',e.message)}
 const gpu=!!renderer;
 const world=new T.Scene(),camera=new T.PerspectiveCamera(42,9/16,.1,150),root=new T.Group(),items=[];
 // Bright, crisp Minecraft/voxel lighting: strong warm sun + sky hemisphere + clean rim fill
 const hemi=new T.HemisphereLight(0xdff4ff,0x4da83b,2.4),sun=new T.DirectionalLight(0xfff5d6,2.8),fill=new T.DirectionalLight(0xffd2f0,.75);
 sun.position.set(-5,11,7);fill.position.set(6,5,-6);world.add(hemi,sun,fill);
 world.fog=new T.Fog(0x9ee6ff,34,110);
 const C=new Map();function col(c){if(!C.has(c))C.set(c,new T.Color(c));return C.get(c)}
 function group(parent=root,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 function box(parent,x,y,z,w,h,d,color,angle=0){
  if(color[0]!=='#')color='#'+color;
  const m=new T.Matrix4().makeRotationZ(angle);m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z);
  const item={parent,m,color:col(color),rgb:[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16)],seed:items.length+1};
  items.push(item);return item;
 }
 function voxelHeart(parent,s=.15,color='#ff3878'){
  const p=['0110110','1111111','1111111','0111110','0011100','0001000'];
  p.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')box(parent,(x-3)*s,(2.5-y)*s,0,s*.99,s*.99,s*.88,color);}));
 }
 // Vibrant Minecraft-style voxel tree (supports emerald green or pink cherry-blossom palettes)
 function blockTree(parent,x,y,z,h,pink=false){
  const q=group(parent,x,y,z);
  box(q,0,h*.28,0,h*.17,h*.58,h*.17,'#7d4b2a');
  box(q,0,h*.06,0,h*.25,h*.14,h*.25,'#663b20');
  const tones=pink?['#e85a9e','#ff7ab8','#ff9ece','#ffbadc','#ffd9ec']:['#248f2e','#38b332','#57cc35','#7ae043','#99ed58'];
  for(let i=0;i<5;i++){
   const f=1-i*.14,w=h*.68*f;
   box(q,0,h*(.44+i*.13),0,w,h*.16,w,tones[i]);
   if(i<4){
    box(q,w*.32,h*(.41+i*.13),w*.14,w*.52,h*.13,w*.56,tones[(i+1)%5]);
    box(q,-w*.28,h*(.42+i*.13),-w*.15,w*.48,h*.13,w*.52,tones[i]);
   }
  }
  return q;
 }
 function makeCharacter(girl=false,parent=root){
  const q=group(parent),hips=group(q,0,.94,0),torso=group(hips,0,.02,0),head=group(torso,0,1.22,.02);
  const skin=girl?'#f5b482':'#e8a274',shadow=girl?'#cc8058':'#c27d56',hair=girl?'#3b2235':'#d99c26',shirt=girl?'#e8386d':'#1da6a8',trim=girl?'#ff80a6':'#fff3d6',pants=girl?'#38223d':'#28559e';
  box(torso,0,.43,0,.76,.88,.48,shirt);box(torso,0,.57,.253,.33,.35,.04,trim);box(torso,0,.12,0,.8,.14,.52,pants);box(torso,0,.95,0,.28,.21,.29,skin);
  for(let s of [-1,1]){box(torso,s*.29,.42,.251,.08,.59,.03,trim);box(torso,s*.27,.66,.275,.09,.10,.03,'#ffe073');}
  box(head,0,.26,0,.83,.83,.73,skin);box(head,0,-.15,.025,.63,.18,.58,skin);box(head,0,.58,-.036,.9,.27,.82,hair);box(head,0,.77,-.055,.69,.15,.67,hair);box(head,-.25,.69,.28,.37,.23,.22,hair);box(head,.27,.67,.27,.28,.16,.25,hair);box(head,0,.24,-.37,.85,.59,.12,hair);
  for(let s of [-1,1]){box(head,s*.445,.26,-.02,.13,.20,.22,shadow);box(head,s*.35,.45,.345,.16,.18,.14,hair);box(head,s*.20,.31,.375,.22,.20,.035,'#fff5e6');box(head,s*.18,.31,.399,.103,.15,.04,'#1c1e2e');box(head,s*.20,.36,.423,.045,.045,.012,'#fff');box(head,s*.23,.06,.378,.17,.09,.02,'#ff7a8a');box(head,s*.20,.46,.38,.23,.06,.02,hair,s*.09);}
  box(head,0,.20,.4,.14,.14,.125,shadow);
  const smile=group(head,0,-.015,.39);box(smile,0,0,0,.24,.073,.04,'#7a2638');box(smile,0,.018,.027,.19,.032,.02,'#fff5e0');
  const frown=group(head,0,-.02,.39);box(frown,0,.045,0,.18,.047,.04,'#7d3242');for(let s of [-1,1])box(frown,s*.08,.008,0,.06,.06,.04,'#7d3242',s*-.4);
  if(girl){for(let s of [-1,1]){box(head,s*.42,.05,-.19,.19,.79,.29,hair);box(head,s*.43,-.48,-.15,.18,.56,.27,hair);box(head,s*.45,-.76,-.13,.21,.11,.28,trim);}box(head,-.31,.61,.36,.18,.15,.14,'#ffcf54');}
  else{box(head,-.26,.01,.38,.07,.06,.04,hair);box(head,.26,.01,.38,.07,.06,.04,hair);}
  const arms=[],legs=[];
  for(let s of [-1,1]){
   const upper=group(torso,s*.45,.78,0),fore=group(upper,0,-.43,0);
   box(upper,0,-.16,0,.26,.36,.29,shirt);box(upper,0,-.35,0,.21,.18,.23,skin);box(fore,0,-.15,.015,.21,.34,.22,skin);box(fore,0,-.34,.015,.26,.17,.26,skin);arms.push({upper,fore,s});
   const thigh=group(hips,s*.23,-.05,0),shin=group(thigh,0,-.44,0);
   box(thigh,0,-.2,0,.31,.43,.34,pants);box(shin,0,-.2,0,.27,.41,.3,pants);box(shin,0,-.43,.09,.33,.15,.49,girl?'#ff5988':'#ffffff');legs.push({thigh,shin,s});
  }
  return {q,hips,torso,head,arms,legs,smile,frown,girl};
 }

 const {detailedCharacter,detailedLocomotive}=referenceModels({root,group,box,rng});
 const couple=[detailedCharacter(-1),detailedCharacter(1)];
 const train=detailedLocomotive();
 train.scale.set(1,.62,.95);
 const steam=[];
 for(let i=0;i<12;i++){
  const p=group(),side=i%2?1:-1;
  for(let j=0;j<4;j++){const x=(j%2-.5)*.21,y=(j>1?.13:0),z=(j%3-1)*.17,size=.18+(j%3)*.045;box(p,x,y,z,size*1.1,size,size,'#eef6f0');}
  steam.push({p,side,phase:i/12});
 }

 // Background city, valley trees, and vibrant snow-capped voxel mountains + waterfalls
 const city=group(),valley=group(),hills=group(),road=group();seed=720;
 for(let row=0;row<7;row++){
  let z=-5-row*5;
  for(let s of [-1,1]){
   const x=s*(4.5+rng()*5),buildingHeight=3.3+rng()*7,w=1.45+rng()*1.8;
   box(city,x,buildingHeight*.5-1,z,w,buildingHeight,2.5,['#2c4878','#56428c','#6e428a','#2b5a78'][row%4]);
   for(let j=0;j<Math.floor(buildingHeight/.65);j++)for(let k=-1;k<=1;k++)if(rng()>.25)box(city,x+k*.4,j*.61-.45,z+1.27,.20,.27,.06,rng()>.55?'#ffd76b':'#7ce0f5');
  }
 }
 // Mix of vibrant emerald trees and pink cherry-blossom trees in the valley backdrop
 for(let i=0;i<10;i++){
  const z=-10-i*4.2;
  for(let s of [-1,1]){
   let x=s*(6.2+rng()*6.5),h=2.8+rng()*3.8;
   blockTree(valley,x,-1.0,z,h,(i+(s>0?1:0))%2===0);
  }
 }
 // Towering stepped snow-capped voxel mountains with turquoise waterfall streaks (reference backdrop)
 const mountainSpecs=[[-15,-34,13.5],[-6.5,-36,16.5],[7.8,-35,17.5],[16.5,-33,13.0],[-22,-29,10.5],[22,-29,11.0]];
 for(const [mx0,mz0,mh] of mountainSpecs){
  for(let k=0;k<8;k++){
   const wi=10.5*(1-k*.115),tierC=k>=6?'#eaf8ff':k>=4?'#9ecfe8':k>=2?'#6ca8cc':'#5590ba';
   box(hills,mx0,-1.4+mh*(k+.5)/8,mz0,wi,mh/8+.05,5.2,tierC);
  }
  // Cascading turquoise voxel waterfall on mid-height flanks
  if(Math.abs(mx0)<18){
   for(let wj=0;wj<5;wj++)box(hills,mx0+(mx0<0?1.2:-1.2),-1.0+wj*1.35,mz0+2.75,.85,1.4,.4,wj%2?'#42d4ff':'#9cf2ff');
  }
 }

 const platform=group();
 // =========================================================================
 // REFERENCE-STYLE HERO VOXEL DIORAMA COMPONENTS (Plaza, Bridge, River, Gopuram, Hero Tree, Lotus Pond)
 // =========================================================================
 // 1. Circular Sunburst Mosaic Plaza (Day sandstone/terracotta + Twilight lavender/gold variants)
 const plazaDay=group(),plazaNight=group();
 const dayRingColors=['#fff3cc','#f6d186','#e8aa5a','#d9843b'];
 const nightRingColors=['#c9a6ff','#a87ef2','#8b5ce0','#ffa938'];
 for(let gx=-7;gx<=7;gx++)for(let gz=-7;gz<=7;gz++){
  const r=Math.hypot(gx,gz);
  if(r<=5.6){
   const tx=gx*.58,tz=gz*.58;
   const ringIdx=r<1.5?0:r<3.1?1:r<4.5?2:3;
   const checker=(gx+gz)&1;
   const cDay=ringIdx===3?'#c97a38':checker?dayRingColors[ringIdx]:dayRingColors[Math.min(2,ringIdx+1)];
   const cNight=ringIdx===3?'#f59f2a':checker?nightRingColors[ringIdx]:nightRingColors[Math.min(2,ringIdx+1)];
   box(plazaDay,tx,-.03,tz,.56,.12,.56,cDay);
   box(plazaNight,tx,.02,tz,.56,.22,.56,cNight);
  }
 }
 // Front cobblestone walkway leading toward the viewer
 for(let i=0;i<6;i++)for(let j=-1;j<=1;j++){
  box(plazaDay,j*.58,-.04,3.4+i*.58,.56,.10,.56,(i+j)&1?'#e8c487':'#d9af6c');
 }
 // Lush emerald/lime voxel grass tiles + marigold/daisy flowers around the daytime plaza
 const lushGrass=['#58c426','#6fd92e','#4bb320','#84e339','#5ec928'];
 for(let gx=-11;gx<=11;gx++)for(let gz=-5;gz<=8;gz++){
  const tx=gx*.88,tz=gz*.88,r=Math.hypot(tx,tz);
  if(r<3.55||(Math.abs(tx)<1.15&&tz>2.8))continue;
  const gh=.05*sin(gx*1.3+gz*.9);
  box(plazaDay,tx,-.14+gh,tz,.87,.24,.87,lushGrass[Math.abs(gx*3+gz*5)%lushGrass.length]);
  if(Math.abs(gx*7+gz*13)%6===0&&r<7.8){
   const isMarigold=(gx+gz)%2===0;
   box(plazaDay,tx,.04+gh,tz,.14,.14,.14,'#2f8f26');
   box(plazaDay,tx,.14+gh,tz,.28,.14,.28,isMarigold?'#ff7c1a':'#ffffff');
   box(plazaDay,tx,.20+gh,tz,.12,.08,.12,isMarigold?'#ffe03d':'#ffbf26');
  }
 }
 // Twilight magical deep indigo-violet lotus pond + large pink voxel lotus blossoms + glowing floating diyas
 box(plazaNight,0,-.22,-1,32,.30,36,'#241666');
 for(let i=0;i<18;i++){
  const ang=i*TAU/18+.22,rad=4.1+(i%3)*1.35,lx=cos(ang)*rad,lz=sin(ang)*rad;
  if(lz<-4.8&&Math.abs(lx)<4)continue;
  // Floating emerald lotus pad
  box(plazaNight,lx,-.05,lz,1.05,.08,1.05,'#1d7858');
  if(i%2===0){
   // Large multi-layer pink voxel lotus flower
   box(plazaNight,lx,.08,lz,.72,.18,.72,'#e83e8c');
   box(plazaNight,lx,.22,lz,.52,.20,.52,'#ff77b7');
   box(plazaNight,lx,.34,lz,.30,.16,.30,'#ffc2e2');
   box(plazaNight,lx,.40,lz,.16,.14,.16,'#ffe659');
  }else{
   // Glowing golden candle diya lantern on the water
   box(plazaNight,lx,.06,lz,.42,.14,.42,'#ff8c24');
   box(plazaNight,lx,.19,lz,.26,.18,.26,'#ffe45e');
   box(plazaNight,lx,.30,lz,.14,.14,.14,'#fffbe0');
  }
 }

 // 2. Arched Stone Voxel Bridge & Sparkling Turquoise River directly behind the plaza
 const bridgeDay=group(),bridgeNight=group();
 // Riverbed water
 box(bridgeDay,0,-.24,-6.2,30,.18,4.6,'#1bb3e8');
 for(let i=-12;i<=12;i++){
  box(bridgeDay,i*1.1,-.14,-5.4+(i%3)*.85,.95,.05,.45,i%2?'#5ee3ff':'#d4f9ff');
 }
 // Curved arched voxel stone bridge
 for(let i=-7;i<=7;i++){
  const bx=i*.58,arch=.85*(1-(i/7.5)**2);
  for(const br of [bridgeDay,bridgeNight]){
   const isN=br===bridgeNight;
   box(br,bx,.18+arch,-6.0,.57,.32,1.9,isN?'#8273a8':i%2?'#e6dec8':'#d4cab2');
   // Low stone bridge parapets on front & back
   box(br,bx,.54+arch,-5.12,.54,.44,.22,isN?'#9c8ac7':'#c9bfaa');
   box(br,bx,.54+arch,-6.88,.54,.44,.22,isN?'#9c8ac7':'#c9bfaa');
   if(isN&&Math.abs(i)%2===1){
    // Warm glowing bridge lanterns at twilight
    box(br,bx,.86+arch,-5.12,.22,.24,.22,'#ffdd63');
   }
  }
 }

 // 3. Grand Tiered South Indian Temple Gopuram (centered mid-background, glowing windows at night)
 const templeDay=group(root,.4,0,-16.2),templeNight=group(root,.4,0,-16.2);
 for(const tp of [templeDay,templeNight]){
  const isN=tp===templeNight;
  // Base plinth & sanctum gateway
  box(tp,0,.9,0,5.6,1.8,4.2,isN?'#b86d28':'#d9954c');
  box(tp,0,.85,2.14,1.3,1.5,.16,isN?'#ffe066':'#59341b');
  // 7 stepped pyramidal tiers with ornate friezes and carved voxel windows
  for(let tier=0;tier<7;tier++){
   const w=5.1-tier*.54,d=3.7-tier*.38,y=2.25+tier*1.12;
   box(tp,0,y,0,w,1.02,d,isN?(tier%2?'#d68329':'#e89c38'):(tier%2?'#e6a353':'#f2bd6d'));
   box(tp,0,y+.54,0,w+.24,.18,d+.24,isN?'#ffbe42':'#fff0c2');
   const winCount=Math.max(1,4-Math.floor(tier/2));
   for(let k=-winCount;k<=winCount;k++){
    if(k===0&&tier>4)continue;
    const wx=k*(w/(winCount*2+1.6));
    box(tp,wx,y-.05,d*.5+.06,.34,.52,.12,isN?'#ffea75':'#8c5223');
   }
  }
  // Crown roof & golden kalasam finials
  box(tp,0,10.2,0,1.65,.78,1.15,isN?'#ffb833':'#e0913a');
  for(const kx of [-.55,0,.55])box(tp,kx,10.85,0,.22,.55,.22,'#ffe45e');
 }

 // 4. Hero Foreground Left Tree (Day emerald + Twilight blooming pink blossoms + Cute Smiling Tree Face!)
 const heroTreeDay=group(root,-4.35,0,-1.8),heroTreeNight=group(root,-4.35,0,-1.8);
 for(const ht of [heroTreeDay,heroTreeNight]){
  const isPink=ht===heroTreeNight;
  // Gnarled voxel trunk & roots
  box(ht,0,1.45,0,.95,2.9,.95,'#7a4928');
  box(ht,-.35,.22,.25,.55,.45,.55,'#61381d');
  box(ht,.38,.20,.20,.50,.40,.50,'#61381d');
  box(ht,.55,2.35,.15,.65,.42,.45,'#7a4928',.32);
  // Rich clustered voxel canopy
  const leaves=isPink?['#ff70b4','#ff99cc','#ffc2e2','#ffe0f0']:['#228f2c','#39b533','#5ad138','#7fe346'];
  const clusters=[[0,3.5,0,3.0,1.4,2.6],[-.9,4.3,.3,2.1,1.1,1.9],[.85,4.1,.2,2.2,1.1,2.0],[0,5.0,-.1,2.0,1.0,1.8],[-.4,3.1,.7,1.4,.8,1.2]];
  clusters.forEach(([cx,cy,cz,cw,ch,cd],idx)=>{
   box(ht,cx,cy,cz,cw,ch,cd,leaves[idx%leaves.length]);
  });
  // Small glowing pink blossoms/berries on the canopy
  for(let i=0;i<9;i++){
   box(ht,-1.1+(i%3)*1.1,3.3+Math.floor(i/3)*.75,1.1+(i%2)*.2,.24,.24,.24,isPink?'#fff5b8':'#ff4d79');
  }
 }
 // Cute smiling voxel face on the hero tree trunk (like 0:20–0:39 in the reference video!)
 const treeFace=group(root,-4.35,1.72,-1.28);
 box(treeFace,-.24,.20,0,.22,.14,.08,'#ffffff');box(treeFace,.24,.20,0,.22,.14,.08,'#ffffff');
 box(treeFace,-.24,.18,.04,.10,.10,.06,'#241612');box(treeFace,.24,.18,.04,.10,.10,.06,'#241612');
 box(treeFace,0,-.12,0,.52,.22,.08,'#ffffff');box(treeFace,0,-.18,.04,.38,.12,.06,'#ff5978');

 // Floating sky lanterns rising in magical twilight/night scenes
 const skyLanterns=[];
 for(let i=0;i<10;i++){
  const sl=group();
  box(sl,0,0,0,.38,.52,.38,'#ff9429');
  box(sl,0,.02,0,.28,.36,.40,'#ffe875');
  box(sl,0,-.28,0,.24,.08,.24,'#fff8c4');
  skyLanterns.push(sl);
 }

 // =========================================================================
 // SIX SEMANTIC SETS (Garden/Hill/Courtyard showcase the vibrant reference diorama!)
 // =========================================================================
 const sets={room:group(),station:group(),street:group(),garden:group(),hill:group(),courtyard:group()};
 const ground=(g,color)=>box(g,0,-.16,-5,30,.30,38,color);
 const wood='#c48450',darkWood='#6e493b';

 // Cozy bright interior room
 const room=sets.room;ground(room,'#bd8c62');
 for(let i=0;i<17;i++)box(room,(i-8)*.8,-.012,-1,.77,.065,15,i%2?'#dbb17b':'#c79964');
 box(room,0,2.8,-5.2,14,5.7,.35,'#f2d8b1');
 box(room,-7,2.8,-1.5,.35,5.7,7.6,'#d6b394');
 box(room,0,.15,-5.0,13.8,.25,.15,darkWood);
 const windowG=group(room,-2.8,3.0,-4.95);
 box(windowG,0,0,0,3.1,2.18,.17,darkWood);box(windowG,0,0,.1,2.78,1.89,.1,'#7ad4ff');
 for(const x of [-.92,0,.92])box(windowG,x,0,.18,.055,1.9,.11,'#fff2db');
 box(windowG,0,0,.18,2.8,.065,.11,'#fff2db');
 box(windowG,0,-1.03,.27,3.26,.20,.47,'#ba8456');
 box(room,3.8,1.48,-4.94,1.57,3.0,.21,darkWood);box(room,3.8,1.48,-4.79,1.29,2.8,.15,'#ab7c58');box(room,3.39,1.35,-4.66,.12,.12,.12,'#ffd259');
 box(room,-3.65,.72,-3.7,2.0,1.42,.75,wood);box(room,-3.65,1.47,-3.7,2.12,.12,.85,darkWood);
 box(room,-3.65,1.8,-3.7,.12,.64,.12,'#6f6256');box(room,-3.65,2.15,-3.7,.68,.42,.60,'#ffea8a');
 for(let i=0;i<2;i++){box(room,.2+1.2*i,3.55,-4.95,.82,1.04,.10,darkWood);box(room,.2+1.2*i,3.55,-4.87,.68,.88,.04,i?'#6ad4c2':'#f29eb8');}
 box(room,0,.018,-.19,2.90,.025,3.66,'#c25976');
 for(const side of [-1,1])for(let i=0;i<5;i++)box(windowG,side*(1.45+i*.13),0,.34,.17,2.25,.16,i%2?'#eb7c98':'#ffb8c6');

 // Vibrant Station platform (train behind platform)
 const station=sets.station;ground(station,'#8f9694');
 box(station,0,-.10,1,26,.20,7.4,'#bfb9ab');
 for(let i=0;i<20;i++)box(station,(i-9.5)*1.25,.025,-2.45,1.20,.07,.27,'#ffd24d');
 for(const z of [-5.8,-7.6])box(station,0,-.03,z,27,.12,.11,'#6d767d');
 for(let i=0;i<29;i++)box(station,(i-14)*.95,-.09,-6.7,.25,.12,2.3,'#85684d');
 for(const x of [-5.1,5.1]){box(station,x,2.0,-3.6,.22,4,.22,'#496066');box(station,x,4,-3.6,1.2,.18,1.0,'#e0cfa8');}
 box(station,0,4.2,-3.75,10.4,.24,2.5,'#2a9d98');

 // Vibrant Street with colorful awnings & festival string lights
 const street=sets.street;ground(street,'#525d6b');
 box(street,0,-.045,0,5.9,.08,26,'#647080');
 for(let i=0;i<14;i++)box(street,0,.008,-11+i*1.65,.13,.025,.82,'#ffe49c');
 for(const x of [-4.1,4.1]){box(street,x,.015,-3,2.3,.18,25,'#ccc2b6');box(street,x>0?3:-3,.025,-3,.15,.22,24,'#f0dca8');}
 const car=group(street,3.3,.0,-3.6);car.rotation.y=-.35;
 box(car,0,.55,0,1.72,.73,2.94,'#e04f5f');box(car,0,1.05,-.23,1.42,.66,1.55,'#f27988');box(car,0,1.1,.57,1.28,.44,.08,'#7fd8ff');
 for(const ss of [-1,1]){for(const zz of [-.91,.94]){box(car,ss*.85,.33,zz,.32,.67,.67,'#26303d');}box(car,ss*.54,.71,1.52,.33,.22,.06,'#fff4a6');}
 for(const ss of [-1,1])for(let i=0;i<3;i++){
  const x=ss*5.2,z=-7-i*5.2;box(street,x,2.05,z,2.96,4.10,2.9,['#d98c66','#58a8ba','#e0bd72'][(i+(ss>0?1:0))%3]);
  for(let j=-1;j<=1;j++)box(street,x+j*.81,1.48,z+1.51,.69,1.6,.09,'#3a6c85');
  for(let j=0;j<6;j++)box(street,x-1.23+j*.49,2.65,z+1.72,.47,.12,.72,j%2?'#fff0c2':'#d9486b');
 }
 function stringLights(g,z,height,span=4.8){
  for(let i=0;i<15;i++){
   const x=(i-7)*span/7,y=height-.32*(1-(x/span)**2);
   box(g,x,y,z,span/7+.03,.032,.035,'#5c4a42');
   if(i%2===0)box(g,x,y-.16,z,.14,.22,.14,['#ffdc5e','#ff6e9c','#66e3d4'][(i/2)%3]);
  }
 }
 stringLights(street,-3.8,4.8);stringLights(street,-9.5,5.1);

 // Garden, Hill & Courtyard all frame the lush reference diorama (extra trees framing right & left)
 const garden=sets.garden,hill=sets.hill,court=sets.courtyard;
 blockTree(garden,4.9,0,-3.2,4.8,true);blockTree(garden,5.8,0,-8.5,5.2,false);blockTree(garden,-5.6,0,-9.2,5.0,true);
 blockTree(hill,5.2,0,-3.6,4.5,true);blockTree(hill,-5.8,0,-8.8,4.8,false);
 blockTree(court,4.8,0,-3.4,4.6,true);blockTree(court,-5.2,0,-8.5,4.9,true);

 // =========================================================================
 // REFERENCE-STYLE LARGE FLOATING POP-IN VOXEL PROPS
 // =========================================================================
 // 1. White Thought Cloud with Glowing Pink Heart (like 0:02–0:03 & 0:15)
 const thoughtHeart=group();
 box(thoughtHeart,0,0,-.15,2.2,1.25,.42,'#ffffff');
 box(thoughtHeart,-.85,.22,-.15,.95,.85,.42,'#f2f7ff');
 box(thoughtHeart,.85,.18,-.15,.95,.85,.42,'#f2f7ff');
 box(thoughtHeart,0,.52,-.15,1.4,.65,.42,'#ffffff');
 box(thoughtHeart,-.25,-.85,-.15,.36,.32,.32,'#ffffff');
 box(thoughtHeart,-.48,-1.20,-.15,.22,.20,.22,'#ffffff');
 voxelHeart(thoughtHeart,.19,'#ff2e7a');
 const heart=group();voxelHeart(heart,.15,'#ff2e7a');
 const hearts=[];for(let i=0;i<8;i++){const p=group();voxelHeart(p,.065+(i%3)*.014,i%2?'#ff7ab8':'#ff2e7a');hearts.push(p);}

 // 2. Smiling Golden 3D Voxel Emoji Cube (like 0:05–0:08)
 const smileEmoji=group();
 box(smileEmoji,0,0,0,1.32,1.32,.72,'#ffd836');
 box(smileEmoji,0,0,-.06,1.42,1.18,.58,'#f2b918');
 box(smileEmoji,-.32,.20,.38,.20,.24,.10,'#2b1a14');
 box(smileEmoji,.32,.20,.38,.20,.24,.10,'#2b1a14');
 box(smileEmoji,-.44,-.02,.38,.18,.12,.08,'#ff7a8a');
 box(smileEmoji,.44,-.02,.38,.18,.12,.08,'#ff7a8a');
 box(smileEmoji,0,-.22,.38,.66,.26,.10,'#7a1f2e');
 box(smileEmoji,0,-.13,.42,.56,.10,.08,'#ffffff');
 box(smileEmoji,0,-.29,.42,.38,.10,.08,'#ff5978');

 // 3. Ornate Golden Voxel Picture Frame (like 0:04 & 0:16)
 const goldFrame=group();
 box(goldFrame,0,.92,0,2.05,.24,.22,'#ffbe26');
 box(goldFrame,0,-.92,0,2.05,.24,.22,'#ffbe26');
 box(goldFrame,-.92,0,0,.24,2.05,.22,'#f2a216');
 box(goldFrame,.92,0,0,.24,2.05,.22,'#f2a216');
 for(const sx of [-1,1])for(const sy of [-1,1])box(goldFrame,sx*.96,sy*.96,.06,.34,.34,.24,'#ffe666');

 // 4. Ornate Gold & Ruby Voxel Necklace / Jewel (like 0:06–0:08)
 const jewelProp=group();
 for(let i=0;i<14;i++){
  const ang=i*TAU/14,rx=cos(ang)*.72,ry=sin(ang)*.86;
  box(jewelProp,rx,ry,0,.20,.20,.16,i%2?'#ffd238':'#ff9f1c');
  if(i%3===0)box(jewelProp,rx*1.12,ry*1.12,.08,.16,.16,.14,i%6===0?'#ff2e63':'#26d99a');
 }
 box(jewelProp,0,-.95,.05,.38,.42,.20,'#ff2e63');
 box(jewelProp,0,-.95,.14,.20,.24,.12,'#ff94b2');

 // 5. Blooming Pink Voxel Lotus Flower Prop (like 0:10–0:11 & 0:32–0:38)
 const lotusProp=group();
 for(let i=0;i<8;i++){
  const ang=i*TAU/8;
  box(lotusProp,cos(ang)*.42,-.06,sin(ang)*.42,.36,.52,.22,'#ff5fa8',cos(ang)*.45);
  box(lotusProp,cos(ang)*.24,.12,sin(ang)*.24,.28,.44,.20,'#ff9ed2',cos(ang)*.22);
 }
 box(lotusProp,0,.18,0,.32,.34,.32,'#ffe459');

 // Standard interactive/transition props (preserved for transitions.mjs & all actions)
 const lantern=group();box(lantern,0,.04,0,.40,.60,.40,'#e8a838');box(lantern,0,.04,.22,.30,.42,.08,'#fff499');box(lantern,0,.04,-.22,.30,.42,.08,'#fff499');box(lantern,0,.39,0,.44,.09,.44,'#f5be49');box(lantern,0,-.30,0,.44,.09,.44,'#c27d2b');box(lantern,0,.57,0,.29,.07,.09,'#d49b42');
 const umbrella=group();box(umbrella,0,-.82,0,.07,2.25,.08,'#6e436c');for(let i=-8;i<=8;i++)for(let j=-6;j<=6;j++){let d=Math.hypot(i,j*1.25);if(d<=8){let k=Math.floor((Math.atan2(j*1.25,i)+Math.PI)/TAU*8);box(umbrella,i*.155,.25*(1-d/8),j*.16,.16,.14,.165,['#ff4d79','#ff9933','#ffe047','#4cd964','#33b5ff','#9b6bff','#ff70b8','#ffb84d'][k%8]);}}
 const letter=group();box(letter,0,0,0,.58,.38,.11,'#fff2cc');box(letter,-.12,-.04,.07,.32,.05,.03,'#d9a566',-.5);box(letter,.12,-.04,.07,.32,.05,.03,'#d9a566',.5);box(letter,0,.02,.08,.13,.12,.04,'#ff3868');
 const gift=group();box(gift,0,0,0,.52,.48,.52,'#ff4772');box(gift,0,.27,0,.56,.09,.56,'#ff7094');box(gift,0,.02,0,.10,.56,.54,'#ffe052');box(gift,0,.02,0,.54,.56,.10,'#ffe052');for(let s of [-1,1])box(gift,s*.11,.36,0,.24,.08,.10,'#ffe052',s*.5);
 const clock=group();box(clock,0,0,0,.74,.74,.13,'#e0a448');box(clock,0,0,.085,.61,.61,.05,'#fff4cc');for(let i=0;i<12;i++)box(clock,sin(i*TAU/12)*.25,cos(i*TAU/12)*.25,.12,.035,.05,.02,'#745e53');const clockHand=group(clock,0,0,.14);box(clockHand,0,.13,0,.035,.26,.03,'#463b42');const clockHour=group(clock,0,0,.16);box(clockHour,0,.085,0,.055,.17,.03,'#64454c');
 const pump=group();box(pump,0,.31,0,.44,.63,.42,'#e07b39');box(pump,0,.12,0,.63,.13,.58,'#7e5d47');box(pump,0,.63,0,.18,.72,.20,'#ffcf66');const pumpRod=group(pump,0,1.0,0);box(pumpRod,0,0,0,.69,.12,.13,'#6a4c47');box(pump,0,.4,.23,.25,.2,.03,'#fff0cc');
 const family=[makeCharacter(false,root),makeCharacter(true,root)];family.forEach((p,i)=>{p.q.position.set((i?1:-1)*2.2,0,-2.25);p.q.scale.setScalar(.83);});
 const sign=group();box(sign,0,1,0,.13,2,.13,'#7f694c');box(sign,0,2.03,0,1.35,.49,.17,'#2d6878');box(sign,0,2.03,.1,1.19,.35,.05,'#ffd466');sign.position.set(-2.15,.0,-1.6);
 const lamps=group();for(const [x,z] of [[-3.05,-2.5],[3.05,-2.5],[-3.25,-11],[3.25,-11]]){box(lamps,x,1.34,z,.11,5.36,.11,'#314455');box(lamps,x,4.07,z,.4,.1,.4,'#ffd266');box(lamps,x+.24,4.07,z,.2,.08,.2,'#fff7b8');}
 const fence=group();const rocks=group();
 const bench=group();box(bench,0,.46,0,1.9,.12,.5,'#b87c4c');box(bench,0,.86,0,1.9,.12,.1,'#b87c4c');box(bench,0,.66,-.22,1.9,.32,.09,'#b87c4c');for(const s of [-1,1]){box(bench,s*.82,.2,0,.12,.5,.45,'#574d47');box(bench,s*.82,.7,-.22,.1,.62,.1,'#574d47');}bench.position.set(1.62,0,-1.45);
 const suitcase=group();box(suitcase,0,0,0,.6,.7,.32,'#c77548');box(suitcase,0,.38,0,.64,.08,.36,'#f2bc5e');box(suitcase,0,.08,.17,.17,.19,.05,'#ffe066');box(suitcase,0,.56,0,.25,.1,.08,'#59443b');
 const photo=group();box(photo,0,0,0,.64,.81,.10,'#d4953b');box(photo,0,.015,.06,.54,.70,.03,'#fff0cc');box(photo,0,.055,.083,.46,.49,.02,'#5cc8ff');box(photo,-.145,.18,.101,.09,.09,.015,'#ffe45e');for(let i=0;i<5;i++)box(photo,-.18+i*.09,-.12+i%2*.047,.105,.091,.14+i%2*.09,.02,'#4dc435');

 const rotationHelper=new T.Group();
 const rotationQuat=(x,y,z)=>{rotationHelper.rotation.set(x,y,z);return rotationHelper.quaternion;};
 const bridgeProps={heart:[heart,.91],lantern:[lantern,.40],letter:[letter,.54],gift:[gift,.53],suitcase:[suitcase,.64],clock:[clock,.74],photo:[photo,.64]};
 const props=[thoughtHeart,smileEmoji,goldFrame,jewelProp,lotusProp,photo,heart,lantern,umbrella,letter,gift,clock,pump,sign,lamps,fence,rocks,bench,suitcase,...hearts,...skyLanterns,...family.map(c=>c.q)];

 // Crisp Minecraft-style nearest-neighbor 16x16 voxel texel noise
 const tile=document.createElement('canvas');tile.width=tile.height=16;const tc=tile.getContext('2d');
 let ts=1987;const texRand=()=>((ts=Math.imul(ts,1664525)+1013904223>>>0)/4294967296);
 tc.fillStyle='#ffffff';tc.fillRect(0,0,16,16);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const v=texRand();
  if(v>.50){let q=v>.88?255:Math.round(234+v*18);tc.fillStyle='rgb('+q+','+q+','+q+')';tc.fillRect(x,y,1,1);}
 }
 const texture=new T.CanvasTexture(tile);texture.magFilter=T.NearestFilter;texture.minFilter=T.NearestFilter;texture.generateMipmaps=false;

 const contacts=[];
 if(gpu&&T.PlaneGeometry&&T.MeshBasicMaterial&&T.Mesh){
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
  const g=shadowCanvas.getContext('2d'),halo=g.createRadialGradient(32,32,0,32,32,32);
  halo.addColorStop(0,'#0b172999');halo.addColorStop(.5,'#0b17294d');halo.addColorStop(1,'#0b172900');g.fillStyle=halo;g.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(shadowCanvas),geo=new T.PlaneGeometry(1,1);
  for(let i=0;i<2;i++){const m=new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.78}));m.rotation.x=-Math.PI/2;m.position.y=.055;world.add(m);contacts.push(m);}
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.78,metalness:0,map:texture}),items.length);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;world.add(mesh);const mx=new T.Matrix4();

 function legIK(tz,ty,L1,L2){
  const D=clamp(Math.hypot(tz,ty),Math.abs(L1-L2)+.02,L1+L2-.004),down=Math.atan2(-tz,-ty);
  const alpha=Math.acos(clamp((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1)),knee=Math.acos(clamp((D*D-L1*L1-L2*L2)/(2*L1*L2),-1,1));
  return {thigh:down-alpha,shin:knee};
 }
 function poseState(p,action,t,b,u,face='',energy=.5,start=0,block=null){
  const s=p.girl?1:-1,beat=sin(b*TAU),step=sin(b*Math.PI+s),dance=action==='dance',joy=dance||action==='hope',sad=action==='sad',shy=action==='shy',love=action==='love',leave=action==='farewell',refuse=action==='refuse',waiting=action==='waiting',pumpMode=action==='pump',rain=action==='umbrella',present=['gift','letter'].includes(action),memory=action==='memory';
  const walking=['journey','search','rainwalk'].includes(action),running=walking&&action==='journey'&&energy>.78,sitting=block?.seat?1:waiting?smooth(clamp((t-start)/.55)):0,amplitude=dance?.14:joy?.045:.022;
  let x=s*(love?(p.reference?.87:.66):rain?(p.reference?.86:.71):refuse?1.46:1.08);
  if(leave)x+=s*(p.girl?u*.85:0);if(shy&&!p.girl)x-=.15;if(pumpMode&&!p.girl)x-=.37;if(walking)x+=.02*sin(b*Math.PI+s);
  const gaitPhase=walking?(running?b*TAU:b*Math.PI):dance?b*TAU:0,swPhase=gaitPhase+(p.girl?.35:0),moving=walking||dance;
  const y=(moving?(running?.10:dance?.14:.045)*Math.abs(Math.sin(swPhase)):amplitude*Math.abs(step))*(1-sitting*.9)+(block?.lift||0);
  const scale=(p.reference?.79:1)*(memory?.86:1);
  const hipsY=(p.reference?1.213:.94)-sitting*(p.reference?.48:.42)-(sad?.085:pumpMode&&!p.girl?.12:0);
  const torsoX=(sad?.21:pumpMode&&!p.girl?.26:.04*beat)+sitting*.13+.015*sin(t*1.8+(p.girl?.8:0));
  const torsoY=leave&&p.girl?.35:refuse?s*.28:love?-s*.13:0,torsoZ=(sad?s*.12:refuse?s*.13:step*.07*(dance?1.1:.45))+sitting*.02;
  const headX=(sad?.30:waiting?-.14:shy?.09:face==='fear'?.30:face==='surprised'?-.06:.035*beat)+.02*sin(t*1.5+(p.girl?.5:0));
  const headY=shy?s*.30:love?-s*.23:leave&&p.girl?.4:face==='longing'?-s*.18:0;
  const headZ=step*.07*(1-sitting)+(refuse?s*.07:0)+(face==='dreamy'?.10:face==='angry'?s*.05:0)+sitting*(p.girl?.12:-.05);
  const st={x:block?.x??x,y,z:block?.z??0,yaw:block?.yaw??0,scale,hipsY,torso:[torsoX,torsoY,torsoZ],head:[headX,headY,headZ],arms:[],legs:[]};
  for(const a of p.arms){
   const inside=a.s!==s;let z=a.s*(.24+(dance?.72:.14)*Math.abs(step)),r=-.08+step*a.s*(dance?.58:.14),fore=-.20;
   if(love&&inside){z=a.s*.40;r=-.88-.23*smooth(u);fore=-.24} if(love&&!inside){r=-.55*smooth(u);z=a.s*.18;fore=-.25}
   if(rain&&inside){z=a.s*.82;r=-.37;fore=-.86}
   if(leave&&!p.girl&&inside){z=a.s*(1.2+.36*beat);r=-.28;fore=-.83}
   if(present&&inside){const reaching=block?.role==='watch'?.18:.95;z=a.s*.28;r=-.24-reaching*.64;fore=-.26-reaching*.45}
   if(action==='lantern'&&inside){z=a.s*.25;r=-.83;fore=-.95} if(action==='wave'&&inside){z=a.s*.65;r=-2.32;fore=-.3-.45*Math.abs(beat)} if(action==='talk'||action==='helper'){r=-.52-.25*sin(t*2.4+a.s);fore=-.68;z=a.s*.32}
   if(pumpMode&&!p.girl){z=a.s*.28;r=-.62-.24*beat;fore=-.77}
   if(refuse&&inside){z=a.s*.85;r=-.4;fore=-.9}
   if(shy&&!p.girl&&inside){z=a.s*.61;r=-.89;fore=-1.35}
   if(joy&&!inside){z=a.s*(.96+.45*beat);r=-.30;fore=-.45}
   if(action==='search'){r=inside?-.94:-.35;z=a.s*.23;fore=inside?-.72:-.25} if(action==='rainwalk'&&inside&&!p.girl){r=-1.5;fore=-.8;z=a.s*.14} if(sad&&inside){r=-1.12;fore=-1.3;z=a.s*.22}
   if(walking){const ap=gaitPhase+(inside?Math.PI:0)+(p.girl?.35:0);if(action!=='search'&&!(action==='rainwalk'&&inside&&!p.girl)){r+=-.46*sin(ap)*(running?1.5:1);fore+=-.30*Math.max(0,sin(ap));z=a.s*.18;}}
   if(sitting>0&&!(sad&&inside)){r=mix(r,-.52-.05*sin(t*1.8+(p.girl?.7:0)),sitting);fore=mix(fore,-.60,sitting);z=mix(z,a.s*.16,sitting);}
   st.arms.push({ux:r,uz:z,fx:fore,fz:a.s*.12});
  }
  const L1=p.reference?.513:.44,L2=p.reference?.501:.41;
  for(const l of p.legs){
   let lift=0,tz=0;if(moving){const ph=gaitPhase+(l.s>0?Math.PI:0)+(p.girl?.35:0),sw=Math.max(0,sin(ph));lift=sw*(running?.27:dance?.11:.12);tz=Math.cos(ph)*(running?.42:dance?.22:.29);}
   const standY=-(L1+L2)+.012,targetZ=mix(tz,.42,sitting),targetY=mix(standY+lift,-(L1+L2)*.52,sitting)+(sitting?.01*sin(t*1.8+l.s):0);
   const ik=legIK(targetZ,targetY,L1,L2);
   st.legs.push({tx:ik.thigh,tz:l.s*.035,sx:ik.shin,fx:-(ik.thigh+ik.shin)});
  }
  return st;
 }
 function mixPose(a,b,w){
  const m=(x,y)=>mix(x,y,w);
  return {x:m(a.x,b.x),y:m(a.y,b.y),z:m(a.z,b.z),yaw:m(a.yaw,b.yaw),scale:m(a.scale,b.scale),hipsY:m(a.hipsY,b.hipsY),torso:a.torso.map((v,i)=>m(v,b.torso[i])),head:a.head.map((v,i)=>m(v,b.head[i])),arms:a.arms.map((v,i)=>({ux:m(v.ux,b.arms[i].ux),uz:m(v.uz,b.arms[i].uz),fx:m(v.fx,b.arms[i].fx),fz:m(v.fz,b.arms[i].fz)})),legs:a.legs.map((v,i)=>({tx:m(v.tx,b.legs[i].tx),tz:m(v.tz,b.legs[i].tz),sx:m(v.sx,b.legs[i].sx),fx:m(v.fx,b.legs[i].fx)}))};
 }
 function applyPose(p,st,action,t,b,u,face='',energy=.5){
  const s=p.girl?1:-1,beat=sin(b*TAU),step=sin(b*Math.PI+s),sad=action==='sad',shy=action==='shy',love=action==='love',refuse=action==='refuse';
  const hardFace=['sad','angry','tears','fear'].includes(face),softFace=['calm','dreamy','peaceful','longing'].includes(face),shyFace=face==='shy',surprised=face==='surprised';
  p.q.position.set(st.x,st.y,st.z);p.q.rotation.y=st.yaw||0;p.q.scale.setScalar(st.scale);p.hips.position.y=st.hipsY;p.torso.rotation.set(st.torso[0],st.torso[1],st.torso[2]);p.head.rotation.set(st.head[0],st.head[1],st.head[2]);
  p.smile.visible=!(sad||refuse||hardFace);p.frown.visible=sad||refuse||hardFace;
  if(p.reference){
   p.smile.scale.y=.74+.26*Math.abs(beat);p.blush.visible=love||shy||shyFace||face==='love'||face==='joy';p.baby.visible=false;p.bag.visible=false;p.stub.visible=false;
   const blink=((t+(p.girl?.71:0))%3.8)<.11,tears=face==='tears'&&u>.55,eyeOpen=tears?0:softFace?.35:surprised?1.15:1;
   for(let i=0;i<2;i++){p.eyes[i].scale.y=(blink?.15:1)*eyeOpen;p.eyes[i].visible=!(love&&u>.56&&Math.abs(beat)>.87)&&!tears;p.closed[i].visible=!p.eyes[i].visible;p.brows[i].rotation.z=(i?1:-1)*(sad?.19:refuse||face==='angry'?.36:surprised?-.22:softFace?.04:-.08);}
   p.trails.forEach((braid,i)=>{braid.rotation.z=(i?1:-1)*.075+.14*step+.05*sin(t*2.4+i*1.8);braid.rotation.x=.05*sin(t*2.1+i*2.1);});
   if(p.blush.visible)p.blush.rotation.z=.018*sin(t*2.6);
  }else{p.smile.scale.y=.78+.22*Math.abs(beat);}
  for(let i=0;i<p.arms.length;i++){const a=p.arms[i],stA=st.arms[i];a.upper.rotation.set(stA.ux,0,stA.uz);a.fore.rotation.set(stA.fx,0,stA.fz);if(a.hand)a.hand.rotation.x=stA.fx*.12+.04*sin(t*1.9+i);}
  for(let i=0;i<p.legs.length;i++){const l=p.legs[i],stL=st.legs[i];l.thigh.rotation.set(stL.tx,0,stL.tz);l.shin.rotation.set(stL.sx,0,0);if(l.foot)l.foot.rotation.x=stL.fx;}
 }
 function pose(p,action,t,b,u,face='',energy=.5,start=0,block=null,prevAction=null,blend=0){
  let st=poseState(p,action,t,b,u,face,energy,start,block);
  if(prevAction&&prevAction!==action&&blend>0){const prev=poseState(p,prevAction,t,b,1,face,energy,start,block);st=mixPose(prev,st,1-blend);}
  applyPose(p,st,action,t,b,u,face,energy);
 }

 // Crisp CPU 3D projection (matches vibrant WebGL palette & lighting)
 const corners=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
 const faces=[{ids:[4,5,6,7],axis:2,sign:1},{ids:[1,0,3,2],axis:2,sign:-1},{ids:[5,1,2,6],axis:0,sign:1},{ids:[0,4,7,3],axis:0,sign:-1},{ids:[7,6,2,3],axis:1,sign:1},{ids:[0,1,5,4],axis:1,sign:-1}];
 const vp=new T.Matrix4(),pm=new T.Matrix4();
 function renderCPU(w,h,pal,setting){
  if(softwareCanvas.width!==w||softwareCanvas.height!==h){softwareCanvas.width=w;softwareCanvas.height=h}
  const g=softwareCtx;g.clearRect(0,0,w,h);vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);const polygons=[];
  const fog=[parseInt(pal[2].slice(1,3),16),parseInt(pal[2].slice(3,5),16),parseInt(pal[2].slice(5,7),16)];
  const twilight=isTwilight(setting);
  for(const item of items){
   if(!item.parent.shown)continue;mx.multiplyMatrices(item.parent.matrixWorld,item.m);const worldE=mx.elements;pm.multiplyMatrices(vp,mx);const e=pm.elements;
   const pos=corners.map(([x,y,z])=>{const cw=e[3]*x+e[7]*y+e[11]*z+e[15];if(cw<=.1)return null;return [(e[0]*x+e[4]*y+e[8]*z+e[12])/cw*w*.5+w*.5,h*.5-(e[1]*x+e[5]*y+e[9]*z+e[13])/cw*h*.5,cw]});
   if(pos.some(p=>!p))continue;const xs=pos.map(p=>p[0]),ys=pos.map(p=>p[1]);if(Math.max(...xs)<-2||Math.min(...xs)>w+2||Math.max(...ys)<-2||Math.min(...ys)>h+2)continue;
   for(const f of faces){
    const pts=f.ids.map(i=>pos[i]);const area=(pts[1][0]-pts[0][0])*(pts[2][1]-pts[0][1])-(pts[1][1]-pts[0][1])*(pts[2][0]-pts[0][0]);if(area>=-.03)continue;
    const off=f.axis*4,nx=worldE[off]*f.sign,ny=worldE[off+1]*f.sign,nz=worldE[off+2]*f.sign,normal=Math.max(.0001,Math.hypot(nx,ny,nz));
    const illumination=(nx*-.35+ny*.84+nz*.42)/normal,base=twilight?.84:setting==='rain'?.88:1.0,shine=clamp(base+illumination*.28,.55,1.25),depth=pts.reduce((a,p)=>a+p[2],0)/4,blend=clamp((depth-36)/72)*.48;
    const tint=twilight?[1.02,.90,1.12]:[1.04,1.02,.98];
    let rgb=item.rgb.map((c,j)=>Math.round(clamp(mix(c*shine*tint[j],fog[j],blend),0,255)));
    polygons.push({pts,depth,rgb,area:-area*.5,seed:item.seed*7+f.axis*2+(f.sign>0?1:0),color:'rgb('+rgb.join(',')+')'});
   }
  }
  polygons.sort((a,b)=>b.depth-a.depth);g.lineJoin='round';g.lineWidth=Math.max(.3,w/1500);
  const refScale=w/450;
  function quadPoint(q,u,v){return [mix(mix(q[0][0],q[1][0],u),mix(q[3][0],q[2][0],u),v),mix(mix(q[0][1],q[1][1],u),mix(q[3][1],q[2][1],u),v)]}
  function polygon(q,stroke=false){g.beginPath();g.moveTo(q[0][0],q[0][1]);for(let j=1;j<q.length;j++)g.lineTo(q[j][0],q[j][1]);g.closePath();g.fill();if(stroke)g.stroke();}
  for(const f of polygons){
   g.fillStyle=f.color;g.strokeStyle=f.color;polygon(f.pts,true);
   if(f.area<110*refScale*refScale||f.depth>40)continue;
   const q=f.pts,edgeA=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]),edgeB=Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1]);
   const nx=Math.max(2,Math.min(8,Math.round(edgeA/(10*refScale)))),ny=Math.max(2,Math.min(8,Math.round(edgeB/(10*refScale))));
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const hv=(Math.imul(f.seed+i*23+j*59,1103515245)>>>16)&255;if(hv>80)continue;
    const delta=hv>48?10:hv>18?-10:-18,r=f.rgb.map(c=>Math.max(0,Math.min(255,c+delta)));g.fillStyle='rgb('+r.join(',')+')';
    const u=i/nx,v=j/ny,du=1/nx,dv=1/ny;polygon([quadPoint(q,u,v),quadPoint(q,u+du,v),quadPoint(q,u+du,v+dv),quadPoint(q,u,v+dv)]);
   }
  }
  return softwareCanvas;
 }

 // Spring overshoot helper for floating 3D props
 const popScale=dt=>dt<=0?.01:dt>=.34?1:clamp(1-Math.exp(-8*dt/.34)*Math.cos(dt/.34*Math.PI*2.2),.01,1.25);

 function render(t,w,h,scene,style,beat,energy,stage,prior){
  const u=clamp((t-(scene?.start||0))/Math.max(.05,(scene?.end||1)-(scene?.start||0))),b=beat,setting=scene?.setting||'day',pal=scenePalette(setting);
  const shift=scene?.emotionShift,from=shift&&u<shift.at&&SCENES[shift.from]?SCENES[shift.from]:null;
  const action=from?.motion||scene?.motion||'reflect',face=from?.face||scene?.face||'',emo=scene?.promptMood||(from?shift.from:(scene?.key||'reflect'));
  const shot=stage.shot,location=stage.location,mood=stage.mood,twilight=isTwilight(setting);
  if(renderer&&(renderer.domElement.width!==w||renderer.domElement.height!==h))renderer.setSize(w,h,false);

  // Crisp, bright voxel lighting (distant fog so background temple & snow mountains pop!)
  world.fog.color.set(twilight?'#a856b8':pal[2]);
  world.fog.near=shot==='close-up'?18:34;
  world.fog.far=shot==='close-up'?58:112;
  hemi.color.set(twilight?'#f0a6ff':setting==='rain'?'#b8dcff':'#d9f4ff');
  hemi.groundColor.set(twilight?'#4a288f':'#52b830');
  hemi.intensity=(twilight?1.55:setting==='rain'?1.45:1.95)*(mood?.light||1);
  sun.color.set(twilight?'#ffd27a':setting==='rain'?'#d8ecff':'#fff8df');
  sun.intensity=(twilight?2.25:setting==='rain'?1.45:2.85)*(mood?.light||1);
  sun.position.set(twilight?2:-5,11,7);
  fill.color.set(twilight?'#ff8cd4':'#ffe8c2');
  fill.intensity=(twilight?1.1:.72)*(mood?.light||1);

  // Toggle sets + Reference diorama stage (garden/hill/courtyard show the signature plaza + bridge + temple!)
  const diorama=['garden','hill','courtyard'].includes(location);
  for(const [name,set] of Object.entries(sets))set.visible=name===location;
  plazaDay.visible=diorama&&!twilight;
  plazaNight.visible=diorama&&twilight;
  bridgeDay.visible=diorama&&!twilight;
  bridgeNight.visible=diorama&&twilight;
  templeDay.visible=diorama&&!twilight;
  templeNight.visible=diorama&&twilight;
  heroTreeDay.visible=diorama&&!twilight;
  heroTreeNight.visible=diorama&&twilight;
  treeFace.visible=diorama&&(['joy','hope','love','memory','gift'].includes(emo)||twilight);

  train.visible=location==='station';platform.visible=false;road.visible=false;
  city.visible=location==='street'||(location==='station'&&style==='city');
  valley.visible=diorama||(location==='station'&&style!=='city');
  hills.visible=diorama||location==='station';
  city.position.set(0,1,0);valley.position.set(0,.8,0);hills.position.set(0,.8,0);
  train.scale.set(.76,.57,.76);train.rotation.y=Math.PI/2;
  train.position.set(action==='farewell'?mix(1.0,7.7,smooth(stage.u)):action==='journey'?mix(-2.8,1.2,smooth(stage.u)):1.3,2.03,-6.65);
  for(const q of steam){const progress=(t*.48+q.phase)%1;q.p.visible=train.visible;q.p.position.set(train.position.x-1.5-progress*1.4+.15*sin(t+q.phase*TAU),train.position.y+.65+progress*1.1,train.position.z+q.side*1.3);q.p.scale.setScalar((.22+.68*progress)*(1-smooth((progress-.72)/.28)));q.p.rotation.y=t*.18+q.phase;}

  const prev=prior&&stage.previousLoc===location&&prior.key!=='instrumental'?SCENES[prior.key]:null;
  const blend=prev&&scene.key===prior.key?0:prev?.motion&&prev.motion!==action?1-smooth(clamp((t-(scene?.start||0))/.16)):0;
  for(let i=0;i<couple.length;i++){
   const p=couple[i],block=stage.actors[i];p.q.visible=block.visible;
   pose(p,block.action,t,b,stage.u,face,energy,scene?.blockStart??scene?.start??0,block,prev?.motion,blend);
   const shadow=contacts[i];if(shadow){shadow.visible=block.visible;shadow.position.set(block.x,.065,block.z);shadow.scale.set(1.65+(block.lift||0)*.5,1.10+(block.lift||0)*.25,1);shadow.material.opacity=.78-(block.lift||0)*.7;}
  }

  for(const p of props)p.visible=false;
  for(const [p] of Object.values(bridgeProps)){p.scale.setScalar(1);p.rotation.set(0,0,0);}
  clockHand.rotation.z=-t*.7;clockHour.rotation.z=-t*.13;
  car.visible=action==='pump';
  lamps.visible=location==='street'||location==='station';fence.visible=false;rocks.visible=false;
  bench.visible=stage.actors.some(p=>p.seat);
  if(bench.visible){const seated=stage.actors.find(p=>p.seat);bench.position.set(seated.x,0,seated.z-.12);bench.rotation.y=seated.yaw;}

  // Floating glowing sky lanterns rising smoothly in twilight/night diorama scenes
  if(twilight&&diorama){
   skyLanterns.forEach((sl,i)=>{
    sl.visible=true;
    const prog=(t*.09+i*.13)%1;
    sl.position.set(sin(i*2.4+t*.35)*4.2,1.6+prog*7.5,-4.5-(i%4)*2.4);
    sl.rotation.y=t*.5+i;
    sl.scale.setScalar(.82+.25*sin(t*2+i));
   });
  }

  root.updateMatrixWorld(true);
  const hand=(i)=>{const p=couple[i],a=p.arms.find(a=>a.s===(i?-1:1));return (a.hand||a.fore).getWorldPosition(new T.Vector3());};
  const ha=hand(0),hb=hand(1),lead=stage.actors[0].visible?ha:hb;
  const cueDt=Math.max(0,t-(scene?.start??0)),pop=popScale(cueDt);

  // Reference-style bold center-stage floating voxel props above the characters!
  if(action==='love'){
   thoughtHeart.visible=true;
   thoughtHeart.position.set(stage.center.x,3.35+.12*sin(t*3.2),stage.center.z-.35);
   thoughtHeart.scale.setScalar(pop*.92);
   thoughtHeart.rotation.y=.12*sin(t*1.8);
   hearts.forEach((p,i)=>{p.visible=i<5;p.position.set(stage.center.x+sin(i*2.39+t*.45)*1.8,1.65+(i*.57+t*.35)%2.2,stage.center.z-.9-i*.15);p.scale.setScalar(.58);p.rotation.y=.35*sin(i+t);});
  }
  if(action==='dance'||emo==='joy'){
   smileEmoji.visible=true;
   smileEmoji.position.set(stage.center.x-.15,3.30+.18*Math.abs(sin(b*Math.PI)),stage.center.z-.25);
   smileEmoji.scale.setScalar(pop*.88);
   smileEmoji.rotation.set(.08*sin(t*2.5),.22*sin(t*2.0),.08*cos(t*2.8));
  }
  if(action==='memory'){
   goldFrame.visible=true;
   goldFrame.position.set(stage.actors[1]?.visible?stage.actors[1].x:stage.center.x,1.72,stage.center.z+.42);
   goldFrame.scale.setScalar(pop*.96);
   goldFrame.rotation.z=.04*sin(t*2.2);
  }
  if(action==='gift'){
   jewelProp.visible=true;
   jewelProp.position.set(stage.center.x+.35,3.25+.14*sin(t*2.8),stage.center.z-.15);
   jewelProp.scale.setScalar(pop*.92);
   jewelProp.rotation.y=sin(t*1.9)*.42;
   gift.visible=true;
   const transfer=smooth(clamp((stage.u-.35)/.28));
   gift.position.copy(lead);if(stage.actors.every(a=>a.visible))gift.position.lerp(hb,transfer);gift.position.y+=.04;gift.scale.setScalar(.88);
  }
  if(action==='hope'||action==='waiting'){
   lotusProp.visible=true;
   lotusProp.position.set(stage.center.x,3.18+.14*sin(t*2.4),stage.center.z-.20);
   lotusProp.scale.setScalar(pop*1.02);
   lotusProp.rotation.y=t*.7;
  }
  if(action==='lantern'||action==='search'){lantern.visible=true;lantern.position.copy(lead);lantern.position.y-=.21;lantern.scale.setScalar(.78);lantern.rotation.z=.09*sin(t*3);}
  if(action==='umbrella'){umbrella.visible=true;umbrella.position.set(lead.x+.22,2.98,lead.z-.10);umbrella.scale.setScalar(1.08);umbrella.rotation.z=.035*sin(t*2);}
  if(action==='letter'){
   letter.visible=true;const transfer=smooth(clamp((stage.u-.35)/.28));
   letter.position.copy(lead);if(stage.actors.every(a=>a.visible))letter.position.lerp(hb,transfer);letter.position.y+=.04;
   letter.rotation.set(.08,mix(.42,-.42,transfer),.04*sin(t*2.2));
  }
  if(action==='waiting'&&location==='station'){sign.visible=true;sign.position.set(-3.4,0,-2.25);}
  if(action==='pump'){pump.visible=true;pump.position.set(-.05,0,.05);pumpRod.position.y=.99+.13*sin(b*TAU);}
  if(action==='family'){family.forEach((p,i)=>{p.q.visible=true;p.q.position.set((i?1:-1)*1.54,0,-1.8);p.q.rotation.y=i?-.22:.22;p.head.rotation.z=.04*sin(b*Math.PI);p.arms[0].upper.rotation.z=(i?.35:-.35)+.16*sin(b*TAU+i);});}
  if(action==='journey'||action==='farewell'){
   suitcase.visible=true;const carrier=action==='farewell'&&stage.actors[1].visible?couple[1]:stage.actors[0].visible?couple[0]:couple[1],outer=carrier.arms.find(a=>a.s===(carrier===couple[1]?1:-1));
   suitcase.position.copy((outer.hand||outer.fore).getWorldPosition(new T.Vector3()));suitcase.position.y-=.38;suitcase.rotation.y=carrier.q.rotation.y;suitcase.scale.setScalar(.78);
   if(location==='station'){sign.visible=true;sign.position.set(-3.45,0,-2.25);}
  }

  // Elevated 9:16 Hero Diorama Camera (shows circular plaza + bridge + temple + mountains + sky simultaneously!)
  const move=scene?.camera||'static',e=smooth(stage.u),intensity=(scene?.cameraIntensity??1)*(mood?.motion||1),close=shot==='close-up',wideShot=['wide','extreme-wide','overhead','full-shot'].includes(shot),tracking=shot==='tracking';
  let angle=(diorama?stage.angle*.45:stage.angle)+.04*sin(t*.42);
  let dist=wideShot?13.2:close?7.8:tracking?11.2:10.4;
  let lookY=close?1.95:wideShot?2.05:1.95;
  if(move==='push-in')dist-=.65*intensity*e;
  else if(move==='pull-out')dist+=.85*intensity*e;
  else if(move==='orbit')angle+=(e-.5)*.22*intensity;
  else if(move==='pan-left')angle-=.14*intensity*e;
  else if(move==='pan-right')angle+=.14*intensity*e;
  else if(move==='tilt-up')lookY+=.24*intensity*e;
  else if(move==='tilt-down')lookY-=.12*intensity*e;
  else if(move==='handheld')angle+=.012*sin(t*3);
  else if(move==='slow-pan')angle+=.06*sin(t*.5);
  else if(move==='tracking')angle+=(e-.5)*.12;
  else if(move==='truck-left')angle-=.26*e;
  else if(move==='truck-right')angle+=.26*e;
  else if(move==='whip-pan')angle+=(e-.5)*.46;
  else if(move==='dolly-zoom')dist+=.65*e;
  if(shot==='extreme-wide')dist+=2.5;
  const visible=stage.actors.filter(a=>a.visible);
  const span=visible.length>1?Math.abs((visible[1].x-visible[0].x)*cos(angle)-(visible[1].z-visible[0].z)*sin(angle)):0;
  dist=Math.max(dist,(span+1.65)/(.91*2*Math.tan(21*Math.PI/180)*(w/h)));
  if(visible.length===1&&!wideShot){dist=Math.min(dist,close?6.8:7.8);if(visible[0].seat)lookY=1.50;}
  if(action==='family')dist=Math.max(dist,10.9);
  const center=stage.center;
  // Slightly higher diorama crane angle in outdoor temple plaza scenes (rises gently in twilight climax!)
  let camY=(diorama?(wideShot?5.2:close?3.4:4.35):(wideShot?3.8:close?2.8:3.1))+(twilight&&diorama?.65*e:0);
  if(shot==='low-angle')camY=1.45;
  if(shot==='high-angle')camY=6;
  if(shot==='overhead')camY=10.5;
  if(move==='crane-up'||move==='pedestal-up')camY+=e*(move==='crane-up'?3.2:1.3);
  if(move==='crane-down'||move==='pedestal-down')camY+=(1-e)*(move==='crane-down'?3.2:1.3);
  if(move==='aerial')camY+=4.5;
  const edit=stage.edit,p=edit?.strength||0,dir=edit?.direction||1,signOfEdit=edit?.side==='out'?1:-1;
  let roll=0,lateral=0;
  if(edit&&p>0){
   switch(edit.kind){
    case 'prop':dist*=1-p*.18;angle+=dir*signOfEdit*p*.12;roll=dir*p*.045;break;
    case 'whip':angle+=dir*signOfEdit*p*.67;lateral=dir*signOfEdit*p*3.2;dist*=1-p*.07;roll=dir*p*.15;break;
    case 'occlusion':angle+=dir*signOfEdit*p*.31;lateral=dir*signOfEdit*p*1.35;dist*=1-p*.10;break;
    case 'overhead':camY+=9.7*p;dist*=1-.40*p;angle+=dir*signOfEdit*p*.38;lookY=mix(lookY,.26,p);roll=dir*.13*p;break;
    case 'light':dist*=1-.19*p;lookY+=.4*p;break;
    case 'focus':dist*=1-.20*p;angle+=dir*signOfEdit*p*.09;lookY+=.10*p;break;
    case 'rain':dist*=1-.10*p;angle+=dir*signOfEdit*p*.17;lateral=dir*signOfEdit*p*.55;break;
   }
  }
  camera.aspect=w/h;camera.position.set(center.x+sin(angle)*dist,camY+.045*sin(t*.5),center.z+cos(angle)*dist);
  camera.lookAt(center.x+lateral,lookY,center.z);
  if(roll)camera.rotateZ(roll);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);

  if(edit?.kind==='prop'&&p>0){
   const [prop,modelWidth]=bridgeProps[edit.motif],held=prop.visible;
   const nominalDepth=7.5,aspect=camera.aspect,tan=Math.tan(camera.fov*Math.PI/360);
   let sx=-dir*signOfEdit*.62,sy=-1.30,startWidth=.15,startDepth=nominalDepth;
   let quat=camera.quaternion.clone().multiply(rotationQuat(.15,dir*signOfEdit*.46,-dir*.20));
   if(held){
    const projected=prop.position.clone().project(camera),local=camera.worldToLocal(prop.position.clone());
    sx=projected.x;sy=projected.y;startDepth=Math.max(.6,-local.z);
    startWidth=prop.scale.x*modelWidth/(2*startDepth*tan*aspect);quat=prop.quaternion.clone();
   }
   const depth=mix(startDepth,3.6,p),ndcX=mix(sx,0,p),ndcY=mix(sy,.04,p);
   const widthFraction=mix(startWidth,MOTIF_WIDTH[edit.motif],Math.pow(p,1.55));
   const scale=widthFraction*2*depth*tan*aspect/modelWidth;
   const localPos=new T.Vector3(ndcX*depth*tan*aspect,ndcY*depth*tan,-depth);
   prop.position.copy(camera.localToWorld(localPos));
   const target=camera.quaternion.clone().multiply(rotationQuat(.025,0,-dir*.045));
   prop.quaternion.copy(quat).slerp(target,p);prop.scale.setScalar(scale);prop.visible=true;
  }

  root.updateMatrixWorld(true);root.traverse(n=>n.shown=n.visible&&(!n.parent||n.parent.shown!==false));let index=0;
  if(renderer){
   for(const item of items){
    if(!item.parent.shown)continue;
    mx.multiplyMatrices(item.parent.matrixWorld,item.m);
    mesh.setMatrixAt(index,mx);mesh.setColorAt(index++,item.color);
   }
   mesh.count=index;mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
  if(!renderer)return renderCPU(w,h,pal,setting);
  renderer.render(world,camera);
  return renderer.domElement;
 }
 return {render,mode:gpu?'3D voxel':'CPU 3D',dispose(){if(contacts.length){contacts[0].geometry.dispose();contacts[0].material.map.dispose();contacts.forEach(m=>m.material.dispose());}renderer?.dispose();}};
}

// Emergency 2.5D fallback updated to vibrant reference palette
function drawFallback(ctx,w,h,t,scene,style,b,stage){
 const setting=scene?.setting||'day',palette=scenePalette(setting),action=scene?.motion||'reflect',scale=w/540;ctx.save();ctx.scale(scale,scale);const W=540,H=h/scale;
 if(shot==='low-angle')camY=1.45;
  if(shot==='high-angle')camY=6;
  if(shot==='overhead')camY=10.5;
  if(move==='crane-up'||move==='pedestal-up')camY+=e*(move==='crane-up'?3.2:1.3);
  if(move==='crane-down'||move==='pedestal-down')camY+=(1-e)*(move==='crane-down'?3.2:1.3);
  if(move==='aerial')camY+=4.5;
  const edit=stage.edit,p=edit?.strength||0,dir=edit?.direction||1,side=edit?.side==='out'?1:-1;
 if(edit){ctx.translate(W*.5,H*.5);ctx.rotate(dir*p*(edit.kind==='whip'?.15:edit.kind==='overhead'?.10:.02));ctx.scale(1+p*(edit.kind==='focus'?.28:.12),1+p*.16);ctx.translate(-W*.5-dir*side*p*W*(edit.kind==='whip'?.36:.06),-H*.5-(edit.kind==='overhead'?H*.15*p:0));}
 for(let i=0;i<9;i++){let x=i*79-40,y=H*.46+sin(i*2.1)*40;ctx.fillStyle=i%2?'#7ab8db':'#b8e3fa';ctx.beginPath();ctx.moveTo(x-60,H*.76);ctx.lineTo(x+35,y);ctx.lineTo(x+120,H*.76);ctx.closePath();ctx.fill();}
 ctx.fillStyle=isTwilight(setting)?'#291a70':stage.location==='room'?'#cfa072':stage.location==='street'?'#647080':'#58c426';ctx.fillRect(0,H*.68,W,H*.32);
 // Circular plaza ellipse
 ctx.fillStyle=isTwilight(setting)?'#b085f5':'#f5ce82';ctx.beginPath();ctx.ellipse(270,H*.76,170,48,0,0,TAU);ctx.fill();
 function figure(x,y,girl,s){const swing=sin(b*Math.PI+s),dance=action==='dance',sad=action==='sad';ctx.save();ctx.translate(x,y-9*Math.abs(swing)*(dance?1:.3));ctx.rotate(sad?s*.07:swing*.025);const skin=girl?'#f5b482':'#e8a274',hair=girl?'#3b2235':'#d99c26',shirt=girl?'#e8386d':'#1da6a8';ctx.fillStyle='#243652';ctx.fillRect(-34,114,28,54);ctx.fillRect(6,114,28,54);ctx.fillStyle='#fff4d6';ctx.fillRect(-36,161,32,13);ctx.fillRect(4,161,32,13);ctx.fillStyle=shirt;ctx.fillRect(-43,34,86,83);for(let side of [-1,1]){ctx.save();ctx.translate(side*44,43);ctx.rotate(side*(.16+(dance?.7:.1)*Math.abs(swing)));ctx.fillStyle=shirt;ctx.fillRect(-12,0,24,44);ctx.fillStyle=skin;ctx.fillRect(-11,40,22,36);ctx.restore()}ctx.fillStyle=skin;ctx.fillRect(-15,15,30,23);ctx.fillRect(-52,-80,104,104);ctx.fillStyle=hair;ctx.fillRect(-55,-87,110,28);ctx.fillRect(-45,-100,87,18);ctx.fillRect(-56,-76,20,34);ctx.fillRect(38,-76,18,33);if(girl){ctx.fillRect(-61,-53,20,82);ctx.fillRect(41,-53,20,82)}for(let side of [-1,1]){ctx.fillStyle='#fff5e6';ctx.fillRect(side*25-13,-36,26,20);ctx.fillStyle='#1c1e2e';ctx.fillRect(side*25-5,-34,12,17);ctx.fillStyle='#ff7a8a';ctx.fillRect(side*34-8,-6,16,8)}ctx.fillStyle='#7a2638';ctx.fillRect(-14,6,28,sad?5:9);if(!sad){ctx.fillStyle='#fff5e0';ctx.fillRect(-10,7,20,4)}ctx.restore()}
 const yy=H*.716-174;stage.actors.forEach((p,i)=>{if(p.visible)figure(270+(p.x-stage.center.x)*84,yy+(p.z-stage.center.z)*13-(p.lift||0)*65,!!i,i?1:-1);});
 ctx.restore();
 if(edit?.kind==='prop'&&p>0){
  const size=w*mix(.12,MOTIF_WIDTH[edit.motif],Math.pow(p,1.55)),x=mix(w*(.5-dir*side*.30),w*.5,p),y=mix(h*1.20,h*.48,p);
  ctx.save();ctx.translate(x,y);ctx.rotate(-dir*.045);ctx.scale(size,size);ctx.fillStyle='#b86b35';ctx.fillRect(-.5,-.42,1,.84);
  ctx.fillStyle=edit.motif==='lantern'?'#ffe466':edit.motif==='heart'?'#ff3878':'#fff0cc';ctx.fillRect(-.44,-.36,.88,.72);ctx.restore();
 }
}

function drawMoodDetails(ctx,w,h,t,mood,key,location){
 ctx.save();
 const light=ctx.createRadialGradient(w*(mood.warmth>.55?.74:.18),h*.26,0,w*(mood.warmth>.55?.74:.18),h*.26,w*.88);
 light.addColorStop(0,mood.highlight+'38');light.addColorStop(1,mood.highlight+'00');
 ctx.globalCompositeOperation='screen';ctx.globalAlpha=.24+.14*mood.energy;ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
 if(['joy','gift','hope','love','memory'].includes(key)){
  const n=key==='joy'?24:14;
  for(let i=0;i<n;i++){
   const phase=(hsh(i+18)+t*(.08+.05*hsh(i+31))*mood.motion)%1;
   const x=w*(hsh(i+63)+.06*sin(t*.8+i)),y=h*(.10+.72*phase),r=w*(.004+.007*hsh(i+19));
   ctx.save();ctx.translate(x,y);ctx.rotate(t*(.6+hsh(i))+i);
   ctx.globalAlpha=(.30+.45*Math.sin(Math.PI*phase))*(.8+.2*mood.energy);
   ctx.fillStyle=['#ff8ac4','#ffe45e','#ffffff','#ff5992'][i%4];ctx.fillRect(-r,-r*.55,2*r,r*1.1);ctx.restore();
  }
 }
 if(key==='rain'){
  ctx.globalCompositeOperation='screen';
  for(let i=0;i<16;i++){
   const y=h*(.70+i*.017),x=w*hsh(i+6),r=w*(.035+.08*hsh(i+2));
   ctx.globalAlpha=.04+.04*hsh(i+70);ctx.fillStyle=i%3?'#a8dcff':'#ffe4a6';ctx.fillRect(x-r,y,r*2,Math.max(1,w*.005));
  }
 }
 ctx.restore();
}

function drawEditEffect(ctx,canvas,buffer,bctx,w,h,t,e){
 const p=e.strength;if(p<.006)return;const dir=e.direction,side=e.side==='out'?1:-1;
 const sample=(small=9)=>{const dw=Math.max(24,Math.round(w/small)),dh=Math.max(24,Math.round(h/small));if(buffer.width!==dw||buffer.height!==dh){buffer.width=dw;buffer.height=dh}bctx.clearRect(0,0,dw,dh);bctx.imageSmoothingEnabled=true;bctx.drawImage(canvas,0,0,w,h,0,0,dw,dh);};
 ctx.save();
 switch(e.kind){
  case 'whip':{
   sample(7);ctx.imageSmoothingEnabled=true;
   for(let i=-2;i<=2;i++){ctx.globalAlpha=.10*p;ctx.drawImage(buffer,i*w*.085*p,0,w,h);}
   ctx.globalAlpha=.16*p;const g=ctx.createLinearGradient(0,0,w,0);g.addColorStop(0,'#181d3300');g.addColorStop(.45,e.tone+'66');g.addColorStop(1,'#181d3300');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   break;}
  case 'occlusion':{
   const x=w*.5-dir*side*(1-p)*w*1.34,width=w*1.18,colors=e.material==='wood'?['#6b3f24','#8f5932','#b87a48']:e.material==='stone'?['#5e6d7a','#8295a1','#b0bec4']:['#248030','#3eb035','#6ed645'];
   const left=x-width/2,g=ctx.createLinearGradient(left,0,left+width,0);
   g.addColorStop(0,colors[0]);g.addColorStop(.37,colors[1]);g.addColorStop(.85,colors[0]);g.addColorStop(1,colors[2]);ctx.fillStyle=g;ctx.fillRect(left,0,width,h);
   for(let i=0;i<11;i++){ctx.globalAlpha=.22;ctx.fillStyle=colors[i%3];ctx.fillRect(left+i*width/11,0,width*.043,h);}
   break;}
  case 'overhead':{
   sample(10);ctx.globalAlpha=.24*p;ctx.drawImage(buffer,0,0,w,h);ctx.globalAlpha=.12*p;ctx.fillStyle=e.tone;ctx.fillRect(0,0,w,h);break;}
  case 'light':{
   const r=w*(.24+p*1.8),x=w*(.5-dir*side*(1-p)*.50),y=h*.40;
   const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff8d6');g.addColorStop(.48,e.tone);g.addColorStop(1,e.tone+'00');
   ctx.globalCompositeOperation='screen';ctx.globalAlpha=.95*Math.pow(p,1.35);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   break;}
  case 'focus':{
   sample(15);ctx.imageSmoothingEnabled=true;ctx.globalAlpha=p*.90;ctx.drawImage(buffer,0,0,w,h);
   const g=ctx.createRadialGradient(w*.5,h*.45,w*.08,w*.5,h*.45,w*.9);g.addColorStop(0,e.tone+'00');g.addColorStop(1,e.tone+'bb');ctx.globalAlpha=.40*p;ctx.fillStyle=g;ctx.fillRect(0,0,w,h);break;}
  case 'rain':{
   sample(12);ctx.globalAlpha=.48*p;ctx.drawImage(buffer,0,0,w,h);
   ctx.globalAlpha=.62*p;const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#3b6999');g.addColorStop(.6,'#a8d8f0');g.addColorStop(1,'#1f436e');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   for(let i=0;i<32;i++){const x=w*hsh(i+1),y=h*((hsh(i+53)+t*.32)%1),ww=w*(.004+.018*hsh(i+31));ctx.globalAlpha=.4*p;ctx.fillStyle='#dff7ff';ctx.fillRect(x,y,ww,h*(.04+hsh(i+24)*.24));}
   break;}
  case 'prop':{
   ctx.globalCompositeOperation='screen';ctx.globalAlpha=.14*p;
   const g=ctx.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,w*.67);g.addColorStop(0,e.tone);g.addColorStop(1,e.tone+'00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);break;}
 }
 ctx.restore();
}

export function createRenderer(canvas,onMode=()=>{}){
 const ctx=canvas.getContext('2d',{alpha:false});let three=null;
 const dof=document.createElement('canvas'),dofCtx=dof.getContext('2d'),editBuffer=document.createElement('canvas'),editCtx=editBuffer.getContext('2d');
 try{three=create3D();onMode(three.mode)}catch(e){onMode('2.5D');console.warn('WebGL fallback',e.message)}
 function draw(t,scene,style,analysis,width=450,instant=false,prior=null,edit=null){
  const w=width,h=Math.round(w*16/9);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const visual=scene?.key==='instrumental'&&prior&&prior.key!=='instrumental'?{...prior,blockStart:prior.start,blockEnd:prior.end}:scene;
  const setting=visual?.setting||(style==='city'?'night':'day'),effective=setting;
  const beat=(t-(analysis?.offset||0))/(analysis?.beat||.6);
  const energy=analysis?.energy?.length?analysis.energy[clamp(Math.floor(t/analysis.duration*analysis.energy.length),0,analysis.energy.length-1)]:.45;
  const shifted=visual?.emotionShift&&t<(visual.start+(visual.end-visual.start)*visual.emotionShift.at)?SCENES[visual.emotionShift.from]:null;
  const s={...visual,setting:shifted?.setting||effective,emotionShift:null,...(shifted?{key:shifted.key,motion:shifted.motion,face:shifted.face}:{})};
  const mood=moodAt(s.promptMood||s.key,t,analysis,s.energy);
  const stage={...stagingAt(s,style,t,beat,energy,visual===scene?prior:null),edit,mood};
  sky(ctx,w,h,s.setting,t,style);
  if(three){
   try{
    const picture=three.render(t,w,h,s,style,beat,energy,stage,prior);
    ctx.save();
    // Crisp, vivid reference-style color punch
    ctx.filter=isTwilight(s.setting)?'saturate(1.26) contrast(1.08)':'saturate(1.28) contrast(1.07)';
    ctx.drawImage(picture,0,0);
    ctx.restore();
   }catch(e){
    console.warn('3D render failed',e);three.dispose();three=null;onMode('2.5D');
    drawFallback(ctx,w,h,t,s,style,beat,stage);
   }
  }else drawFallback(ctx,w,h,t,s,style,beat,stage);
  const shot=stage.shot;
  // Subtle edge softness (keeps voxel crispness high like reference video while preserving aligned DOF crop)
  const blurAlpha=shot==='close-up'?.14:shot==='over-shoulder'?.10:shot==='wide'?.03:.06;
  if(blurAlpha>0){
   const dw=Math.max(32,Math.round(w/4)),dh=Math.max(32,Math.round(dw*16/9));
   if(dof.width!==dw||dof.height!==dh){dof.width=dw;dof.height=dh}
   dofCtx.imageSmoothingEnabled=true;dofCtx.clearRect(0,0,dw,dh);dofCtx.drawImage(canvas,0,0,w,h,0,0,dw,dh);
   ctx.save();
   for(const [f0,fh,mul] of [[0,.11,1],[.11,.07,.55],[.18,.05,.22],[.77,.05,.22],[.82,.07,.55],[.89,.11,1]]){
    ctx.globalAlpha=blurAlpha*mul;ctx.drawImage(dof,0,dh*f0,dw,dh*fh,0,h*f0,w,h*fh);
   }
   ctx.restore();
  }
  const emo=s.promptMood||s.key;
  drawGrade(ctx,w,h,emo,s.setting,mood);
  drawAtmosphere(ctx,w,h,t,s.setting,stage.location==='street'?'city':stage.location==='hill'?'valley':'railway',s.motion||'reflect',mood.energy,shot);
  drawMoodDetails(ctx,w,h,t,mood,emo,stage.location);
  if(s.setting==='rain'){
   ctx.save();ctx.strokeStyle='#dcf4ff90';ctx.lineWidth=Math.max(1,w*.003);
   for(let i=0;i<100;i++){let x=((i*73.137-t*78)%w+w)%w,y=((i*123.899+t*h*.79)%h);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-w*.014,y+h*.035);ctx.stroke();}
   ctx.restore();
  }
  const glow=scene?.emotionShift&&t<(scene.start+(scene.end-scene.start)*scene.emotionShift.at)?SCENES[scene.emotionShift.from]?.motion:s.motion;
  if(glow==='lantern'||glow==='love'||glow==='hope'||glow==='pump'){
   let x=w*.50,y=h*.48,r=w*.42;ctx.save();
   const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,glow==='love'?'#ff99cc38':'#ffea7848');g.addColorStop(1,'#ffffff00');
   ctx.globalCompositeOperation='screen';ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
  }
  // Light clean vignette so the bright grass/lotus pond edges stay vivid
  const vignette=ctx.createRadialGradient(w*.5,h*.48,w*.42,w*.5,h*.48,h*.78);
  vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#140c2e28');
  ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
  if(edit)drawEditEffect(ctx,canvas,editBuffer,editCtx,w,h,t,edit);
  if(scene?.text&&t>=scene.start&&t<scene.end)drawPixelLyrics(ctx,scene.text,t,{...scene,start:scene.lyricStart??scene.start,end:scene.lyricEnd??scene.end},w,h);
  return canvas;
 }
 return {draw,get mode(){return three?.mode??'2.5D'},dispose(){three?.dispose()}};
}
