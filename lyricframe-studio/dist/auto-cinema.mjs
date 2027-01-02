// Offline lyric-aware cinematic director. The same validated v2 renderer runs
// the generated scene plan in preview and export. No network/LLM is required.
import {SCENES} from './director.mjs';
import {locationFor} from './staging.mjs';
import {parsePlan} from './scene-plan.mjs';
const box=(size,position,color,material='matte',texture='pixel',rotation=[0,0,0])=>({size,position,color,material,texture,rotation});
const B=box;
const defs=[
 {id:'boy',rig:'boy',boxes:[]},{id:'girl',rig:'girl',boxes:[]},
 {id:'lantern',boxes:[B([.7,.8,.7],[0,.4,0],'#ffd988','emissive','weave'),B([.85,.13,.85],[0,.03,0],'#633d26','metal'),B([.85,.13,.85],[0,.86,0],'#633d26'),...[-1,1].flatMap(x=>[-1,1].map(z=>B([.08,.86,.08],[x*.37,.44,z*.37],'#815638','metal'))),B([.25,.18,.12],[0,1,0],'#bb884b','metal')]},
 {id:'heart',boxes:['.x.x.','xxxxx','.xxx.','..x..'].flatMap((row,y)=>[...row].flatMap((v,x)=>v==='x'?[B([.27,.27,.35],[(x-2)*.26,(3-y)*.26,0],'#fc5178','emissive')]:[]))},
 {id:'book',boxes:[B([1.8,1.23,.18],[0,0,0],'#bf7338','matte','wood'),B([.79,1.11,.08],[-.44,0,.13],'#fff0c6','matte','weave'),B([.79,1.11,.08],[.44,0,.13],'#fff0c6','matte','weave'),B([.06,1.13,.06],[0,0,.18],'#8f5632'),...Array.from({length:6},(_,i)=>B([.57,.025,.02],[i<3?-.44:.44,.29-(i%3)*.2,.185],'#996b53')),B([.12,.41,.05],[.36,-.45,.19],'#ea5678')]},
 {id:'letter',boxes:[B([1.05,.7,.11],[0,0,0],'#f5e1af','matte','weave'),B([.8,.055,.035],[0,.15,.07],'#b88a5b'),B([.16,.16,.045],[0,-.025,.08],'#ce485d')]},
 {id:'flower',boxes:[B([.10,1.12,.1],[0,.5,0],'#477c3a'),B([.35,.12,.18],[.19,.55,0],'#77aa44','matte','pixel',[0,0,.35]),...Array.from({length:8},(_,i)=>B([.21,.32,.18],[Math.sin(i*Math.PI/4)*.27,1.1+Math.cos(i*Math.PI/4)*.27,0],'#ffcb4e','matte','pixel',[0,0,-i*Math.PI/4])),B([.28,.28,.22],[0,1.1,.04],'#784728')]},
 {id:'clock',boxes:[B([.88,.88,.18],[0,0,0],'#ba7843','metal'),B([.73,.73,.08],[0,0,.13],'#f4e6c4'),B([.07,.30,.035],[0,.15,.185],'#594333'),B([.25,.06,.035],[.11,0,.185],'#594333')]},
 {id:'umbrella',boxes:[B([.09,1.85,.09],[0,.9,0],'#594c61','metal'),B([1.8,.19,1.8],[0,1.9,0],'#8c77be'),B([1.3,.18,1.3],[0,2.08,0],'#a08bd1'),B([.75,.18,.75],[0,2.25,0],'#c0a8ef')]},
 {id:'moon',boxes:[B([.83,1.15,.35],[0,0,0],'#ffe8a4','emissive'),B([.42,.4,.35],[-.45,.3,0],'#ffe8a4','emissive'),B([.42,.4,.35],[-.45,-.3,0],'#ffe8a4','emissive')]},
 {id:'gift',boxes:[B([.78,.78,.78],[0,.4,0],'#d76d79'),B([.82,.14,.82],[0,.85,0],'#e19b7a'),B([.17,.93,.83],[0,.45,0],'#f9de8c'),B([.83,.13,.17],[0,.86,0],'#f9de8c')]},
 {id:'ring',boxes:[...Array.from({length:8},(_,i)=>B([.16,.23,.16],[Math.sin(i*Math.PI/4)*.28,Math.cos(i*Math.PI/4)*.28,0],'#e8bb50','metal','pixel',[0,0,-i*Math.PI/4])),B([.23,.24,.24],[0,.4,0],'#ffefbe','emissive')]},
 {id:'bird',boxes:[B([.7,.27,.36],[0,0,0],'#fff0d1'),B([.28,.27,.26],[.36,.14,0],'#fff4dd'),B([.24,.1,.1],[.59,.13,0],'#d39643'),...[-1,1].map(s=>B([.52,.12,.5],[-.09,.12,s*.35],'#dfad99','matte','pixel',[s*.25,0,.2]))]},
 {id:'butterfly',boxes:[B([.10,.42,.08],[0,0,0],'#543542'),...[-1,1].flatMap(s=>[B([.4,.4,.1],[s*.25,.1,0],'#f9a5cf','matte','pixel',[0,0,s*.3]),B([.27,.26,.09],[s*.18,-.18,0],'#ffcb7f')])]},
 {id:'vehicle',boxes:[B([1.65,.52,2.7],[0,.6,0],'#c55b4c','metal'),B([1.42,.58,1.48],[0,1.12,-.12],'#a2ccd3','glass'),B([1.58,.13,1.53],[0,1.47,-.12],'#c55b4c'),...[-1,1].flatMap(x=>[-1,1].map(z=>B([.32,.52,.52],[x*.84,.28,z*.85],'#332c35'))),...[-1,1].map(s=>B([.32,.18,.1],[s*.52,.59,1.37],'#ffe0a0','emissive'))]},
 {id:'pump',boxes:[B([.58,1.45,.5],[0,.75,0],'#b8665a','metal'),B([.39,.36,.06],[0,1.13,.28],'#b4d7d8','glass'),B([.18,.4,.18],[.45,.78,0],'#302e38')]},
 {id:'tree',boxes:[B([.45,3.3,.45],[0,1.65,0],'#77533d','matte','wood'),...Array.from({length:11},(_,i)=>B([1.05,.96,1.02],[Math.sin(i*2.4)*1.08,3.1+((i*7)%4)*.38,Math.cos(i*2.4)*.85],['#588d4d','#8cb96a','#76aa60'][i%3]))]},
 {id:'bench',boxes:[B([2.6,.19,.91],[0,.76,0],'#ab784b','matte','wood'),B([2.6,.66,.14],[0,1.15,-.42],'#946442','matte','wood'),...[-1,1].map(s=>B([.17,.75,.65],[s*.96,.38,0],'#6b4c3c'))]},
 {id:'grass',boxes:[B([.11,.36,.12],[0,.18,0],'#83b855'),B([.07,.24,.07],[.13,.12,0],'#a4cf62','matte','pixel',[0,0,-.3])]},
 {id:'hills',boxes:Array.from({length:11},(_,i)=>{const h=2.1+Math.sin(i*2.2)**2*3.6;return B([3.2,h,4],[(i-5)*3,h/2,-13],['#799a83','#638e80','#9eba8b'][i%3])})},
 {id:'building',boxes:[B([2.8,6.6,2.5],[0,3.3,0],'#776984','matte','clay'),...Array.from({length:10},(_,i)=>B([.53,.62,.06],[i%2?.72:-.72,1.05+Math.floor(i/2)*1.16,1.28],i%3?'#b5d0d9':'#ffd286',i%3?'glass':'emissive'))]},
 {id:'wall',boxes:[B([9,5,.2],[0,2.5,-4],'#ba9380','matte','clay'),B([2,2.1,.12],[-2,3,-3.88],'#a5c9d7','glass'),B([2.16,.13,.16],[-2,1.9,-3.78],'#724f40','matte','wood'),B([.12,2.12,.16],[-2,3,-3.76],'#724f40','matte','wood'),B([2.16,.12,.16],[-2,3,-3.76],'#724f40','matte','wood')]},
 {id:'arch',boxes:[B([.42,4.5,.55],[-1.85,2.25,0],'#9b6a47','matte','wood'),B([.42,4.5,.55],[1.85,2.25,0],'#9b6a47','matte','wood'),B([4.12,.46,.55],[0,4.52,0],'#9b6a47','matte','wood')]},
 {id:'road',boxes:[B([3.8,.09,22],[0,.015,-5],'#716c7a','matte','clay'),...Array.from({length:10},(_,i)=>B([.11,.02,.6],[0,.07,-13+2*i],'#f0dca7'))]},
 {id:'platform',boxes:[B([4.5,.18,13],[0,.04,-5],'#a89589','matte','clay'),B([.13,.03,13],[-2.06,.15,-5],'#ffe39e')]},
 {id:'lamp',boxes:[B([.12,4,.12],[0,2,0],'#5e5166','metal'),B([.69,.45,.69],[0,4,0],'#ffdb9b','emissive')]},
 {id:'cloud',boxes:[B([2,.8,1.1],[0,0,0],'#e6d3e2','matte','clay'),B([1.6,.7,1.1],[-.4,.35,0],'#f7e5e7','matte','clay'),B([1.5,.65,1.05],[.8,.1,0],'#f4e5ef','matte','clay')]}
];
export const CINEMA_PROPS=['lantern','heart','book','letter','flower','clock','umbrella','moon','gift','ring','bird','butterfly','vehicle','pump','none'];
export const CINEMA_ATMOSPHERES=['petals','fireflies','rain','snow','dust','none'];
const propWords={book:/\b(book|page|reading|reads|diary|vaasikkura|vaasikka|variyaakki|pusthakam|kavithai)\b|പുസ്തകം|புத்தகம்|पुस्तक/iu,letter:/\b(letter|message|vaarthaiyaa|vaarthai|vaakkulaye|vaakku|words|note|write|pesu)\b|കത്ത്|கடிதம்|चिट्ठी/iu,heart:/\b(heart|hearts|heartbeat|nenju|nenjil|punnaana|idhayam|dil)\b|ഹൃദയം|இதயம்|दिल/iu,moon:/\b(moon|stars|sky|vinnukkula|vaan|nilavu|chand)\b|നിലാവ്|நிலவு|चाँद/iu,clock:/\b(clock|time|neram|varushama|wait)\b|സമയം|நேரம்/iu,flower:/\b(flower|flowers|rose|poo|poove)\b|പൂവ്|பூ/iu,vehicle:/\b(car|bike|ride|vandi|vandila|bus)\b|വണ്ടി|வண்டி/iu,umbrella:/\b(umbrella|rain|mazhai|mazha|baarish)\b|മഴ|மழை/iu,ring:/\b(ring|marriage|wedding|kalyanam)\b|കല്യാണം|திருமணம்/iu,bird:/\b(bird|paravai|parava|fly|freedom)\b|പക്ഷി|பறவை/iu,butterfly:/\b(butterfly|butterflies|poochi)\b|ശലഭം/iu,lantern:/\b(light|lamp|led|candle|velicham)\b|വിളക്ക്|விளக்கு/iu,pump:/\b(petrol|fuel|oothita|pump)\b/iu};
const defaults={dark:'lantern',light:'lantern',love:'heart',joy:'butterfly',sorrow:'heart',journey:'vehicle',fuel:'pump',rain:'umbrella',farewell:'letter',waiting:'clock',memory:'book',letter:'letter',gift:'flower',family:'ring',conflict:'letter',hope:'bird',shy:'flower',reflect:'moon',instrumental:'none'};
const acts={dark:'walk',light:'hold',love:'hug',joy:'dance',sorrow:'sit',journey:'walk',fuel:'reach',rain:'hold',farewell:'wave',waiting:'sit',memory:'idle',letter:'hold',gift:'reach',family:'idle',conflict:'point',hope:'reach',shy:'idle',reflect:'idle',instrumental:'idle'};
const face={dark:'surprised',light:'smile',love:'smile',joy:'smile',sorrow:'sad',farewell:'sad',waiting:'sad',conflict:'angry',hope:'smile',shy:'shy',gift:'smile',memory:'smile',letter:'calm'};
const pickProp=s=>s.cinemaProp||(/\b(vinnukkula|vaanathil|stars|moon|nilavu)\b/iu.test(s.text||'')?'moon':Object.keys(propWords).find(k=>propWords[k].test(s.text||'')))||defaults[s.key]||'lantern';
const place=(s,prior,style)=>s.promptLocation||locationFor(s,style,prior);
const chooseCast=s=>s.promptCast&&s.promptCast!=='auto'?s.promptCast:['love','joy','rain','memory','letter','gift','family','conflict','shy','hope','farewell'].includes(s.key)?'couple':'boy';
const moveMap={prop:'match_cut',whip:'pass_in_front',occlusion:'pass_in_front',overhead:'zoom_out',light:'fill_screen',focus:'match_cut',rain:'particle_dissolve',cut:'cut',portal:'portal','fly-through':'fly_through',morph:'morph','tile-reveal':'tile_reveal','particle-dissolve':'particle_dissolve','match-cut':'match_cut','zoom-out':'zoom_out','fill-screen':'fill_screen'};
const autoMoves=['match-cut','occlusion','portal','morph','tile-reveal','zoom-out','particle-dissolve'];
// Visual holds during instrumental gaps; extremely dense lyric timelines use
// bounded visual groups but retain every independent caption interval.
export function visualGroups(scenes,duration,style='valley'){
 const list=[];
 for(const s of scenes){
  if(s.confidence==='gap'&&list.length){list.at(-1).end=s.end;continue}
  const prior=list.at(-1),loc=place(s,prior,style),prop=pickProp(s);
  if(prior&&s.confidence!=='manual'&&prior.confidence!=='manual'&&s.promptBlock!=null&&prior.promptBlock===s.promptBlock){prior.end=s.end;continue}
  list.push({...s,location:loc,prop,cast:chooseCast(s),atmosphere:s.cinemaAtmosphere||(s.setting==='rain'?'rain':s.setting==='night'?'fireflies':loc==='garden'||loc==='hill'?'petals':'dust')});
 }
 if(!list.length)return [];
 if(list[0].start>0)list[0].start=0;
 const stride=Math.max(1,Math.ceil(list.length/32)),groups=[];
 for(let i=0;i<list.length;i+=stride){const block=list.slice(i,i+stride),s=block.find(q=>q.confidence!=='gap')||block[0];groups.push({...s,start:block[0].start,end:block.at(-1).end});}
 groups.at(-1).end=duration;return groups;
}
const stamp=n=>String(Math.round(n*1e6)/1e6);
export function autoPrompt(scenes,duration,style='valley'){
 return visualGroups(scenes,duration,style).map((s,i)=>`${stamp(s.start)}-${stamp(s.end)} action: ${s.key==='instrumental'?'reflect':s.key}; location: ${s.location}; lighting: ${s.setting}; shot: ${s.shot||'medium'}; camera: ${s.camera||'slow-pan'}; mood: ${s.key==='instrumental'?'reflect':s.key}; cast: ${s.cast}; prop: ${s.prop}; atmosphere: ${s.atmosphere}; transition: ${i===0?'cut':autoMoves[(i-1)%autoMoves.length]}`).join('\n');
}
const palette={day:['#aed9ed','#7f9d56','#ffe5b2','#b2d3ff',2.9,.35],gold:['#f7c69a','#77a256','#ffe29b','#ffba8a',3.3,.45],sunset:['#e7a089','#768557','#ffd08c','#b0a0e8',2.7,.48],blue:['#677baf','#777e8b','#b3d6ff','#b3a0ef',1.9,.48],rain:['#7d8ba5','#747d8d','#a5c8e6','#aaa7dd',1.7,.60],night:['#252853','#536875','#83b3ff','#efa9c7',1.5,.55],dream:['#cbb6e6','#8eaa71','#ffe1ba','#eab9f2',2.6,.45]};
const item=(id,object,position,scale=1,rotation=[0,0,0])=>({id,object,position,scale:[scale,scale,scale],rotation});
function camera(s,n){
 const pair=s.cast==='couple',z=s.shot==='wide'?11.7:s.shot==='close-up'?(pair?6.9:5.6):s.shot==='tracking'?9.4:8.8,y=s.shot==='close-up'?3.4:3.65,focus=[0,s.shot==='close-up'?3.0:2.6,0];
 let a=[n%2?.85:-.65,y,z],b=[n%2?-.45:.7,y+.12,z-.5];switch(s.camera){case 'pull-out': b[2]=z+1.25;break;case 'push-in':b[2]=z-1.2;break;case 'orbit':a[0]=-1.8;b[0]=1.8;break;case 'pan-left':a[0]=1.9;b[0]=-1.1;break;case 'pan-right':a[0]=-1.9;b[0]=1.1;break;case 'tilt-up':a[1]=2.7;b[1]=4.5;break;case 'tilt-down':a[1]=4.4;b[1]=3;break;case 'static':b=[...a];break}
 return [{time:s.start,position:a,target:focus,fov:s.shot==='wide'?47:42},{time:s.end,position:b,target:focus,fov:s.shot==='wide'?47:42}];
}
function assets(s,n){
 const loc=s.location,out=[],scatter=[],put=(id,obj,pos,scale=1,rot)=>out.push(item(id,obj,pos,scale,rot));
 if(['room','courtyard'].includes(loc)){put('wall','wall',[0,0,-2]);put('seat','bench',[2.9,0,-3],.8);if(loc==='courtyard')put('courtyard_tree','tree',[-4.1,0,-6],1.3)}
 else if(['station','street'].includes(loc)){put(loc==='station'?'station_path':'road_path',loc==='station'?'platform':'road',[0,0,0]);for(let j=0;j<4;j++)put('building'+j,'building',[(j-1.5)*3.6,0,-10],.9+j%2*.25);put('streetlamp','lamp',[-3,0,-2]);put('streetlamp2','lamp',[3.2,0,-5]);put('bench','bench',[2.8,0,-3],.8)}
 else{put('horizon','hills',[0,0,0]);for(let j=0;j<4;j++)put('tree'+j,'tree',[(j%2?1:-1)*(4+j*.6),0,-5-j*2],.8+j*.14);scatter.push({object:'grass',count:110,region:[-8,-13,8,4],avoid:[-2.1,-5,2.1,4],seed:771+n,scale:[.7,1.4]},{object:'flower',count:44,region:[-7,-11,7,3],avoid:[-2,-5,2,3],seed:911+n,scale:[.35,.9]});if(loc==='hill')put('cloud','cloud',[3,6,-9],1.4)}
 // Recurring luminous prop is a real visual bridge between environments.
 put('motif','lantern',[2.15,1.25,.75],.64);
 if(s.prop!=='none'&&s.prop!=='lantern'){
  const y=['vehicle','pump','umbrella'].includes(s.prop)?0:['moon','bird','butterfly'].includes(s.prop)?3.7:1.75;
  put('prop_'+s.prop,s.prop,[s.cast==='couple'?0:.65,y,.4],s.prop==='vehicle'?1.05:s.prop==='moon'?1.1:.83);
 }
 if(['waiting','sorrow'].includes(s.key)&&!out.some(o=>o.object==='bench'))put('seat','bench',[0,0,-.3],1);
 const cast=s.cast==='couple'?['boy','girl']:[s.cast==='girl'?'girl':'boy'];
 cast.forEach((who,i)=>{
  const pair=cast.length>1,x=pair?(i===0?-1.22:1.22):-.45,action=acts[s.key]||'idle';
  let o={...item(who,who,[x,0,0],1,[0,pair?(i===0?.32:-.32):.12,0]),action,face:face[s.key]||'calm'};
  if(action==='walk'){o.motion=[{time:s.start,position:[x-.8,0,-1.7]},{time:s.end,position:[x+.7,0,.45]}]}
  if(s.key==='love'&&pair)o.motion=[{time:s.start,position:[x,0,0]},{time:s.end,position:[x*.69,0,0]}];
  const target=s.prop==='none'?'motif':s.prop==='lantern'?'motif':'prop_'+s.prop;
  if(['hold','reach','point'].includes(action)&&out.some(p=>p.id===target))o.physics={gaze:{target,offset:[0,.25,0]},rightHand:{target,offset:[0,.08,.09]}};
  else if(pair&&['love','shy','farewell'].includes(s.key))o.physics={gaze:{target:cast[1-i],offset:[0,2.8,0]}};
  out.push(o);
 });
 return {out,scatter};
}
export function buildCinemaPlan(scenes,duration,cues,style='valley'){
 const groups=visualGroups(scenes,duration,style);
 const shots=groups.map((s,i)=>{
  const [background,ground,key,rim,intensity,volume]=palette[s.setting]||palette.day,{out,scatter}=assets(s,i);
  return {time:s.start,end:s.end,background,ground,objects:out,camera:camera(s,i),transition:{move:'cut',target:'motif',seconds:.2},lighting:{key:{color:key,intensity,position:[-6,9,-7]},rim:{color:rim,intensity:1.4,position:[4,5,7]},ambient:{color:'#d9d5ed',intensity:.9},fog:{color:background,near:11,far:40},shadows:true},cinema:{volume,bloom:.55,aperture:.43,ambientOcclusion:.8,exposure:1.05,saturation:1.14,grain:.022,vignette:.18,sky:background},caption:{placement:s.shot==='close-up'?'bottom':'top'},...(s.atmosphere==='none'?{}:{atmosphere:{kind:s.atmosphere,color:s.atmosphere==='rain'?'#bbcbe6':'#f8d79a',density:.52}}),...(scatter.length?{scatter}:{})};
 });
 for(let i=0;i<shots.length-1;i++){
  const s=shots[i],n=shots[i+1],requested=groups[i+1].cinemaTransition||groups[i+1].promptTransition||'auto';
  const move=moveMap[requested]||moveMap[autoMoves[i%autoMoves.length]]||'match_cut';
  const seconds=Math.max(.2,Math.min(1.2,(s.end-s.time)*.42,(n.end-n.time)*.42));
  let tr={move,seconds,target:'motif'};
  if(['match_cut','zoom_out'].includes(move))tr.nextTarget='motif';
  if(move==='morph'){
   tr.target=s.objects.find(o=>o.id.startsWith('prop_'))?.id||'motif';tr.nextTarget=n.objects.find(o=>o.id.startsWith('prop_'))?.id||'motif';
  }
  if(['portal','fly_through'].includes(move)){s.objects.push(item('portal_frame','arch',[0,0,-2.3],1));tr.target='portal_frame';tr.portal={size:[3.25,4.05],offset:[0,2.1,.28],entry:[0,2.6,8],scale:1,yaw:0};}
  s.transition=tr;
 }
 const used=new Set(shots.flatMap(s=>[...s.objects.map(o=>o.object),...(s.scatter||[]).map(o=>o.object)]));
 const raw={version:2,objects:defs.filter(d=>used.has(d.id)),shots};
 return {raw,plan:parsePlan(JSON.stringify(raw),{cues}),groups};
}
