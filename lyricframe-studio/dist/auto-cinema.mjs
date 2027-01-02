// Offline lyric-aware cinematic director. The same validated v2 renderer runs
// the generated scene plan in preview and export. No network/LLM is required.
import {SCENES} from './director.mjs?v=cinema2';
import {locationFor} from './staging.mjs';
import {parsePlan} from './scene-plan.mjs?v=cinema3';
import {STORY_DEFS,STORY_LOCATIONS,buildStorySet,storySeed,WARDROBES} from './storybook-sets.mjs?v=cinema2';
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
 {id:'moon',boxes:['..xxx..','.xx....','xx.....','xx.....','xx.....','.xx....','..xxx..'].flatMap((r,y)=>[...r].flatMap((v,x)=>v==='x'?[B([.28,.28,.22],[(x-2)*.27,(3-y)*.27,0],'#ffe8a4','emissive')]:[]))},
 {id:'gift',boxes:[B([.78,.78,.78],[0,.4,0],'#d76d79'),B([.82,.14,.82],[0,.85,0],'#e19b7a'),B([.17,.93,.83],[0,.45,0],'#f9de8c'),B([.83,.13,.17],[0,.86,0],'#f9de8c')]},
 {id:'ring',boxes:[...Array.from({length:8},(_,i)=>B([.16,.23,.16],[Math.sin(i*Math.PI/4)*.28,Math.cos(i*Math.PI/4)*.28,0],'#e8bb50','metal','pixel',[0,0,-i*Math.PI/4])),B([.23,.24,.24],[0,.4,0],'#ffefbe','emissive')]},
 {id:'bird',boxes:[B([.7,.27,.36],[0,0,0],'#fff0d1'),B([.28,.27,.26],[.36,.14,0],'#fff4dd'),B([.24,.1,.1],[.59,.13,0],'#d39643'),...[-1,1].map(s=>B([.52,.12,.5],[-.09,.12,s*.35],'#dfad99','matte','pixel',[s*.25,0,.2]))]},
 {id:'butterfly',boxes:[B([.10,.42,.08],[0,0,0],'#543542'),...[-1,1].flatMap(s=>[B([.4,.4,.1],[s*.25,.1,0],'#f9a5cf','matte','pixel',[0,0,s*.3]),B([.27,.26,.09],[s*.18,-.18,0],'#ffcb7f')])]},
 {id:'vehicle',boxes:[B([1.65,.52,2.7],[0,.6,0],'#c55b4c','metal'),B([1.42,.58,1.48],[0,1.12,-.12],'#a2ccd3','glass'),B([1.58,.13,1.53],[0,1.47,-.12],'#c55b4c'),...[-1,1].flatMap(x=>[-1,1].map(z=>B([.32,.52,.52],[x*.84,.28,z*.85],'#332c35'))),...[-1,1].map(s=>B([.32,.18,.1],[s*.52,.59,1.37],'#ffe0a0','emissive'))]},
 {id:'kite',boxes:[B([.85,.85,.09],[0,0,0],'#ed8f53','matte','weave',[0,0,.785]),B([.09,1.35,.04],[0,0,.05],'#fff0be'),B([1.35,.07,.04],[0,0,.06],'#ffd598'),...Array.from({length:6},(_,i)=>B([.06,.24,.06],[.09*Math.sin(i),-.75-i*.19,0],i%2?'#dd6378':'#edc462'))]},
 {id:'milk',boxes:[B([.50,.57,.50],[0,.28,0],'#fff1d3','matte','clay'),B([.55,.08,.55],[0,.60,0],'#dfcba6','glass'),B([.46,.04,.46],[0,.65,0],'#fff9e9'),B([.055,.31,.06],[.33,.32,0],'#c7d9d9','glass'),B([.13,.06,.06],[.28,.46,0],'#c7d9d9','glass')]},
 {id:'fruit',boxes:[B([1.05,.15,.72],[0,.06,0],'#b88450','matte','weave'),...Array.from({length:5},(_,i)=>B([.24,.26,.24],[(i-2)*.19,.24,.06*Math.sin(i)],['#e7b63d','#de6845','#78a54f'][i%3]))]},
 {id:'suitcase',boxes:[B([.85,1.05,.42],[0,.54,0],'#a06a46','matte','wood'),B([.13,1.02,.46],[-.23,.54,0],'#6a4e3f'),B([.13,1.02,.46],[.23,.54,0],'#6a4e3f'),B([.34,.13,.12],[0,1.15,0],'#664a38','metal')]},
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
export const CINEMA_PROPS=['lantern','heart','book','letter','flower','clock','umbrella','moon','gift','ring','bird','butterfly','vehicle','pump','kite','milk','fruit','suitcase','none'];
export const CINEMA_ATMOSPHERES=['petals','fireflies','rain','snow','dust','none'];
const propWords={book:/\b(book|page|reading|reads|diary|vaasikkura|vaasikka|variyaakki|pusthakam|kavithai)\b|പുസ്തകം|புத்தகம்|पुस्तक/iu,letter:/\b(letter|message|vaarthaiyaa|vaarthai|vaakkulaye|vaakku|words|note|write|pesu)\b|കത്ത്|கடிதம்|चिट्ठी/iu,heart:/\b(heart|hearts|heartbeat|nenju|nenjil|punnaana|idhayam|dil)\b|ഹൃദയം|இதயம்|दिल/iu,moon:/\b(moon|stars|sky|vinnukkula|vaan|nilavu|chand)\b|നിലാവ്|நிலவு|चाँद/iu,clock:/\b(clock|time|neram|varushama|wait)\b|സമയം|நேரம்/iu,flower:/\b(flower|flowers|rose|poo|poove)\b|പൂവ്|பூ/iu,vehicle:/\b(car|bike|ride|vandi|vandila|bus)\b|വണ്ടി|வண்டி/iu,umbrella:/\b(umbrella|rain|mazhai|mazha|baarish)\b|മഴ|மழை/iu,ring:/\b(ring|marriage|wedding|kalyanam)\b|കല്യാണം|திருமணம்/iu,bird:/\b(bird|paravai|parava|fly|freedom)\b|പക്ഷി|பறவை/iu,butterfly:/\b(butterfly|butterflies|poochi)\b|ശലഭം/iu,lantern:/\b(light|lamp|led|candle|velicham)\b|വിളക്ക്|விளக்கு/iu,pump:/\b(petrol|fuel|oothita|pump)\b/iu};
const defaults={dark:'lantern',light:'lantern',love:'heart',joy:'butterfly',sorrow:'heart',journey:'vehicle',fuel:'pump',rain:'umbrella',farewell:'letter',waiting:'clock',memory:'book',letter:'letter',gift:'flower',family:'ring',conflict:'letter',hope:'bird',shy:'flower',reflect:'moon',instrumental:'none'};
const acts={dark:'walk',light:'hold',love:'hug',joy:'dance',sorrow:'sit',journey:'walk',fuel:'reach',rain:'hold',farewell:'wave',waiting:'sit',memory:'idle',letter:'hold',gift:'reach',family:'idle',conflict:'point',hope:'reach',shy:'idle',reflect:'idle',instrumental:'idle'};
const face={dark:'surprised',light:'smile',love:'smile',joy:'smile',sorrow:'sad',farewell:'sad',waiting:'sad',conflict:'angry',hope:'smile',shy:'shy',gift:'smile',memory:'smile',letter:'calm'};
const propVariants={love:['heart','ring','flower'],joy:['butterfly','flower','bird'],sorrow:['heart','letter','moon'],waiting:['clock','letter','book'],memory:['book','letter','flower'],gift:['flower','gift','ring'],hope:['bird','flower','butterfly'],reflect:['moon','clock','book'],shy:['flower','butterfly','heart']};
function pickProp(s,seed){const requested=String(s.promptDescription||s.text||'').match(/\b(?:kite|milk|fruit|suitcase)\b/i)?.[0]?.toLowerCase();const matched=requested||(/\b(vinnukkula|vaanathil|stars|moon|nilavu)\b/iu.test(s.text||'')?'moon':Object.keys(propWords).find(k=>propWords[k].test(s.text||'')));const choices=propVariants[s.key];return s.cinemaProp||matched||(choices?choices[seed%choices.length]:defaults[s.key])||'lantern';}
const shotVariants={love:['medium','close-up','wide'],joy:['wide','tracking','medium'],sorrow:['close-up','medium','wide'],waiting:['medium','wide','close-up'],letter:['medium','close-up','tracking'],memory:['wide','medium','close-up'],hope:['wide','tracking','medium'],reflect:['wide','medium','close-up']};
const cameraVariants={love:['push-in','orbit','slow-pan'],joy:['orbit','pan-right','pull-out'],sorrow:['pull-out','static','slow-pan'],waiting:['slow-pan','push-in','static'],letter:['push-in','pan-left','orbit'],memory:['pull-out','orbit','slow-pan'],hope:['tilt-up','pull-out','pan-right'],reflect:['static','orbit','tilt-down']};
const seededChoice=(choices,seed)=>choices[seed%choices.length];
const explicitPlaces=[
 ['underwater',/\b(underwater|coral reef|ocean floor|seabed)\b/iu],
 ['desert',/\b(desert|dunes|oasis)\b/iu],['snow',/\b(snow|snowy|winter|glacier)\b/iu],
 ['space',/\b(outer space|galaxy|cosmos|moon surface)\b/iu],['castle',/\b(castle|palace|fortress)\b/iu],
 ['library',/\b(library|bookshop|bookshelf|reading room|read a book|diary|vaasikkura|vaasikka)\b|പുസ്തകം|புத்தகம்/iu],
 ['train',/\b(train ride|moving train|rail journey|train deck|on (?:a |the )?train|railway ride)\b|ട്രെയിനിൽ|ரயிலில்/iu],
 ['station',/\b(train|railway|station|ticket|platform)\b|ട്രെയിൻ|ரயில்/iu],
 ['coast',/\b(beach|ocean|seashore|sea shore|coast|waves|kadale|kadal|samudram)\b|കടൽ|கடல்/iu],
 ['riverside',/\b(river|riverside|riverbank|bridge|waterside|puzha|aaru)\b|പുഴ|ஆறு/iu],
 ['meadow',/\b(meadow|sunflower|flower field|flower garden|wildflowers|blossom|poongaatru)\b|പൂക്കൾ|மலர்கள்/iu],
 ['forest',/\b(forest|woods|jungle|woodland|kaadu)\b|കാട്|காடு/iu],
 ['rooftop',/\b(rooftop|roof terrace|terrace)\b/iu],
 ['cafe',/\b(cafe|café|coffee|tea shop|chaya)\b|ചായ/iu],
 ['fair',/\b(fairground|festival|carnival|amusement park|celebration|wedding)\b|ഉത്സവം|திருவிழா/iu],
 ['sky',/\b(floating island|cloud world|stars|moon|sky|vinnukkula|vaanathil|nilavu)\b|ആകാശം|வானம்/iu],
 ['room',/\b(room|home|window|bedroom|inside|door)\b|മുറി|வீடு/iu],
 ['street',/\b(road|street|bike|car|vehicle|bus|vandi|vandila|theru|theruvellam|petrol)\b|തെരുവ്|வண்டி/iu],
 ['hill',/\b(mountain|cliff|hill|horizon|sunrise|overlook)\b|മല|மலை/iu]
];
const emotionalPlaces={dark:['room','forest','rooftop'],light:['room','fair','garden'],love:['meadow','riverside','garden','cafe'],joy:['meadow','fair','courtyard'],sorrow:['coast','room','rooftop'],journey:['street','riverside','hill'],fuel:['street'],rain:['street','cafe','riverside'],farewell:['station','rooftop','coast'],waiting:['station','garden','cafe'],memory:['courtyard','library','meadow'],letter:['library','room','cafe'],gift:['meadow','fair','garden'],family:['room','courtyard','fair'],conflict:['room','street','rooftop'],hope:['hill','sky','meadow'],shy:['garden','library','meadow'],reflect:['hill','coast','riverside','garden']};
function place(s,prior,style,seed,used){
 if(s.cinemaLocation&&STORY_LOCATIONS.includes(s.cinemaLocation))return s.cinemaLocation;
 if(s.promptLocation)return s.promptLocation;
 const explicit=explicitPlaces.find(([,rx])=>rx.test(s.text||''))?.[0];if(explicit)return explicit==='reach'&&s.cast==='couple'&&i===1?'hold':explicit;
 const core=emotionalPlaces[s.key]||[locationFor(s,style,prior)];
 const songWorlds=[
 ['riverside','meadow','hill'],['rooftop','street','cafe'],['forest','garden','coast'],['courtyard','library','room'],['station','fair','hill'],['sky','coast','meadow'],['desert','castle','hill'],['snow','forest','cafe'],['space','sky','underwater']
 ];
 const palette=songWorlds[(s.songSeed??seed)%songWorlds.length];
 const options=['fuel','dark','rain'].includes(s.key)?core:[...new Set([...core,...palette])];
 // Hold continuity for genuinely continuing lyrics; otherwise diversify the
 // set against recent usage, with stable lyric-derived tie breaking.
 if(s.confidence==='context'&&prior&&prior.key===s.key)return prior.location;
 return [...options].sort((a,b)=>(used.get(a)||0)-(used.get(b)||0)+(a===prior?.location?.toString()?2:0)-(b===prior?.location?.toString()?2:0)||(storySeed(a+seed)%97)-(storySeed(b+seed)%97))[0];
}
const chooseCast=s=>s.promptCast&&s.promptCast!=='auto'?s.promptCast:['love','joy','rain','memory','letter','gift','family','conflict','shy','hope','farewell'].includes(s.key)?'couple':'boy';
const moveMap={prop:'match_cut',whip:'whip_pan',occlusion:'pass_in_front',overhead:'zoom_out',light:'fill_screen',focus:'match_cut',rain:'particle_dissolve',cut:'cut',portal:'portal','fly-through':'fly_through',morph:'morph','tile-reveal':'tile_reveal','particle-dissolve':'particle_dissolve','match-cut':'match_cut','zoom-out':'zoom_out','fill-screen':'fill_screen','cross-dissolve':'cross_dissolve'};
function motivatedMove(a,b,last=''){
 if(!a||!b)return 'cut';
 if(a.location===b.location&&a.prop===b.prop)return 'cut';
 if(a.prop!=='none'&&a.prop===b.prop)return 'match-cut';
 if(['room','library','cafe','classroom','flower-room','train'].includes(a.location)!==['room','library','cafe','classroom','flower-room','train'].includes(b.location))return last==='portal'?'occlusion':'portal';
 if(a.location==='sky'||b.location==='sky')return a.prop===b.prop&&a.prop!=='none'?'zoom-out':'cross-dissolve';
 if(a.key==='light'||b.key==='light')return 'fill-screen';
 if(['journey','joy','fuel'].includes(b.key)&&last!=='whip')return 'whip';
 if(['sorrow','waiting','memory','farewell','reflect'].includes(a.key)||['sorrow','waiting','memory','farewell','reflect'].includes(b.key))return 'cross-dissolve';
 if(a.prop!=='none'&&b.prop!=='none'&&a.prop!==b.prop&&last!=='morph'&&['book','heart','letter','flower','moon','butterfly'].includes(a.prop)&&['book','heart','letter','flower','moon','butterfly'].includes(b.prop))return 'morph';
 return last==='occlusion'?'cross-dissolve':'occlusion';
}
export function visualGroups(scenes,duration,style='valley',audioSeed=0){
 const list=[],used=new Map(),songSeed=storySeed(audioSeed+'|'+scenes.map(s=>s.text||s.promptDescription||'').join('|'));
 for(const s of scenes){
  if(s.confidence==='gap'&&list.length){list.at(-1).end=s.end;continue}
  const prior=list.at(-1);
  if(prior&&s.confidence!=='manual'&&prior.confidence!=='manual'&&s.promptBlock!=null&&prior.promptBlock===s.promptBlock){prior.end=s.end;continue}
  const seed=storySeed(songSeed+'|'+s.text+'|'+s.promptDescription+'|'+s.start);
  const loc=place({...s,songSeed},prior,style,seed,used),prop=pickProp(s,seed);
  used.set(loc,(used.get(loc)||0)+1);
  const authored=s.promptBlock!=null;const shot=authored?s.shot:seededChoice(shotVariants[s.key]||[s.shot||'medium'],seed);const camera=authored?s.camera:seededChoice(cameraVariants[s.key]||[s.camera||'slow-pan'],seed>>>8);
  list.push({...s,shot,camera,location:loc,prop,seed,songSeed,cast:chooseCast(s),atmosphere:s.cinemaAtmosphere||(s.setting==='rain'?'rain':loc==='snow'?'snow':s.setting==='night'||['sky','space','underwater'].includes(loc)?'fireflies':['garden','hill','meadow','forest'].includes(loc)?'petals':'dust')});
 }
 if(!list.length)return [];
 if(list[0].start>0)list[0].start=0;
 const authored=list.some(s=>s.promptBlock!=null);if(authored&&list.length>60)throw Error('Use at most 60 visual shots in one project. Lyrics remain independently timed.');
 const stride=authored?1:Math.max(1,Math.ceil(list.length/32)),groups=[];
 for(let i=0;i<list.length;i+=stride){const block=list.slice(i,i+stride),s=block.find(q=>q.confidence!=='gap')||block[0];groups.push({...s,start:block[0].start,end:block.at(-1).end});}
 groups.at(-1).end=duration;
 for(let i=1;i<groups.length;i++)groups[i].chosenTransition=motivatedMove(groups[i-1],groups[i],groups[i-1].chosenTransition);
 return groups;
}
const stamp=n=>String(Math.round(n*1e6)/1e6);
export function autoPrompt(scenes,duration,style='valley',audioSeed=0){
 return visualGroups(scenes,duration,style,audioSeed).map((s,i)=>`${stamp(s.start)}-${stamp(s.end)} action: ${s.key==='instrumental'?'reflect':s.key}; location: ${s.location}; lighting: ${s.setting}; shot: ${s.shot||'medium'}; camera: ${s.camera||'slow-pan'}; mood: ${s.key==='instrumental'?'reflect':s.key}; cast: ${s.cast}; prop: ${s.prop}; atmosphere: ${s.atmosphere}; transition: ${i===0?'cut':s.chosenTransition}`).join('\n');
}
// Saturated storybook palettes, front fill, cleaner shadows and less haze.
const palette={day:['#5bbced','#81c84e','#fff3bc','#a6ddff',2.65,.15],gold:['#81c8ef','#96c956','#ffe6a3','#ffd6a9',3.1,.20],sunset:['#ffae93','#a7bd65','#ffd08c','#c9c5ff',2.65,.28],blue:['#6d8eca','#7797a5','#c2ddff','#debbef',1.95,.23],rain:['#91adcd','#6b9494','#d5e6ff','#c7b6e2',1.9,.34],night:['#252d67','#526a83','#9bcaff','#fbb5cf',1.85,.34],dream:['#d1bff4','#a1cf83','#ffe1ba','#eab9f2',2.55,.22]};
function camera(s,n,deck=0,objects=[]){
 const pair=s.cast==='couple',train=s.location==='train',
 wide=['wide','extreme-wide'].includes(s.shot)||train,close=s.shot==='close-up'&&!train,
 z=train?(s.shot==='close-up'?7.3:9.7):s.shot==='extreme-wide'?15.8:wide?12.5:close?(pair?10.05:7.2):s.shot==='full-shot'?11.7:s.shot==='tracking'?11.1:(pair?11.0:9.4),
 y=deck+(train?2.95:close?3.35:3.6),focus=[pair?0:-.25,deck+(train?2.48:close?3.37:wide?2.7:2.8),0];
 let a=[n%2?.7:-.7,y,z],b=[n%2?-.35:.35,y+.12,z-.35],ta=[...focus],tb=[...focus],
 fa=wide?47:42,fb=fa;
 if(s.shot==='low-angle'){a[1]=deck+1.25;b[1]=deck+1.65;ta[1]=tb[1]=deck+2.8}
 if(s.shot==='high-angle'){a[1]=deck+6.0;b[1]=deck+5.6;ta[1]=tb[1]=deck+1.9}
 if(s.shot==='overhead'){a=[0,deck+12.4,5.6];b=[.5,deck+12.0,5.2];ta[1]=tb[1]=deck+.8;fa=fb=50}
 if(s.shot==='over-shoulder'){a[0]=2.2;b[0]=1.8;ta[0]=tb[0]=pair?-.35:0}
 const moving=objects.filter(o=>['boy','girl'].includes(o.object)&&o.motion?.length>1);
 switch(s.camera){
 case 'pull-out':b[2]=z+.85;break;
 case 'push-in':b[2]=z-(pair?.38:.65);break;
 case 'orbit':a[0]=-1.28;b[0]=1.28;break;
 case 'pan-left':a[0]=1.45;b[0]=-.95;break;
 case 'pan-right':a[0]=-1.45;b[0]=.95;break;
 case 'tilt-up':a[1]=deck+2.9;b[1]=deck+4.15;break;
 case 'tilt-down':a[1]=deck+4.3;b[1]=deck+3.25;break;
 case 'static':b=[...a];break;
 case 'tracking':{
  if(moving.length){for(const [axis,k] of [[0,0],[2,2]]){
   const offset=moving.reduce((v,o)=>v+o.motion[0].position[k]-o.position[k],0)/moving.length;
   const delta=moving.reduce((v,o)=>v+o.motion.at(-1).position[k]-o.position[k],0)/moving.length;
   a[axis]+=offset;b[axis]=a[axis]+delta-offset;ta[axis]+=offset;tb[axis]+=delta;
  }}else{a[0]=-1.1;b[0]=1.1;ta[0]=-.25;tb[0]=.25}
  break;
 }
 case 'truck-left':a[0]=1.5;b[0]=-1.5;ta[0]=.6;tb[0]=-.6;break;
 case 'truck-right':a[0]=-1.5;b[0]=1.5;ta[0]=-.6;tb[0]=.6;break;
 case 'crane-up':a[1]=deck+2.8;b[1]=deck+7.2;b[2]=z+1.4;tb[1]=deck+1.7;break;
 case 'crane-down':a[1]=deck+7.2;b[1]=deck+2.8;a[2]=z+1.4;ta[1]=deck+1.7;break;
 case 'pedestal-up':a[1]=deck+2.8;b[1]=deck+4.5;tb[1]+= .45;break;
 case 'pedestal-down':a[1]=deck+4.5;b[1]=deck+2.8;ta[1]+=.45;break;
 case 'dolly-zoom':b[2]=z+1.8;fb=2*Math.atan(Math.tan(fa*Math.PI/360)*z/b[2])*180/Math.PI;break;
 case 'whip-pan':a[0]=-2.4;b[0]=2.4;break;
 case 'aerial':a=[-2.5,deck+9.2,z+2.4];b=[2.5,deck+7.2,z+1.2];ta[1]=tb[1]=deck+1.4;fa=fb=49;break;
 case 'handheld':{
  const count=5;return Array.from({length:count},(_,i)=>{const t=i/(count-1);return {time:s.start+(s.end-s.start)*t,position:[a[0]+Math.sin(i*2.1)*.09,a[1]+Math.sin(i*3.2)*.07,z-.15*t],target:focus,fov:fa}});
 }
 }
 return [{time:s.start,position:a,target:ta,fov:fa},{time:s.end,position:b,target:tb,fov:fb}];
}

const tint=(hex,other,strength)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-strength)+parseInt(other.slice(i,i+2),16)*strength).toString(16).padStart(2,'0')).join('');
const songColors=[['#9ce7f3','#c2ee7b'],['#70b4ff','#68d297'],['#ffc6bd','#e9da8b'],['#bfbcff','#93ddbf'],['#afe7fc','#cef05e'],['#f5d2ef','#89d4ad']];
function themedPalette(s){const source=[...(palette[s.setting]||palette.day)];const env={desert:['#ffcaa1','#e8bf79'],snow:['#bedff7','#e3f3f8'],space:['#34336a','#8179a5'],castle:['#cedbf1','#c9b6a9'],underwater:['#3996ac','#7fc5b7']}[s.location];if(env){source[0]=env[0];source[1]=env[1]}const accent=songColors[s.songSeed%songColors.length],muted=['night','blue','rain'].includes(s.setting)? .09:.21;return [tint(source[0],accent[0],muted),tint(source[1],accent[1],muted),source[2],tint(source[3],accent[0],.12),source[4],source[5]];}
const item=(id,object,position,scale=1,rotation=[0,0,0])=>({id,object,position,scale:[scale,scale,scale],rotation});

// Keep intuitive motion verbs separate from mood classification.
export function actingFor(s,i=0){
 const desc=(s.promptDescription||s.text||'').toLowerCase();
 const text=desc.match(/(?:^|[;,|\s])(?:action|activity)\s*[:=]\s*([^;|,]+)/i)?.[1]||desc;
 if(s.location==='train')return 'sit';
 const explicit=[
  [/head.?scratch|scratch|confus|ask-back|ask-confused|shrug/,'shrug'],
  [/peek|hide.and|shy.glance/,'peek'],[/read|flip.book|study|write|draw|paint/,'read'],
  [/chase|sprint|race|run\b/,'run'],[/jump|hop|skip/,'jump'],
  [/wave|greet/,'wave'],[/cry|weep|sob/,'cry'],[/sit|wait|rest/,'sit'],
  [/talk|ask|sing|laugh/,'talk'],[/walk|stroll|march/,'walk'],
  [/hug|embrace/,'hug'],[/give|gift|offer/,'reach'],[/dance|twirl/,'dance'],
  [/point|raise.hand/,'point'],[/carry|hold|adjust/,'hold']
 ].find(([rx])=>rx.test(text))?.[1];
 if(explicit)return explicit==='reach'&&s.cast==='couple'&&i===1?'hold':explicit;
 if(s.key==='gift')return i===0?'reach':'hold';
 if(s.key==='shy')return 'peek';
 if(s.key==='letter'||s.key==='memory'&&s.prop==='book')return 'read';
 if(s.key==='reflect'&&s.prop!=='none')return 'hold';
 return acts[s.key]||'idle';
}

function assets(s,n){
 const {out,scatter,deck}=buildStorySet(s.location,storySeed(s.songSeed+"|"+s.location),s.setting,s.key);
 if(s.location==='train')for(const o of out.filter(o=>o.id.startsWith('passing_tree'))){o.motion=[{time:s.start,position:o.position},{time:s.end,position:[o.position[0]-Math.min(30,3.8*(s.end-s.start)),o.position[1],o.position[2]]}];}
 const y=deck+(['vehicle','pump','umbrella'].includes(s.prop)?0:['moon','bird','butterfly','kite'].includes(s.prop)?(s.prop==='moon'?5.3:3.9):s.location==='train'?1.1:1.7);
 if(s.prop!=='none'&&!(s.location==='train'&&s.prop==='vehicle')){
  const scale=s.prop==='vehicle'?.8:s.prop==='moon'?1.75:s.prop==='book'?1:.83;
  const prop=item('prop_'+s.prop,s.prop,[s.cast==='couple'?-.57:.24,y,s.prop==='moon'?-4.4:s.prop==='vehicle'?-2.2:.50],scale,[0,0,s.prop==='book'?-.10:0]);
  if(s.key==='gift'&&s.cast==='couple'&&!['moon','bird','butterfly','vehicle','pump','umbrella'].includes(s.prop)){prop.position=[-.45,y+.18,.43];prop.motion=[{time:s.start,position:prop.position},{time:s.start+(s.end-s.start)*.54,position:[0,y+.26,.48]},{time:s.end,position:[.45,y+.18,.43]}];}
  if(['bird','butterfly','kite'].includes(s.prop))prop.motion=[{time:s.start,position:prop.position},{time:s.end,position:[s.cast==='couple'?.5:1.35,y+.36,-.15]}];
  out.push(prop);
 }
 if(actingFor(s)==='sit'&&s.location!=='train')out.push({...item('seat','park_bench',[0,deck,-.35],1),scale:[s.cast==='couple'?1.30:1,1,1]});
 const cast=s.cast==='couple'?['boy','girl']:[s.cast==='girl'?'girl':'boy'];
 cast.forEach((who,i)=>{
  const pair=cast.length>1,x=pair?(i===0?-1.23:1.23):-.45,action=acts[s.key]||'idle';
  const actual=actingFor(s,i);
  let o={...item(who,who,[x,deck,0],1,[0,pair?(i===0?.10:-.10):.12,0]),action:actual,face:face[s.promptMood]||face[s.key]||'calm'};
  if(['walk','run'].includes(actual)){const stride=actual==='run'?1.4:.62;const dir=i===0?1:-1;
   o.motion=[{time:s.start,position:[x-dir*stride,deck,-1.0]},{time:(s.start+s.end)*.5,position:[x,deck,-.25]},{time:s.end,position:[x+dir*stride*.34,deck,.8]}];o.physics={facing:'path'};}
  if(s.key==='love'&&pair&&s.location!=='train'){o.rotation=[0,i===0?.38:-.38,0];o.motion=[{time:s.start,position:[x,deck,0]},{time:s.end,position:[x*.77,deck,0]}];}
  if(actual==='dance'&&s.location!=='train'){const side=i===0?-1:1;o.motion=[{time:s.start,position:[x,deck,0]},{time:(s.start+s.end)*.5,position:[x+side*.30,deck,.20]},{time:s.end,position:[x,deck,0]}];}

  if(s.location==='train'){o.position=[pair?x*.87:0,deck,-.33];o.rotation=[0,pair?(i===0?.30:-.30):.15,0];if(pair)o.physics={gaze:{target:cast[1-i],offset:[0,2.7,0]}};}
  if(actual==='sit'&&out.some(q=>q.id==='seat')){o.position=[pair?x*.72:0,deck,-.35];}
  const target='prop_'+s.prop;
  if(['hold','reach','point','read'].includes(actual)&&(i===0||s.key==='gift')&&out.some(p=>p.id===target))o.physics={...o.physics,gaze:{target,offset:[0,.25,0]},[i===0?'rightHand':'leftHand']:{target,offset:[0,.08,.09]}};
  else if(pair&&['love','shy','farewell','letter','gift'].includes(s.key))o.physics={...o.physics,gaze:{target:cast[1-i],offset:[0,2.8,0]}};
  if(pair&&s.key==='love'&&s.location!=='train'){
   o.position[0]=i===0?-.98:.98;
   o.motion=[{time:s.start,position:[o.position[0],deck,0]},{time:s.end,position:[o.position[0]*.82,deck,.06]}];
   o.rotation=[0,i===0?.54:-.54,0];
   o.physics={...o.physics,[i===0?'rightHand':'leftHand']:{target:cast[1-i],offset:[i===0?-.91:.91,1.64,.29]}};
  }
  out.push(o);
 });
 return {out,scatter,deck};
}
export function buildCinemaPlan(scenes,duration,cues,style='valley',audioSeed=0){
 const groups=visualGroups(scenes,duration,style,audioSeed);
 const shots=groups.map((s,i)=>{
  const [background,ground,key,rim,intensity,volume]=themedPalette(s),{out,scatter,deck}=assets(s,i);
  const indoor=['room','train','library','classroom','flower-room'].includes(s.location);const lighting={key:{color:key,intensity:indoor?intensity*.85:intensity,position:indoor?[-3.5,6,-8]:[-5,8,6]},rim:{color:rim,intensity:indoor?1.3:1.1,position:indoor?[4,4,6]:[4,5,-7]},ambient:{color:'#d9d5ed',intensity:indoor?.94:.96},fog:{color:background,near:16,far:55},shadows:true};
  for(const name of ['key','rim','ambient','fog'])if(s.lightingOverrides?.[name])Object.assign(lighting[name],s.lightingOverrides[name]);
  if(lighting.fog.far<=lighting.fog.near){lighting.fog.near=Math.min(lighting.fog.near,159);lighting.fog.far=Math.min(160,lighting.fog.near+1)}
  if(typeof s.lightingOverrides?.shadows==='boolean')lighting.shadows=s.lightingOverrides.shadows;
  return {time:s.start,end:s.end,background,ground:['sky','train','room','classroom','flower-room'].includes(s.location)?null:ground,objects:out,camera:camera(s,i,deck,out),transition:{move:'cut',target:out.find(o=>o.object==='boy'||o.object==='girl')?.id||out[0].id,seconds:.2},lighting,cinema:{volume:indoor?Math.max(.45,volume):Math.max(.26,volume),bloom:.27,aperture:.23,ambientOcclusion:.80,exposure:['sorrow','waiting','farewell','dark'].includes(s.promptMood||s.key)?1.00:1.08,saturation:['sorrow','waiting','farewell','dark'].includes(s.promptMood||s.key)?1.04:1.16,grain:.008,vignette:.07,sky:background},caption:{placement:'top'},...(s.atmosphere==='none'?{}:{atmosphere:{kind:s.atmosphere,color:s.atmosphere==='rain'?'#bbcbe6':'#f8d79a',density:.52}}),...(scatter.length?{scatter}:{})};
 });
 for(let i=0;i<shots.length-1;i++){
  const s=shots[i],n=shots[i+1],requested=groups[i+1].cinemaTransition||groups[i+1].promptTransition||'auto';
  let move=moveMap[requested]||moveMap[groups[i+1].chosenTransition]||'cut';
  const previous=i?shots[i-1].transition.move:null;
  if(requested==='light'&&previous==='fill_screen')move='cross_dissolve';
  if(requested==='auto'&&move===previous&&move!=='cut')move=move==='whip_pan'?'pass_in_front':'cross_dissolve';
  const desired=move==='whip_pan'?.7:move==='cross_dissolve'?1.25:1.75;
  const seconds=Math.max(.2,Math.min(desired,(s.end-s.time)*.72,(n.end-n.time)*.72));
  const pi=s.objects.find(o=>o.id.startsWith('prop_')),ni=n.objects.find(o=>o.id.startsWith('prop_'));
  const shared=pi&&ni&&pi.object===ni.object;
  const foreground=s.objects.find(o=>['storybook_tree','sunflower','market_stall','storybook_frame','townhouse','palm','teal_train','arched_window','festival_arch'].includes(o.object));
  const fallback=foreground||s.objects.find(o=>!['boy','girl'].includes(o.object))||s.objects[0];
  let tr={move,seconds,target:(pi||fallback).id};
  if(['match_cut','zoom_out'].includes(move)){
   if(shared){tr.target=pi.id;tr.nextTarget=ni.id}
   else if(pi&&ni&&['heart','moon','book','letter','flower','clock','ring','gift','butterfly','kite','milk','fruit'].includes(pi.object)&&['heart','moon','book','letter','flower','clock','ring','gift','butterfly','kite','milk','fruit'].includes(ni.object)){tr.move='morph';tr.target=pi.id;tr.nextTarget=ni.id;}
   else{const common=s.objects.find(o=>!['boy','girl'].includes(o.object)&&n.objects.some(q=>q.object===o.object)&&['carriage_interior','festival_wheel','moon','clock','book','heart'].includes(o.object));
    if(common&&common.object!=='carriage_interior'){tr.target=common.id;tr.nextTarget=n.objects.find(q=>q.object===common.object).id;}
    else{tr.move='cross_dissolve';tr.target=fallback.id;}
   }
  }
  if(move==='morph'){
   if(pi&&ni){tr.target=pi.id;tr.nextTarget=ni.id}
   else{tr.move='cross_dissolve';tr.target=fallback.id;}
  }
  if(move==='pass_in_front')tr.target=(pi||foreground||fallback).id;
  if(move==='fill_screen'&&!pi){tr.move='pass_in_front';tr.target=fallback.id;}
  if(tr.move==='pass_in_front'&&!s.objects.some(o=>o.id===tr.target&&!['boy','girl'].includes(o.object)))tr.move='cut';
  if(['portal','fly_through'].includes(move)){
   // Enter through an off-axis foreground doorway. Putting it behind the
   // cast caused the camera to pass through their heads at the join.
   const actors=s.objects.filter(o=>['boy','girl'].includes(o.object));
   const floor=actors[0]?.position[1]??0;
   const forwardZ=Math.max(0,...actors.flatMap(o=>[o.position[2],...(o.motion||[]).map(k=>k.position[2])]));
   s.objects.push(item('visual_door','storybook_frame',[3.15,floor,forwardZ+2.55],1));
   tr.target='visual_door';const entry=n.camera[0].position;
   const target=n.camera[0].target, yaw=Math.atan2(entry[0]-target[0],entry[2]-target[2]);
   tr.portal={size:[3.25,4.05],offset:[0,2.1,.38],entry:[entry[0],entry[1],entry[2]-.85],scale:1,yaw};
  }
  s.transition=tr;
  if(requested!=='auto'&&moveMap[requested]&&moveMap[requested]!==tr.move)groups[i+1].editAdaptation={requested,used:tr.move};
 }
 const used=new Set(shots.flatMap(s=>[...s.objects.map(o=>o.object),...(s.scatter||[]).map(o=>o.object)]));
 const seed=groups[0]?.songSeed??0;
 const raw={version:2,objects:[...defs,...STORY_DEFS].filter(d=>used.has(d.id)).map(d=>d.rig?{...d,wardrobe:WARDROBES[1+(storySeed(seed+'|clothes')%(WARDROBES.length-1))],characterSeed:storySeed(seed+'|'+d.rig+'|face')}:d),shots};
 return {raw,plan:parsePlan(JSON.stringify(raw),{cues}),groups};
}
