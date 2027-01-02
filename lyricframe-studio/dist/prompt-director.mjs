// Local custom director. Lyrics supply captions and timing only; prompt supplies visuals.
// No API request, no lyric interpretation, no arbitrary 3D asset generation.
import {SCENES,shotFor,clamp} from './director.mjs';
import {LOCATIONS,locationFor} from './staging.mjs';
import {EDIT_LABELS} from './transitions.mjs';
import {energyAround} from './mood.mjs';
import {LOCATION_FALLBACK} from './storybook-sets.mjs';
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
Object.assign(aliases.transition,{'match-cut':['match-cut','anchored match'],'fill-screen':['fill-screen','object zoom'],'zoom-out':['zoom-out'],'portal':['portal','doorway reveal'],'fly-through':['fly-through','through opening'],'morph':['morph','object morph'],'tile-reveal':['tile-reveal','voxel reveal'],'particle-dissolve':['particle-dissolve','particle reveal'],'cross-dissolve':['cross-dissolve','crossfade','fade','soft dissolve','dissolve','cross fade','fade transition']});
aliases.prop=Object.fromEntries(['lantern','heart','book','letter','flower','clock','umbrella','moon','gift','ring','bird','butterfly','vehicle','pump','none'].map(k=>[k,[k]]));
aliases.atmosphere=Object.fromEntries(['petals','fireflies','rain','snow','dust','none'].map(k=>[k,[k]]));
aliases.action.love.push('confess','confession','reach for each other','eye contact','hand holding','slow embrace','reconciliation');
aliases.action.letter.push('read','reading','reading a book','turn pages','whisper','conversation','recite');
aliases.action.shy.push('glance','shy glance','look away','blushing');
aliases.action.journey.push('stroll','run toward','wander','approach','walk away');
aliases.action.hope.push('dream','dreaming','stargaze','look up');
aliases.location.garden=aliases.location.garden.filter(s=>s!=='forest');
aliases.location.garden.push('park bench');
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
 sky:['sky','open sky','floating island','cloud island','cloud world']
});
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
aliases.transition.prop.push('match','match on action','graphic match','match shot');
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
aliases.location.street.push('highway','urban street','cityscape','village road','street corner');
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
const fieldRx=/(?:^|[;,\s])\b(action|location|lighting|setting|shot|camera|transition|cast|mood|prop|atmosphere)\s*[:=]\s*/gi;
const stamp=String.raw`(?:\d+:\d{2}(?::\d{2})?(?:[.,]\d+)?|\d+(?:[.,]\d+)?)`;
const timed=new RegExp(String.raw`^\s*(?:\[|\*)?\s*(${stamp})\s*(?:-->|[-–—]|to)\s*(${stamp})\s*(?:\]|\*)?\s*[:|]?\s+(.+)$`,'i');
const clock=s=>{const p=s.replace(',','.').split(':').map(Number);return p.slice(1).some(n=>n>=60)?NaN:p.reduce((a,b)=>a*60+b,0);};
function parseDirection(value,label){
 const text=value.trim(),direct={},matches=[...text.matchAll(fieldRx)],prose=[];
 let end=0;
 for(let i=0;i<matches.length;i++){
  const m=matches[i];if(m.index>end)prose.push(text.slice(end,m.index));
  const field=m[1].toLowerCase()==='setting'?'lighting':m[1].toLowerCase();
  const start=m.index+m[0].length,limit=matches[i+1]?.index??text.length;
  const rest=text.slice(start,limit),separator=rest.search(/[;,]/),raw=(separator<0?rest:rest.slice(0,separator)).trim().replace(/[.!]+$/,'');
  if(!raw)throw Error(label+': missing '+field+' value.');
  const picked=resolve(field,raw);if(!picked)throw Error(label+': unknown '+field+' "'+raw+'". Use '+options(field).join(', ')+'.');
  direct[field]=picked;end=start+(separator<0?rest.length:separator+1);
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
 return {direction:direct,text,recognized:Object.keys(direct).length};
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
  confidence:'prompt',matched:[],negated:[],metaphors:[]};
}
export function compilePrompt(prompt,cues,duration,style='railway',analysis=null){
 if(typeof prompt!=='string'||!prompt.trim())throw Error('Enter a director prompt or switch to Auto director.');
 if(prompt.length>PROMPT_LIMIT)throw Error('Keep the director prompt under '+PROMPT_LIMIT+' characters.');
 if(!Number.isFinite(duration)||duration<=0)throw Error('The project needs a positive duration.');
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
 if(explicit.length){
  let last=0,prior=null;
  const generalText=general.map(l=>l.text).join('; ');
  const common=parseDirection(generalText,'Global prompt').direction;
  // Untimed opening text supplies recognized defaults. Time gaps hold the previous shot.
  for(const span of explicit){
   if(span.start<last-.000001)throw Error('Prompt line '+span.line+': timed directions must be in order and cannot overlap.');
   const parsed=parseDirection(span.raw,'Prompt line '+span.line);
   validateDirection(parsed,'Prompt line '+span.line);
   if(span.start>last+.000001){
    if(prior)prior.end=span.start;
    else blocks.push({start:0,end:span.start,description:generalText||'Opening hold',direction:normalizeDirection(common,style)});
   }
   const direction=normalizeDirection({...common,...parsed.direction},style,prior?.direction);
   const block={start:span.start,end:span.end,description:span.raw,direction};blocks.push(block);prior=block;last=span.end;
  }
  if(prior&&prior.end<duration)prior.end=duration;
 }else{
  const segments=general.flatMap(l=>l.text.split(/(?:\s*;?\s+\bthen\b[:,]?\s+|\s*\bnext:\s*|\s+followed by\s+)/i).map(text=>({text:text.trim().replace(/^[,; ]+|[,; ]+$/g,''),number:l.number}))).filter(x=>x.text);
  if(segments.length>600)throw Error('Use 600 visual directions or fewer.');
  // Single prose prompt runs across the video. Untimed successive directions
  // split the visual clock evenly, without moving any lyric timestamps.
  for(let i=0;i<segments.length;i++){
   const parsed=parseDirection(segments[i].text,'Prompt line '+segments[i].number);validateDirection(parsed,'Prompt line '+segments[i].number);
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
 return {scenes,blocks:blocks.map((b,i)=>({id:i,start:b.start,end:b.end,...b.direction,description:b.description}))};
}
export function promptBrief(lyrics,duration){
 return 'Create a visual shot list for my original voxel-style lyric video in LyricFrame Studio. Lyrics are already timestamped; do not rewrite them. Use the existing assets only. Return just plain text, one non-overlapping visual direction per line, using exact start-end seconds. Cover the full '+(duration>0?duration.toFixed(2):'lyric')+'-second duration. Match visual emotion to the lyrics and vary the camera and transitions. Format:\n0-3 action: waiting; location: station; lighting: sunset; shot: close-up; camera: push-in; mood: sorrow; cast: girl; transition: auto\n3-6 action: journey; location: street; lighting: rain; shot: tracking; camera: pan-right; mood: waiting; cast: boy; transition: whip\n\nSupported values:\n'+Object.keys(aliases).map(k=>k+': '+options(k).join(', ')).join('\n')+'\n\nUse only supported values. The transition applies when entering that shot; auto chooses varied edits; cut makes a hard cut.\n\nTimed lyrics:\n'+lyrics;
}
export {EDIT_LABELS,LOCATIONS};
