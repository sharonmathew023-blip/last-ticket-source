// Interpret timed cinematic prose as staged performance. This is a local
// bounded director, not a remote language model. The source lyric cues stay
// independent of the storyboard, and explicit time ranges remain authoritative.
const has=(s,rx)=>rx.test(s);
function wanted(text,rx){
 const pattern=new RegExp(rx.source,rx.flags.includes('g')?rx.flags:rx.flags+'g');
 return [...String(text).matchAll(pattern)].some(m=>!/(?:\bno|\bwithout|\bexclude|\bavoid|do not include|don't include|never show)\s+(?:\w+\s+){0,3}$/i.test(text.slice(Math.max(0,m.index-60),m.index)));
}
const locations=[
 ['cityscape',/aerial.*(?:city|street)|top.down.*(?:city|street)|city.*aerial/i],
 ['balcony',/balcony/i],['bus-stop',/bus.stop|bus shelter/i],['stage',/angel|halo|wings|sunburst|on a stage/i],
 ['astrology',/parrot astrologer|fortune card|fortune teller/i],
 ['family-room',/parents.*table|appa.*amma.*table|horoscope papers/i],
 ['arcade',/vending machine/i],
 ['bedroom',/bedroom|\bbed\b|cradle/i],['room',/inside (?:a |the )?(?:room|house|home)|house interior|\broom\b/i],
 ['temple',/temple|gopuram/i],['school',/school|classroom/i],
 ['festival',/festival|banners|flags|crowd celebration/i],['street',/street|shops|scooter|road|city/i],
 ['rooftop',/rooftop|top.down|aerial/i],['cafe',/coffee|cafe/i],['coast',/beach|sea|ocean/i],['forest',/forest|tree/i],
 ['sky',/sky/i],['room',/home/i]
];
const actions=[
 ['hide',/\bhide\b|hiding|hides|panic|panics/i],
 ['ride',/tricycle|bicycle|rides? (a |the )?scooter|on scooter/i],
 ['push',/\bpush(?:es|ing)?\b.*scooter|push(?:es|ing)? the vehicle/i],
 ['pour',/pour(?:s|ing)?|petrol can/i],
 ['climb',/climb(?:s|ing)?|stacked boxes/i],
 ['transform',/transform(?:s|ation)?|angel|halo|wings/i],
 ['dance',/celebrat|danc|confetti/i],
 ['hold-hands',/hold hands|holds hands|holding hands|stand close|couple stands/i],
 ['gift',/gives|gift|arrives with/i],
 ['shy',/shyly|shy|smiling|smile/i],
 ['cry',/sad|tired|sorrow|drenched/i],
 ['read',/horoscope|fortune card|astrologer/i],
 ['talk',/talk|coffee|laugh|conversation/i],
 ['travel',/journey|walk|run|street|school/i]
];
const themes={hide:'shy',ride:'journey',push:'journey',pour:'fuel',climb:'journey',transform:'hope',dance:'joy','hold-hands':'love',gift:'gift',shy:'shy',cry:'sorrow',read:'letter',talk:'reflect',travel:'journey'};
const assetRules=[
 ['bed',/bedroom|\bbed\b/i],['bulb',/hanging bulb|glowing bulb|light bulb/i],['scooter',/scooter|petrol|vandi/i],
 ['petrol_can',/petrol can|pours petrol/i],['clay_pot',/clay pot|\bpot\b/i],['buffalo',/buffalo/i],
 ['wings',/angel|wings|halo/i],['cradle',/cradle|baby boy/i],['tricycle',/tricycle/i],['bicycle',/bicycle/i],
 ['vending',/vending machine/i],['balcony',/balcony/i],['boxes',/stacked boxes|climbs boxes/i],['rainbow_umbrella',/rainbow umbrella|colorful umbrella|colourful umbrella/i],
 ['fortune_table',/parrot astrologer|fortune card|horoscope|parents.*table/i],['parrot',/parrot/i],['house',/\bhouse\b|wealth/i],
 ['coins',/gold coins|wealth/i],['keys',/keys|wealth/i]
];
function splitBeat(text){
 // Explicit numbered mini-scenes and age milestones are real beat changes,
 // rather than one static pose for the entire interval.
 const age=[...text.matchAll(/\b(?:AGE\s+\d+|baby boy|then\s+[^.]+)/gi)].filter(m=>/AGE\s+\d+|baby boy/i.test(m[0]));
 const hide=[...text.matchAll(/\bHIDE\s+\d+/gi)];
 const points=(hide.length>=2?hide:age.length>=2?age:[]).map(m=>m.index);
 if(points.length>=2){const chunks=[];for(let i=0;i<points.length;i++)chunks.push(text.slice(i?points[i]:0,points[i+1]??text.length));return chunks;}
 const parts=text.split(/(?:\.\s+Then\s+|;\s+then\s+|,\s+then\s+)/i).filter(Boolean);
 if(parts.length>1&&parts.length<=4)return parts;
 const events=text.split(/(?<=[.!?])\s+(?=[A-Z])/g),beats=[];let last=null;
 for(const sentence of events){
  const act=actions.find(([,rx])=>rx.test(sentence))?.[0];
  const newAction=act&&last&&act!==last&&/\b(enters|arrives|pours|pushes|climbs|pulls|bursts|transforms|celebrates|laughs|rides|hides|meets)\b/i.test(sentence);
  if(newAction&&beats.length<3)beats.push(sentence);else if(beats.length)beats[beats.length-1]+=' '+sentence;else beats.push(sentence);
  if(act)last=act;
 }
 return beats;
}
function event(text,profile,previousLocation=null){
 const act=actions.find(([,rx])=>has(text,rx))?.[0]||'talk';
 const location=locations.find(([,rx])=>has(text,rx))?.[0]||previousLocation||(profile.festival?'festival':'garden');
 const lighting=/night|dark|blue and red/i.test(text)?'night':/rainy|drenched/i.test(text)?'rain':/sunset|purple sunset/i.test(text)?'sunset':/glowing|golden|angel/i.test(text)?'gold':'day';
 const shot=/extreme close.up|close.up/i.test(text)?'close-up':/aerial|top.down/i.test(text)?'overhead':/wide/i.test(text)?'wide':'full-shot';
 const camera=location==='cityscape'?'aerial':/slow push.in|push.in ending/i.test(text)?'push-in':/pulls out/i.test(text)?'pull-out':/tilts up/i.test(text)?'tilt-up':/aerial|top.down/i.test(text)?'aerial':['ride','push','travel','climb'].includes(act)?'tracking':'slow-pan';
 const cast=location==='cityscape'?'none':/boy/i.test(text)&&/girl|couple|her\b/i.test(text)||/couple|they\b|both/i.test(text)?'couple':/girl/i.test(text)&&!/boy/i.test(text)?'girl':'boy';
 const assets=assetRules.filter(([,rx])=>wanted(text,rx)).map(([name])=>name);
 const labels=[...text.matchAll(/(?:Text|Pixel text(?: appears)?|text)\s*:\s*["“]([^"”]+)["”]/gi)].map(m=>m[1].slice(0,64));
 const levels=[...text.matchAll(/\b(\d{1,3})%/g)].map(m=>Math.min(100,+m[1]));
 const age=text.match(/\bAGE\s+(\d+)/i)?.[1]??(/baby boy|cradle/i.test(text)?1:null);
 const stage={act,location,assets,labels,levels,age:age==null?null:Number(age),mascot:profile.mascot||wanted(text,/heart mascot|heart character/i),goat:profile.goat||wanted(text,/\bgoat\b/i),festival:profile.festival,wardrobe:profile.wardrobe,description:text};
 return {stage,canonical:`action: ${themes[act]||'reflect'}; location: ${location}; lighting: ${lighting}; shot: ${shot}; camera: ${camera}; cast: ${cast}; prop: none; atmosphere: ${/rain/i.test(text)?'rain':/confetti|celebrat/i.test(text)?'petals':'dust'}; transition: auto`};
}
export function analyzeStoryBrief(prompt,spans,general){
 if(spans.length<2||spans.filter(s=>!/\b(?:action|location|shot|camera)\s*[:=]/i.test(s.raw)).length<Math.ceil(spans.length*.60))return null;
 const source=String(prompt);
 if(!/main characters|story and shot list|heart mascot|heart.battery|battery HUD|voxel goat|style rules|character design/i.test(source)&&!(spans.length>=4&&spans.some(s=>s.raw.length>110)))return null;
 const global=general.map(l=>l.text).join(' ');
 const profile={mascot:wanted(global,/heart mascot|heart character/i),goat:wanted(global,/\bgoat\b/i),festival:wanted(global,/south indian|tamil|temple festival/i),wardrobe:wanted(global,/red saree/i)&&wanted(global,/white shirt/i)?'tamil-festival':null,hud:wanted(source,/heart.battery|battery HUD|battery icon|battery (?:rises|charges|jumps)/i)};
 const expanded=[];
 for(const span of spans){
  const parts=splitBeat(span.raw),count=Math.min(parts.length,Math.max(1,Math.floor((span.end-span.start)/.65)));let priorLocation=null;
  for(let j=0;j<count;j++){
   const part=parts.slice(j,j===count-1?undefined:j+1).join(' '),start=span.start+(span.end-span.start)*j/count,end=span.start+(span.end-span.start)*(j+1)/count;
   const e=event(part,profile,priorLocation);priorLocation=e.stage.location;expanded.push({...span,start,end,raw:e.canonical,story:{...e.stage,hud:profile.hud},storyText:part});
  }
 }
 return expanded;
}
