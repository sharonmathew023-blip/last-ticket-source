import {analyzeStoryBrief} from './story-brief.mjs?v=unified4';
// Local custom director. Lyrics supply captions and timing only; prompt supplies visuals.
// No API request, no lyric interpretation, no arbitrary 3D asset generation.
import {SCENES,shotFor,clamp} from './director.mjs?v=unified4';
import {LOCATIONS,locationFor} from './staging.mjs';
import {EDIT_LABELS} from './transitions.mjs';
import {energyAround} from './mood.mjs';
import {LOCATION_FALLBACK,storySeed,STORY_LOCATIONS} from './storybook-sets.mjs?v=unified4';
export const PROMPT_LIMIT=16000;
const aliases={
 action:{
  dark:['search','searching','searches','look around','looking around','darkness'],light:['lantern','light a lamp','hold a lamp','holds a lamp','hold a lantern','holds a lantern','light discovery'],
  love:['embrace','hug','hugs','hugging','kiss','kisses','kissing','hold hands','holding hands','reunite','reunion','romance','love'],
  joy:['dance','dances','dancing','celebrate','celebration','jump','laugh','happy'],
  sorrow:['cry','cries','crying','weep','weeping','sad','sorrow','heartbroken','lonely','tears'],
  journey:['walk','walks','walking','travel','travelling','traveling','journey','run','runs','running'],
  fuel:['pump','fuel','petrol','repair','refuel'],rain:['umbrella','shelter','rainwalk','sheltering'],
  farewell:['wave goodbye','say goodbye','goodbye','farewell','depart','departure','leave','leaving'],
  waiting:['wait','waits','waiting','sit','sits','sitting','bench','longing'],memory:['memory','memories','flashback','childhood','reminisce'],
  letter:['letter','write','writing','message','hand over a letter','pass a letter'],
  gift:['gift','present','bouquet','give a gift'],family:['family','parents','father','mother','wedding','meet family'],
  conflict:['argue','argues','arguing','fight','fighting','refuse','argument','turn away','angry','conflict'],
  hope:['hope','look at the horizon','looks at the horizon','watch the sunrise','watches the sunrise','face the horizon','new beginning'],
  shy:['shy','hide','hides','hiding','peek','peeking','blush'],reflect:['reflect','reflective','stand','stands','standing','look','looks','gaze','quiet moment','talk','talking']
 },
 location:{room:['room','bedroom','house','home','interior','indoors','classroom'],station:['station','railway station','train platform','platform','railway'],street:['street','road','city street','alley','city','market'],garden:['garden','park','garden path','flower garden','forest'],hill:['hill','hills','hilltop','overlook','mountain overlook','valley','horizon'],courtyard:['courtyard','schoolyard','school','school courtyard']},
 lighting:{day:['day','daylight','bright day','sunny','daytime'],night:['night','nighttime','dark','moonlight','midnight','neon night'],gold:['gold','golden','golden hour','warm light','warm','sunlit','warm lighting'],blue:['blue','cold','cool light','blue hour','cool','melancholy lighting'],rain:['rain','rainy','storm','raining','drizzle','wet'],sunset:['sunset','sunrise','dawn','dusk','evening','twilight'],dream:['dream','dreamy','dreamlike','pastel','nostalgic']},
 shot:{wide:['wide','wide shot','establishing shot','long shot'],medium:['medium','medium shot','mid shot'],tracking:['tracking','tracking shot','follow shot'], 'close-up':['close-up','close up','closeup','portrait shot','tight shot'], 'over-shoulder':['over-shoulder','over the shoulder','over-the-shoulder','ots']},
 camera:{'push-in':['push-in','push in','dolly in','zoom in','slow zoom in'],'pull-out':['pull-out','pull out','dolly out','zoom out'],orbit:['orbit','orbiting','circle around','circling'], 'pan-left':['pan-left','pan left'], 'pan-right':['pan-right','pan right'], 'tilt-up':['tilt-up','tilt up'], 'tilt-down':['tilt-down','tilt down'],handheld:['handheld','hand-held','shaky camera'],'slow-pan':['slow-pan','slow pan'],static:['static','locked camera','locked-off','fixed camera','still camera']},
 transition:{auto:['auto','automatic'],prop:['prop','object match','match cut','object match cut'],whip:['whip','whip pan'],occlusion:['occlusion','foreground wipe','object wipe'],overhead:['overhead','overhead sweep','crane sweep','top down'],light:['light reveal','light wipe','light burst','light'],focus:['focus','focus pull','rack focus','blur transition'],rain:['rain-glass wipe','rain glass wipe','rain wipe'],cut:['cut','hard cut','rhythmic cut','clean cut','none']},
 cast:{auto:['auto','default'],boy:['boy','man','male','boy alone','man alone','solo boy'],girl:['girl','woman','female','girl alone','woman alone','solo girl'],couple:['couple','pair','both','two characters','lovers']},
 mood:{dark:['dark','fearful','scary'],light:['bright','discovery'],love:['love','romantic','romance','loving'],joy:['joy','happy','cheerful','excited','joyful'],sorrow:['sad','sorrow','sadness','heartbroken','melancholy','lonely'],journey:['adventure','determined','journey'],fuel:['effort','struggle'],rain:['rain','stormy'],farewell:['farewell','bittersweet'],waiting:['longing','waiting'],memory:['memory','nostalgic','dreamy'],letter:['letter','tender'],gift:['gift','surprise'],family:['family'],conflict:['conflict','angry','tense'],hope:['hope','hopeful','uplifting'],shy:['shy','bashful'],reflect:['reflect','calm','quiet','peaceful']}
};
// Additional cinematic controls have real v2 equivalents. The legacy renderer
// still receives its supported transition/action vocabulary on GPU fallback.
Object.assign(aliases.transition,{'match-cut':['match-cut','anchored match'],'fill-screen':['fill-screen','object zoom'],'zoom-out':['zoom-out'],'portal':['portal','doorway reveal'],'fly-through':['fly-through','through opening'],'morph':['morph','object morph'],'tile-reveal':['tile-reveal','voxel reveal'],'particle-dissolve':['particle-dissolve','particle reveal'],'action-match':['action-match','motion match','match action','character match','cut on action','performance match'],'cross-dissolve':['cross-dissolve','crossfade','fade','soft dissolve','dissolve','cross fade','fade transition']});
aliases.prop=Object.fromEntries(['lantern','heart','book','letter','flower','clock','umbrella','moon','gift','ring','bird','butterfly','vehicle','pump','none'].map(k=>[k,[k]]));
aliases.atmosphere=Object.fromEntries(['petals','fireflies','rain','snow','dust','none'].map(k=>[k,[k]]));
aliases.action.love.push('confess','confession','reach for each other','eye contact','hand holding','slow embrace','reconciliation');
aliases.action.letter.push('read','reading','reading a book','turn pages','whisper','conversation','recite');
aliases.action.shy.push('glance','shy glance','look away','blushing');
aliases.action.journey.push('stroll','run toward','wander','approach','walk away');
aliases.action.hope.push('dream','dreaming','stargaze','look up');
aliases.location.garden=aliases.location.garden.filter(s=>s!=='forest');
aliases.location.garden.push('park bench');
aliases.location.room=aliases.location.room.filter(v=>v!=='classroom');
 aliases.location.room.push('bedroom window');
aliases.location.hill.push('cliff','mountain','hilltop viewpoint');
aliases.location.street.push('city lane','neon alley','rainy road','town square');
Object.assign(aliases.location,{
 library:['library','reading room','bookshop','bookshelves'],cafe:['cafe','café','coffee shop','tea shop'],
 meadow:['meadow','flower field','sunflower field','wildflower field','flower meadow'],
 forest:['forest','woodland','forest path','woods','jungle'],
 coast:['coast','beach','seashore','ocean','seaside','sea shore'],
 rooftop:['rooftop','roof terrace','terrace'],riverside:['riverside','riverbank','river','bridge','waterside'],
 train:['train','train ride','moving train','train deck','on a train','rail journey'],
 fair:['fair','festival','carnival','fairground','festival lights','amusement park'],
 sky:['sky','open sky','floating island','cloud island','cloud world'],desert:['desert','dunes','sand dunes','oasis'],snow:['snow','snowy mountain','winter wonderland','snowfield'],space:['space','outer space','galaxy','moon surface','cosmos'],castle:['castle','palace','fortress','medieval castle'],underwater:['underwater','underwater castle','ocean floor','underwater world','coral reef'],temple:['temple','gopuram','temple street'],festival:['festival','street festival','south indian festival'],school:['school','school street','school grounds'],bedroom:['bedroom','sleeping room'],'bus-stop':['bus-stop','bus stop','bus shelter'],stage:['stage','concert stage','performance stage'],balcony:['balcony','house balcony'],cityscape:['cityscape','aerial city','night city','top down city'],'family-room':['family-room','family room','parents home','living room','dining room'],arcade:['arcade','vending arcade','vending machine room'],astrology:['astrology','fortune teller stall','astrologer stall']
});
Object.assign(aliases.location,{'paddy-field':['paddy field','rice field','paddy farm','rice paddies'],'village-street':['village street','village road','rural lane','village lane','village'],'village-door':['village door','veranda','porch','doorway','pillar'],classroom:['classroom','classroom dream','school classroom','schoolroom'],'flower-room':['flower room','flower decorated room','wedding room','ceremony room']});
 Object.assign(aliases.prop,{kite:['kite','paper kite'],milk:['milk','milk glass','glass of milk'],fruit:['fruit','fruit basket','banana','fruit plate'],suitcase:['suitcase','luggage','travel bag']});
 aliases.cast.couple.push('adult groom and bride','groom and bride','bride and groom','husband and wife');
 aliases.cast.boy.push('groom','husband');aliases.cast.girl.push('bride','wife');
 aliases.lighting.gold.push('lamp','lamplight','morning');
 aliases.lighting.gold.push('backlight','golden backlight','god rays','volumetric light','sunbeam');
aliases.lighting.dream.push('soft bloom','pastel haze','dream lighting');
aliases.lighting.night.push('starlight','moonlit','low key');
aliases.camera['push-in'].push('dolly forward','slow dolly');
aliases.camera['pull-out'].push('crane out','reveal shot');
aliases.camera.orbit.push('arc shot','360 orbit');
aliases.shot['close-up'].push('extreme close-up','detail shot','macro');
// Canonical movements are implemented in both renderers. Common director
// phrasing is normalized to real supported motion rather than rejected.
Object.assign(aliases.camera,{
 tracking:['tracking','tracking shot','follow','follow shot','follow camera','subject tracking','follow subject','slow tracking','slow tracking shot','dolly tracking','side tracking','lateral tracking','tracking forward','tracking backward','steadicam','gimbal','smooth follow'],
 'truck-left':['truck left','tracking left','track left','slide left','slider left','lateral left','sideways left','dolly left'],
 'truck-right':['truck right','tracking right','track right','slide right','slider right','lateral right','sideways right','dolly right'],
 'crane-up':['crane up','jib up','boom up','rise','rising camera','crane rise','aerial rise','drone rise'],
 'crane-down':['crane down','jib down','boom down','descend','descending camera','aerial descent','drone descent'],
 'pedestal-up':['pedestal up','lift up','vertical rise'],
 'pedestal-down':['pedestal down','lower down','vertical drop'],
 'dolly-zoom':['dolly zoom','vertigo effect','vertigo shot','zolly'],
 'whip-pan':['whip pan','swish pan','fast pan','snap pan'],
 'aerial':['aerial','aerial shot','drone','drone shot','bird eye','birds eye','bird s eye','flyover','fly over'],
});
aliases.camera['push-in'].push('slow push in','dolly-in shot','slow dolly in','creep in','push forward','zoom-in','zoom-in shot');
aliases.camera['pull-out'].push('slow pull back','pull back','dolly back','dolly backward','zoom-out shot','slow zoom out');
aliases.camera.orbit.push('arc','orbit shot','arc around','360 degree orbit','circle','half orbit','slow orbit');
aliases.camera['pan-left'].push('slow pan left','pan to left','pan leftward');
aliases.camera['pan-right'].push('slow pan right','pan to right','pan rightward');
aliases.camera['tilt-up'].push('tilt upward','look up');
aliases.camera['tilt-down'].push('tilt downward','look down');
aliases.camera.static.push('locked','lock off','still','tripod','fixed','hold','hold frame');
aliases.camera.handheld.push('handheld camera','subtle handheld','handheld movement','documentary handheld');
aliases.camera['slow-pan'].push('pan','slow pan shot','gentle pan');
Object.assign(aliases.shot,{
 'low-angle':['low angle','low angle shot','hero shot','worm eye','worm s eye'],
 'high-angle':['high angle','high angle shot','elevated shot'],
 overhead:['overhead','overhead shot','top down','top-down shot','bird s eye','birds eye view'],
 'full-shot':['full shot','full body','full-body shot','full length','head to toe'],
 'extreme-wide':['extreme wide','extreme wide shot','establishing wide','ultra wide','extreme long shot','ews'],
});
aliases.shot.wide.push('establishing','landscape shot','two shot','two-shot','group shot','ws');
aliases.shot.medium.push('mid','medium close up','mcu','waist up','ms');
aliases.shot['close-up'].push('close','cu','ecu','insert shot','reaction shot');
aliases.shot.tracking.push('follow','moving shot','side tracking shot');
aliases.shot['over-shoulder'].push('shoulder shot','over shoulder','reverse shot');
aliases.transition.prop.push('match','graphic match','match shot');aliases.transition['action-match'].push('match on action');
aliases.transition.occlusion.push('wipe','foreground pass','pass in front','mask wipe','screen wipe');
aliases.transition.focus.push('rack-focus','defocus','focus shift','blur','blur dissolve');
aliases.transition['particle-dissolve'].push('particle fade','particle wipe','dust dissolve');
aliases.transition['tile-reveal'].push('pixel reveal','block reveal','voxel dissolve');
aliases.transition['fill-screen'].push('zoom transition','object fill','zoom in');
aliases.transition['fly-through'].push('fly through','camera through','tunnel transition');
aliases.transition.morph.push('shape morph','morphing','transform');
aliases.transition.portal.push('portal transition','doorway','portal reveal');
aliases.transition.cut.push('jump cut','straight cut','beat cut');
aliases.lighting.gold.push('golden sunlight','warm backlighting','rim light','warm rim','sun rays','volumetric lighting','light shafts');
aliases.lighting.blue.push('cool blue','soft blue','blue moonlight','overcast');
aliases.lighting.dream.push('soft light','diffused light','soft glow','hazy glow','cinematic haze','ethereal');
aliases.lighting.night.push('neon','night lighting','dark moody','candlelight');
aliases.lighting.day.push('natural light','bright sunlight','high key','soft daylight');
aliases.lighting.sunset.push('golden sunset','early morning','sunrise glow','orange sunset');
aliases.lighting.rain.push('rainy night','misty rain','storm light');
aliases.atmosphere.petals.push('flower petals','falling petals','cherry blossoms');
aliases.atmosphere.fireflies.push('sparkles','glowing particles','floating lights','bokeh','stars');
aliases.atmosphere.dust.push('dust motes','floating dust','haze','mist','fog','smoke');
aliases.atmosphere.rain.push('drizzle','rain drops','rainfall');
aliases.atmosphere.snow.push('snowflakes','falling snow');
aliases.prop.flower.push('rose','flowers','bouquet','sunflower');
aliases.prop.book.push('diary','notebook','open book','journal');
aliases.prop.vehicle.push('car','automobile','toy car');
aliases.prop.letter.push('envelope','note','love letter','message');
aliases.prop.heart.push('love heart','glowing heart','broken heart');
aliases.prop.lantern.push('lamp','light bulb','bulb','candle','torch');
aliases.prop.clock.push('wall clock','timepiece');
aliases.prop.gift.push('present','gift box');
aliases.prop.moon.push('glowing moon','crescent moon');
aliases.location.room.push('living room','hallway','studio','bedroom interior');
aliases.location.station.push('rail platform','bus station','bus stop','railway platform');
aliases.location.street.push('highway','urban street','cityscape','street corner');
aliases.location.garden.push('botanical garden','park path','flower park');
aliases.location.hill.push('mountains','mountain top','tea hills','hill station');
aliases.location.cafe.push('coffeehouse','restaurant','cafeteria');
aliases.location.coast.push('shore','beachfront','sea','ocean shore','seaside promenade');
aliases.location.riverside.push('river bank','waterfront','river bridge','wooden bridge');
aliases.location.forest.push('wood','wooded path','deep forest');
aliases.location.meadow.push('grassland','open field','field of flowers','flower garden meadow');
aliases.location.sky.push('clouds','floating world','dream world');
aliases.location.fair.push('funfair','fairy lights','festival ground');
aliases.action.joy.push('smile','smiling','laughing','twirl','spinning','celebrating','playful dance');
aliases.action.love.push('hold her hand','hold his hand','approach each other','meet eyes','romantic embrace','hug each other');
aliases.action.waiting.push('waiting alone','sit alone','wait patiently','look out the window');
aliases.action.journey.push('walk together','walk slowly','running toward','ride','riding','ride a train','drive','cycling');
aliases.action.sorrow.push('cry alone','shed tears','wipe tears','sigh','grieve');
aliases.action.reflect.push('thinking','think','ponder','breathe','look at camera','look into distance');
aliases.action.farewell.push('wave','waving','part ways','walk away sadly');
aliases.mood.reflect.push('serene','tranquil','contemplative','introspective','gentle');
aliases.mood.love.push('romance','affectionate','tender romance','passionate');
aliases.mood.sorrow.push('grief','despair','melancholic','painful','heartbreak');
aliases.mood.joy.push('euphoric','playful','energetic','delighted','upbeat');
aliases.mood.hope.push('optimistic','inspiring','dreamlike hope');
aliases.mood.waiting.push('yearning','anticipation');
aliases.mood.memory.push('nostalgia','wistful');
aliases.cast.none=['none','empty scene','no characters','scenery only'];
aliases.cast.couple.push('boy and girl','girl and boy','man and woman','two people','duo');

const normal=value=>String(value).toLowerCase().normalize('NFKC').replace(/[-_]+/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const contains=(source,phrase)=>(' '+source+' ').includes(' '+normal(phrase)+' ');
const options=key=>Object.keys(aliases[key]);
function resolve(field,value){const n=normal(value);if(Object.hasOwn(aliases[field],value.trim().toLowerCase()))return value.trim().toLowerCase();for(const [key,words] of Object.entries(aliases[field]))if(normal(key)===n||words.some(w=>normal(w)===n))return key;return null;}
function find(field,source){
 let best=null,score=0;
 for(const [key,words] of Object.entries(aliases[field]))for(const word of words){const n=normal(word);if(contains(source,n)&&n.length>score){score=n.length;best=key;}}
 return best;
}
// Flexible creative vocabulary is deliberately separate from strict JSON geometry.
const fields={action:'action',activity:'action',location:'location',scene:'location',environment:'location',lighting:'lighting',light:'lighting',setting:'lighting',shot:'shot',framing:'shot',camera:'camera',movement:'camera',transition:'transition',edit:'transition',cast:'cast',character:'cast',characters:'cast',mood:'mood',emotion:'mood',prop:'prop',object:'prop',atmosphere:'atmosphere',effects:'atmosphere'};
const fieldRx=new RegExp('(?:^|[;,|\\s])\\b('+Object.keys(fields).join('|')+')\\s*[:=]\\s*','gi');
// Find named fields only outside quoted strings and nested objects/arrays.
// This preserves commas, key names and colors in inline structured lighting.
function scanFields(text){
 const depth=new Uint16Array(text.length+1);let level=0,quote='',escape=false;
 for(let i=0;i<text.length;i++){depth[i]=level+(quote?1:0);const c=text[i];if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote='';continue}if(c==='"'){quote=c;continue}if(c==='{'||c==='[')level++;else if(c==='}'||c===']')level=Math.max(0,level-1)}
 depth[text.length]=level+(quote?1:0);
 const matches=[...text.matchAll(fieldRx)].filter(m=>depth[m.index]===0);
 return {matches,depth};
}
const approxRules={
 action:[[/sing|music|perform|play instrument|concert/,'joy'],[/sleep|rest|nap/,'waiting'],[/chase|sprint|race|escape|climb|swim|explore|fly/,'journey'],[/remember|past|dream|imagine/,'memory'],[/heartbreak|breakup|despair|miss/,'sorrow'],[/embrace|reunion|romantic/,'love'],[/read|study|write|draw|paint/,'letter']],
 location:[[/underwater|coral|ocean floor|seabed/,'underwater'],[/snow|ice|winter|glacier/,'snow'],[/desert|dune|oasis/,'desert'],[/space|cosmos|galaxy|planet|moon surface/,'space'],[/castle|palace|fortress/,'castle'],[/mountain|rock|canyon/,'hill'],[/heaven|star|moon|celestial/,'sky'],[/ocean|sea|island|harbou?r|dock|pier|lake/,'coast'],[/temple|church|cathedral|fort|plaza|school|college/,'courtyard'],[/hospital|hotel|office|shop|kitchen|studio|apartment|class/,'room'],[/village|town|metro|subway|highway|industrial|factory|city/,'street'],[/waterfall|stream|canal|pond/,'riverside'],[/orchard|plantation|farm|field|blossom/,'meadow'],[/wood|jungle|rainforest/,'forest']],
 lighting:[[/purple|pink|magenta|ethereal|fantasy|soft/,'dream'],[/backlit|amber|orange|warm|gold/,'gold'],[/bright|white|high key|sun/,'day'],[/black|dark|night|shadow|neon/,'night'],[/blue|cyan|cool|mist/,'blue']],
 shot:[[/macro|detail|close|portrait|tight/,'close-up'],[/aerial|overhead|top down/,'overhead'],[/wide|long|landscape|establish/,'wide'],[/medium|waist|mid/,'medium']],
 camera:[[/follow|track|chase|gimbal|steadicam/,'tracking'],[/zoom in|approach|push|forward/,'push-in'],[/zoom out|reverse|retreat|pull/,'pull-out'],[/drone|aerial|flyover/,'aerial'],[/orbit|rotate|spin|arc/,'orbit'],[/rise|crane|boom|lift/,'crane-up'],[/drop|descend|lower/,'crane-down'],[/handheld|shake|shaky/,'handheld'],[/left/,'pan-left'],[/right/,'pan-right'],[/pan|sweep/,'slow-pan']],
 transition:[[/fade|dissolv|blend/,'cross-dissolve'],[/door|portal|tunnel/,'portal'],[/spin|whip|swish/,'whip'],[/morph|transform|shape/,'morph'],[/wipe|mask|reveal/,'occlusion'],[/pixel|block|tile/,'tile-reveal'],[/match/,'match-cut'],[/flash|light/,'light']],
 cast:[[/groom.*bride|bride.*groom|husband.*wife|wife.*husband/,'couple'],[/solo|man|male|boy|groom/,'boy'],[/woman|female|girl|bride/,'girl'],[/pair|couple|friends|duo|two/,'couple']],
 mood:[[/sad|pain|grief|tragic|lonel/,'sorrow'],[/romant|affection|tender/,'love'],[/fun|joy|happy|energy|excit/,'joy'],[/quiet|pensive|relax|calm/,'reflect'],[/dream|nostalg/,'memory'],[/tense|anger|fear/,'conflict']],
 prop:[[/letter|envelope|message|note/,'letter'],[/flower|rose|blossom/,'flower'],[/book|page|diary/,'book'],[/light|lamp|bulb|fire|candle/,'lantern'],[/car|bus|transport|motor|bike/,'vehicle'],[/star|planet|moon/,'moon'],[/heart|love/,'heart'],[/gift|present/,'gift']],
 atmosphere:[[/spark|glow|star|bokeh/,'fireflies'],[/fog|haze|smoke|dust|mist/,'dust'],[/flower|petal|blossom/,'petals'],[/rain|drizzl|water/,'rain'],[/snow|ice/,'snow']]
};
const fallback={action:'reflect',shot:'medium',camera:'slow-pan',transition:'auto',cast:'auto',mood:'reflect',prop:'none',atmosphere:'dust',lighting:'day'};
function interpret(field,raw,notes,label){
 const normalized=normal(raw),exact=resolve(field,raw);
 if(exact)return exact;
 const match=find(field,normalized)||approxRules[field]?.find(([rx])=>rx.test(normalized))?.[1];
 const value=match||(field==='location'?STORY_LOCATIONS.filter(k=>!['festival','temple','astrology','stage'].includes(k))[storySeed(normalized)%(STORY_LOCATIONS.length-4)]:fallback[field]);
 notes.push({line:label,field,requested:String(raw).slice(0,160),used:value,approximate:!match});
 return value;
}
const hexColor=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const bounded=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):undefined;
function structuredLighting(raw,direct,notes,label){
 const value=JSON.parse(raw);if(!value||Array.isArray(value)||typeof value!=='object')return false;
 const out={};for(const name of ['key','rim','ambient','fog']){
  const l=value[name];if(!l||typeof l!=='object')continue;
  const item={};if(hexColor(l.color))item.color=l.color;
  if(name==='fog'){for(const [k,lo,hi] of [['near',0,150],['far',.1,160]]){const n=bounded(l[k],lo,hi);if(n!==undefined)item[k]=n}}
  else {const n=bounded(l.intensity,0,5);if(n!==undefined)item.intensity=n;if(name!=='ambient'&&Array.isArray(l.position)&&l.position.length===3&&l.position.every(Number.isFinite))item.position=l.position.map(v=>Math.max(-50,Math.min(50,v)))}
  if(Object.keys(item).length)out[name]=item;
 }
 if(typeof value.shadows==='boolean')out.shadows=value.shadows;
 if(!Object.keys(out).length)return false;
 direct.lightingOverrides=out;
 const color=out.key?.color;
 direct.lighting=color?(parseInt(color.slice(1,3),16)>parseInt(color.slice(5),16)+20?'gold':parseInt(color.slice(5),16)>parseInt(color.slice(1,3),16)+20?'blue':'day'):'day';
 return true;
}
export function readPromptJSON(text){
 if(String(text).length>1500000)return null;
 const input=String(text).trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
 if(!/^[{[]/.test(input))return null;
 try{return JSON.parse(input)}catch{return null}
}
function creativeJSON(value){
 const rows=Array.isArray(value)?value:Array.isArray(value?.shots)?value.shots:Array.isArray(value?.scenes)?value.scenes:Array.isArray(value?.directions)?value.directions:[value];
 return rows.filter(r=>r&&typeof r==='object').map(r=>{
  const values=Object.entries(r).filter(([k])=>Object.hasOwn(fields,k.toLowerCase())).map(([k,v])=>fields[k.toLowerCase()]+': '+(typeof v==='object'?JSON.stringify(v):String(v)));
  const text=[...values,r.description||r.prompt||r.visual||''].filter(Boolean).join('; ');
  const start=r.start??r.time,end=r.end;
  return typeof start==='number'&&typeof end==='number'?start+'-'+end+' '+(text||'action: reflect'):text||'action: reflect';
 }).join('\n');
}
const stamp=String.raw`(?:\d+:\d{2}(?::\d{2})?(?:[.,]\d+)?|\d+(?:[.,]\d+)?)`;
const timed=new RegExp(String.raw`^\s*(?:\[|\*)?\s*(${stamp})\s*(?:-->|[-–—]|to)\s*(${stamp})\s*(?:\]|\*)?\s*[:|]?\s+(.+)$`,'i');
const clock=s=>{const p=s.replace(',','.').split(':').map(Number);return p.slice(1).some(n=>n>=60)?NaN:p.reduce((a,b)=>a*60+b,0);};
function parseDirection(value,label){
 const text=value.trim(),direct={},notes=[],{matches,depth}=scanFields(text),prose=[];
 let end=0;
 for(let i=0;i<matches.length;i++){
  const m=matches[i];if(m.index>end)prose.push(text.slice(end,m.index));
  const field=fields[m[1].toLowerCase()];
  const start=m.index+m[0].length,limit=matches[i+1]?.index??text.length;
  let stop=limit;
  for(let j=start;j<limit;j++)if(depth[j]===0&&';,|'.includes(text[j])){stop=j;break}
  const raw=text.slice(start,stop).trim().replace(/[.!]+$/,'');
  if(!raw){notes.push({line:label,field,requested:'empty',used:'automatic',approximate:true});end=Math.min(limit,stop+1);continue;}
  let done=false;
  if(field==='lighting'&&raw.startsWith('{'))try{done=structuredLighting(raw,direct,notes,label)}catch{}
  if(!done){
   const obj=raw.startsWith('{')?readPromptJSON(raw):null;
   const scalar=obj&&typeof obj==='object'?(obj.type??obj.name??obj.move??obj.movement??obj.style??obj.kind??raw):raw;
   direct[field]=interpret(field,String(scalar),notes,label);
  }
  end=Math.min(limit,stop+(stop<limit?1:0));
 }
 if(end<text.length)prose.push(text.slice(end));
 const n=normal(prose.join(' '));
 // Specific actions outrank ambient words. Camera/transition names are not lyrics.
 let action=find('action',n);
 if(action==='reflect'&&/\b(?:wait|waits|waiting|sit|sits|sitting)\b/.test(n))action='waiting';
 // "walking in rain" is walking, rain is lighting; "holding an umbrella" is shelter.
 if(contains(n,'umbrella'))action='rain';
 else if(contains(n,'wave goodbye')||contains(n,'say goodbye'))action='farewell';
 else if(contains(n,'letter'))action='letter';
 else if(contains(n,'gift'))action='gift';
 const impliedCast=/\b(?:couple|pair|both|two characters|lovers|boy and girl|girl and boy)\b/.test(n)?'couple':
  /\b(?:a |the )?(?:boy|man)\b/.test(n)&&!/\b(?:girl|woman)\b/.test(n)?'boy':
  /\b(?:a |the )?(?:girl|woman)\b/.test(n)&&!/\b(?:boy|man)\b/.test(n)?'girl':null;
 const guessed={action,prop:null,atmosphere:null,location:find('location',n),lighting:find('lighting',n),shot:find('shot',n),camera:find('camera',n),
  // "rain" by itself is not a transition command; nor is "light".
  transition:/\b(?:transition|cut|wipe|sweep|whip pan|focus pull|rack focus|light reveal)\b/.test(n)?find('transition',n):null,
  cast:impliedCast, mood:find('mood',n)};
 for(const [k,v] of Object.entries(guessed))if(v!=null&&direct[k]==null)direct[k]=v;
 if(!Object.keys(direct).length&&text){direct.action=interpret('action',text,notes,label);direct.location=interpret('location',text,notes,label);}
 return {direction:direct,text,recognized:Object.keys(direct).length,notes};
}
function validateDirection(d,where){
 if(!d.recognized)throw Error(where+': no supported visual instructions found. Try "A couple waits at the station at sunset" or use action:, location:, lighting:, shot:, camera:, transition:.');
}
function normalizeDirection(d,style,previous=null){
 const key=d.action||'reflect',v=SCENES[key]||SCENES.reflect,base={key,motion:v.motion,setting:d.lighting||v.setting,face:d.mood?SCENES[d.mood].face:v.face,camera:d.camera||v.camera,thread:v.thread,desc:v.desc};
 const cinemaLocation=d.location||null;
 const promptLocation=LOCATION_FALLBACK[d.location]||d.location||locationFor({...base,text:''},style,previous);
 const shot=d.shot||shotFor(base);
 return {...base,shot,promptLocation,cinemaLocation,promptShot:d.shot||null,promptTransition:Object.hasOwn(EDIT_LABELS,d.transition)?d.transition:'auto',cinemaTransition:d.transition||'auto',cinemaProp:d.prop||null,cinemaAtmosphere:d.atmosphere||null,promptCast:d.cast||'auto',promptMood:d.mood||key,emotionShift:null,
  confidence:'prompt',matched:[],negated:[],metaphors:[],...(d.lightingOverrides?{lightingOverrides:d.lightingOverrides}:{})};
}
export function compilePrompt(prompt,cues,duration,style='railway',analysis=null){
 if(typeof prompt!=='string'||!prompt.trim())throw Error('Enter a director prompt or switch to Auto director.');
 if(prompt.length>PROMPT_LIMIT)throw Error('Keep the director prompt under '+PROMPT_LIMIT+' characters.');
 if(!Number.isFinite(duration)||duration<=0)throw Error('The project needs a positive duration.');
 const json=readPromptJSON(prompt);if(json&&typeof json==='object'){if(json.version!==undefined&&Array.isArray(json.shots))throw Error('Full scene-plan JSON belongs in JSON plan mode.');prompt=creativeJSON(json);}
 else prompt=prompt.trim().replace(/^```(?:[a-z]+)?\s*/i,'').replace(/\s*```$/,'');
 const notes=[];
 const lines=prompt.split(/\r?\n/).map((text,i)=>({text:text.trim(),number:i+1})).filter(l=>l.text&&!l.text.startsWith('#')),explicit=[],general=[];
 for(const l of lines){
  const m=l.text.match(timed);
  if(!m){if(/^\s*\[?\d+(?:[.,:]\d+)*\s*(?:[-–—]|to|-->)\s*/i.test(l.text))throw Error('Prompt line '+l.number+': use a start-end range and visual direction.');general.push(l);continue;}
  const start=clock(m[1]),end=clock(m[2]);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end>duration+.05||start>=duration)throw Error('Prompt line '+l.number+': time range must fit the project (0–'+duration.toFixed(2)+'s).');
  explicit.push({start,end:Math.min(end,duration),raw:m[3],line:l.number});
 }
 if(explicit.length>600)throw Error('Use 600 visual directions or fewer.');
 const blocks=[];
 const storySpans=analyzeStoryBrief(prompt,explicit,general);
 if(storySpans){explicit.splice(0,explicit.length,...storySpans);}
 if(explicit.length){
  let last=0,prior=null;
  const generalText=general.map(l=>l.text).join('; ');
  const global=storySpans?{direction:{},notes:[]}:parseDirection(generalText,'Global prompt'),common=global.direction;notes.push(...global.notes);
  // Untimed opening text supplies recognized defaults. Time gaps hold the previous shot.
  for(const span of explicit){
   if(span.start<last-.000001)throw Error('Prompt line '+span.line+': timed directions must be in order and cannot overlap.');
   const parsed=parseDirection(span.raw,'Prompt line '+span.line);
   validateDirection(parsed,'Prompt line '+span.line);notes.push(...parsed.notes);
   if(span.start>last+.000001){
    if(prior)prior.end=span.start;
    else blocks.push({start:0,end:span.start,description:generalText||'Opening hold',direction:normalizeDirection(common,style)});
   }
   const direction=normalizeDirection({...common,...parsed.direction},style,prior?.direction);
   const block={start:span.start,end:span.end,description:span.storyText||span.raw,direction:span.story?{...direction,story:span.story}:direction};blocks.push(block);prior=block;last=span.end;
  }
  if(prior&&prior.end<duration)prior.end=duration;
 }else{
  const segments=general.flatMap(l=>l.text.split(/(?:\s*;?\s+\bthen\b[:,]?\s+|\s*\bnext:\s*|\s+followed by\s+)/i).map(text=>({text:text.trim().replace(/^[,; ]+|[,; ]+$/g,''),number:l.number}))).filter(x=>x.text);
  if(segments.length>600)throw Error('Use 600 visual directions or fewer.');
  // Single prose prompt runs across the video. Untimed successive directions
  // split the visual clock evenly, without moving any lyric timestamps.
  for(let i=0;i<segments.length;i++){
   const parsed=parseDirection(segments[i].text,'Prompt line '+segments[i].number);validateDirection(parsed,'Prompt line '+segments[i].number);notes.push(...parsed.notes);
   const direction=normalizeDirection(parsed.direction,style,blocks.at(-1)?.direction);
   blocks.push({start:duration*i/segments.length,end:duration*(i+1)/segments.length,description:parsed.text,direction});
  }
 }
 if(!blocks.length)throw Error('Enter a director prompt.');
 const boundaries=[0,duration,...blocks.flatMap(b=>[b.start,b.end]),...cues.flatMap(c=>[c.start,c.end])].sort((a,b)=>a-b).filter((v,i,a)=>i===0||v-a[i-1]>.000001);
 let bi=0,ci=0;
 const scenes=[];
 for(let j=0;j<boundaries.length-1;j++){
  const start=boundaries[j],end=boundaries[j+1],mid=(start+end)/2;
  while(bi<blocks.length-1&&mid>=blocks[bi].end)bi++;
  while(ci<cues.length&&mid>=cues[ci].end)ci++;
  const b=blocks[bi],cue=cues[ci]&&mid>=cues[ci].start&&mid<cues[ci].end?cues[ci]:null;
  const scene={...b.direction,start,end,text:cue?.text||'',lyricStart:cue?.start??start,lyricEnd:cue?.end??end,
   promptBlock:bi,promptStart:b.start,promptEnd:b.end,promptDescription:b.description,energy:energyAround(analysis,mid),
   id:scenes.length,prevKey:scenes.at(-1)?.key??null,continuation:scenes.at(-1)?.promptBlock===bi,storyPhase:'development'};
  scenes.push(scene);
 }
 return {scenes,blocks:blocks.map((b,i)=>({id:i,start:b.start,end:b.end,...b.direction,description:b.description})),notes};
}
export function promptBrief(lyrics,duration){
 return 'Create a visual shot list for my original voxel-style lyric video in LyricFrame Studio. Lyrics are already timestamped; do not rewrite them. Use the existing assets only. Return just plain text, one non-overlapping visual direction per line, using exact start-end seconds. Cover the full '+(duration>0?duration.toFixed(2):'lyric')+'-second duration. Match each lyric to actual character behavior: stepping, dancing, looking, talking, reaching, giving, reading, waving, or walking away. Never leave the cast standing still while only the camera or a floating object moves. Keep their appearance stable within the song. Prefer action-match, clean cuts, or whip pans on the movement; reserve a prop zoom or portal for an occasional genuinely motivated moment. Format:\n0-3 action: dance; location: courtyard; lighting: gold; shot: full-shot; camera: static; mood: joy; cast: couple; prop: none; transition: cut\n3-6 action: hold hands; location: meadow; lighting: gold; shot: tracking; camera: tracking; mood: love; cast: couple; prop: none; transition: action-match\n\nSupported values:\n'+Object.keys(aliases).map(k=>k+': '+options(k).join(', ')).join('\n')+'\n\nPrefer the listed canonical values for exact control. Natural descriptions and unfamiliar terms receive a best-effort interpretation, so do not invent exact assets unless supplying full JSON geometry. Inline lighting objects may specify key, rim, ambient, fog and shadows. The transition applies when entering that shot; auto chooses varied edits; cut makes a hard cut.\n\nTimed lyrics:\n'+lyrics;
}
export {EDIT_LABELS,LOCATIONS};
