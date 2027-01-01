export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export const timeLabel=t=>{const n=Math.max(0,Math.round(t*10));return String(Math.floor(n/600)).padStart(2,'0')+':'+(n%600/10).toFixed(1).padStart(4,'0')};
const stamp=String.raw`(?:\d+:\d{2}(?::\d{2})?(?:[.,]\d+)?|\d+(?:[.,]\d+)?)`;
const range=new RegExp(String.raw`^\s*(?:\*|\[|\()?\s*(${stamp})\s*(?:-->|[-–—]|to)\s*(${stamp})\s*(?:\*|\]|\))?\s+(.+)$`,'i');
const single=new RegExp(String.raw`^\s*(?:\[(${stamp})\]|\*(${stamp})\*|(\d+:\d{2}(?:[.,]\d+)?))\s*(\S.*)$`);
function seconds(s){const p=s.replace(',','.').split(':').map(Number);return p.some(x=>!Number.isFinite(x)||x<0)||p.slice(1).some(x=>x>=60)?NaN:p.reduce((a,b)=>a*60+b,0)}
export function parseLyrics(text,duration=0){
 const rows=text.split(/\r?\n/).map((t,i)=>({t:t.trim(),i:i+1})).filter(r=>r.t);
 if(!rows.length)throw Error('Paste at least one timestamped lyric.');
 if(rows.length>600)throw Error('Use 600 lyric cues or fewer per project.');
 const cues=rows.map(({t,i})=>{const m=t.match(range),n=t.match(single);if(!m&&!n)throw Error('Line '+i+': use 0-2.5 lyrics or [00:02.50] lyrics.');let start=seconds(m?m[1]:n[1]||n[2]||n[3]),end=m?seconds(m[2]):null,words=(m?m[3]:n[4]).trim();if(!Number.isFinite(start)||start<0||!words||end!==null&&(!Number.isFinite(end)||end<=start))throw Error('Line '+i+': invalid timestamp or empty lyric.');return {start,end,text:words,line:i}});
 for(let i=1;i<cues.length;i++){if(cues[i].start<=cues[i-1].start)throw Error('Line '+cues[i].line+': start times must increase.');if(cues[i-1].end!==null&&cues[i-1].end>cues[i].start+.000001)throw Error('Line '+cues[i-1].line+': overlaps the next lyric.')}
 const last=cues.at(-1);const length=duration>0?duration:last.end??last.start+3;
 if(length>900)throw Error('Projects are limited to 15 minutes in this browser.');
 for(let i=0;i<cues.length;i++){const c=cues[i];c.end=c.end??cues[i+1]?.start??length;if(c.start>=length||c.end>length+.05)throw Error('Line '+c.line+': timestamp exceeds the audio duration ('+timeLabel(length)+').');c.end=Math.min(length,c.end);if(c.end<=c.start)throw Error('Line '+c.line+': end must be after start.');delete c.line;}
 return {cues,duration:length};
}
const data={
 dark:{label:'Darkness',icon:'☾',color:'#615e9c',desc:'Lights fade as the characters search through the night.',setting:'night',motion:'search',words:['dark','darkness','night','alone in the dark','shadow','midnight','iruttu','irutta','raathri','rathri','raat','andhera','andheraa','ഇരുട്ട്','രാത്രി','നിഴൽ','இருள்','இருட்டு','இரவு','अंधेरा','रात']},
 light:{label:'Light & discovery',icon:'✦',color:'#c29a49',desc:'A glowing lantern appears; warm light floods the scene.',setting:'gold',motion:'lantern',words:['light','led','lamp','lantern','shine','glow','brightness','sunshine','candle','deepam','velicham','velichathil','vilakku','velichathula','roshni','ujala','പ്രകാശം','വെളിച്ചം','വിളക്ക്','ஒளி','விளக்கு','रोशनी','उजाला']},
 love:{label:'Love & connection',icon:'♥',color:'#d56585',desc:'The pair reach for each other, with floating hearts.',setting:'gold',motion:'love',words:['love','heart','darling','sweetheart','kiss','hug','hold your hand','angel','lover','crush','romance','together','my love','soulmate','kadhal','kadhale','kaadhal','kathal','anbe','uyire','dhevatha','devatha','sneham','pranayam','premam','pyaar','pyar','ishq','mohabbat','dil','സ്നേഹം','പ്രണയം','ഹൃദയം','കാതൽ','காதல்','அன்பு','இதயம்','தேவதை','प्यार','इश्क़','दिल','मोहब्बत']},
 joy:{label:'Joy & dancing',icon:'♪',color:'#85b85f',desc:'The characters jump and dance to the rhythm.',setting:'day',motion:'dance',words:['dance','dancing','smile','laugh','happy','happiness','fun','celebrate','party','sing','jump','joy','palla','sirippu','sirichu','sirikka','chiri','santhosham','santhosh','aattam','aadum','khushi','naach','muskaan','സന്തോഷം','ചിരി','നൃത്തം','சிரிப்பு','ஆடு','மகிழ்ச்சி','खुशी','नाच','मुस्कान']},
 sorrow:{label:'Sorrow & loneliness',icon:'♧',color:'#6884b1',desc:'The character lowers their head as the world cools and slows.',setting:'blue',motion:'sad',words:['sad','sadness','cry','crying','tear','tears','lonely','alone','pain','hurt','broken heart','heartbroken','grief','miss you','missing you','lost','regret','kanneer','azhugai','azhu','sogam','vedhana','vedana','thanimai','thaniye','dukham','dukkham','karayunnu','dard','rona','aansu','tanha','കരയുന്നു','കണ്ണീർ','ദുഃഖം','വേദന','തനിച്ച','கண்ணீர்','தனிமை','சோகம்','दर्द','आंसू','अकेला']},
 journey:{label:'Journey & travel',icon:'↗',color:'#559baf',desc:'The characters ride through a moving landscape.',setting:'day',motion:'journey',words:['train','car','bus','road','street','ride','drive','travel','journey','station','ticket','vehicle','bike','boat','ship','walking','walk','runaway','vandi','vandila','theru','theruvellam','payana','payanam','yathra','yaathra','vazhi','nadakkum','safar','raasta','gadi','gaadi','യാത്ര','വണ്ടി','ട്രെയിൻ','വഴി','தெரு','வண்டி','பயணம்','रेल','सफ़र','रास्ता','गाड़ी']},
 fuel:{label:'Effort & restart',icon:'⚙',color:'#ae8b49',desc:'The character works a pump; the engine starts with sparks.',setting:'gold',motion:'pump',words:['petrol','fuel','engine','push','pushing','struggle','work hard','try again','restart','thalli','thallum','ootum','oothita','petrol','mechanic','തള്ളി','പെട്രോൾ','വേല','தள்ளி','பெட்ரோல்','मेहनत','धक्का','पेट्रोल']},
 rain:{label:'Rain & shelter',icon:'☂',color:'#597cbf',desc:'Rain falls and the couple shelter beneath an umbrella.',setting:'rain',motion:'umbrella',words:['rain','raining','storm','thunder','wet','umbrella','mazhai','malai','mazha','mazhayil','thooral','baarish','barish','mausam','മഴ','കുട','മഴയിൽ','மழை','குடை','बारिश','छाता']},
 farewell:{label:'Farewell',icon:'↔',color:'#b47c77',desc:'One character waves goodbye as the other starts to leave.',setting:'sunset',motion:'farewell',words:['goodbye','good bye','farewell','leave me','leaving','walk away','going away','depart','never see','separation','breakup','break up','pirivu','pirinthu','piriyum','povadhu','poganum','poyi','vidaparayal','vittu','alvida','judai','door jaana','വിട','പിരിയ','പിരിയുന്നു','பிரிவு','விடை','अलविदा','जुदाई']},
 waiting:{label:'Waiting & longing',icon:'◷',color:'#ac905c',desc:'A clock turns slowly while the characters look into the distance.',setting:'sunset',motion:'waiting',words:['wait','waiting','waited','years','time','forever','tomorrow','years ago','longing','remember when','kaathir','kaathiruppu','varusham','varushama','naalai','kathirippu','kaathirunnu','varsham','nale','intezaar','intezar','saal','waqt','കാത്തിരി','വർഷം','നാളെ','காத்திரு','வருஷம்','நாளை','इंतज़ार','साल','वक्त']},
 memory:{label:'Memories',icon:'◇',color:'#a58cc5',desc:'A dreamy flashback with soft light and smaller versions of the pair.',setting:'dream',motion:'memory',words:['memory','memories','remember','childhood','school','young','younger','baby','innocence','old days','nostalgia','porantha','poranthavan','pirantha','ninaivu','ninaivugal','chinna','orma','ormakal','kuttikaalam','yaad','bachpan','ഓർമ്മ','ബാല്യം','സ്കൂൾ','நினைவு','பள்ளி','குழந்தை','याद','बचपन']},
 letter:{label:'Words & messages',icon:'✉',color:'#c7a45e',desc:'A sealed letter passes between the characters.',setting:'day',motion:'letter',words:['letter','message','text me','write','written','words','tell you','speak','talk','talking','pesi','pesu','pesitten','kaditham','kathu','kath','kaththu','samsarikk','parayu','chitthi','khat','baat','കത്ത്','സംസാര','പറയ','கடிதம்','பேசி','बात','चिट्ठी','ख़त']},
 gift:{label:'Gifts & surprises',icon:'◆',color:'#c17b58',desc:'A present moves between the pair with playful surprise.',setting:'gold',motion:'gift',words:['gift','present','give you','surprise','flowers','rose','bouquet','presented','kudutha','kuduthu','parisu','soththu','sothu','poo','paris','sammanam','samanam','tohfa','phool','സമ്മാനം','പൂവ്','பரிசு','பூ','तोहफा','फूल']},
 family:{label:'Family & expectations',icon:'⌂',color:'#a28772',desc:'Family figures appear behind the pair; they face each other.',setting:'day',motion:'family',words:['family','parents','mother','father','mom','dad','marriage','marry','wedding','approval','horoscope','appa','amma','ammayum','samatham','jathagam','jathakam','kalyanam','achan','vivaham','maa','papa','shaadi','ghar','കുടുംബം','അമ്മ','അച്ഛൻ','കല്യാണം','அப்பா','அம்மா','திருமணம்','जातक','माँ','पिता','शादी']},
 conflict:{label:'Conflict & refusal',icon:'!',color:'#b06a6a',desc:'The characters pull apart, exchange gestures, and turn away.',setting:'blue',motion:'refuse',words:['fight','angry','anger','refuse','reject','no love','dont want','do not want','don’t want','no need','hate','argument','not now','venam venam','venama','venam','tholla','sandai','kovam','vendam','venda','kopam','veruppu','gussa','nafrat','നിഷേധ','വേണ്ട','ദേഷ്യം','வேண்டாம்','கோபம்','गुस्सा','नफरत']},
 hope:{label:'Hope & sunrise',icon:'☀',color:'#bd9c4e',desc:'The sky warms; both characters stand tall toward a new morning.',setting:'sunset',motion:'hope',words:['morning','sunrise','hope','dream come true','dream','new day','future','believe','rise','dreams','kanavu','nambikkai','kaalai','vidiyal','swapnam','pratheeksha','prathiksha','pulari','subah','sapna','ummeed','സ്വപ്നം','പ്രതീക്ഷ','പ്രഭാതം','கனவு','நம்பிக்கை','விடியல்','सपना','उम्मीद','सुबह']},
 shy:{label:'Shyness & hiding',icon:'◒',color:'#a485b9',desc:'One character hides their smile and peeks around the other.',setting:'day',motion:'shy',words:['shy','hide','hiding','embarrassed','blush','afraid','fear','scared','pammi','pathung','pathunguna','naanikk','nanam','lajja','sharam','ഒളി','നാണം','பதுங்க','வெட்கம்','शर्म','डर']},
 reflect:{label:'Reflective moment',icon:'◌',color:'#7d8298',desc:'The pair share a quiet cinematic moment; motion follows the beat.',setting:'day',motion:'reflect',words:[]},
 instrumental:{label:'Instrumental',icon:'♫',color:'#555c70',desc:'The visual world continues with rhythm and no lyric text.',setting:'day',motion:'dance',words:[]}
};
export const SCENES=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{...v,key:k}]));
const normalize=s=>s.toLowerCase().normalize('NFKC').replace(/[’']/g,'').replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim();
function phraseMatch(text,phrase){const q=normalize(phrase);if(!q)return false;const padded=' '+text+' ';return padded.includes(' '+q+' ')||(/[^\u0000-\u007f]/u.test(q)&&text.includes(q))||q.length>4&&text.split(' ').some(w=>w.startsWith(q)&&w.length-q.length<5)}
export function inferScene(text,prior=null,energy=.5){
 const normalized=normalize(text);let scores=[];
 for(const [k,v] of Object.entries(data)){let matches=v.words.filter(w=>phraseMatch(normalized,w));let score=matches.reduce((a,w)=>a+1+(w.includes(' ')?1.35:0),0);if(score)scores.push({key:k,score,matches});}
 scores.sort((a,b)=>b.score-a.score||Object.keys(data).indexOf(a.key)-Object.keys(data).indexOf(b.key));
 // More concrete props outrank abstract sentiment in mixed lines.
 const concrete=['fuel','rain','family','letter','gift','light','farewell','waiting','memory'];
 let chosen=scores[0];const prop=scores.find(s=>concrete.includes(s.key));if(prop)chosen=prop;
 if(!chosen){const syllables=/^(?:tha|ta|pa|la|na|da|dum|oh|hey|ha|yo|ah|o|uh|mm|hmm)(?:\s+(?:tha|ta|pa|la|na|da|dum|oh|hey|ha|yo|ah|o|uh|mm|hmm))*$/u.test(normalized);const key=syllables||energy>.74?'joy':prior&&['dark','rain','love','waiting','journey','sorrow','hope'].includes(prior.key)?prior.key:'reflect';return {key,confidence:'context',matched:[],setting:data[key].setting,motion:data[key].motion,desc:syllables?'A rhythmic dance beat fills the vocal refrain.':key===prior?.key?'Continue the previous visual motif to maintain story continuity.':data[key].desc};}
 const secondary=scores.find(s=>['dark','rain','light','hope'].includes(s.key)&&s.key!==chosen.key);
 return {key:chosen.key,confidence:'matched',matched:chosen.matches,setting:secondary?data[secondary.key].setting:data[chosen.key].setting,motion:data[chosen.key].motion,desc:data[chosen.key].desc};
}
export function buildStoryboard(cues,duration,analysis=null){
 let last=0,prior=null,scenes=[];
 const energyAt=t=>analysis?.energy?.length?analysis.energy[clamp(Math.floor(t/analysis.duration*analysis.energy.length),0,analysis.energy.length-1)]:.45;
 const addGap=(start,end)=>{if(end-start>.0001)scenes.push({start,end,text:'',key:'instrumental',confidence:'gap',matched:[],setting:prior?.setting??'day',motion:'dance',desc:data.instrumental.desc});};
 for(const cue of cues){addGap(last,cue.start);const info=inferScene(cue.text,prior,energyAt((cue.start+cue.end)/2));const scene={...cue,...info};scenes.push(scene);prior=scene;last=cue.end;}
 addGap(last,duration);
 return scenes.map((s,i)=>({...s,id:i}));
}
export function sceneAt(scenes,t){let lo=0,hi=scenes.length-1;while(lo<=hi){const m=(lo+hi)>>1,s=scenes[m];if(t<s.start)hi=m-1;else if(t>=s.end)lo=m+1;else return m;}return t>=scenes.at(-1)?.end?scenes.length-1:-1}
export function overrideScene(scene,key){if(!SCENES[key])return scene;const v=SCENES[key];return {...scene,key,confidence:'manual',setting:v.setting,motion:v.motion,desc:v.desc,matched:[]};}
export function analyseAudio(buf){
 const a=buf.getChannelData(0),rate=buf.sampleRate,duration=buf.duration,N=Math.min(90000,Math.max(1,Math.ceil(duration*100))),hop=Math.max(1,Math.floor(a.length/N)),energy=new Float32Array(N),onsets=new Float32Array(N);let max=0,low=0;
 for(let i=0;i<N;i++){let total=0,ct=0;for(let j=i*hop;j<Math.min(a.length,(i+1)*hop);j+=4){low+=.08*(a[j]-low);total+=low*low;ct++;}energy[i]=Math.sqrt(total/Math.max(1,ct));max=Math.max(max,energy[i]);}
 for(let i=0;i<N;i++){energy[i]=max?Math.min(1,energy[i]/max):0;onsets[i]=Math.max(0,energy[i]-(energy[Math.max(0,i-3)]||0));}
 const step=duration/N,minLag=Math.max(1,Math.round(.32/step)),maxLag=Math.min(N-1,Math.round(.95/step));let best=0,period=Math.round(.6/step);
 for(let k=minLag;k<=maxLag;k++){let score=0;for(let i=k;i<N;i+=2)score+=onsets[i]*(onsets[i-k]+.35*(onsets[i-2*k]||0));score/=Math.max(1,N-k);if(score>best){best=score;period=k;}}
 let beat=clamp(period*step,.32,.95),phase=0,phaseScore=-1;for(let k=0;k<period;k++){let s=0;for(let j=k;j<N;j+=period)s+=onsets[j];if(s>phaseScore){phaseScore=s;phase=k;}}
 const peaks=[];for(let i=0;i<180;i++){let peak=0;for(let j=Math.floor(i*a.length/180);j<Math.floor((i+1)*a.length/180);j+=8)peak=Math.max(peak,Math.abs(a[j]));peaks.push(peak);}
 return {duration,energy,peaks,bpm:Math.round(60/beat),beat,offset:phase*step};
}
const PROJECT_STYLES=['railway','city','valley'];
export function createProject({name='Untitled music video',text='',style='railway',duration=0,audio=null,bpm=null,cues=[],scenes=[]}={}){
 const cleanName=String(name||'').trim().slice(0,64)||'Untitled music video';
 return {
  format:'lyricframe-project',version:1,name:cleanName,
  style:PROJECT_STYLES.includes(style)?style:'railway',
  duration:Number.isFinite(+duration)&&+duration>0?+duration:0,
  audio:typeof audio==='string'?audio:null,
  bpm:Number.isFinite(+bpm)?+bpm:null,
  text:String(text??''),
  cues:(Array.isArray(cues)?cues:[]).filter(c=>c&&typeof c.text==='string'&&Number.isFinite(+c.start)&&Number.isFinite(+c.end)&&+c.end>+c.start).map(c=>({start:+c.start,end:+c.end,text:c.text})),
  overrides:(Array.isArray(scenes)?scenes:[]).filter(s=>s&&s.confidence==='manual'&&SCENES[s.key]&&Number.isFinite(+s.start)&&Number.isFinite(+s.end)&&+s.end>+s.start).map(s=>({start:+s.start,end:+s.end,text:typeof s.text==='string'?s.text:'',key:s.key}))
 };
}
export function parseProject(input){
 let raw=input;
 if(typeof input==='string'){try{raw=JSON.parse(input)}catch{throw Error('Project file is not valid JSON.')}}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Project file must be a JSON object.');
 const cues=(Array.isArray(raw.cues)?raw.cues:[]).filter(c=>c&&typeof c.text==='string'&&c.text.trim()&&Number.isFinite(+c.start)&&Number.isFinite(+c.end)&&+c.end>+c.start).map(c=>({start:+c.start,end:+c.end,text:c.text.trim()}));
 let text=typeof raw.text==='string'?raw.text:'';
 if(!text.trim()){
  if(!cues.length)throw Error('Project file has no lyrics.');
  text=cues.map(c=>c.start+'-'+c.end+' '+c.text).join('\n');
 }
 const source=Array.isArray(raw.overrides)?raw.overrides:Array.isArray(raw.scenes)?raw.scenes.filter(s=>s&&s.confidence==='manual'):[];
 const overrides=source.filter(o=>o&&SCENES[o.key]&&Number.isFinite(+o.start)&&Number.isFinite(+o.end)&&+o.end>+o.start).map(o=>({start:+o.start,end:+o.end,text:typeof o.text==='string'?o.text:'',key:o.key}));
 const name=typeof raw.name==='string'&&raw.name.trim()?raw.name.trim().slice(0,64):'Untitled music video';
 return {
  format:'lyricframe-project',version:1,name,
  style:PROJECT_STYLES.includes(raw.style)?raw.style:'railway',
  duration:Number.isFinite(+raw.duration)&&+raw.duration>0?+raw.duration:0,
  audio:typeof raw.audio==='string'?raw.audio:null,
  bpm:Number.isFinite(+raw.bpm)?+raw.bpm:null,
  text,overrides
 };
}
export const DEMO_TEXT=`0-3 The quiet city sleeps beneath the rain
3-6 A little lantern lights the road
6-9 I see your smile across the street
9-12 Take my hand, let's dance together
13-16 I remember our childhood days
16-19 A letter carries all my love
19-22 I wait for you beside the station
22-26 A new sunrise brings us hope`;
