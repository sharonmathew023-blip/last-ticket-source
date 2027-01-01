import {SCENES,clamp,mix,smooth} from './director.mjs';
import {drawPixelLyrics} from './pixel-font.mjs';
import {stagingAt} from './staging.mjs';
import {moodAt} from './mood.mjs';
import {MOTIF_WIDTH} from './transitions.mjs';
import {referenceModels} from './reference-models.mjs';
const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos;
const moods={
 day:['#77b9dc','#f8eac8','#7da8a7','#3c7466','#d5d2a5'],
 night:['#111a39','#4c4d79','#263851','#223a4c','#a0a7d4'],
 gold:['#79b9d5','#ffd493','#b8916d','#68926d','#ffe7b7'],
 blue:['#35466d','#9caac4','#566f82','#495c72','#cbd9ed'],
 rain:['#283c5a','#73869c','#4d687b','#385965','#d2d7ed'],
 sunset:['#795a9f','#ffc39a','#a47088','#546a70','#ffd8a8'],
 dream:['#6653a3','#e1b7e9','#8e7cb9','#668c91','#f5d9fd']
};
let seed=1;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function sky(ctx,w,h,setting,t,style){
 const palette=moods[setting]||moods.day,g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,palette[0]);g.addColorStop(.55,palette[1]);g.addColorStop(1,palette[2]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 const night=setting==='night'||setting==='dream';const x=w*.77,y=h*.22,r=w*.1;
 if(setting!=='rain'&&setting!=='blue'){let halo=ctx.createRadialGradient(x,y,r*.28,x,y,r*2.2);halo.addColorStop(0,night?'#ffffff55':'#fff8c377');halo.addColorStop(1,'#ffffff00');ctx.fillStyle=halo;ctx.fillRect(x-r*2.2,y-r*2.2,r*4.4,r*4.4);ctx.fillStyle=night?'#fff1d4':'#fff1bb';ctx.beginPath();ctx.arc(x,y,r*.72,0,TAU);ctx.fill();}
 if(!night&&setting!=='rain'&&setting!=='blue'){
  ctx.save();const u=w*.012;
  for(let i=0;i<4;i++){const x=((i*.31+t*.006)%1.35-.17)*w,y=h*(.22+i%2*.09),shape=['..####..','.######.','########','########','..####..'];ctx.globalAlpha=.30+i*.08;
   for(let j=0;j<shape.length;j++)for(let k=0;k<shape[j].length;k++)if(shape[j][k]==='#'){ctx.fillStyle=j<2?'#fff8e8':'#d9e5dc';ctx.fillRect(Math.round(x+k*u*1.7),Math.round(y+j*u),Math.ceil(u*1.7),Math.ceil(u));}}
  ctx.restore();
 }
 if(night){for(let i=0;i<42;i++){let x=((i*137.23)%97)/97*w,y=((i*67.97)%100)/100*h*.48;ctx.globalAlpha=.3+.4*(.5+.5*sin(t*2+i*2));ctx.fillStyle='#fbf7e4';const s=Math.max(1,w*.003*(i%4===0?2:1));ctx.fillRect(x,y,s,s);}ctx.globalAlpha=1;}
}
const scenePalette=setting=>moods[setting]||moods.day;
const emotionGrade={
 love:['#ff9db5','#7a2e58'],joy:['#ffe38a','#b56a28'],sorrow:['#6c92d6','#14213f'],rain:['#7ab0e6','#13283f'],farewell:['#ffb27a','#3b2c4f'],waiting:['#ffc78f','#2f3f5d'],memory:['#e7c4ff','#4b3a78'],dark:['#6c6bc4','#0b1028'],conflict:['#ff8a7a','#3a1a2e'],hope:['#ffd891','#b46d45'],gift:['#ffb98f','#7d304d'],letter:['#ffe0a6','#4b4a70'],family:['#ffd5b0','#4d3c3e'],light:['#ffe9a8','#8a6332'],journey:['#9bd7e6','#26445f'],fuel:['#ffd08a','#4a3540'],shy:['#ffc0ba','#5b416a'],reflect:['#c7d4ef','#34415d'],instrumental:['#a8c7d8','#26364d']
};
const hsh=n=>{const x=sin(n*12.9898)*43758.5453;return x-Math.floor(x)};
function drawGrade(ctx,w,h,key,setting,mood){
 const g=emotionGrade[key]||emotionGrade.reflect,alpha=(setting==='night'||setting==='dream'?.37:.28)*(mood?.light||1),grad=ctx.createLinearGradient(0,0,0,h);
 grad.addColorStop(0,g[0]);grad.addColorStop(.54,'#ffffff00');grad.addColorStop(1,g[1]);
 ctx.save();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=alpha;ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);ctx.restore();
}
function drawAtmosphere(ctx,w,h,t,setting,style,action,energy,shot){
 const night=setting==='night'||setting==='dream',wide=shot==='wide'||shot==='medium';
 // Soft contact shadow under the characters.
 const gx=w*.5,gy=h*.744,gw=w*(action==='love'||action==='umbrella'?.27:.35);
 const sh=ctx.createRadialGradient(gx,gy,0,gx,gy,gw);sh.addColorStop(0,'#0d13224a');sh.addColorStop(.6,'#0d132228');sh.addColorStop(1,'#0d132200');
 ctx.save();ctx.translate(gx,gy);ctx.scale(1,h*.045/gw);ctx.translate(-gx,-gy);ctx.fillStyle=sh;ctx.beginPath();ctx.arc(gx,gy,gw,0,TAU);ctx.fill();ctx.restore();
 // Low horizon mist keeps depth layers separated.
 for(let i=0;i<3;i++){const y=h*(.56+i*.035),a=.05+.025*sin(t*.35+i*1.7);ctx.save();ctx.globalAlpha=a;const mist=ctx.createLinearGradient(0,y-h*.08,0,y+h*.08);mist.addColorStop(0,'#ffffff00');mist.addColorStop(.5,night?'#8fa4df':'#e8f0e2');mist.addColorStop(1,'#ffffff00');ctx.fillStyle=mist;ctx.fillRect(0,y-h*.08,w,h*.16);ctx.restore();}
 // Warm light shafts in golden and sunrise scenes.
 if(['gold','sunset','day'].includes(setting)){for(let i=0;i<3;i++){ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.055+.02*sin(t*.25+i);ctx.fillStyle=i===1?'#ffe6ad':'#fff2cf';ctx.beginPath();ctx.moveTo(w*(.74+i*.04),0);ctx.lineTo(w*(.96+i*.04),0);ctx.lineTo(w*(.42-i*.12),h*.82);ctx.lineTo(w*(.22-i*.12),h*.82);ctx.closePath();ctx.fill();ctx.restore();}}
 // Dust motes and drifting petals in the light.
 for(let i=0;i<26;i++){const sp=7+hsh(i+9)*17,x=((hsh(i)*w+t*sp)%w+w)%w,y=h*(.10+hsh(i+3)*.62)+sin(t*.45+i*1.3)*h*.014,size=Math.max(1,w*(.0016+hsh(i+7)*.0022));ctx.globalAlpha=.07+.16*(.5+.5*sin(t*1.3+i*2.1));ctx.fillStyle=night?'#d5e2ff':'#fff0ca';ctx.fillRect(x,y,size,size);}
 ctx.globalAlpha=1;
 if(night){for(let i=0;i<18;i++){const x=((hsh(i+21)*w+t*(3+hsh(i+5)*5))%w+w)%w,y=h*(.12+hsh(i+31)*.55)+sin(t*.7+i)*h*.016,r=Math.max(1.4,w*.0045*(.7+.5*hsh(i+11))),a=.16+.44*(.5+.5*sin(t*1.6+i*1.9));ctx.globalAlpha=a;ctx.fillStyle=i%3?'#fff1a6':'#d7ecff';ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}ctx.globalAlpha=1;}
 if(style==='valley'||setting==='gold'||setting==='sunset'){for(let i=0;i<11;i++){const x=((hsh(i+41)*w+t*(9+hsh(i+13)*11))%w+w)%w,y=h*(.22+hsh(i+17)*.5)+sin(t*.8+i*2)*h*.02,a=.25+.3*sin(t*1.1+i*1.7);if(a<=0)continue;ctx.save();ctx.globalAlpha=Math.min(.6,a);ctx.translate(x,y);ctx.rotate(t*.6+i+hsh(i)*TAU);ctx.fillStyle=i%3?'#ffd28a':'#e98f8b';ctx.fillRect(-w*.006,-w*.003,w*.012,w*.006);ctx.restore();}}
 if(style==='city'){ctx.save();ctx.globalAlpha=.10+.03*sin(t*.3);ctx.fillStyle='#aab8e0';for(let i=0;i<3;i++){const y=h*(.52+i*.07)+sin(t*.2+i)*6;ctx.fillRect(0,y,w,h*.012);}ctx.restore();}
 if(setting==='rain'){ctx.save();ctx.strokeStyle='#d8efff99';ctx.lineWidth=Math.max(1,w*.0024);for(let i=0;i<18;i++){const p=(t*(1.3+hsh(i+7))+hsh(i+3))%1,x=w*(.08+hsh(i+51)*.84),y=h*(.69+hsh(i+57)*.06);if(p>.35)continue;ctx.globalAlpha=(1-p/.35)*.5;ctx.beginPath();ctx.ellipse(x,y,w*(.008+p*.014),h*.004+p*.006,0,0,Math.PI*2);ctx.stroke();}ctx.restore();}
 if(energy>.72&&wide){ctx.save();ctx.globalAlpha=.05+.04*energy;ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);ctx.restore();}
}
function create3D(){
 const T=window.THREE;if(!T)throw Error('3D library unavailable');
 let renderer=null;
 const gpuCanvas=document.createElement('canvas'),softwareCanvas=document.createElement('canvas'),softwareCtx=softwareCanvas.getContext('2d');
 try{const gl=gpuCanvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});if(gl){renderer=new T.WebGLRenderer({canvas:gpuCanvas,context:gl,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.setSize(450,800,false)}}catch(e){console.warn('Using CPU 3D renderer',e.message)}
 const gpu=!!renderer;
 const world=new T.Scene(),camera=new T.PerspectiveCamera(40,9/16,.1,120),root=new T.Group(),items=[];
 const hemi=new T.HemisphereLight(0xfff0dd,0x596d8c,2.5),sun=new T.DirectionalLight(0xffe1ab,2.5),fill=new T.DirectionalLight(0x9eb8ff,.55);sun.position.set(-5,9,6);fill.position.set(6,4,-6);world.add(hemi,sun,fill);world.fog=new T.Fog(0x97b9b7,22,62);
 const C=new Map();function col(c){if(!C.has(c))C.set(c,new T.Color(c));return C.get(c)}
 function group(parent=root,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 function box(parent,x,y,z,w,h,d,color,angle=0){if(color[0]!=='#')color='#'+color;const m=new T.Matrix4().makeRotationZ(angle);m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z);const item={parent,m,color:col(color),rgb:[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16)],seed:items.length+1};items.push(item);return item}
 function voxelHeart(parent,s=.15,color='#ef5378'){const p=['0110110','1111111','1111111','0111110','0011100','0001000'];p.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')box(parent,(x-3)*s,(2.5-y)*s,0,s*.98,s*.98,s*.85,color)}));}
 function blockTree(parent,x,y,z,h,c='#3a8b63'){
  const q=group(parent,x,y,z);box(q,0,h*.27,0,h*.15,h*.57,h*.15,'#805136');
  const tones=['#2b7852','#3b9960','#65b760','#96cb63','#b8d873'];
  for(let i=0;i<5;i++){let f=1-i*.145,w=h*.63*f;box(q,0,h*(.41+i*.135),0,w,h*.155,w,tones[i]);if(i<4)box(q,0,h*(.385+i*.135),0,w*1.12,h*.075,w*.71,c);}
 }
 function makeCharacter(girl=false,parent=root){
  const q=group(parent),hips=group(q,0,.94,0),torso=group(hips,0,.02,0),head=group(torso,0,1.22,.02);
  const skin=girl?'#f0ab7b':'#de956b',shadow=girl?'#c17b55':'#b97655',hair=girl?'#352535':'#3c2c27',shirt=girl?'#db6082':'#4fa6aa',trim=girl?'#eea0a7':'#b4dbd7',pants=girl?'#73486c':'#36475b';
  box(torso,0,.43,0,.76,.88,.48,shirt);box(torso,0,.57,.253,.33,.35,.04,trim);box(torso,0,.12,0,.8,.14,.52,pants);box(torso,0,.95,0,.28,.21,.29,skin);
  for(let s of [-1,1]){box(torso,s*.29,.42,.251,.08,.59,.03,trim);box(torso,s*.27,.66,.275,.09,.10,.03,'#f8d89b');}
  box(head,0,.26,0,.83,.83,.73,skin);box(head,0,-.15,.025,.63,.18,.58,skin);box(head,0,.58,-.036,.9,.27,.82,hair);box(head,0,.77,-.055,.69,.15,.67,hair);box(head,-.25,.69,.28,.37,.23,.22,hair);box(head,.27,.67,.27,.28,.16,.25,hair);box(head,0,.24,-.37,.85,.59,.12,hair);
  for(let s of [-1,1]){box(head,s*.445,.26,-.02,.13,.20,.22,shadow);box(head,s*.35,.45,.345,.16,.18,.14,hair);box(head,s*.20,.31,.375,.22,.20,.035,'#ffefd9');box(head,s*.18,.31,.399,.103,.15,.04,'#232538');box(head,s*.20,.36,.423,.045,.045,.012,'#fff');box(head,s*.23,.06,.378,.17,.09,.02,'#ef8b86');box(head,s*.20,.46,.38,.23,.06,.02,hair,s*.09);}
  box(head,0,.20,.4,.14,.14,.125,shadow);
  const smile=group(head,0,-.015,.39);box(smile,0,0,0,.24,.073,.04,'#763747');box(smile,0,.018,.027,.19,.032,.02,'#fff1db');const frown=group(head,0,-.02,.39);box(frown,0,.045,0,.18,.047,.04,'#7d3b48');for(let s of [-1,1])box(frown,s*.08,.008,0,.06,.06,.04,'#7d3b48',s*-.4);
  if(girl){for(let s of [-1,1]){box(head,s*.42,.05,-.19,.19,.79,.29,hair);box(head,s*.43,-.48,-.15,.18,.56,.27,hair);box(head,s*.45,-.76,-.13,.21,.11,.28,trim);}box(head,-.31,.61,.36,.18,.15,.14,'#ffcc72');}
  else {box(head,-.26,.01,.38,.07,.06,.04,hair);box(head,.26,.01,.38,.07,.06,.04,hair);}
  const arms=[],legs=[];
  for(let s of [-1,1]){const upper=group(torso,s*.45,.78,0),fore=group(upper,0,-.43,0);box(upper,0,-.16,0,.26,.36,.29,shirt);box(upper,0,-.35,0,.21,.18,.23,skin);box(fore,0,-.15,.015,.21,.34,.22,skin);box(fore,0,-.34,.015,.26,.17,.26,skin);arms.push({upper,fore,s});
   const thigh=group(hips,s*.23,-.05,0),shin=group(thigh,0,-.44,0);box(thigh,0,-.2,0,.31,.43,.34,pants);box(shin,0,-.2,0,.27,.41,.3,pants);box(shin,0,-.43,.09,.33,.15,.49,girl?'#f4b76d':'#f0ddc9');legs.push({thigh,shin,s});}
  return {q,hips,torso,head,arms,legs,smile,frown,girl};
 }
 const {detailedCharacter,detailedLocomotive}=referenceModels({root,group,box,rng});
 const couple=[detailedCharacter(-1),detailedCharacter(1)];
 const train=detailedLocomotive();
 train.scale.set(1,.62,.95);
 const steam=[];for(let i=0;i<12;i++){const p=group(),side=i%2?1:-1;
  for(let j=0;j<4;j++){const x=(j%2-.5)*.21,y=(j>1?.13:0),z=(j%3-1)*.17,size=.18+(j%3)*.045;box(p,x,y,z,size*1.1,size,size,'#e5e7d7');}
  steam.push({p,side,phase:i/12});
 }
 const city=group(),valley=group(),hills=group(),road=group();seed=720;
 for(let row=0;row<7;row++){let z=-5-row*5;
  for(let s of [-1,1]){const x=s*(4.35+rng()*5);const buildingHeight=3.3+rng()*7,w=1.45+rng()*1.8;box(city,x,buildingHeight*.5-1,z,w,buildingHeight,2.5,['#293d62','#46477b','#5a4977','#284659'][row%4]);for(let j=0;j<Math.floor(buildingHeight/.65);j++)for(let k=-1;k<=1;k++)if(rng()>.25)box(city,x+k*.4,j*.61-.45,z+1.27,.20,.27,.06,rng()>.7?'#f1b96c':'#79a9bd');}
 }
 for(let i=0;i<9;i++){const z=-9-i*5;for(let s of [-1,1]){let x=s*(5.6+rng()*6),h=2.5+rng()*3.8;blockTree(valley,x,-1.15,z,h,i%2?'#438966':'#2f795f');}}
 for(let i=0;i<12;i++){let x=(i-5.5)*6.2,z=-27-rng()*15,h=4+rng()*8;for(let k=0;k<6;k++){let wi=7.5*(1-k*.125);box(hills,x,-1.6+h*(k+.5)/6,z,wi,h/6+0.03,3.4,k>3?'#91c8b4':'#559e94');}}
 box(road,0,-1.58,-10,30,.2,48,'#607c68');box(road,0,-1.43,-10,4.1,.12,48,'#4c5966');
 for(let i=0;i<26;i++){box(road,-1.45,-1.3,-22+i*1.75,.12,.13,1.72,'#bfc1ae');box(road,1.45,-1.3,-22+i*1.75,.12,.13,1.72,'#bfc1ae');box(road,0,-1.38,-22+i*1.75,3.6,.12,.19,'#826d5c');}
 // Moving voxel terrain: grass crusts, warm dirt, flowers and edge stones.
 const grassPalette=['#57a954','#67b956','#7bc456','#4da153','#91c85c'];
 for(let i=0;i<20;i++)for(let side of [-1,1])for(let j=0;j<5;j++){
  const x=side*(3.0+j*.98),z=-23+i*1.78,y=-1.37+Math.max(0,j-1)*.21+.10*sin(i*.7+j);
  box(road,x,y-.31,z,.97,.59,1.76,'#8f683e');
  box(road,x,y-.025,z,.98,.13,1.77,grassPalette[(i+j*3)%grassPalette.length]);
  if((i*7+j*13+(side>0?1:0))%8===0&&j<3){const stem=.21+.09*rng();box(road,x,y+.09+stem*.5,z,.07,stem,.07,'#388c40');box(road,x,y+.09+stem,z,.16,.15,.16,['#ffcb60','#ffe5bc','#e77b9a'][(i+j)%3]);}
 }
 const platform=group();box(platform,0,-.17,0,5.45,.3,3.1,'#9c9f9b');for(let i=0;i<11;i++)for(let j=0;j<6;j++)box(platform,(i-5)*.48,0,(j-2.5)*.48,.45,.04,.45,(i+j)%2?'#b5b1a6':'#a49d9d');for(let s of [-1,1]){box(platform,s*2.51,.06,0,.1,.12,2.98,'#f3b957');}
 // Every scene stands on its own grounded stage. The railway is now a location, not the floor.
 const sets={room:group(),station:group(),street:group(),garden:group(),hill:group(),courtyard:group()};
 const ground=(g,color)=>box(g,0,-.16,-5,30,.30,38,color);
 const stone='#b7aca0',wood='#b98054',darkWood='#684b43';
 function pathTiles(g,z0=-5,color1='#c2af92',color2='#ac9a80'){
  for(let i=0;i<9;i++)for(let j=0;j<4;j++)box(g,(j-1.5)*.91,-.015,z0+i*.96,.89,.07,.93,(i+j)%2?color1:color2);
 }
 function bed(g,x,z,color){
  box(g,x,.09,z,1.55,.20,1.5,'#8d694a');
  for(let i=0;i<5;i++){const xx=x-.55+(i%3)*.52,zz=z-.45+Math.floor(i/3)*.7,h=.23+(i%3)*.11;
   box(g,xx,h/2+.1,zz,.07,h,.07,'#408d4b');box(g,xx,h+.13,zz,.22,.13,.20,color);}
 }
 // Cozy interior, with window, doorway, wooden floor and furniture.
 const room=sets.room;ground(room,'#ad805f');
 for(let i=0;i<17;i++)box(room,(i-8)*.8,-.012,-1,.77,.065,15,i%2?'#cda676':'#ba8e61');
 box(room,0,2.8,-5.2,14,5.7,.35,'#e4c8a0');
 box(room,-7,2.8,-1.5,.35,5.7,7.6,'#c4a389');
 box(room,0,.15,-5.0,13.8,.25,.15,darkWood);
 // Large paned window, lit from outside.
 const windowG=group(room,-2.8,3.0,-4.95);
 box(windowG,0,0,0,3.1,2.18,.17,darkWood);box(windowG,0,0,.1,2.78,1.89,.1,'#8fb7ce');
 for(const x of [-.92,0,.92])box(windowG,x,0,.18,.055,1.9,.11,'#eedbc0');
 box(windowG,0,0,.18,2.8,.065,.11,'#eedbc0');
 box(windowG,0,-1.03,.27,3.26,.20,.47,'#aa7b54');
 box(room,3.8,1.48,-4.94,1.57,3.0,.21,darkWood);box(room,3.8,1.48,-4.79,1.29,2.8,.15,'#9c7456');box(room,3.39,1.35,-4.66,.12,.12,.12,'#e7bd68');
 // Sideboard, framed prints and bedside lamp.
 box(room,-3.65,.72,-3.7,2.0,1.42,.75,wood);box(room,-3.65,1.47,-3.7,2.12,.12,.85,darkWood);
 for(let i=0;i<3;i++){box(room,-4.3+.65*i,.75,-3.28,.52,.67,.05,'#986343');box(room,-4.3+.65*i,.8,-3.24,.16,.07,.09,'#e5c580');}
 box(room,-3.65,1.8,-3.7,.12,.64,.12,'#6f6256');box(room,-3.65,2.15,-3.7,.68,.42,.60,'#ffe4a0');
 for(let i=0;i<2;i++){box(room,.2+1.2*i,3.55,-4.95,.82,1.04,.10,darkWood);box(room,.2+1.2*i,3.55,-4.87,.68,.88,.04,i?'#87b7aa':'#c39e88');}
 // Station: the train now runs BEHIND the platform at ground level.
 const station=sets.station;ground(station,'#898c89');
 box(station,0,-.10,1,26,.20,7.4,'#aaa59a');
 for(let i=0;i<20;i++){box(station,(i-9.5)*1.25,.025,-2.45,1.20,.07,.27,'#e2bd61');}
 for(const z of [-5.8,-7.6])box(station,0,-.03,z,27,.12,.11,'#6d7379');
 for(let i=0;i<29;i++)box(station,(i-14)*.95,-.09,-6.7,.25,.12,2.3,'#74614f');
 for(const x of [-5.1,5.1]){box(station,x,2.0,-3.6,.22,4,.22,'#596164');box(station,x,4,-3.6,1.2,.18,1.0,'#c5b69c');}
 box(station,0,4.2,-3.75,10.4,.24,2.5,'#537b79');
 // Walkable street and fuel forecourt, not an abstract moving platform.
 const street=sets.street;ground(street,'#565e68');
 box(street,0,-.045,0,5.9,.08,26,'#626974');
 for(let i=0;i<14;i++){box(street,0,.008,-11+i*1.65,.13,.025,.82,'#cbc2a7');}
 for(const x of [-4.1,4.1]){box(street,x,.015,-3,2.3,.18,25,'#b3aba3');box(street,x>0?3:-3,.025,-3,.15,.22,24,'#d9c8a8');}
 const kiosk=group(street,4.7,0,-5.7);box(kiosk,0,1.25,0,2.7,2.5,2,'#b58c6c');box(kiosk,0,2.64,0,2.9,.3,2.2,'#486e72');box(kiosk,0,1.42,1.04,1.85,.98,.08,'#354e5e');box(kiosk,0,2.16,1.09,2.05,.26,.07,'#e3bd6c');
 const car=group(street,3.3,.0,-3.6);car.rotation.y=-.35;
 box(car,0,.55,0,1.72,.73,2.94,'#b86459');box(car,0,1.05,-.23,1.42,.66,1.55,'#cc836a');box(car,0,1.1,.57,1.28,.44,.08,'#7fa1b1');box(car,0,.63,1.49,1.6,.28,.06,'#abada1');
 for(const ss of [-1,1]){for(const zz of [-.91,.94]){box(car,ss*.85,.33,zz,.32,.67,.67,'#2b3540');box(car,ss*.99,.33,zz,.07,.34,.34,'#a3a3a0');}box(car,ss*.54,.71,1.52,.33,.22,.06,'#fff1c1');}
 // Leafy park path with flower beds and trees; an intimate place for conversations.
 const garden=sets.garden;ground(garden,'#65965e');pathTiles(garden,-4.8);
 for(const ss of [-1,1])for(let i=0;i<4;i++)bed(garden,ss*(2.55+(i%2)*.28),-3.6-i*1.65,i%2?'#f2c775':'#e8a5a7');
 blockTree(garden,-4.15,0,-2.8,4.2);blockTree(garden,4.5,0,-5.4,4.6);
 for(let i=0;i<6;i++){box(garden,-4.8+.85*i,.12,-5.5,.82,.24,.7,'#4d844f');}
 // Courtyard for memory/school scenes.
 const court=sets.courtyard;ground(court,'#b0a18d');
 for(let i=0;i<9;i++)for(let j=0;j<7;j++)box(court,(i-4)*1.1,-.01,(j-4)*1.1,1.07,.06,1.07,(i+j)%2?'#cfbd9c':'#bdb29e');
 box(court,0,2.3,-6,11,4.6,.6,'#dbbb94');box(court,0,4.7,-6,11.8,.34,1.1,'#967067');
 for(let i=0;i<5;i++){const x=(i-2)*2;box(court,x,2.65,-5.62,1.2,1.25,.13,'#78695c');box(court,x,2.65,-5.52,1.03,1.04,.07,'#8fb0b1');box(court,x,2.65,-5.45,.07,1.03,.07,'#c7aa85');}
 box(court,0,1.15,-5.62,1.35,2.3,.12,'#8a6c56');blockTree(court,-4.55,0,-2.8,4.2);
 // Scenic overlook for hope: grass, stone ledge and distant mountains.
 const hill=sets.hill;ground(hill,'#84a16d');pathTiles(hill,-5,'#c2b392','#aaa282');
 for(let i=0;i<12;i++){let x=(i-5.5)*.9;box(hill,x,.20,-4.85,.87,.4,.64,'#88928d');box(hill,x,.47,-4.85,.92,.15,.69,'#b0b5a5');}
 for(const ss of [-1,1]){bed(hill,ss*2.7,-3.3,'#f3d7a1');blockTree(hill,ss*5.2,0,-5.2,3.6);}
 // Layered original set dressing: every location has a distinct silhouette and foreground.
 const flowerTones=['#eeb780','#d96882','#f8d9aa','#9b83cc'];
 function tuft(g,x,z,h,flower=false){
  for(let k=0;k<3;k++){const xx=x+(k-1)*.13,hh=h*(.7+.15*k);box(g,xx,hh*.5,z,.095,hh,.095,k===1?'#769e43':'#467c48',k*.11-.11);}
  if(flower){box(g,x,h+.035,z,.18,.13,.17,flowerTones[Math.abs(Math.round(x*73+z*29))%4]);box(g,x,h+.1,z,.075,.06,.075,'#ffd565');}
 }
 function planter(g,x,z){
  box(g,x,.20,z,.68,.38,.68,'#aa7458');box(g,x,.42,z,.75,.13,.75,'#c58c63');box(g,x,.49,z,.61,.04,.61,'#644a39');
  box(g,x,.82,z,.11,.65,.12,'#597c45');
  for(let i=0;i<5;i++){const f=i*.8;box(g,x+.28*sin(f),.75+i*.14,z+.20*cos(f),.44,.25,.34,i%2?'#75a45d':'#4f8a55');}
 }
 // Woven floor runner, curtains, books and leaf silhouettes in the interior.
 for(let i=0;i<9;i++)for(const x of [-1.5,1.5])box(room,x,.027,-1.8+i*.40,.17,.025,.34,i%3?'#aa5f4d':'#e9b777');
 box(room,0,.018,-.19,2.90,.025,3.66,'#996c6d');for(let i=0;i<7;i++){box(room,-1.15+i*.38,.034,1.36,.25,.025,.16,'#dbb291');box(room,-1.15+i*.38,.034,-1.72,.25,.025,.16,'#dbb291');}
 for(const side of [-1,1])for(let i=0;i<5;i++)box(windowG,side*(1.45+i*.13),0,.34,.17,2.25,.16,i%2?'#c78b80':'#e6b19c');
 for(let i=0;i<7;i++)box(room,-4.32+i*.19,1.62+(i%3)*.06,-3.48,.16,.31+(i%3)*.12,.28,['#546f76','#af6e58','#e8bf72','#6d647a'][i%4],i%3*.025);
 planter(room,4.65,-2.8);planter(room,-4.8,-2.7);
 // Streets: floor borders, colorful shop windows and small hanging festival lights.
 for(const ss of [-1,1])for(let i=0;i<3;i++){
  const x=ss*5.2,z=-7-i*5.2;box(street,x,2.05,z,2.96,4.10,2.9,['#b68468','#8097a0','#bcaa84'][(i+(ss>0?1:0))%3]);
  box(street,x,2.48,z+1.49,2.65,.17,.12,'#e4bc73');
  for(let j=-1;j<=1;j++){box(street,x+j*.81,1.48,z+1.51,.69,1.6,.09,'#436474');box(street,x+j*.81,1.47,z+1.58,.07,1.6,.04,'#c5b69b');}
  for(let j=0;j<6;j++)box(street,x-1.23+j*.49,2.65,z+1.72,.47,.12,.72,j%2?'#ead0a3':'#8b4e62');
 }
 function stringLights(g,z,height,span=4.8){
  for(let i=0;i<15;i++){const x=(i-7)*span/7,y=height-.32*(1-(x/span)**2);box(g,x,y,z,span/7+.03,.032,.035,'#6c5a51');if(i%2===0){box(g,x,y-.15,z,.14,.22,.14,'#d9ad68');box(g,x,y-.16,z+.075,.10,.15,.02,['#ffca70','#e18b82','#8ec3bc'][(i/2)%3]);}}
 }
 stringLights(street,-3.8,4.8);stringLights(street,-9.5,5.1);stringLights(court,-4.2,4.4);
 for(const x of [-4.5,4.5]){planter(street,x,-2.2);planter(court,x,-1.8);}
 for(let i=0;i<12;i++){const x=(i-5.5)*.86;box(station,x,4.03,-2.40,.75,.14,.11,i%2?'#a6cfcc':'#73a4a0');box(station,x,4.12,-2.40,.76,.08,.11,'#d6bea0');}
 for(const ss of [-1,1])for(let i=0;i<8;i++){const z=-4.4-i*.93;box(station,ss*3.8,.04,z,.29,.10,.81,'#768384');}
 for(const g of [garden,hill]){
  for(const side of [-1,1])for(let i=0;i<24;i++){const x=side*(2.15+hsh(i+side*19)*2.7),z=2.3-hsh(i+53+side*32)*9.5;tuft(g,x,z,.23+hsh(i+77)*.37,i%3!==0);}
  for(const side of [-1,1])for(let i=0;i<4;i++){const x=side*(4.3+i*.59),z=1.5-i*2.02;box(g,x,.36,z,.82,.65,.75,i%2?'#54895d':'#639d61');box(g,x+.12,.75,z-.12,.60,.34,.59,'#81b470');}
 }
 // Separate rows of trees frame the garden and leave a clearer, layered horizon.
 blockTree(garden,-5.0,0,1.0,4.8,'#34734b');blockTree(garden,5.2,0,1.9,4.4,'#397d55');
 const heart=group();voxelHeart(heart,.13);const hearts=[];for(let i=0;i<8;i++){const p=group();voxelHeart(p,.055+(i%3)*.012,i%2?'#fa91a0':'#db4b70');hearts.push(p)}
 const lantern=group();box(lantern,0,.04,0,.37,.57,.37,'#c18e43');box(lantern,0,.04,.205,.27,.39,.08,'#fff19a');box(lantern,0,.04,-.205,.27,.39,.08,'#fff19a');box(lantern,0,.37,0,.40,.09,.40,'#cfa45b');box(lantern,0,-.28,0,.4,.09,.40,'#a97537');box(lantern,-.12,.48,0,.07,.19,.09,'#b18b53');box(lantern,.12,.48,0,.07,.19,.09,'#b18b53');box(lantern,0,.57,0,.29,.07,.09,'#b18b53');
 const umbrella=group();box(umbrella,0,-.82,0,.07,2.25,.08,'#624661');for(let i=-8;i<=8;i++)for(let j=-6;j<=6;j++){let d=Math.hypot(i,j*1.25);if(d<=8){let k=Math.floor((Math.atan2(j*1.25,i)+Math.PI)/TAU*8);box(umbrella,i*.155,.25*(1-d/8),j*.16,.16,.14,.165,['#e46e85','#f6a66a','#f6ca7f','#8fc7ad','#719ec8','#ac87d6','#e087b1','#f7b78a'][k%8]);}}
 const letter=group();box(letter,0,0,0,.54,.36,.105,'#f8e6bf');box(letter,-.12,-.04,.07,.31,.05,.03,'#d2a579',-.5);box(letter,.12,-.04,.07,.31,.05,.03,'#d2a579',.5);box(letter,0,.02,.08,.11,.10,.035,'#d4657f');
 const gift=group();box(gift,0,0,0,.48,.45,.48,'#de6478');box(gift,0,.253,0,.53,.085,.53,'#ef8394');box(gift,0,.02,0,.095,.54,.52,'#f9d075');box(gift,0,.02,0,.52,.54,.095,'#f9d075');for(let s of [-1,1])box(gift,s*.10,.34,0,.23,.075,.1,'#f9d075',s*.5);
 const clock=group();box(clock,0,0,0,.74,.74,.13,'#c79655');box(clock,0,0,.085,.61,.61,.05,'#fbe5bb');for(let i=0;i<12;i++)box(clock,sin(i*TAU/12)*.25,cos(i*TAU/12)*.25,.12,.035,.05,.02,'#745e53');const clockHand=group(clock,0,0,.14);box(clockHand,0,.13,0,.035,.26,.03,'#463b42');const clockHour=group(clock,0,0,.16);box(clockHour,0,.085,0,.055,.17,.03,'#64454c');
 const pump=group();box(pump,0,.31,0,.44,.63,.42,'#c67d48');box(pump,0,.12,0,.63,.13,.58,'#7e5d47');box(pump,0,.63,0,.18,.72,.20,'#f2c982');const pumpRod=group(pump,0,1.0,0);box(pumpRod,0,0,0,.69,.12,.13,'#6a4c47');box(pump,0,.4,.23,.25,.2,.03,'#f5e5c7');
 const family=[makeCharacter(false,root),makeCharacter(true,root)];family.forEach((p,i)=>{p.q.position.set((i?1:-1)*2.2,0,-2.25);p.q.scale.setScalar(.83);});
 const sign=group();box(sign,0,1,0,.13,2,.13,'#7f694c');box(sign,0,2.03,0,1.35,.49,.17,'#385865');box(sign,0,2.03,.1,1.19,.35,.05,'#e1ba78');for(let i=0;i<3;i++)box(sign,(i-1)*.27,2.03,.14,.19,.10,.035,'#765d4d'); sign.position.set(-2.15,.0,-1.6);
 // Extra original voxel dressing: street lamps, fence posts, rocks, bench and luggage.
 const lamps=group();
 for(const [x,z] of [[-3.05,-2.5],[3.05,-2.5],[-3.25,-11],[3.25,-11]]){box(lamps,x,1.34,z,.11,5.36,.11,'#314455');box(lamps,x,4.07,z,.4,.1,.4,'#f4ca78');box(lamps,x+.24,4.07,z,.2,.08,.2,'#fff1b5');}
 const fence=group();for(let i=0;i<12;i++)for(const s of [-1,1]){box(fence,s*2.78,-.9,-22+i*2,.1,.92,.1,'#6d5b4a');if(i<11)box(fence,s*2.78,-.66,-21+i*2,.07,.085,2,'#8a755e');}
 const rocks=group();for(let i=0;i<7;i++){const x=(i%2?1:-1)*(3.5+rng()*2.1),z=-4-i*3.1;box(rocks,x,-1.08,z,.72+rng()*.5,.38+rng()*.2,.62,'#788b86');box(rocks,x-.18,-.88,z-.1,.34,.24,.3,'#96a59b');}
 const bench=group();box(bench,0,.46,0,1.9,.12,.5,'#9b6d48');box(bench,0,.86,0,1.9,.12,.1,'#9b6d48');box(bench,0,.66,-.22,1.9,.32,.09,'#9b6d48');for(const s of [-1,1]){box(bench,s*.82,.2,0,.12,.5,.45,'#574d47');box(bench,s*.82,.7,-.22,.1,.62,.1,'#574d47');}bench.position.set(1.62,0,-1.45);
 const suitcase=group();box(suitcase,0,0,0,.6,.7,.32,'#a46b4c');box(suitcase,0,.38,0,.64,.08,.36,'#d2a368');box(suitcase,0,.08,.17,.17,.19,.05,'#e9c26f');box(suitcase,0,.56,0,.25,.1,.08,'#59443b');box(suitcase,0,.64,0,.14,.09,.08,'#59443b');
 // Original framed keepsake: a little pixel landscape, not an imported image.
 const photo=group();
 box(photo,0,0,0,.64,.81,.10,'#9a674e');
 box(photo,0,.015,.06,.54,.70,.03,'#f2dbb5');
 box(photo,0,.055,.083,.46,.49,.02,'#7fadb9');
 box(photo,-.145,.18,.101,.09,.09,.015,'#f9d18d');
 for(let i=0;i<5;i++){box(photo,-.18+i*.09,-.12+i%2*.047,.105,.091,.14+i%2*.09,.02,'#60927c');}
 box(photo,0,-.23,.095,.46,.09,.02,'#d6b38a');
 const rotationHelper=new T.Group();
 const rotationQuat=(x,y,z)=>{rotationHelper.rotation.set(x,y,z);return rotationHelper.quaternion;};
 const bridgeProps={heart:[heart,.91],lantern:[lantern,.40],letter:[letter,.54],gift:[gift,.53],suitcase:[suitcase,.64],clock:[clock,.74],photo:[photo,.64]};
 const props=[photo,heart,lantern,umbrella,letter,gift,clock,pump,sign,lamps,fence,rocks,bench,suitcase,...hearts,...family.map(c=>c.q)];
 // Procedural nearest-neighbor texels, without external game textures.
 const tile=document.createElement('canvas');tile.width=tile.height=16;const tc=tile.getContext('2d');
 let ts=1987;const texRand=()=>((ts=Math.imul(ts,1664525)+1013904223>>>0)/4294967296);
 tc.fillStyle='#f7f7f7';tc.fillRect(0,0,16,16);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){const v=texRand();if(v>.47){let q=v>.87?255:Math.round(225+v*21);tc.fillStyle='rgb('+q+','+q+','+q+')';tc.fillRect(x,y,1,1)}}
 const texture=new T.CanvasTexture(tile);texture.magFilter=T.NearestFilter;texture.minFilter=T.NearestFilter;texture.generateMipmaps=false;
 const contacts=[];
 if(gpu&&T.PlaneGeometry&&T.MeshBasicMaterial&&T.Mesh){
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
  const g=shadowCanvas.getContext('2d'),halo=g.createRadialGradient(32,32,0,32,32,32);
  halo.addColorStop(0,'#0b1729a6');halo.addColorStop(.45,'#0b172966');halo.addColorStop(1,'#0b172900');g.fillStyle=halo;g.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(shadowCanvas),geo=new T.PlaneGeometry(1,1);
  for(let i=0;i<2;i++){const m=new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.86}));m.rotation.x=-Math.PI/2;m.position.y=.055;world.add(m);contacts.push(m);}
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.87,metalness:0,map:texture}),items.length);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;world.add(mesh);const mx=new T.Matrix4();
 // Two-bone leg IK in the sagittal plane. The foot target is relative to the hip joint.
 function legIK(tz,ty,L1,L2){
  const D=clamp(Math.hypot(tz,ty),Math.abs(L1-L2)+.02,L1+L2-.004),down=Math.atan2(-tz,-ty);
  const alpha=Math.acos(clamp((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1)),knee=Math.acos(clamp((D*D-L1*L1-L2*L2)/(2*L1*L2),-1,1));
  return {thigh:down-alpha,shin:knee};
 }
 function poseState(p,action,t,b,u,face='',energy=.5,start=0,block=null){
  const s=p.girl?1:-1,beat=sin(b*TAU),step=sin(b*Math.PI+s),dance=action==='dance',joy=dance||action==='hope',sad=action==='sad',shy=action==='shy',love=action==='love',leave=action==='farewell',refuse=action==='refuse',waiting=action==='waiting',pumpMode=action==='pump',rain=action==='umbrella',present=['gift','letter'].includes(action),memory=action==='memory';
  const walking=['journey','search','rainwalk'].includes(action),running=walking&&action==='journey'&&energy>.78,sitting=block?.seat?1:waiting?smooth(clamp((t-start)/.55)):0,amplitude=dance?.10:joy?.025:0;
  let x=s*(love?(p.reference?.87:.66):rain?(p.reference?.86:.71):refuse?1.46:1.08);
  if(leave)x+=s*(p.girl?u*.85:0);if(shy&&!p.girl)x-=.15;if(pumpMode&&!p.girl)x-=.37;if(walking)x+=.02*sin(b*Math.PI+s);
  const gaitPhase=walking?(running?b*TAU:b*Math.PI):dance?b*TAU:0,swPhase=gaitPhase+(p.girl?.35:0),moving=walking||dance;
  const y=(moving?(running?.09:dance?.10:.038)*Math.abs(Math.sin(swPhase)):amplitude*Math.abs(step))*(1-sitting*.9)+(block?.lift||0);
  const scale=(p.reference?.77:1)*(memory?.82:1);
  const hipsY=(p.reference?1.213:.94)-sitting*(p.reference?.48:.42)-(sad?.085:pumpMode&&!p.girl?.12:0);
  const torsoX=(sad?.21:pumpMode&&!p.girl?.26:.035*beat)+sitting*.13+.012*sin(t*1.4+(p.girl?.8:0));
  const torsoY=leave&&p.girl?.35:refuse?s*.28:love?-s*.13:0,torsoZ=(sad?s*.12:refuse?s*.13:step*.06*(dance?1:.35))+sitting*.02;
  const headX=(sad?.30:waiting?-.14:shy?.09:face==='fear'?.30:face==='surprised'?-.06:.025*beat)+.018*sin(t*1.1+(p.girl?.5:0));
  const headY=shy?s*.30:love?-s*.23:leave&&p.girl?.4:face==='longing'?-s*.18:0;
  const headZ=step*.05*(1-sitting)+ (refuse?s*.07:0)+(face==='dreamy'?.10:face==='angry'?s*.05:0)+sitting*(p.girl?.12:-.05);
  const st={x:block?.x??x,y,z:block?.z??0,yaw:block?.yaw??0,scale,hipsY,torso:[torsoX,torsoY,torsoZ],head:[headX,headY,headZ],arms:[],legs:[]};
  for(const a of p.arms){const inside=a.s!==s;let z=a.s*(.20+(dance?.60:.07)*Math.abs(step)),r=-.05+step*a.s*(dance?.52:.09),fore=-.18;
   if(love&&inside){z=a.s*.40;r=-.88-.23*smooth(u);fore=-.24} if(love&&!inside){r=-.55*smooth(u);z=a.s*.12;fore=-.25}
   if(rain&&inside){z=a.s*.82;r=-.37;fore=-.86}
   if(leave&&!p.girl&&inside){z=a.s*(1.2+.36*beat);r=-.28;fore=-.83}
   if(present&&inside){const reaching=block?.role==='watch'?.18:.95;z=a.s*.28;r=-.24-reaching*.64;fore=-.26-reaching*.45}
   if(action==='lantern'&&inside){z=a.s*.25;r=-.83;fore=-.95} if(action==='wave'&&inside){z=a.s*.65;r=-2.32;fore=-.3-.45*Math.abs(beat)} if(action==='talk'||action==='helper'){r=-.52-.2*sin(t*2.0+a.s);fore=-.68;z=a.s*.28}
   if(pumpMode&&!p.girl){z=a.s*.28;r=-.62-.24*beat;fore=-.77}
   if(refuse&&inside){z=a.s*.85;r=-.4;fore=-.9}
   if(shy&&!p.girl&&inside){z=a.s*.61;r=-.89;fore=-1.35}
   if(joy&&!inside){z=a.s*(.87+.4*beat);r=-.27;fore=-.43}
   if(action==='search'){r=inside?-.94:-.35;z=a.s*.23;fore=inside?-.72:-.25} if(action==='rainwalk'&&inside&&!p.girl){r=-1.5;fore=-.8;z=a.s*.14} if(sad&&inside){r=-1.12;fore=-1.3;z=a.s*.22}
   if(walking){const ap=gaitPhase+(inside?Math.PI:0)+(p.girl?.35:0);if(action!=='search'&&!(action==='rainwalk'&&inside&&!p.girl)){r+=-.46*sin(ap)*(running?1.5:1);fore+=-.30*Math.max(0,sin(ap));z=a.s*.18;}}
   if(sitting>0&&!(sad&&inside)){r=mix(r,-.52-.05*sin(t*1.8+(p.girl?.7:0)),sitting);fore=mix(fore,-.60,sitting);z=mix(z,a.s*.16,sitting);}
   st.arms.push({ux:r,uz:z,fx:fore,fz:a.s*.12});
  }
  const L1=p.reference?.513:.44,L2=p.reference?.501:.41;
  for(const l of p.legs){
   let lift=0,tz=0;if(moving){const ph=gaitPhase+(l.s>0?Math.PI:0)+(p.girl?.35:0),sw=Math.max(0,sin(ph));lift=sw*(running?.27:dance?.095:.115);tz=Math.cos(ph)*(running?.42:dance?.20:.29);}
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
  const s=p.girl?1:-1,beat=sin(b*TAU),step=sin(b*Math.PI+s),dance=action==='dance',joy=dance||action==='hope',sad=action==='sad',shy=action==='shy',love=action==='love',refuse=action==='refuse',waiting=action==='waiting',memory=action==='memory';
  const hardFace=['sad','angry','tears','fear'].includes(face),softFace=['calm','dreamy','peaceful','longing'].includes(face),shyFace=face==='shy',surprised=face==='surprised';
  p.q.position.set(st.x,st.y,st.z);p.q.rotation.y=st.yaw||0;p.q.scale.setScalar(st.scale);p.hips.position.y=st.hipsY;p.torso.rotation.set(st.torso[0],st.torso[1],st.torso[2]);p.head.rotation.set(st.head[0],st.head[1],st.head[2]);
  p.smile.visible=!(sad||refuse||hardFace);p.frown.visible=sad||refuse||hardFace;
  if(p.reference){
   p.smile.scale.y=.72+.24*Math.abs(beat);p.blush.visible=love||shy||shyFace||face==='love';p.baby.visible=false;p.bag.visible=false;p.stub.visible=false;
   const blink=((t+(p.girl?.71:0))%3.8)<.11,tears=face==='tears'&&u>.55,eyeOpen=tears?0:softFace?.28:surprised?1.15:1;
   for(let i=0;i<2;i++){p.eyes[i].scale.y=(blink?.15:1)*eyeOpen;p.eyes[i].visible=!(love&&u>.56&&Math.abs(beat)>.87)&&!tears;p.closed[i].visible=!p.eyes[i].visible;p.brows[i].rotation.z=(i?1:-1)*(sad?.19:refuse||face==='angry'?.36:surprised?-.22:softFace?.04:-.08);}
   p.trails.forEach((braid,i)=>{braid.rotation.z=(i?1:-1)*.075+.12*step+.045*sin(t*2.2+i*1.8);braid.rotation.x=.045*sin(t*2.0+i*2.1);});
   if(p.blush.visible)p.blush.rotation.z=.018*sin(t*2.6);
   if(p.bag.visible)p.bag.rotation.z=.025*sin(t*2.2);
   if(p.stub.visible)p.stub.rotation.z=.035*sin(t*2.5);
  }else{p.smile.scale.y=.78+.22*Math.abs(beat);}
  for(let i=0;i<p.arms.length;i++){const a=p.arms[i],stA=st.arms[i];a.upper.rotation.set(stA.ux,0,stA.uz);a.fore.rotation.set(stA.fx,0,stA.fz);if(a.hand)a.hand.rotation.x=stA.fx*.12+.04*sin(t*1.9+i);}
  for(let i=0;i<p.legs.length;i++){const l=p.legs[i],stL=st.legs[i];l.thigh.rotation.set(stL.tx,0,stL.tz);l.shin.rotation.set(stL.sx,0,0);if(l.foot)l.foot.rotation.x=stL.fx;}
 }
 function pose(p,action,t,b,u,face='',energy=.5,start=0,block=null,prevAction=null,blend=0){
  let st=poseState(p,action,t,b,u,face,energy,start,block);
  if(prevAction&&prevAction!==action&&blend>0){const prev=poseState(p,prevAction,t,b,1,face,energy,start,block);st=mixPose(prev,st,1-blend);}
  applyPose(p,st,action,t,b,u,face,energy);
 }
 // CPU projection of the exact same articulated voxel scene, for devices
 // without a usable WebGL context. Only front-facing cube faces are painted.
 const corners=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
 const faces=[{ids:[4,5,6,7],axis:2,sign:1},{ids:[1,0,3,2],axis:2,sign:-1},{ids:[5,1,2,6],axis:0,sign:1},{ids:[0,4,7,3],axis:0,sign:-1},{ids:[7,6,2,3],axis:1,sign:1},{ids:[0,1,5,4],axis:1,sign:-1}];
 const vp=new T.Matrix4(),pm=new T.Matrix4();
 function renderCPU(w,h,pal,setting){
  if(softwareCanvas.width!==w||softwareCanvas.height!==h){softwareCanvas.width=w;softwareCanvas.height=h}
  const g=softwareCtx;g.clearRect(0,0,w,h);vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);const polygons=[];
  const fog=[parseInt(pal[2].slice(1,3),16),parseInt(pal[2].slice(3,5),16),parseInt(pal[2].slice(5,7),16)];
  for(const item of items){if(!item.parent.shown)continue;mx.multiplyMatrices(item.parent.matrixWorld,item.m);const worldE=mx.elements;pm.multiplyMatrices(vp,mx);const e=pm.elements;
   const pos=corners.map(([x,y,z])=>{const cw=e[3]*x+e[7]*y+e[11]*z+e[15];if(cw<=.1)return null;return [(e[0]*x+e[4]*y+e[8]*z+e[12])/cw*w*.5+w*.5,h*.5-(e[1]*x+e[5]*y+e[9]*z+e[13])/cw*h*.5,cw]});
   if(pos.some(p=>!p))continue;const xs=pos.map(p=>p[0]),ys=pos.map(p=>p[1]);if(Math.max(...xs)<-2||Math.min(...xs)>w+2||Math.max(...ys)<-2||Math.min(...ys)>h+2)continue;
   for(const f of faces){const pts=f.ids.map(i=>pos[i]);const area=(pts[1][0]-pts[0][0])*(pts[2][1]-pts[0][1])-(pts[1][1]-pts[0][1])*(pts[2][0]-pts[0][0]);if(area>=-.03)continue;
    const off=f.axis*4,nx=worldE[off]*f.sign,ny=worldE[off+1]*f.sign,nz=worldE[off+2]*f.sign,normal=Math.max(.0001,Math.hypot(nx,ny,nz));
    const illumination=(nx*-.40+ny*.79+nz*.46)/normal,base=setting==='night'?.65:setting==='rain'?.82:.94,shine=clamp(base+illumination*.30,.45,1.28),depth=pts.reduce((a,p)=>a+p[2],0)/4,blend=clamp((depth-22)/40)*.72;
    let rgb=item.rgb.map((c,j)=>Math.round(clamp(mix(c*shine*(setting==='night'?(j===0?.77:j===1?.87:1.06):1),fog[j],blend),0,255)));
    polygons.push({pts,depth,rgb,area:-area*.5,seed:item.seed*7+f.axis*2+(f.sign>0?1:0),color:'rgb('+rgb.join(',')+')'});
   }
  }
  polygons.sort((a,b)=>b.depth-a.depth);g.lineJoin='round';g.lineWidth=Math.max(.3,w/1500);
  const refScale=w/450;
  function quadPoint(q,u,v){return [mix(mix(q[0][0],q[1][0],u),mix(q[3][0],q[2][0],u),v),mix(mix(q[0][1],q[1][1],u),mix(q[3][1],q[2][1],u),v)]}
  function polygon(q,stroke=false){g.beginPath();g.moveTo(q[0][0],q[0][1]);for(let j=1;j<q.length;j++)g.lineTo(q[j][0],q[j][1]);g.closePath();g.fill();if(stroke)g.stroke();}
  for(const f of polygons){
   g.fillStyle=f.color;g.strokeStyle=f.color;polygon(f.pts,true);
   if(f.area<90*refScale*refScale||f.depth>44)continue;
   const q=f.pts,edgeA=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]),edgeB=Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1]);
   const nx=Math.max(2,Math.min(9,Math.round(edgeA/(9*refScale)))),ny=Math.max(2,Math.min(9,Math.round(edgeB/(9*refScale))));
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const hv=(Math.imul(f.seed+i*23+j*59,1103515245)>>>16)&255;if(hv>92)continue;
    const delta=hv>54?12:hv>20?-13:-22,r=f.rgb.map(c=>Math.max(0,Math.min(255,c+delta)));g.fillStyle='rgb('+r.join(',')+')';
    const u=i/nx,v=j/ny,du=1/nx,dv=1/ny;polygon([quadPoint(q,u,v),quadPoint(q,u+du,v),quadPoint(q,u+du,v+dv),quadPoint(q,u,v+dv)]);
   }
  }
  return softwareCanvas;
 }
 function render(t,w,h,scene,style,beat,energy,stage,prior){
  const u=clamp((t-(scene?.start||0))/Math.max(.05,(scene?.end||1)-(scene?.start||0))),b=beat,setting=scene?.setting||'day',pal=scenePalette(setting);
  const shift=scene?.emotionShift,from=shift&&u<shift.at&&SCENES[shift.from]?SCENES[shift.from]:null;
  const action=from?.motion||scene?.motion||'reflect',face=from?.face||scene?.face||'',emo=scene?.promptMood||(from?shift.from:(scene?.key||'reflect'));
  const shot=stage.shot,location=stage.location,mood=stage.mood;
  if(renderer&&(renderer.domElement.width!==w||renderer.domElement.height!==h))renderer.setSize(w,h,false);
  const cold=['sorrow','dark','conflict','rain'].includes(emo)||setting==='night'||setting==='blue';
  world.fog.color.set(pal[2]);world.fog.near=shot==='close-up'?7:shot==='wide'?16:11;world.fog.far=shot==='close-up'?31:shot==='wide'?58:44;
  hemi.color.set(setting==='night'?'#abb7ff':setting==='rain'?'#d4dfed':setting==='dream'?'#e6ceff':cold?'#d2dcf4':'#fff3d8');hemi.intensity=(setting==='night'?.84:setting==='blue'?1.20:1.48)*(mood?.light||1);
  sun.color.set(setting==='gold'||setting==='sunset'?'#ffd292':setting==='night'?'#7e9ad8':cold?'#dfe8ff':'#fff4dd');sun.intensity=(setting==='night'?.85:setting==='rain'?1.08:setting==='blue'?1.35:2.7)*(mood?.light||1);
  sun.position.set(cold?4:-6,7,3);
  fill.color.set(cold?'#7c92d6':'#ffe0b8');fill.intensity=(shot==='close-up'?1.00:.63)*(mood?.light||1);
  // The theme controls the mood/art direction. A location controls the actual set.
  for(const [name,set] of Object.entries(sets))set.visible=name===location;
  train.visible=location==='station';platform.visible=false;road.visible=false;
  city.visible=location==='street'||(location==='station'&&style==='city');
  valley.visible=['garden','hill','courtyard','station'].includes(location)&&style!=='city';
  hills.visible=['garden','hill','station','courtyard'].includes(location);
  city.position.set(0,1,0);valley.position.set(0,1.15,0);hills.position.set(0,1,0);
  train.scale.set(.76,.57,.76);train.rotation.y=Math.PI/2;
  // The locomotive is behind the station; its wheels sit on the rails.
  train.position.set(action==='farewell'?mix(1.0,7.7,smooth(stage.u)):action==='journey'?mix(-2.8,1.2,smooth(stage.u)):1.3,2.03,-6.65);
  for(const q of steam){const progress=(t*.48+q.phase)%1;q.p.visible=train.visible;q.p.position.set(train.position.x-1.5-progress*1.4+.15*sin(t+q.phase*TAU),train.position.y+.65+progress*1.1,train.position.z+q.side*1.3);q.p.scale.setScalar((.22+.68*progress)*(1-smooth((progress-.72)/.28)));q.p.rotation.y=t*.18+q.phase;}
  const prev=prior&&stage.previousLoc===location&&prior.key!=='instrumental'?SCENES[prior.key]:null;
  const blend=prev&&scene.key===prior.key?0:prev?.motion&&prev.motion!==action?1-smooth(clamp((t-(scene?.start||0))/.16)):0;
  for(let i=0;i<couple.length;i++){
   const p=couple[i],block=stage.actors[i];p.q.visible=block.visible;
   pose(p,block.action,t,b,stage.u,face,energy,scene?.blockStart??scene?.start??0,block,prev?.motion,blend);
   const shadow=contacts[i];if(shadow){shadow.visible=block.visible;shadow.position.set(block.x,.060,block.z);shadow.scale.set(1.75+(block.lift||0)*.6,1.15+(block.lift||0)*.30,1);shadow.material.opacity=.85-(block.lift||0)*.8;}
  }
  for(const p of props)p.visible=false;
  for(const [p] of Object.values(bridgeProps)){p.scale.setScalar(1);p.rotation.set(0,0,0);}
  clockHand.rotation.z=-t*.7;clockHour.rotation.z=-t*.13;
  car.visible=action==='pump';
  lamps.visible=location==='street'||location==='station';fence.visible=false;rocks.visible=false;
  bench.visible=stage.actors.some(p=>p.seat);
  if(bench.visible){const seated=stage.actors.find(p=>p.seat);bench.position.set(seated.x,0,seated.z-.12);bench.rotation.y=seated.yaw;}
  // Resolve the actual articulated hands before placing carried objects.
  root.updateMatrixWorld(true);
  const hand=(i)=>{const p=couple[i],a=p.arms.find(a=>a.s===(i? -1:1));return (a.hand||a.fore).getWorldPosition(new T.Vector3());};
  const ha=hand(0),hb=hand(1),lead=stage.actors[0].visible?ha:hb;
  if(action==='love'){
   // Small environmental particles leave attention on the embrace.
   hearts.forEach((p,i)=>{p.visible=i<4;p.position.set(sin(i*2.39+t*.3)*1.3,1.35+(i*.57+t*.29)%1.8,-.8-i*.1);p.scale.setScalar(.53);p.rotation.y=.28*sin(i+t);});
  }
  if(action==='lantern'||action==='search'){lantern.visible=true;lantern.position.copy(lead);lantern.position.y-=.21;lantern.scale.setScalar(.72);lantern.rotation.z=.09*sin(t*3);}
  if(action==='umbrella'){umbrella.visible=true;umbrella.position.set(lead.x+.22,2.98,lead.z-.10);umbrella.scale.setScalar(1.05);umbrella.rotation.z=.035*sin(t*2);}
  if(action==='letter'||action==='gift'){
   const p=action==='letter'?letter:gift;p.visible=true;
   const transfer=smooth(clamp((stage.u-.35)/.28));
   p.position.copy(lead);if(stage.actors.every(a=>a.visible))p.position.lerp(hb,transfer);p.position.y+=.035;p.scale.setScalar(action==='gift'?.88:1);
   p.rotation.set(.08,mix(.42,-.42,transfer),.04*sin(t*2.2));
  }
  if(action==='waiting'&&location==='station'){sign.visible=true;sign.position.set(-3.4,0,-2.25);}
  if(action==='pump'){pump.visible=true;pump.position.set(-.05,0,.05);pumpRod.position.y=.99+.13*sin(b*TAU);}
  if(action==='family'){
   family.forEach((p,i)=>{p.q.visible=true;p.q.position.set((i?1:-1)*1.54,0,-1.8);p.q.rotation.y=i?-.22:.22;p.head.rotation.z=.04*sin(b*Math.PI);p.arms[0].upper.rotation.z=(i?.35:-.35)+.16*sin(b*TAU+i);});
  }
  if(action==='journey'||action==='farewell'){
   suitcase.visible=true;const carrier=action==='farewell'&&stage.actors[1].visible?couple[1]:stage.actors[0].visible?couple[0]:couple[1],outer=carrier.arms.find(a=>a.s===(carrier===couple[1]?1:-1));
   suitcase.position.copy((outer.hand||outer.fore).getWorldPosition(new T.Vector3()));suitcase.position.y-=.38;suitcase.rotation.y=carrier.q.rotation.y;suitcase.scale.setScalar(.78);
   if(location==='station'){sign.visible=true;sign.position.set(-3.45,0,-2.25);}
  }
  const move=scene?.camera||'static',e=smooth(stage.u),intensity=(scene?.cameraIntensity??1)*(mood?.motion||1),close=shot==='close-up',over=shot==='over-shoulder',wideShot=shot==='wide',tracking=shot==='tracking';
  let angle=stage.angle+.045*sin(t*.42),dist=wideShot?12.9:close?6.8:tracking?10.8:9.4,lookY=close?1.91:wideShot?1.52:1.73;
  if(move==='push-in')dist-=.65*intensity*e;
  else if(move==='pull-out')dist+=.65*intensity*e;
  else if(move==='orbit')angle+=(e-.5)*.22*intensity;
  else if(move==='pan-left')angle-=.14*intensity*e;
  else if(move==='pan-right')angle+=.14*intensity*e;
  else if(move==='tilt-up')lookY+=.18*intensity*e;
  else if(move==='tilt-down')lookY-=.12*intensity*e;
  else if(move==='handheld')angle+=.012*sin(t*3);
  else if(move==='slow-pan')angle+=.06*sin(t*.5);
  const visible=stage.actors.filter(a=>a.visible);
  // Fit both actors, including separation along the projected horizontal axis.
  const span=visible.length>1?Math.abs((visible[1].x-visible[0].x)*cos(angle)-(visible[1].z-visible[0].z)*sin(angle)):0;
  dist=Math.max(dist,(span+1.65)/(.91*2*Math.tan(20*Math.PI/180)*(w/h)));
  if(visible.length===1&&!wideShot){dist=Math.min(dist,close?6.3:7.0);if(visible[0].seat)lookY=1.45;}
  if(action==='family')dist=Math.max(dist,10.7);
  const center=stage.center;let camY=wideShot?3.6:close?2.72:2.9;
  const edit=stage.edit,p=edit?.strength||0,signOfEdit=edit?.side==='out'?1:-1,dir=edit?.direction||1;
  // Unique camera paths: fast sideways swings, high crane, doorway passes and gentle focus.
  let lateral=0,roll=0;
  if(edit){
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
   // The actual textured voxel object is promoted from its articulated hand
   // into a camera-space insert. On the opposite side it returns to the hand
   // (or passes the lens and leaves the frame). At the cut the projection and
   // orientation are identical, even if the location and light have changed.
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
  if(renderer){for(const item of items){if(!item.parent.shown)continue;mx.multiplyMatrices(item.parent.matrixWorld,item.m);mesh.setMatrixAt(index,mx);mesh.setColorAt(index++,item.color);}mesh.count=index;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
  if(!renderer)return renderCPU(w,h,pal,setting);renderer.render(world,camera);return renderer.domElement;
 }
 return {render,mode:gpu?'3D voxel':'CPU 3D',dispose(){if(contacts.length){contacts[0].geometry.dispose();contacts[0].material.map.dispose();contacts.forEach(m=>m.material.dispose());}renderer?.dispose();}};
}
// Canvas fallback keeps the application usable without hardware WebGL.
function drawFallback(ctx,w,h,t,scene,style,b,stage){
 const setting=scene?.setting||'day',palette=scenePalette(setting),action=scene?.motion||'reflect',scale=w/540;ctx.save();ctx.scale(scale,scale);const W=540,H=h/scale;
 const edit=stage.edit,p=edit?.strength||0,dir=edit?.direction||1,side=edit?.side==='out'?1:-1;
 if(edit){ctx.translate(W*.5,H*.5);ctx.rotate(dir*p*(edit.kind==='whip'?.15:edit.kind==='overhead'?.10:.02));ctx.scale(1+p*(edit.kind==='focus'?.28:.12),1+p*.16);ctx.translate(-W*.5-dir*side*p*W*(edit.kind==='whip'?.36:.06),-H*.5-(edit.kind==='overhead'?H*.15*p:0));}

 for(let i=0;i<9;i++){let x=i*79-40,y=H*.49+sin(i*2.1)*40;ctx.fillStyle=i%2?palette[2]:palette[3];ctx.beginPath();ctx.moveTo(x-60,H*.76);ctx.lineTo(x+35,y);ctx.lineTo(x+120,H*.76);ctx.closePath();ctx.fill();}
 if(style==='city'){for(let i=0;i<10;i++){let x=i*64-20,y=H*.43+sin(i*3)*93;ctx.fillStyle=i%2?'#283f57':'#374362';ctx.fillRect(x,y,51,H*.76-y);for(let k=0;k<5;k++)for(let l=0;l<2;l++){ctx.fillStyle=(i+k+l)%4?'#acc9d0':'#ffd882';ctx.fillRect(x+9+l*21,y+15+k*29,9,12)}}}
 ctx.fillStyle=stage.location==='room'?'#c4a17f':stage.location==='street'?'#69717a':'#829a73';ctx.fillRect(0,H*.69,W,H*.31);
 if(stage.location==='room'){ctx.fillStyle='#c5a183';ctx.fillRect(0,H*.28,W,H*.42);ctx.fillStyle='#91b7cf';ctx.fillRect(35,H*.33,160,H*.22);ctx.fillStyle='#e4cfad';ctx.fillRect(110,H*.33,8,H*.22);}
 else if(stage.location==='station'){ctx.fillStyle='#4c8689';ctx.fillRect(0,H*.54,W,H*.16);ctx.fillStyle='#d8bd7b';ctx.fillRect(0,H*.56,W,6);for(let i=0;i<6;i++){ctx.fillStyle='#324b60';ctx.fillRect(14+90*i,H*.58,58,H*.065);}}
 ctx.fillStyle='#c9b79a';ctx.fillRect(95,H*.70,350,H*.05);
 function figure(x,y,girl,s){const swing=sin(b*Math.PI+s),dance=action==='dance',sad=action==='sad',u=action==='love'?.66:1;ctx.save();ctx.translate(x,y-9*Math.abs(swing)*(dance?1:.3));ctx.rotate(sad?s*.07:swing*.025);const skin=girl?'#edac81':'#d99a72',hair=girl?'#443043':'#493328',shirt=girl?'#dc7895':'#64babb';ctx.fillStyle='#222f40';ctx.fillRect(-34,114,28,54);ctx.fillRect(6,114,28,54);ctx.fillStyle='#ded7c5';ctx.fillRect(-36,161,32,13);ctx.fillRect(4,161,32,13);ctx.fillStyle=shirt;ctx.fillRect(-43,34,86,83);ctx.fillStyle='#ffffff36';ctx.fillRect(-6,42,16,41);for(let side of [-1,1]){ctx.save();ctx.translate(side*44,43);ctx.rotate(side*(.16+(dance?.7:.1)*Math.abs(swing)));ctx.fillStyle=shirt;ctx.fillRect(-12,0,24,44);ctx.fillStyle=skin;ctx.fillRect(-11,40,22,36);ctx.restore()}ctx.fillStyle=skin;ctx.fillRect(-15,15,30,23);ctx.fillRect(-52,-80,104,104);ctx.fillStyle=hair;ctx.fillRect(-55,-87,110,28);ctx.fillRect(-45,-100,87,18);ctx.fillRect(-56,-76,20,34);ctx.fillRect(38,-76,18,33);if(girl){ctx.fillRect(-61,-53,20,82);ctx.fillRect(41,-53,20,82)}for(let side of [-1,1]){ctx.fillStyle='#ffeed8';ctx.fillRect(side*25-13,-36,26,20);ctx.fillStyle='#243046';ctx.fillRect(side*25-5,-34,12,17);ctx.fillStyle='#ed8886';ctx.fillRect(side*34-8,-6,16,8)}ctx.fillStyle='#b57056';ctx.fillRect(-7,-14,14,15);ctx.fillStyle='#763e49';ctx.fillRect(-14,6,28,sad?5:9);if(!sad){ctx.fillStyle='#fff0dd';ctx.fillRect(-10,7,20,4)}ctx.restore()}
 const yy=H*.716-174;stage.actors.forEach((p,i)=>{if(p.visible)figure(270+(p.x-stage.center.x)*84,yy+(p.z-stage.center.z)*13-(p.lift||0)*65,!!i,i?1:-1);});
 ctx.save();ctx.translate(270,H*.48);if(action==='love'){ctx.fillStyle='#ed6d96';ctx.beginPath();ctx.moveTo(0,28);ctx.bezierCurveTo(-80,-20,-25,-55,0,-22);ctx.bezierCurveTo(25,-55,80,-20,0,28);ctx.fill()}else if(action==='lantern'||action==='search'){ctx.fillStyle='#f7d583';ctx.fillRect(-20,-25,40,60);ctx.fillStyle='#fff6b8';ctx.fillRect(-13,-17,26,42);ctx.strokeStyle='#b68c4c';ctx.strokeRect(-15,-42,30,17)}else if(action==='umbrella'){ctx.fillStyle='#e782a2';ctx.beginPath();ctx.arc(0,-45,125,Math.PI,0);ctx.lineTo(125,-40);ctx.lineTo(-125,-40);ctx.fill();ctx.fillStyle='#7b5966';ctx.fillRect(-3,-45,6,147)}else if(action==='letter'||action==='gift'){ctx.fillStyle=action==='letter'?'#fff3d8':'#e88191';ctx.fillRect(-24,14,48,40);ctx.strokeStyle='#ae815b';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-24,14);ctx.lineTo(0,34);ctx.lineTo(24,14);ctx.stroke()}else if(action==='waiting'){ctx.fillStyle='#e6c58b';ctx.fillRect(-29,-29,58,58);ctx.strokeStyle='#5f5767';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(sin(t)*18,-cos(t)*18);ctx.stroke()}ctx.restore();ctx.restore();
 if(edit?.kind==='prop'&&p>0){
  // Lightweight matching-prop illustration for the emergency canvas renderer.
  const size=w*mix(.12,MOTIF_WIDTH[edit.motif],Math.pow(p,1.55)),x=mix(w*(.5-dir*side*.30),w*.5,p),y=mix(h*1.20,h*.48,p);
  ctx.save();ctx.translate(x,y);ctx.rotate(-dir*.045);ctx.scale(size,size);ctx.fillStyle='#805741';ctx.fillRect(-.5,-.42,1,.84);
  ctx.fillStyle=edit.motif==='lantern'?'#ffe299':edit.motif==='heart'?'#dc748a':'#efd3a7';ctx.fillRect(-.44,-.36,.88,.72);
  ctx.fillStyle='#c49c74';ctx.fillRect(-.34,.17,.68,.05);ctx.restore();
 }
}
// Soft colored edge light, original airborne paper/petal pixels, rain sheen.
function drawMoodDetails(ctx,w,h,t,mood,key,location){
 ctx.save();
 const light=ctx.createRadialGradient(w*(mood.warmth>.55?.76:.16),h*.32,0,w*(mood.warmth>.55?.76:.16),h*.32,w*.92);
 light.addColorStop(0,mood.highlight+'55');light.addColorStop(1,mood.highlight+'00');
 ctx.globalCompositeOperation='screen';ctx.globalAlpha=.38+.22*mood.energy;ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
 if(['joy','gift','hope','love','memory'].includes(key)){
  const n=key==='joy'?32:key==='gift'?22:14;
  for(let i=0;i<n;i++){
   const phase=(hsh(i+18)+t*(.075+.055*hsh(i+31))*mood.motion)%1;
   const x=w*(hsh(i+63)+.06*sin(t*.8+i)),y=h*(.12+.71*phase),r=w*(.004+.008*hsh(i+19));
   ctx.save();ctx.translate(x,y);ctx.rotate(t*(.5+hsh(i)) +i);
   ctx.globalAlpha=(.22+.43*Math.sin(Math.PI*phase))*(.75+.25*mood.energy);
   ctx.fillStyle=[mood.highlight,'#f2a7a2','#f3d990','#98c5cf'][i%4];ctx.fillRect(-r,-r*.55,2*r,r*1.1);ctx.restore();
  }
 }
 if(key==='rain'){
  // Thin reflected light streaks across the wet floor.
  ctx.globalCompositeOperation='screen';for(let i=0;i<18;i++){
   const y=h*(.70+i*.017),x=w*hsh(i+6),r=w*(.035+.09*hsh(i+2));
   ctx.globalAlpha=.035+.04*hsh(i+70);ctx.fillStyle=i%3?'#aabfdc':'#ead3ae';ctx.fillRect(x-r,y,r*2,Math.max(1,w*.005));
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
   // Horizontal smear follows the pan direction; no frozen outgoing frame.
   for(let i=-2;i<=2;i++){ctx.globalAlpha=.10*p;ctx.drawImage(buffer,i*w*.085*p,0,w,h);}
   ctx.globalAlpha=.18*p;
   const g=ctx.createLinearGradient(0,0,w,0);g.addColorStop(0,'#181d3300');g.addColorStop(.45,e.tone+'66');g.addColorStop(1,'#181d3300');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   break;}
  case 'occlusion':{
   // Camera moves past a solid foreground pillar/tree. Texture spans the cut
   // at exactly the same position and then exits in the same direction.
   const x=w*.5-dir*side*(1-p)*w*1.34,width=w*1.18,colors=e.material==='wood'?['#603e31','#8e6344','#b4865f']:e.material==='stone'?['#485769','#687d87','#93a1a2']:['#2c573c','#477749','#6c9754'];
   const left=x-width/2,g=ctx.createLinearGradient(left,0,left+width,0);
   g.addColorStop(0,colors[0]);g.addColorStop(.37,colors[1]);g.addColorStop(.85,colors[0]);g.addColorStop(1,colors[2]);ctx.fillStyle=g;ctx.fillRect(left,0,width,h);
   for(let i=0;i<11;i++){ctx.globalAlpha=.22;ctx.fillStyle=colors[i%3];ctx.fillRect(left+i*width/11,0,width*.043,h);}
   for(let i=0;i<28;i++){ctx.globalAlpha=.22;ctx.fillStyle=colors[(i+1)%3];ctx.fillRect(left+hsh(i+1)*width,hsh(i+43)*h,w*.04,w*(.10+.2*hsh(i+30)));}
   break;}
  case 'overhead':{
   // Match the downward sweep with a light dust wash near the top of the crane.
   sample(10);ctx.globalAlpha=.26*p;ctx.drawImage(buffer,0,0,w,h);ctx.globalAlpha=.14*p;ctx.fillStyle=e.tone;ctx.fillRect(0,0,w,h);break;}
  case 'light':{
   const r=w*(.24+p*1.8),x=w*(.5-dir*side*(1-p)*.50),y=h*.40;
   const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff5d9');g.addColorStop(.48,e.tone);g.addColorStop(1,e.tone+'00');
   ctx.globalCompositeOperation='screen';ctx.globalAlpha=.98*Math.pow(p,1.35);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   break;}
  case 'focus':{
   sample(15);ctx.imageSmoothingEnabled=true;ctx.globalAlpha=p*.94;ctx.drawImage(buffer,0,0,w,h);
   const g=ctx.createRadialGradient(w*.5,h*.45,w*.08,w*.5,h*.45,w*.9);g.addColorStop(0,e.tone+'00');g.addColorStop(1,e.tone+'bb');ctx.globalAlpha=.45*p;ctx.fillStyle=g;ctx.fillRect(0,0,w,h);break;}
  case 'rain':{
   sample(12);ctx.globalAlpha=.5*p;ctx.drawImage(buffer,0,0,w,h);
   ctx.globalAlpha=.68*p;const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#436487');g.addColorStop(.6,'#b0cbd8');g.addColorStop(1,'#24405e');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
   for(let i=0;i<32;i++){const x=w*hsh(i+1),y=h*((hsh(i+53)+t*.32)%1),ww=w*(.004+.018*hsh(i+31));ctx.globalAlpha=.4*p;ctx.fillStyle='#d7f2ff';ctx.fillRect(x,y,ww,h*(.04+hsh(i+24)*.24));}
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
  const s={...visual,setting:shifted?.setting||effective,emotionShift:null,...(shifted?{key:shifted.key,motion:shifted.motion,face:shifted.face}:{} )};
  const mood=moodAt(s.promptMood||s.key,t,analysis,s.energy);
  const stage={...stagingAt(s,style,t,beat,energy,visual===scene?prior:null),edit,mood};
  sky(ctx,w,h,s.setting,t,style);
  if(three){try{const picture=three.render(t,w,h,s,style,beat,energy,stage,prior);ctx.save();ctx.filter=s.setting==='night'||s.setting==='blue'?'saturate(1.12) contrast(1.12)':'saturate(1.22) contrast(1.10)';ctx.drawImage(picture,0,0);ctx.restore()}catch(e){console.warn('3D render failed',e);three.dispose();three=null;onMode('2.5D');drawFallback(ctx,w,h,t,s,style,beat,stage)}}else drawFallback(ctx,w,h,t,s,style,beat,stage);
  const shot=stage.shot;
  // Soft depth of field at frame edges; the centre subject and lyrics stay sharp.
  const blurAlpha=shot==='close-up'?.28:shot==='over-shoulder'?.22:shot==='wide'?.06:.12;
  if(blurAlpha>0){const dw=Math.max(32,Math.round(w/4)),dh=Math.max(32,Math.round(dw*16/9));if(dof.width!==dw||dof.height!==dh){dof.width=dw;dof.height=dh}dofCtx.imageSmoothingEnabled=true;dofCtx.clearRect(0,0,dw,dh);dofCtx.drawImage(canvas,0,0,w,h,0,0,dw,dh);ctx.save();for(const [f0,fh,mul] of [[0,.11,1],[.11,.07,.55],[.18,.05,.22],[.77,.05,.22],[.82,.07,.55],[.89,.11,1]]){ctx.globalAlpha=blurAlpha*mul;ctx.drawImage(dof,0,dh*f0,dw,dh*fh,0,h*f0,w,h*fh);}ctx.restore();}
  const emo=s.promptMood||s.key;
  drawGrade(ctx,w,h,emo,s.setting,mood);
  drawAtmosphere(ctx,w,h,t,s.setting,stage.location==='street'?'city':stage.location==='hill'?'valley':'railway',s.motion||'reflect',mood.energy,shot);
  drawMoodDetails(ctx,w,h,t,mood,emo,stage.location);
  if(s.setting==='rain'){ctx.save();ctx.strokeStyle='#dcf4ff85';ctx.lineWidth=Math.max(1,w*.003);for(let i=0;i<100;i++){let x=((i*73.137-t*78)%w+w)%w,y=((i*123.899+t*h*.79)%h);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-w*.014,y+h*.035);ctx.stroke()}ctx.restore();}
  const glow=scene?.emotionShift&&t<(scene.start+(scene.end-scene.start)*scene.emotionShift.at)?SCENES[scene.emotionShift.from]?.motion:s.motion;
  if(glow==='lantern'||glow==='love'||glow==='hope'||glow==='pump'){let x=w*.50,y=h*.51,r=w*.43;ctx.save();const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,glow==='love'?'#ffb2cc36':'#fff1a652');g.addColorStop(1,'#ffffff00');ctx.globalCompositeOperation='screen';ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();}
  const vignette=ctx.createRadialGradient(w*.5,h*.47,w*.35,w*.5,h*.47,h*.72);vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#10122645');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
  // Only the freshly rendered picture is sampled. No old scene or text can ghost.
  if(edit)drawEditEffect(ctx,canvas,editBuffer,editCtx,w,h,t,edit);
  // Lyrics are always the last layer, including exactly at the cut.
  if(scene?.text&&t>=scene.start&&t<scene.end)drawPixelLyrics(ctx,scene.text,t,{...scene,start:scene.lyricStart??scene.start,end:scene.lyricEnd??scene.end},w,h);
  return canvas;
 }
 return {draw,get mode(){return three?.mode??'2.5D'},dispose(){three?.dispose()}};
}
