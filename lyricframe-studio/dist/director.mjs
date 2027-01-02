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
 sorrow:{label:'Sorrow & loneliness',icon:'♧',color:'#6884b1',desc:'One character sits alone, visibly withdrawn from their surroundings.',setting:'blue',motion:'sad',words:['sad','sadness','cry','crying','tear','tears','lonely','alone','pain','hurt','broken heart','heartbroken','grief','miss you','missing you','lost','regret','kanneer','azhugai','azhu','sogam','vedhana','vedana','thanimai','thaniye','dukham','dukkham','karayunnu','dard','rona','aansu','tanha','കരയുന്നു','കണ്ണീർ','ദുഃഖം','വേദന','തനിച്ച','கண்ணீர்','தனிமை','சோகம்','दर्द','आंसू','अकेला']},
 journey:{label:'Journey & travel',icon:'↗',color:'#559baf',desc:'The characters walk through a street or station, with a tracking camera.',setting:'day',motion:'journey',words:['train','car','bus','road','street','ride','drive','travel','journey','station','ticket','vehicle','bike','boat','ship','walking','walk','runaway','vandi','vandila','theru','theruvellam','payana','payanam','yathra','yaathra','vazhi','nadakkum','safar','raasta','gadi','gaadi','യാത്ര','വണ്ടി','ട്രെയിൻ','വഴി','தெரு','வண்டி','பயணம்','रेल','सफ़र','रास्ता','गाड़ी']},
 fuel:{label:'Effort & restart',icon:'⚙',color:'#ae8b49',desc:'The character works a pump; the engine starts with sparks.',setting:'gold',motion:'pump',words:['petrol','fuel','engine','push','pushing','struggle','work hard','try again','restart','thalli','thallum','ootum','oothita','petrol','mechanic','തള്ളി','പെട്രോൾ','വേല','தள்ளி','பெட்ரோல்','मेहनत','धक्का','पेट्रोल']},
 rain:{label:'Rain & shelter',icon:'☂',color:'#597cbf',desc:'Rain falls and the couple shelter beneath an umbrella.',setting:'rain',motion:'umbrella',words:['rain','raining','storm','thunder','wet','umbrella','mazhai','malai','mazha','mazhayil','thooral','baarish','barish','mausam','മഴ','കുട','മഴയിൽ','மழை','குடை','बारिश','छाता']},
 farewell:{label:'Farewell',icon:'↔',color:'#b47c77',desc:'One character waves goodbye as the other starts to leave.',setting:'sunset',motion:'farewell',words:['goodbye','good bye','farewell','leave me','leaving','walk away','going away','depart','never see','separation','breakup','break up','pirivu','pirinthu','piriyum','povadhu','poganum','poyi','vidaparayal','vittu','alvida','judai','door jaana','വിട','പിരിയ','പിരിയുന്നു','பிரிவு','விடை','अलविदा','जुदाई']},
 waiting:{label:'Waiting & longing',icon:'◷',color:'#ac905c',desc:'One character sits and waits on a bench, watching the distance.',setting:'sunset',motion:'waiting',words:['wait','waiting','waited','years','time','forever','tomorrow','years ago','longing','remember when','kaathir','kaathiruppu','varusham','varushama','naalai','kathirippu','kaathirunnu','varsham','nale','intezaar','intezar','saal','waqt','കാത്തിരി','വർഷം','നാളെ','காத்திரு','வருஷம்','நாளை','इंतज़ार','साल','वक्त']},
 memory:{label:'Memories',icon:'◇',color:'#a58cc5',desc:'A soft-lit memory in a courtyard, with playful movement.',setting:'dream',motion:'memory',words:['memory','memories','remember','childhood','school','young','younger','baby','innocence','old days','nostalgia','porantha','poranthavan','pirantha','ninaivu','ninaivugal','chinna','orma','ormakal','kuttikaalam','yaad','bachpan','ഓർമ്മ','ബാല്യം','സ്കൂൾ','நினைவு','பள்ளி','குழந்தை','याद','बचपन']},
 letter:{label:'Words & messages',icon:'✉',color:'#c7a45e',desc:'A sealed letter passes between the characters.',setting:'day',motion:'letter',words:['letter','message','text me','write','written','words','tell you','speak','talk','talking','pesi','pesu','pesitten','kaditham','kathu','kath','kaththu','samsarikk','parayu','chitthi','khat','baat','കത്ത്','സംസാര','പറയ','கடிதம்','பேசி','बात','चिट्ठी','ख़त']},
 gift:{label:'Gifts & surprises',icon:'◆',color:'#c17b58',desc:'A present moves between the pair with playful surprise.',setting:'gold',motion:'gift',words:['gift','present','give you','surprise','flowers','rose','bouquet','presented','kudutha','kuduthu','parisu','soththu','sothu','poo','paris','sammanam','samanam','tohfa','phool','സമ്മാനം','പൂവ്','பரிசு','பூ','तोहफा','फूल']},
 family:{label:'Family & expectations',icon:'⌂',color:'#a28772',desc:'Family figures appear behind the pair; they face each other.',setting:'day',motion:'family',words:['family','parents','mother','father','mom','dad','marriage','marry','wedding','approval','horoscope','appa','amma','ammayum','samatham','jathagam','jathakam','kalyanam','achan','vivaham','maa','papa','shaadi','ghar','കുടുംബം','അമ്മ','അച്ഛൻ','കല്യാണം','அப்பா','அம்மா','திருமணம்','जातक','माँ','पिता','शादी']},
 conflict:{label:'Conflict & refusal',icon:'!',color:'#b06a6a',desc:'The characters pull apart, exchange gestures, and turn away.',setting:'blue',motion:'refuse',words:['fight','angry','anger','refuse','reject','no love','dont want','do not want','don’t want','no need','hate','argument','not now','venam venam','venama','venam','tholla','sandai','kovam','vendam','venda','kopam','veruppu','gussa','nafrat','നിഷേധ','വേണ്ട','ദേഷ്യം','வேண்டாம்','கோபம்','गुस्सा','नफरत']},
 hope:{label:'Hope & sunrise',icon:'☀',color:'#bd9c4e',desc:'The pair turn toward a new horizon as the sky warms.',setting:'sunset',motion:'hope',words:['morning','sunrise','hope','dream come true','dream','new day','future','believe','rise','dreams','kanavu','nambikkai','kaalai','vidiyal','swapnam','pratheeksha','prathiksha','pulari','subah','sapna','ummeed','സ്വപ്നം','പ്രതീക്ഷ','പ്രഭാതം','கனவு','நம்பிக்கை','விடியல்','सपना','उम्मीद','सुबह']},
 shy:{label:'Shyness & hiding',icon:'◒',color:'#a485b9',desc:'One character hides their smile and peeks around the other.',setting:'day',motion:'shy',words:['shy','hide','hiding','embarrassed','blush','afraid','fear','scared','pammi','pathung','pathunguna','naanikk','nanam','lajja','sharam','ഒളി','നാണം','பதுங்க','வெட்கம்','शर्म','डर']},
 reflect:{label:'Reflective moment',icon:'◌',color:'#7d8298',desc:'The pair share a quiet cinematic moment; motion follows the beat.',setting:'day',motion:'reflect',words:[]},
 instrumental:{label:'Instrumental',icon:'♫',color:'#555c70',desc:'The visual world continues with rhythm and no lyric text.',setting:'day',motion:'dance',words:[]}
};
// Additional phrase vocabulary for transliterated and native-script romance.
const CONTEXT_WORDS={letter:['vaarthai','vaarthaiyaa','vaasikkura','vaasikka','variyaakki','vaakkulaye','vaakku','pesikkura','വാക്കുകൾ','വായിക്കുന്നു','வார்த்தை','வாசிக்கிறாய்','शब्द'],
 love:['unnoda','un kooda','unakkaga','unnai paarkka','konja venum','konjam','കൂടെ','ഒപ്പം','உன்னோட','உன்னுடன்','तुम्हारे साथ'],
 sorrow:['punnaana','punnaana nenju','vaattura','vaadura','nenju valikkudhu','heart aches','വേദനിക്കുന്നു','வாடுகிறேன்','வலி','दिल दुखता'],
 shy:['vizhi','vizhigal','veekura','paakkaiy','paakkaiyil','kan paarvai','നോട്ടം','கண்ணோட்டம்','नज़र'],
 waiting:['konja neram','neram','kaathirunthen','കുറച്ചു നേരം','நேரம்','थोड़ी देर'],
 hope:['vinnukkula','vaanathil','new sky','look to the sky','ആകാശം','வானம்','आसमान'],
 journey:['vazhi maathi','vazhi maatha','change course','new path','വഴി മാറി','வழி மாறி','रास्ता बदल']
};
for(const [key,words] of Object.entries(CONTEXT_WORDS))data[key].words.push(...words);
export const SCENES=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{...v,key:k}]));
// Phase 2: sentence-level direction, context, metaphors, negation and story flow.
const DIRECTION={
 dark:{face:'fear',camera:'tilt-up',thread:'alone'},light:{face:'hopeful',camera:'push-in',thread:'solo'},love:{face:'love',camera:'push-in',thread:'together'},
 joy:{face:'joy',camera:'orbit',thread:'together'},sorrow:{face:'tears',camera:'pull-out',thread:'alone'},journey:{face:'determined',camera:'pan-right',thread:'solo'},
 fuel:{face:'determined',camera:'handheld',thread:'solo'},rain:{face:'hopeful',camera:'tilt-down',thread:'together'},farewell:{face:'tears',camera:'pull-out',thread:'apart'},
 waiting:{face:'longing',camera:'slow-pan',thread:'apart'},memory:{face:'dreamy',camera:'pull-out',thread:'together'},letter:{face:'hopeful',camera:'push-in',thread:'together'},
 gift:{face:'joy',camera:'push-in',thread:'together'},family:{face:'determined',camera:'push-in',thread:'together'},conflict:{face:'angry',camera:'handheld',thread:'apart'},
 hope:{face:'hopeful',camera:'tilt-up',thread:'together'},shy:{face:'shy',camera:'push-in',thread:'together'},reflect:{face:'calm',camera:'slow-pan',thread:'solo'},instrumental:{face:'calm',camera:'orbit',thread:'solo'}
};
for(const [k,v] of Object.entries(SCENES)){const d=DIRECTION[k];if(d){v.face=d.face;v.camera=d.camera;v.thread=d.thread;}}
const EXTRA_WORDS={
 dark:['abyss','void','blackout','empty room','lost in the dark','hopeless','fading'],
 light:['firefly','fireflies','flame','spark','sun','sunlight','diya','deepam','jyothi','veyil','roshni','उजाला','ദീപം','விளக்கு'],
 love:['reunion','reunite','reunited','lovers','meet again','meet each other','hold each other','our hearts','dear','my dear','sweet','care','caring','soul','destiny','promise','my everything','my world','my life','lifeline','adore','affection','beloved','forever yours','heartbeat','prem','en uyire','en jeevan','ulagam','എൻറെ ലോകം','என் உயிர்','மனம்','मोहब्बत','इश्क़','दिल'],
 joy:['excited','cheerful','laughter','rejoice','elated','glad','joyful','merry','blessed','grateful','awesome','wonderful','fantastic','clap','cheer','paattu','gaana','ulagam ellam','smiles','smiling','smiled','laughs','laughed','laughing','laugh together','laughs together','laughing together','dance together','dancing together','ആനന്ദം','ஆனந்தம்','गाना','खुश'],
 sorrow:['weeping','sobbing','heartache','heavy heart','hollow','miserable','gloomy','numb','devastated','wept','tearful','cries','cried','crying','weeps','udaas','dukhi','tanhaai','വിഷാദം','வருத்தம்','दुखी','उदास'],
 journey:['path','pathway','travelling','traveling','wander','wandering','miles','move on','road trip','unknown road','far from home','prayanam','yathra','safar','raasta','വഴി','வழி','ராஸ்தா'],
 fuel:['try','trying','never quit','persistence','grind','labor','sweat','toil','practice','dedication','push harder','keep going'],
 rain:['downpour','drizzle','monsoon','stormy','clouds','lightning','thunderstorm','peyyunnu','thooral','varsham','मेघ','மழைத்துளி'],
 farewell:['goodbye','good bye','so long','last time','final goodbye','move away','not coming back','leave','leaves','left','vidai','alvida','judaai','विदाई','വിടപറയൽ'],
 waiting:['await','awaiting','patience','someday','still waiting','till you return','until you come back','door open','kaathirikkunnu','kaathiruppu','intezaar','intezar','प्रतीक्षा','காத்திருப்பு'],
 memory:['flashback','reminisce','used to','when we were','once upon a time','back then','those days','golden days','old photo','photo','album','yaadein','orma','ninaivu','ഓർമ്മകൾ','நினைவுகள்','यादें'],
 letter:['call','phone','voice note','diary','page','ink','pen','write','note','whisper','confess','khat','chitthi','कागज़','கடிதம்'],
 gift:['ring','necklace','jewel','rose','roses','chocolate','bouquet','tohfa','parisu','സമ്മാനം','பரிசு','तोहफ़ा'],
 family:['brother','sister','son','daughter','relatives','home','elders','tradition','culture','parivaar','kudumbam','குடும்பம்','परिवार'],
 conflict:['betray','betrayal','cheat','lie','lied','liar','enough','stop','leave me alone','go away','shut up','unfair','selfish','argue','quarrel','hate you','breakup','break up','ladai','jhagda','വഴക്ക്','சண்டை','झगड़ा'],
 hope:['dawn','better days','courage','strength','faith','trust','keep going','never give up','believe in','new morning','umeed','nambikkai','pratheeksha','आशा','நம்பிக்கை','പ്രതീക്ഷ'],
 shy:['blush','bashful','coy','timid','nervous','butterflies','naanam','nanam','vetkam','sharam','lajja','नाणम','வெட்கம்','शरम'],
 reflect:[]
};
for(const [k,words] of Object.entries(EXTRA_WORDS))for(const w of words)if(data[k]&&!data[k].words.includes(w))data[k].words.push(w);
const normalize=s=>s.toLowerCase().normalize('NFKC').replace(/[’']/g,'').replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim();
const NEGATOR_TOKENS=new Set(['no','not','never','none','nobody','nothing','nowhere','neither','nor','without','dont','doesnt','didnt','cant','cannot','wont','wouldnt','shouldnt','isnt','arent','wasnt','werent','aint','couldnt','havent','hasnt','hadnt','hardly','barely','nahi','nahin','na','mat','bin','bina','binaa','illa','illai','illay','alla','vendam','venda','illathai','illathe','ഇല്ല','അല്ല','വേണ്ട','ഇല്ലാതെ','ഇല്ലാത്ത','ഒരിക്കലും','இல்லை','இல்ல','வேண்டாம்','இன்றி','ஒருபோதும்','नहीं','मत','ना','बिना','कभी']);
const INVERT={sorrow:'hope',dark:'light',conflict:'love',rain:'light',joy:'sorrow',love:'conflict',hope:'sorrow',light:'dark',farewell:'love',waiting:'love',family:'conflict',gift:'conflict',letter:'conflict',memory:'sorrow',journey:'conflict',fuel:'sorrow',shy:'conflict',reflect:'sorrow',instrumental:'reflect'};
const METAPHORS=[
 {key:'love',phrases:['unnoda konja neram','un kooda konja neram','spend some time together','a little time with you','നിന്നോടൊപ്പം കുറച്ചു നേരം','உன்னோட கொஞ்ச நேரம்']},
 {key:'sorrow',phrases:['rain in my eyes','rain in my heart','raining in my heart','tears like rain','tears are falling like rain','drowning in tears','ocean of tears','river of tears','cried a river','kannir mazha','kanneer mazhai','kannir thulikal','broken inside','heart in pieces','shattered heart','paper heart','without you','you are gone','not here anymore','empty inside','lost my heart','heart cries','heart weeps','soul cries','my heart is crying']},
 {key:'love',phrases:['you are my light','my sunshine','light of my life','you are my moon','moon of my life','jewel of my eyes','apple of my eye','piece of my heart','my heartbeat','my everything','my world','beautiful soul','en uyire','en jeevan','nee en velicham','nila nee','chand nee','dont leave me','dont go','do not leave','do not go','never leave me','never leave you','never go', 'dont want to leave you','dont want to leave','do not want to leave','not want to leave','please stay','stay with me','காதலிக்கிறேன்','காதலிக்கிறோம்','காதலிக்கிறான்','காதலிக்கிறாள்','ഗാതലിക്കുന്നു','പ്രണയിക്കുന്നു','സ്നേഹിക്കുന്നു','സ്നേഹിക്കുന്ന','kadhalikkiren','kadhalikkiren','premikkunnu','snehikkunnu','എൻറെ വെളിച്ചം','എൻറെ ലോകം','என் வெளிச்சம்','என் உலகம்','मेरी रोशनी','मेरी दुनिया']},
 {key:'journey',phrases:['heart is a train','train of life','life is a journey','road of life','on the road again','miles to go','crossing oceans','unknown road','far from home']},
 {key:'waiting',phrases:['time stands still','clock stopped','counting days','waiting forever','till the end of time','until you return','ഇന്നലെയും കാത്ത്','என்றும் காத்திரு']},
 {key:'conflict',phrases:['walls between us','door between us','closed door','you turned away','cold shoulder','cannot reach you','never understand me','no longer us']},
 {key:'hope',phrases:['light at the end','end of the tunnel','dawn after night','after the storm','sun will rise','new dawn','better tomorrow','every storm ends','andar ka ujala','कभी ना हारना']},
 {key:'joy',phrases:['heart dances','my heart sings','walking on air','cloud nine','butterflies in my stomach','dancing in the rain','dance in the rain']},
 {key:'dark',phrases:['night of the soul','lost in the dark','consumed by shadows']},
 {key:'memory',phrases:['when we were young','old days','golden days','those days','once upon a time','back then','used to be']}
];
function tokenize(text){return normalize(text).split(' ').filter(Boolean)}
function findPhrase(tokens,phrase){
 const q=normalize(phrase);if(!q)return[];const parts=q.split(' '),out=[];
 if(parts.length===1){
  const w=parts[0],native=/[^\u0000-\u007f]/u.test(w);
  for(let i=0;i<tokens.length;i++){const t=tokens[i];const ok=t===w||(native&&t.includes(w))||(w.length>=4&&t.startsWith(w)&&t.length-w.length<=3);if(ok)out.push({start:i,end:i});}
 }else{
  for(let i=0;i<=tokens.length-parts.length;i++){let ok=true;for(let j=0;j<parts.length;j++){const tok=tokens[i+j],p=parts[j];if(!(tok===p||(/[^\u0000-\u007f]/u.test(p)&&tok.includes(p))||(p.length>=4&&tok.startsWith(p)&&tok.length-p.length<=3))){ok=false;break}}if(ok)out.push({start:i,end:i+parts.length-1});}
 }
 return out;
}
function isNegated(tokens,pos){
 for(let j=Math.max(0,pos.start-3);j<pos.start;j++)if(NEGATOR_TOKENS.has(tokens[j]))return true;
 const after=tokens[pos.end+1];
 if(after&&NEGATOR_TOKENS.has(after))return true;
 return false;
}
const CLAUSE=/[,;.!?—–]+|\s+(?:and\s+then|but\s+now|yet\s+still|but|yet|however|though|although|instead|suddenly|finally|now|then)\s+|\s*(?:പക്ഷേ|പക്ഷെ|എന്നാൽ|ஆனால்|ஆனா|लेकिन|मगर|परंतु|परन्तु|किंतु|फिर भी)\s*|\s+(?:lekin|magar|parantu|aanaal|anaal|pakse|paksha|ennirunnal|kintu|phir bhi)\s+/iu;
function splitClauses(text){return text.split(CLAUSE).map(s=>s.trim()).filter(s=>s&&normalize(s))}
function analyseClause(clause,energy){
 const tokens=tokenize(clause),scores={},matched=[],negated=[],metaphors=[];let metaHit=false,negationHit=false;
 const add=(key,score)=>{scores[key]=(scores[key]||0)+score};
 for(const m of METAPHORS)for(const phrase of m.phrases){
  const occ=findPhrase(tokens,phrase);if(!occ.length)continue;
  const live=occ.filter(o=>!isNegated(tokens,o)).length,neg=occ.length-live;
  if(live){add(m.key,4.2);metaphors.push(phrase);metaHit=true;}
  if(neg){const inv=INVERT[m.key]||'conflict';add(inv,3.4);negated.push(phrase);negationHit=true;}
 }
 for(const [k,v] of Object.entries(data))for(const w of v.words){
  if(k==='reflect')continue;const occ=findPhrase(tokens,w);if(!occ.length)continue;
  let live=0,neg=0;for(const o of occ){if(isNegated(tokens,o))neg++;else live++;}
  if(live){const weight=1+(w.includes(' ')?1.35:0);add(k,live*weight);matched.push(w)}
  if(neg){negationHit=true;negated.push(w);if(k==='farewell')add('love',1.6);else if(['sorrow','dark','conflict','rain'].includes(k))add(k==='sorrow'?'hope':k==='dark'?'light':k==='conflict'?'love':'light',1.6);else add('conflict',1.0);}
 }
 const order=Object.keys(data);const ranked=Object.entries(scores).sort((a,b)=>b[1]-a[1]||order.indexOf(a[0])-order.indexOf(b[0]));
 return {key:ranked[0]?ranked[0][0]:null,score:ranked[0]?ranked[0][1]:0,scores,matched:[...new Set(matched)],negated:[...new Set(negated)],metaphors:[...new Set(metaphors)],metaHit,negationHit};
}
export function inferScene(text,prior=null,energy=.5){
 const clauses=splitClauses(text),parts=clauses.map(c=>analyseClause(c,energy)),lens=clauses.map(c=>normalize(c).length||1),total=lens.reduce((a,b)=>a+b,0)||1;
 let idx=-1;for(let i=parts.length-1;i>=0;i--)if(parts[i].key){idx=i;break}
 const firstIdx=parts.findIndex(p=>p.key);
 if(idx<0){
  const normalized=normalize(text),syllables=/^(?:tha|ta|pa|la|na|da|dum|oh|hey|ha|yo|ah|o|uh|mm|hmm)(?:\s+(?:tha|ta|pa|la|na|da|dum|oh|hey|ha|yo|ah|o|uh|mm|hmm))*$/u.test(normalized);
  const key=syllables||energy>.74?'joy':prior?prior.key:'reflect',dir=DIRECTION[key];
  return {key,confidence:'context',matched:[],negated:[],metaphors:[],setting:prior&&prior.key===key&&prior.setting?prior.setting:data[key].setting,motion:data[key].motion,desc:syllables?'A rhythmic dance beat fills the vocal refrain.':key===prior?.key?'Continue the previous visual motif to maintain story continuity.':data[key].desc,face:dir.face,camera:dir.camera,thread:dir.thread};
 }
 const allScores={};for(const p of parts)for(const [k,s] of Object.entries(p.scores))allScores[k]=(allScores[k]||0)+s;
 const chosenPart=parts[idx];let key=chosenPart.key;
 if(!chosenPart.metaHit&&!parts.some(p=>p.negationHit)){
  const concrete=['fuel','rain','family','letter','gift','light','farewell','waiting','memory'];
  const ranked=Object.entries(allScores).sort((a,b)=>b[1]-a[1]||Object.keys(data).indexOf(a[0])-Object.keys(data).indexOf(b[0]));
  const prop=ranked.find(([k])=>concrete.includes(k)&&k!==key);
  if(prop)key=prop[0];
 }
 const secondary=['dark','rain','light','hope'].find(k=>k!==key&&allScores[k]>0);
 const dir=DIRECTION[key];
 const matched=[...new Set(parts.flatMap(p=>p.matched))],negated=[...new Set(parts.flatMap(p=>p.negated))],metaphors=[...new Set(parts.flatMap(p=>p.metaphors))];
 let emotionShift=null;
 if(parts.length>1&&firstIdx>=0&&firstIdx<idx&&parts[firstIdx].key!==key&&parts[idx].key===key){const before=lens.slice(0,idx).reduce((a,b)=>a+b,0);emotionShift={from:parts[firstIdx].key,to:key,at:clamp(before/total,.2,.8)};}
 let desc=data[key].desc;
 if(metaphors.length)desc='Metaphor: '+metaphors[0]+' — '+desc;
 if(emotionShift)desc='Emotional shift from '+data[emotionShift.from].label+' to '+data[key].label+'. '+desc;
 return {key,confidence:'matched',matched,negated,metaphors,setting:secondary?data[secondary].setting:data[key].setting,motion:data[key].motion,desc,face:dir.face,camera:dir.camera,thread:dir.thread,...(emotionShift?{emotionShift}:{})};
}
const POSITIVE=new Set(['joy','love','hope','light','gift','family','memory']),NEGATIVE=new Set(['sorrow','dark','conflict','farewell','rain']);
// Phase 3: choose shot size from the action and emotion, not only the camera move.
export function shotFor(scene){
 const m=scene?.motion||'reflect';
 if(['love','letter','gift','shy'].includes(m))return 'close-up';
 if(['journey','search','fuel','dance'].includes(m))return 'tracking';
 if(m==='farewell'||m==='refuse')return 'over-shoulder';
 if(['waiting','umbrella','family','memory','sad','lantern','hope'].includes(m))return scene?.key==='hope'&&scene?.storyPhase==='opening'?'wide':'medium';
 return 'wide';
}
export function buildStoryboard(cues,duration,analysis=null){
 let last=0,prior=null,scenes=[];
 const energyAt=t=>analysis?.energy?.length?analysis.energy[clamp(Math.floor(t/analysis.duration*analysis.energy.length),0,analysis.energy.length-1)]:.45;
 const addGap=(start,end)=>{if(end-start<=.0001)return;const key='instrumental',dir=DIRECTION[key];scenes.push({start,end,text:'',key,confidence:'gap',matched:[],negated:[],metaphors:[],setting:prior?.setting??'day',motion:data[key].motion,desc:data[key].desc,face:dir.face,camera:dir.camera,thread:dir.thread,energy:energyAt((start+end)/2),continuation:false,transition:'cut'});};
 for(const cue of cues){
  addGap(last,cue.start);const energy=energyAt((cue.start+cue.end)/2),info=inferScene(cue.text,prior,energy),scene={...cue,...info,energy};
  scene.continuation=!!(prior&&scene.key===prior.key);
  if(scene.confidence==='context'&&prior&&scene.key===prior.key)scene.setting=prior.setting;
  if(prior&&scene.key===prior.key)scene.transition='continuous';
  else if(prior&&NEGATIVE.has(scene.key)&&(POSITIVE.has(prior.key)||POSITIVE.has(scene.emotionShift?.from)))scene.transition='dip';
  else scene.transition='cut';
  scenes.push(scene);prior=scene;last=cue.end;
 }
 addGap(last,duration);
 const lyricScenes=scenes.filter(s=>s.confidence!=='gap');
 for(const s of scenes){if(s.confidence==='gap'){s.storyPhase='bridge';continue}const i=lyricScenes.indexOf(s),n=lyricScenes.length;s.storyPhase=i===0?'opening':i===n-1?'resolution':s.emotionShift||s.key==='conflict'||s.key==='farewell'?'turn':i>=Math.floor(n*.5)&&POSITIVE.has(s.key)?'climax':'development';}
 let previousKey=null;
 for(const s of scenes){s.shot=shotFor(s);s.prevKey=previousKey;previousKey=s.key;}
 return scenes.map((s,i)=>({...s,id:i}));
}
export function sceneAt(scenes,t){let lo=0,hi=scenes.length-1;while(lo<=hi){const m=(lo+hi)>>1,s=scenes[m];if(t<s.start)hi=m-1;else if(t>=s.end)lo=m+1;else return m;}return t>=scenes.at(-1)?.end?scenes.length-1:-1}
export function overrideScene(scene,key){if(!SCENES[key])return scene;const v=SCENES[key],next={...scene,key,confidence:'manual',setting:v.setting,motion:v.motion,desc:v.desc,matched:[],negated:[],metaphors:[],face:v.face,camera:v.camera,thread:v.thread,emotionShift:null,transition:'cut'};next.shot=shotFor(next);return next;}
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
export function createProject({name='Untitled music video',text='',style='railway',duration=0,audio=null,bpm=null,cues=[],scenes=[],directorMode='auto',directorPrompt='',scenePlan=null,look=null,artSeed=null,take=null}={}){
 const cleanName=String(name||'').trim().slice(0,64)||'Untitled music video';
 return {
  format:'lyricframe-project',version:1,name:cleanName,
  style:PROJECT_STYLES.includes(style)?style:'railway',
  duration:Number.isFinite(+duration)&&+duration>0?+duration:0,
  audio:typeof audio==='string'?audio:null,
  bpm:Number.isFinite(+bpm)?+bpm:null,
  text:String(text??''),
  directorMode:['prompt','json'].includes(directorMode)?directorMode:'auto',...(scenePlan?{scenePlan}:{}),...(Number.isInteger(artSeed)?{artSeed:artSeed>>>0}:{}),...(Number.isInteger(take)?{take:take>>>0}:{}),...(['balanced','film','classic'].includes(look)?{look}:{}),directorPrompt:String(directorPrompt??'').slice(0,16000),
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
  text,overrides,directorMode:['prompt','json'].includes(raw.directorMode)?raw.directorMode:'auto',...(raw.scenePlan?{scenePlan:raw.scenePlan}:{}),...(Number.isInteger(raw.artSeed)?{artSeed:raw.artSeed>>>0}:{}),...(Number.isInteger(raw.take)?{take:raw.take>>>0}:{}),...(['balanced','film','classic'].includes(raw.look)?{look:raw.look}:{}),directorPrompt:typeof raw.directorPrompt==='string'?raw.directorPrompt.slice(0,16000):''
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
