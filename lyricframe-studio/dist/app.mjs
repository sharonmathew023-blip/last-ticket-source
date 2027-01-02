import {preparePixelFonts} from './pixel-font.mjs';
import {locationFor,LOCATIONS} from './staging.mjs';
import {transitionAt,buildEditPlan,EDIT_LABELS} from './transitions.mjs';
import {SCENES,parseLyrics,buildStoryboard,sceneAt,overrideScene,analyseAudio,timeLabel,clamp,DEMO_TEXT,createProject,parseProject} from './director.mjs?v=mobile5';
import {compilePrompt,promptBrief,readPromptJSON} from './prompt-director.mjs?v=mobile5';
import {autoPrompt,buildCinemaPlan} from './auto-cinema.mjs?v=mobile5';
import {audioArtSeed} from './storybook-sets.mjs?v=mobile5';
import {createPlayer,parsePlan,duration as planDuration} from './scene-plan.mjs?v=mobile5';
import {createRenderer} from './renderer.mjs?v=mobile5';
import {integratedBrief} from './integrated-brief.mjs?v=mobile5';
import {canProbeOffline,detectOfflineMode,exportOffline} from './offline-export.mjs';
await preparePixelFonts();
const $=id=>document.getElementById(id),audio=new Audio(),canvas=$('videoCanvas');
const app={directorMode:'auto',generatedDirection:null,promptBlocks:[],style:'valley',artSeed:0,take:0,duration:26,cues:[],scenes:[],audioFile:null,url:null,pcm:null,analysis:null,time:0,playing:false,dirty:false,active:-1,raf:0,lastFrame:0,clock:0,exporting:false,abort:false,downloadUrl:null,loading:false,muted:false};
let toastTimer,loadToken=0,renderer,cinemaDraw=null,cinemaWidth=0,cinemaVersion=0,cinemaFailure=false,autoTimer;
app.look=matchMedia('(max-width: 740px)').matches?'balanced':'film';app.cinemaPlan=null;app.cinemaRaw=null;app.cinemaGroups=[];
const STORAGE='lyricframe-project-v1';
function toast(text){clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,4200);}
function promptError(text=''){$('promptError').textContent=text;$('promptError').hidden=!text;}
function error(text=''){$('inputError').textContent=text;$('inputError').hidden=!text;}
function save(){try{localStorage.setItem(STORAGE,JSON.stringify({directorMode:app.directorMode,directorPrompt:$('directorPrompt').value,aiDirection:$('aiDirection').value,scenePlan:app.directorMode==='json'?app.cinemaRaw:null,artSeed:app.artSeed,take:app.take,look:app.look,name:$('projectName').value,text:$('lyricInput').value,style:app.style,overrides:app.scenes.filter(s=>s.confidence==='manual').map(s=>({start:s.start,end:s.end,text:s.text,key:s.key}))}));$('saveState').textContent='Saved locally';}catch{$('saveState').textContent='Local project'}}
function restore(){try{return JSON.parse(localStorage.getItem(STORAGE))}catch{return null}}
function setStyle(style){if(!['railway','city','valley'].includes(style)||app.exporting)return;app.style=style;for(const b of document.querySelectorAll('.style-card')){b.classList.toggle('selected',b.dataset.style===style);b.setAttribute('aria-pressed',String(b.dataset.style===style))}if(!app.exporting){if(app.directorMode==='prompt'&&!app.dirty&&app.scenes.length){const t=app.time;if(generate({notify:false}))seek(t);return;}if(app.scenes.length)renderStoryboard();draw(true);save()}}
function node(tag,cls,text){let el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
function updateButtons(){
 const ready=app.scenes.length>0&&!app.dirty&&!app.loading&&!(app.directorMode==='json'&&cinemaFailure);
 $('exportBtn').disabled=!app.pcm||!ready||app.exporting||(cinemaFailure&&app.look!=='classic')||(!canProbeOffline()&&!supportedFormat());
 $('savePlanBtn').disabled=!ready||app.exporting;
 $('importPlanBtn').disabled=app.exporting||app.loading;
 $('generateBtn').disabled=app.loading||app.exporting;
 $('playBtn').disabled=!ready||app.exporting;
 $('canvasPlay').disabled=$('playBtn').disabled;
 $('prevBtn').disabled=$('nextBtn').disabled=$('seek').disabled=!ready||app.exporting;
 $('projectName').disabled=$('lyricInput').disabled=$('dropzone').disabled=$('clearLyrics').disabled=$('demoBtn').disabled=$('removeAudio').disabled=app.exporting;
 document.querySelectorAll('.mode-button,#directorPrompt,#promptExample,#clearPrompt,#copyBrief,#copyGenerated,#newTake,#scenePlanInput,#copyJsonBrief,#copyScenePlan,#renderLook,#aiDirection,#advancedBrief').forEach(n=>n.disabled=app.exporting);
 document.querySelectorAll('.scene-select').forEach(n=>n.disabled=app.exporting||app.dirty||app.loading);
}
function promptMode(mode,{dirty=true}={}){
 app.directorMode=['prompt','json'].includes(mode)?mode:'auto';const custom=app.directorMode==='prompt',json=app.directorMode==='json';
 for(const [id,active] of [['autoDirector',!custom&&!json],['customDirector',custom],['jsonDirector',json]]){$(id).classList.toggle('selected',active);$(id).setAttribute('aria-pressed',String(active));}
 $('promptControls').hidden=json;$('jsonControls').hidden=!json;$('promptHelp').hidden=json;$('directorPrompt').readOnly=!custom;
 $('promptExample').hidden=$('clearPrompt').hidden=!custom;$('newTake').hidden=custom||json;
 $('directorTag').textContent=json?'JSON plan':custom?'Custom prompt':'Auto cinematic';
 $('directorNotice').replaceChildren(document.createTextNode(json?'Imported procedural geometry and camera tracks.':custom?'Visuals follow your editable cinematic shot plan.':'Lyrics are analyzed into a cinematic shot plan automatically.'),node('small','', 'Local processing · no paid API required'));
 if(dirty){pause();markDirty();if(!custom&&!json)scheduleAuto();else if(custom)$('directorPrompt').focus();}
}
function promptSignature(){return app.directorMode==='json'?'json:'+ $('scenePlanInput').value:app.directorMode==='prompt'?'prompt:'+ $('directorPrompt').value:'auto'}
function disposeCinema(){if(cinemaDraw){try{cinemaDraw.dispose()}catch{}cinemaDraw=null;}cinemaWidth=0;}
function setCinema(raw,plan,groups=[]){disposeCinema();cinemaVersion++;cinemaFailure=false;app.cinemaRaw=raw;app.cinemaPlan=plan;app.cinemaGroups=groups;}
const cinemaSeed=()=>((app.artSeed||0)^Math.imul(app.take||0,0x9e3779b1))>>>0;
function rebuildCinema(){const {raw,plan,groups}=buildCinemaPlan(app.scenes,app.duration,app.cues,app.style,cinemaSeed());setCinema(raw,plan,groups);$('scenePlanInput').value=JSON.stringify({...raw,lyrics:$('lyricInput').value},null,2);}
function scheduleAuto(){
 clearTimeout(autoTimer);if(app.directorMode!=='auto'||app.exporting)return;
 autoTimer=setTimeout(()=>{if(app.directorMode==='auto'&&!app.exporting&&!app.loading)generate({notify:false,keepOverrides:false});},450);
}
function jsonValue(){return JSON.parse($('scenePlanInput').value.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));}
function renderStoryboard(){
 app.edits=buildEditPlan(app.scenes,app.style,app.analysis);
 $('storyboard').replaceChildren();$('sceneTrack').replaceChildren();
 for(const s of app.scenes){
  const v=SCENES[s.key],card=node('article','scene-card');card.dataset.id=s.id;card.tabIndex=0;card.setAttribute('aria-label',v.label+' '+timeLabel(s.start));
  const top=node('div','scene-top'),icon=node('span','scene-icon',v.icon);icon.style.background=v.color+'33';icon.style.color=v.color;const heading=node('div');heading.append(node('strong','',v.label),node('span','scene-time',timeLabel(s.start)+' – '+timeLabel(s.end)+' · '+LOCATIONS[locationFor(s,app.style,app.scenes[s.id-1])]));top.append(icon,heading);
  card.append(top,node('p','scene-words',s.text||'Instrumental / no lyric'),node('p','scene-desc',s.desc+(app.edits[s.id-1]?' · '+EDIT_LABELS[app.edits[s.id-1].kind]:'')));
  if(s.promptBlock!=null){
   const detail=SCENES[s.key].label+' · '+s.setting+' · '+s.shot+' · '+s.camera+(s.promptCast!=='auto'?' · '+s.promptCast:'');
   card.append(node('p','prompt-direction',detail),node('p','scene-desc',s.promptDescription));
  }
  const select=node('select','scene-select');select.setAttribute('aria-label','Visual action for scene '+(s.id+1));for(const [k,info] of Object.entries(SCENES)){const opt=node('option','',info.label);opt.value=k;select.append(opt)}select.value=s.key;
  select.onclick=e=>e.stopPropagation();select.onkeydown=e=>e.stopPropagation();select.onchange=()=>{app.scenes[s.id]=overrideScene(app.scenes[s.id],select.value);pause();rebuildCinema();renderStoryboard();seek(s.start);save();draw(true);toast('Scene updated.')};if(app.directorMode!=='json')card.append(select);card.onclick=()=>seek(s.start);card.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target===card){e.preventDefault();seek(s.start)}};
  $('storyboard').append(card);
  const seg=node('button','track-segment',v.icon);seg.type='button';seg.style.flexBasis=((s.end-s.start)/app.duration*100)+'%';seg.style.background=v.color;seg.dataset.id=s.id;seg.title=v.label+' '+timeLabel(s.start);seg.setAttribute('aria-label',seg.title);seg.onclick=()=>seek(s.start);$('sceneTrack').append(seg);
 }
 $('sceneCount').textContent=app.cinemaPlan?app.cinemaPlan.shots.length+' cinematic shots · '+app.cues.length+' lyric cues':app.scenes.length+' scenes';$('cueStat').textContent=app.cues.length+' timed cues';$('timelineTicks').replaceChildren();
 for(let i=0;i<5;i++)$('timelineTicks').append(node('span','',timeLabel(app.duration*i/4)));
 $('totalTime').textContent=timeLabel(app.duration);$('seek').max=app.duration;$('previewMeta').textContent='9:16 · 30 FPS · '+(app.audioFile?'Audio synced':'Silent preview');app.active=-1;syncUI(true);updateButtons();
}
function generate({keepOverrides=true,notify=true,restoredOverrides=null,duration=null}={}){
 clearTimeout(autoTimer);pause();error();promptError();let promptFailure=false;
 try{
  let mode=app.directorMode;
  const pasted=mode==='prompt'?readPromptJSON($('directorPrompt').value):null;
  if(pasted&&Array.isArray(pasted.shots)&&(pasted.version!==undefined||pasted.objects||pasted.shots[0]?.object)){
   $('scenePlanInput').value=JSON.stringify(pasted,null,2);promptMode('json',{dirty:false});mode='json';
  }
  let rawJson;if(mode==='json'){promptFailure=true;rawJson=jsonValue();if(!$('lyricInput').value.trim()&&typeof rawJson.lyrics==='string')$('lyricInput').value=rawJson.lyrics;}
  const parsed=parseLyrics($('lyricInput').value,duration||app.pcm?.duration||0);
  let scenes,blocks=[],result,interpretations=[];
  const autoScenes=buildStoryboard(parsed.cues,parsed.duration,app.analysis);
  if(mode==='json'){
   const plan=parsePlan(JSON.stringify(rawJson),{cues:parsed.cues});if(Math.abs(planDuration(plan)-parsed.duration)>.075)throw Error('JSON plan duration must match the timed lyrics or uploaded audio ('+parsed.duration.toFixed(3)+'s).');
   if(plan.warnings?.some(w=>w.startsWith('Gap')))throw Error('JSON visual shots must cover the full timeline without gaps.');
   scenes=plan.shots.map((shot,id)=>({...SCENES.reflect,key:'reflect',id,start:shot.time,end:shot.end,text:parsed.cues.find(c=>c.start>=shot.time&&c.start<shot.end)?.text||'',desc:'Imported shot · '+(shot.transition?.move||'cut'),motion:'reflect'}));
   result={raw:rawJson,plan,groups:[]};promptFailure=false;
  }else{
   promptFailure=true;
   if(mode==='auto')$('directorPrompt').value=autoPrompt(autoScenes,parsed.duration,app.style,cinemaSeed());
   const compiled=compilePrompt($('directorPrompt').value,parsed.cues,parsed.duration,app.style,app.analysis);
   scenes=compiled.scenes;blocks=compiled.blocks;interpretations=compiled.notes||[];
   const signature=promptSignature(),old=restoredOverrides??(keepOverrides&&app.generatedDirection===signature?app.scenes.filter(s=>s.confidence==='manual'):[]);
   for(const sc of scenes){const saved=old.find(o=>Math.abs(o.start-sc.start)<.001&&Math.abs(o.end-sc.end)<.001&&o.text===sc.text);if(saved&&SCENES[saved.key])scenes[sc.id]=overrideScene(sc,saved.key);}
   result=buildCinemaPlan(scenes,parsed.duration,parsed.cues,app.style,cinemaSeed());promptFailure=false;
  }
  app.cues=parsed.cues;app.duration=parsed.duration;app.scenes=scenes;app.promptBlocks=blocks;app.generatedDirection=promptSignature();app.dirty=false;app.time=0;
  setCinema(result.raw,result.plan,result.groups);
  if(mode!=='json'){const edits=result.groups.filter(g=>g.editAdaptation).map(g=>g.editAdaptation.requested+' → '+g.editAdaptation.used);$('scenePlanInput').value=JSON.stringify({...result.raw,lyrics:$('lyricInput').value},null,2);$('promptStatus').textContent=result.plan.shots.length+' cinematic shots · '+parsed.cues.length+' exact lyric cues · '+(mode==='auto'?'auto-generated from lyrics':'prompt applied')+(interpretations.length?' · '+interpretations.length+' creative terms interpreted: '+interpretations.slice(0,4).map(n=>n.requested+' → '+n.used).join('; ')+(interpretations.length>4?' …':''):'');$('promptStatus').textContent+=edits.length?' · '+edits.length+' transitions adapted to available objects':'';$('promptStatus').title=[...interpretations.map(n=>n.line+' '+n.field+': '+n.requested+' → '+n.used),...edits].join('\n');}
  if(app.audioFile)audio.currentTime=0;renderStoryboard();draw(true);updateButtons();paintWave();save();if(notify)toast('Cinematic storyboard generated · '+result.plan.shots.length+' shots');return true;
 }catch(e){(promptFailure?promptError:error)(e.message);app.dirty=true;updateButtons();return false}
}
function paintWave(){
 const c=$('waveform'),bounds=c.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,2);if(!bounds.width||!bounds.height)return;const w=Math.round(bounds.width*ratio),h=Math.round(bounds.height*ratio);if(c.width!==w||c.height!==h){c.width=w;c.height=h}const g=c.getContext('2d');g.clearRect(0,0,w,h);
 const peaks=app.analysis?.peaks||Array.from({length:180},(_,i)=>.13+.18*Math.abs(Math.sin(i*1.23))*Math.abs(Math.cos(i*.19)));
 const unit=w/peaks.length,progress=clamp(app.time/app.duration);for(let i=0;i<peaks.length;i++){const height=Math.max(2,peaks[i]*h*.89);g.fillStyle=i/peaks.length<=progress?'#c5f773':app.audioFile?'#626a7c':'#424855';g.fillRect(i*unit,(h-height)*.5,Math.max(1,unit*.67),height);}
}
function syncUI(force=false){
 const index=sceneAt(app.scenes,app.time);
 if(index!==app.active||force){app.active=index;for(const el of $('storyboard').children)el.classList.toggle('active',+el.dataset.id===index);for(const el of $('sceneTrack').children)el.classList.toggle('active',+el.dataset.id===index);const scene=app.scenes[index];$('sceneBadge').textContent=scene?SCENES[scene.key].label.toUpperCase():'PREVIEW';
 if(app.playing&&index>=0&&window.innerWidth>960){const item=$('storyboard').children[index];if(item){const list=$('storyboard'),y=item.offsetTop-list.offsetTop;if(y<list.scrollTop||y+item.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTo({top:Math.max(0,y-list.clientHeight*.2),behavior:'smooth'});}}}
 $('currentTime').textContent=timeLabel(app.time);$('seek').value=app.time;$('playhead').style.left=(100*clamp(app.time/app.duration))+'%';paintWave();
}
function drawFrame(time,width=450,instant=false){
 const idx=sceneAt(app.scenes,time);if(!renderer||idx<0)return;
 if(app.cinemaPlan&&!cinemaFailure){
  try{
   const h=Math.round(width*16/9);
   if(!cinemaDraw||cinemaWidth!==width){disposeCinema();canvas.width=width;canvas.height=h;cinemaDraw=createPlayer(canvas,app.cinemaPlan,app.cues,{look:app.look});cinemaWidth=width;}
   cinemaDraw(time);const stats=cinemaDraw.stats?.(),mode=stats?.film||'Cinematic';$('rendererBadge').textContent=stats?.hdr?'HDR · Film':app.look==='classic'?'SDR · Classic':app.look==='balanced'?'SDR · Balanced':'SDR · Film fallback';$('rendererBadge').title=mode;return;
  }catch(e){disposeCinema();cinemaFailure=true;if(window.TEST)throw e;if(app.exporting)throw Error('Cinematic rendering unavailable: '+e.message);if(app.directorMode==='json'){canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);promptError('Cinematic geometry needs WebGL. Try a GPU-capable browser.');pause();updateButtons();return;}$('rendererBadge').textContent='Classic fallback';$('rendererBadge').title='Cinematic rendering unavailable; using existing local renderer';promptError('Cinematic WebGL failed. Preview is legacy only. Choose Classic explicitly to export, or select Film/Balanced to retry.');updateButtons();}
 }
 if(app.directorMode==='json'){if(cinemaFailure){$('rendererBadge').textContent='WebGL required';$('rendererBadge').title='JSON geometry needs WebGL';return;}}

 const scene=app.scenes[idx],prior=app.scenes[idx-1]||null,location=locationFor(scene,app.style,prior);
 // Keep a physical action moving across consecutive matching cues, not restarting at every line.
 let first=idx,last=idx;
 const same=(candidate,previous)=>candidate.key===scene.key&&candidate.promptBlock===scene.promptBlock&&locationFor(candidate,app.style,previous)===location;
 while(first>0&&same(app.scenes[first-1],app.scenes[first-2]))first--;
 while(last+1<app.scenes.length&&same(app.scenes[last+1],app.scenes[last]))last++;
 renderer.draw(time,{...scene,blockStart:app.scenes[first].start,blockEnd:app.scenes[last].end},app.style,app.analysis,width,instant,prior,transitionAt(app.scenes,idx,time,app.style,app.edits));
}
// Adaptive preview resolution only. Export keeps the fixed 720p/1080p width.
const PREVIEW_WIDTHS=[450,360,300,240];let previewIndex=matchMedia('(max-width: 740px)').matches?1:0,frameAvg=16.7,lastAdapt=0;
function previewWidth(){return PREVIEW_WIDTHS[Math.max(previewIndex,app.look==='classic'?2:app.look==='balanced'&&matchMedia('(max-width: 740px)').matches?1:0)]}
function previewBadge(){const badge=$('rendererBadge');if(!badge)return;if(!badge.dataset.base)badge.dataset.base=badge.title||badge.textContent;badge.title=badge.dataset.base+' · preview '+previewWidth()+'p';}
function adaptPreview(dt,now){if(!app.playing||app.exporting)return;dt=Math.min(dt,500);frameAvg=frameAvg*.88+dt*.12;if(now-lastAdapt<1200)return;if(frameAvg>24&&previewIndex<PREVIEW_WIDTHS.length-1){previewIndex++;lastAdapt=now;frameAvg=18;previewBadge();}else if(!cinemaDraw&&frameAvg<12&&previewIndex>0){previewIndex--;lastAdapt=now;frameAvg=15;previewBadge();}}
function draw(force=false,width=null){if(!renderer||app.exporting&&!force)return;const now=performance.now();if(!force&&now-app.lastFrame<1000/30)return;app.lastFrame=now;const auto=!force&&width===null,start=performance.now();drawFrame(app.time,width??previewWidth(),force);if(auto)adaptPreview(performance.now()-start,performance.now());syncUI();}
function seek(time){if(app.exporting||app.dirty||app.loading)return;app.time=clamp(Number(time)||0,0,app.duration);if(app.audioFile&&Number.isFinite(audio.duration))audio.currentTime=Math.min(app.time,audio.duration);else if(app.playing)app.clock=performance.now()-app.time*1000;draw(true);}
function pause(){if(!app.playing)return;app.playing=false;cancelAnimationFrame(app.raf);audio.pause();if(app.audioFile&&Number.isFinite(audio.currentTime))app.time=clamp(audio.currentTime,0,app.duration);$('stage').classList.remove('playing');$('playBtn').textContent='▶';$('canvasPlay').textContent='▶';$('playBtn').setAttribute('aria-label','Play');$('canvasPlay').setAttribute('aria-label','Play preview');}
function tick(){if(!app.playing)return;app.time=app.audioFile?audio.currentTime:(performance.now()-app.clock)/1000;if(app.time>=app.duration||app.audioFile&&audio.ended){app.time=app.duration;pause();draw(true);return;}draw();app.raf=requestAnimationFrame(tick);}
async function play(){
 if(app.exporting||app.loading||app.dirty||!app.scenes.length)return;
 if(app.playing){pause();draw(true);return}
 if(app.time>=app.duration-.04)seek(0);
 try{if(app.audioFile){audio.muted=app.muted;await audio.play()}else app.clock=performance.now()-app.time*1000;
 app.playing=true;$('stage').classList.add('playing');$('playBtn').textContent='Ⅱ';$('canvasPlay').textContent='Ⅱ';$('playBtn').setAttribute('aria-label','Pause');$('canvasPlay').setAttribute('aria-label','Pause preview');tick();
 }catch{toast('Audio could not play. Try another audio file.')}
}
audio.onended=()=>{app.time=app.duration;pause();draw(true)};
function cueStep(dir){if(!app.scenes.length)return;let i=sceneAt(app.scenes,app.time);let next=clamp(i+dir,0,app.scenes.length-1);seek(app.scenes[next].start+.00001)}
function clearAudio(){++loadToken;app.loading=false;pause();audio.removeAttribute('src');audio.load();if(app.url)URL.revokeObjectURL(app.url);app.url=null;app.audioFile=null;app.pcm=null;app.analysis=null;app.artSeed=0;app.take=0;$('trackName').textContent='Choose audio';$('trackMeta').textContent='MP3, WAV, M4A or OGG';$('audioStatus').textContent='No audio';$('audioDetails').hidden=true;generate({notify:false});updateButtons();}
async function loadAudio(file){
 if(!file)return;if(file.size>150*1024*1024){toast('Choose an audio file under 150 MB.');return}
 pause();let token=++loadToken;app.loading=true;error();$('trackName').textContent=file.name;$('trackMeta').textContent='Analyzing audio…';$('audioStatus').textContent='Loading';updateButtons();let context;
 try{
  const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)throw Error('Audio decoding is unavailable in this browser.');
  context=new AudioCtx();const pcm=await context.decodeAudioData(await file.arrayBuffer());if(pcm.duration>900)throw Error('Use audio under 15 minutes.');if(token!==loadToken)return;
  if(app.url)URL.revokeObjectURL(app.url);app.url=URL.createObjectURL(file);app.audioFile=file;app.pcm=pcm;app.analysis=analyseAudio(pcm);const nextSeed=audioArtSeed(pcm);if(nextSeed!==app.artSeed)app.take=0;app.artSeed=nextSeed;audio.src=app.url;audio.load();audio.muted=app.muted;$('trackMeta').textContent=(file.size/1048576).toFixed(1)+' MB · '+(file.type.split('/').at(-1)||'Audio').toUpperCase();$('audioStatus').textContent='Ready';$('trackDuration').textContent=timeLabel(pcm.duration);$('bpmLabel').textContent='~'+app.analysis.bpm+' BPM';$('audioDetails').hidden=false;
  generate({notify:false});toast('Audio loaded · '+timeLabel(pcm.duration)+' · ~'+app.analysis.bpm+' BPM');
 }catch(e){if(token===loadToken){$('trackName').textContent=app.audioFile?.name||'Choose audio';$('trackMeta').textContent=app.audioFile?'Previously loaded audio':'MP3, WAV, M4A or OGG';$('audioStatus').textContent=app.audioFile?'Ready':'No audio';error('Could not load audio: '+e.message);}}
 finally{if(context)await context.close().catch(()=>{});if(token===loadToken){app.loading=false;updateButtons();paintWave();}}
}
function markDirty(){pause();app.dirty=true;promptError();if(app.directorMode==='prompt')$('promptStatus').textContent='Generate storyboard to apply your prompt.';else if(app.directorMode==='auto')$('promptStatus').textContent='Analyzing updated timed lyrics…';const count=$('lyricInput').value.split(/\r?\n/).filter(s=>s.trim()).length;$('cueStat').textContent=count+' lines · not generated';error();$('saveState').textContent='Unsaved changes';updateButtons();}
function downloadJson(){
 const plan=createProject({directorMode:app.directorMode,scenePlan:app.directorMode==='json'?app.cinemaRaw:null,artSeed:app.artSeed,take:app.take,look:app.look,directorPrompt:app.directorMode==='json'?$('aiDirection').value:$('directorPrompt').value,name:$('projectName').value,text:$('lyricInput').value,style:app.style,duration:app.duration,audio:app.audioFile?.name??null,bpm:app.analysis?.bpm??null,cues:app.cues,scenes:app.scenes});
 const url=URL.createObjectURL(new Blob([JSON.stringify(plan,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=(safeName()||'lyricframe')+'-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function safeName(){return $('projectName').value.trim().replace(/[^\p{L}\p{N} _-]+/gu,'').slice(0,62)||'LyricFrame'}
async function importProject(file){
 if(!file)return;
 pause();error();
 try{
  const content=await file.text();const raw=JSON.parse(content);
  if([1,2].includes(raw.version)&&Array.isArray(raw.shots)&&raw.format!=='lyricframe-project'){
   $('scenePlanInput').value=content;if(typeof raw.lyrics==='string')$('lyricInput').value=raw.lyrics;promptMode('json',{dirty:false});generate({notify:false});return;
  }
  const project=parseProject(raw);
  if(app.pcm&&project.duration&&Math.abs(project.duration-app.pcm.duration)>.75)throw Error('Project length '+timeLabel(project.duration)+' does not match the loaded audio '+timeLabel(app.pcm.duration)+'. Remove audio or upload the matching track first.');
  $('projectName').value=project.name;$('lyricInput').value=project.text;$('directorPrompt').value=project.directorPrompt;if(project.directorMode==='json')$('aiDirection').value=project.directorPrompt;if(project.scenePlan)$('scenePlanInput').value=JSON.stringify(project.scenePlan,null,2);if(!app.pcm&&Number.isInteger(project.artSeed))app.artSeed=project.artSeed;if(Number.isInteger(project.take))app.take=project.take;if(project.look){app.look=project.look;$('renderLook').value=app.look;}promptMode(project.directorMode,{dirty:false});
  if(project.style!==app.style){app.style=project.style;for(const b of document.querySelectorAll('.style-card')){b.classList.toggle('selected',b.dataset.style===app.style);b.setAttribute('aria-pressed',String(b.dataset.style===app.style))}}
  if(!generate({notify:false,restoredOverrides:project.overrides,duration:app.pcm?.duration||project.duration||0}))return;
  const needsAudio=project.audio&&(!app.audioFile||app.audioFile.name!==project.audio);
  toast('Project imported'+(needsAudio?' · upload "'+project.audio+'" for audio':''));
 }catch(e){error(e.message);toast('Could not import: '+e.message);}
}
function supportedFormat(){
 if(!window.MediaRecorder||!canvas.captureStream||!window.AudioContext&&!window.webkitAudioContext)return '';
 return ['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(type=>MediaRecorder.isTypeSupported(type))||'';
}
let modeProbe=0;
const realtimeLabel=mime=>(mime.includes('mp4')?'MP4':'WebM')+' · real-time render (not guaranteed 30 FPS). Keep this tab open.';
async function describeExport(){
 const token=++modeProbe,quality=+$('quality').value;
 $('startExport').disabled=true;$('formatInfo').textContent='Checking browser codecs…';
 const mode=await detectOfflineMode(quality,app.pcm);
 if(token!==modeProbe||app.exporting||!$('exportDialog').open)return;
 const mime=supportedFormat();
 $('formatInfo').textContent=mode?mode.label+' · 30 FPS offline · '+(app.look==='film'?'Film lighting':'SDR '+app.look)+' · Keep this tab open.':mime?realtimeLabel(mime):'No compatible video and audio encoders. Try a modern browser.';
 $('startExport').disabled=!mode&&!mime;
}
function showExport(){
 if(app.dirty||!app.pcm||app.exporting||(cinemaFailure&&app.look!=='classic'))return;
 pause();$('exportProgress').hidden=true;$('startExport').hidden=false;$('downloadVideo').hidden=true;$('cancelRender').hidden=true;$('closeExport').disabled=false;$('quality').disabled=false;$('exportDialog').showModal();void describeExport();
}
$('quality').onchange=()=>{if(!app.exporting){$('downloadVideo').hidden=true;$('startExport').hidden=false;$('exportProgress').hidden=true;void describeExport()}};
async function recordRealtime(quality,mime){
 let context,source,stream,recorder,raf;let settled;
 try{
  const AudioCtx=window.AudioContext||window.webkitAudioContext;context=new AudioCtx();await context.resume();
  if(app.abort)throw new DOMException('Export cancelled.','AbortError');
  const dest=context.createMediaStreamDestination();source=context.createBufferSource();source.buffer=app.pcm;source.connect(dest);
  drawFrame(0,quality,true);
  stream=canvas.captureStream(30);stream.addTrack(dest.stream.getAudioTracks()[0]);
  recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:quality===1080?12000000:6000000,audioBitsPerSecond:192000});let chunks=[],recorderError=null;
  settled=new Promise(resolve=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onerror=e=>{recorderError=e.error||Error('Encoder error');resolve(null)};recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType||mime}));});
  recorder.start(500);const start=context.currentTime;source.start(start);
  await new Promise((resolve,reject)=>{let last=-1;const frame=()=>{try{const t=context.currentTime-start;if(app.abort||t>=app.duration||recorder.state==='inactive'||recorderError){resolve();return;}if(t-last>=1/30){drawFrame(t,quality);last=t;$('progressBar').value=clamp(t/app.duration);$('exportStatus').textContent=Math.round(t/app.duration*100)+'% · '+timeLabel(t)+' / '+timeLabel(app.duration);}raf=requestAnimationFrame(frame);}catch(e){reject(e)}};raf=requestAnimationFrame(frame)});
  source.stop();if(recorder.state!=='inactive')recorder.stop();const blob=await settled;
  if(app.abort)throw new DOMException('Export cancelled.','AbortError');
  if(recorderError)throw recorderError;
  return blob;
 }finally{cancelAnimationFrame(raf);try{source?.stop()}catch{}if(recorder&&recorder.state!=='inactive')try{recorder.stop()}catch{}stream?.getTracks().forEach(t=>t.stop());if(context)await context.close().catch(()=>{});}
}
async function renderExport(){
 if(app.exporting||!app.pcm||app.dirty||(cinemaFailure&&app.look!=='classic'))return;
 const quality=+$('quality').value;pause();++modeProbe;app.exporting=true;app.abort=false;updateButtons();$('exportProgress').hidden=false;$('progressBar').value=0;$('exportStatus').textContent='Preparing rendering…';$('startExport').hidden=true;$('downloadVideo').hidden=true;$('cancelRender').hidden=false;$('closeExport').disabled=true;$('quality').disabled=true;
 if(app.downloadUrl){URL.revokeObjectURL(app.downloadUrl);app.downloadUrl=null}
 $('downloadVideo').removeAttribute('href');
 const restoreTime=app.time;
 try{
  const mode=await detectOfflineMode(quality,app.pcm);
  if(app.abort)throw new DOMException('Export cancelled.','AbortError');
  let blob;
  if(mode){
   $('formatInfo').textContent=mode.label+' · 30 FPS offline · '+(app.look==='film'?'Film lighting':'SDR '+app.look)+' · Keep this tab open.';
   blob=await exportOffline({mode,pcm:app.pcm,duration:app.duration,canvas,renderFrame:drawFrame,isCancelled:()=>app.abort,onProgress:({completed,total,time,eta,finalizing})=>{
    $('progressBar').value=completed/total;
    $('exportStatus').textContent=finalizing?'Finalizing video…':Math.round(completed/total*100)+'% · '+completed+' / '+total+' frames · '+timeLabel(time)+' / '+timeLabel(app.duration)+' · ETA '+Math.ceil(eta)+'s';
   }});
  }else{
   const mime=supportedFormat();
   if(!mime)throw Error('No compatible video and audio encoders.');
   $('formatInfo').textContent=realtimeLabel(mime);
   blob=await recordRealtime(quality,mime);
  }
  if(app.abort)throw new DOMException('Export cancelled.','AbortError');
  if(!blob?.size)throw Error('No video was recorded.');
  app.downloadUrl=URL.createObjectURL(blob);const ext=blob.type.includes('mp4')?'mp4':'webm';
  $('downloadVideo').href=app.downloadUrl;$('downloadVideo').download=safeName()+'.'+ext;$('downloadVideo').textContent='Download '+ext.toUpperCase();$('downloadVideo').hidden=false;$('progressBar').value=1;$('exportStatus').textContent='Ready · '+quality+' × '+Math.round(quality*16/9)+' · '+(blob.size/1048576).toFixed(1)+' MB';toast('Video is ready to download.');
 }catch(e){$('exportStatus').textContent=e.name==='AbortError'?'Export cancelled.':'Export failed: '+e.message;$('startExport').hidden=false;}
 finally{app.exporting=false;$('cancelRender').hidden=true;$('quality').disabled=false;$('closeExport').disabled=false;$('startExport').disabled=false;app.time=restoreTime;draw(true);updateButtons();}
}
$('dropzone').onclick=()=>$('audioFile').click();$('audioFile').onchange=e=>{const f=e.target.files[0];e.target.value='';loadAudio(f)};$('dropzone').ondragover=e=>{e.preventDefault();$('dropzone').classList.add('dragover')};$('dropzone').ondragleave=()=>$('dropzone').classList.remove('dragover');$('dropzone').ondrop=e=>{e.preventDefault();$('dropzone').classList.remove('dragover');loadAudio(e.dataTransfer.files[0])};
$('removeAudio').onclick=clearAudio;$('formatHelp').onclick=()=>{$('formatDetails').hidden=!$('formatDetails').hidden;$('formatHelp').textContent=$('formatDetails').hidden?'Format help':'Hide help';};$('lyricInput').oninput=()=>{markDirty();scheduleAuto();};$('clearLyrics').onclick=()=>{$('lyricInput').value='';markDirty();if(app.directorMode==='auto')$('directorPrompt').value='';$('lyricInput').focus();};$('generateBtn').onclick=()=>generate({keepOverrides:true});
$('autoDirector').onclick=()=>{if(app.directorMode!=='auto')promptMode('auto');};
$('customDirector').onclick=()=>{if(app.directorMode!=='prompt')promptMode('prompt');};
$('jsonDirector').onclick=()=>{if(app.directorMode!=='json'){if(!$('aiDirection').value)$('aiDirection').value=$('directorPrompt').value;promptMode('json');}};$('scenePlanInput').oninput=markDirty;
$('renderLook').onchange=()=>{app.look=$('renderLook').value;previewIndex=matchMedia('(max-width: 740px)').matches?1:0;frameAvg=16.7;disposeCinema();cinemaFailure=false;promptError();draw(true);updateButtons();save();};
$('directorPrompt').oninput=markDirty;$('directorPrompt').addEventListener('paste',event=>{
 const value=event.clipboardData?.getData('text/plain');if(!value)return;
 const parsed=readPromptJSON(value);
 if(parsed&&Array.isArray(parsed.shots)&&(parsed.version!==undefined||parsed.objects||parsed.shots[0]?.object)){
  event.preventDefault();$('scenePlanInput').value=value;promptMode('json');
  $('directorNotice').replaceChildren(document.createTextNode('Detected scene-plan JSON. Generate to validate and render it.'),node('small','','Local processing · no paid API required'));
 }
});$('clearPrompt').onclick=()=>{$('directorPrompt').value='';markDirty();$('directorPrompt').focus();};
$('promptHelp').onclick=()=>{const hidden=$('promptDetails').hidden;$('promptDetails').hidden=!hidden;$('promptHelp').setAttribute('aria-expanded',String(hidden));};
$('promptExample').onclick=()=>{
 let d=app.duration;try{d=parseLyrics($('lyricInput').value,app.pcm?.duration||0).duration}catch{}
 const t=n=>Number((d*n).toFixed(3)),a=t(1/3),b=t(2/3),end=t(1);
 $('directorPrompt').value=d>=.3?'0-'+a+' action: waiting; location: station; lighting: sunset; cast: girl; shot: close-up; camera: push-in; mood: sorrow\n'+a+'-'+b+' action: journey; location: street; lighting: rain; cast: boy; shot: tracking; transition: whip\n'+b+'-'+end+' action: love; location: garden; lighting: gold; cast: couple; camera: orbit; mood: hope; transition: light':'A couple waits at the station at sunset; shot: close-up; camera: push-in';
 markDirty();$('directorPrompt').focus();
};
$('copyBrief').onclick=async()=>{
 let duration=app.duration;try{duration=parseLyrics($('lyricInput').value,app.pcm?.duration||0).duration}catch{}
 const brief=promptBrief($('lyricInput').value,duration);
 try{await navigator.clipboard.writeText(brief);toast('Director brief copied. Paste it into your AI chat.');}
 catch{const ta=node('textarea');ta.value=brief;ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch{}ta.remove();if(ok)toast('Director brief copied.');else{const url=URL.createObjectURL(new Blob([brief],{type:'text/plain'})),a=node('a');a.href=url;a.download='lyricframe-director-brief.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);toast('Director brief downloaded.');}}
};
async function copyLocal(value,label){if(!value.trim()){toast('Nothing to copy yet.');return}try{await navigator.clipboard.writeText(value);toast(label+' copied.')}catch{const ta=node('textarea');ta.value=value;document.body.append(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch{}ta.remove();if(ok)toast(label+' copied.');else{const dialog=node('dialog','modal'),head=node('h2','',label),input=node('textarea');input.value=value;input.readOnly=true;input.rows=9;input.style.width='100%';const close=node('button','button ghost','Close');close.onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.append(head,input,close);document.body.append(dialog);dialog.showModal();input.select();toast('Select and copy the brief.');}}}
$('newTake').onclick=()=>{if(app.directorMode==='auto'&&!app.exporting){app.take=(app.take+1)>>>0;generate({keepOverrides:false});}};
$('copyGenerated').onclick=()=>copyLocal($('directorPrompt').value,'Shot plan');
$('copyScenePlan').onclick=()=>copyLocal($('scenePlanInput').value,'JSON plan');
async function copyAiBrief(){
 try{const brief=integratedBrief($('lyricInput').value,$('aiDirection').value,app.pcm?.duration||0);await copyLocal(brief,'AI JSON brief');}
 catch(e){promptError(e.message)}
}
$('copyJsonBrief').onclick=copyAiBrief;
$('advancedBrief').onclick=async()=>{
 $('aiDirection').value=$('directorPrompt').value;
 promptMode('json');await copyAiBrief();
};
$('aiDirection').onchange=save;
$('projectName').onchange=save;for(const b of document.querySelectorAll('.style-card'))b.onclick=()=>setStyle(b.dataset.style);
$('playBtn').onclick=$('canvasPlay').onclick=canvas.onclick=play;$('prevBtn').onclick=()=>cueStep(-1);$('nextBtn').onclick=()=>cueStep(1);$('seek').oninput=e=>seek(e.target.value);
$('muteBtn').onclick=()=>{app.muted=!app.muted;audio.muted=app.muted;$('muteBtn').textContent=app.muted?'🔇':'♫';$('muteBtn').setAttribute('aria-label',app.muted?'Unmute audio':'Mute audio')};
$('fullscreenBtn').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($('stage').requestFullscreen)await $('stage').requestFullscreen();else throw Error('Unavailable')}catch{toast('Full screen is not available in this browser.')}};
$('demoBtn').onclick=()=>{pause();promptMode('auto',{dirty:false});if(app.audioFile)clearAudio();$('projectName').value='A little light';$('lyricInput').value=DEMO_TEXT;app.style='valley';generate({keepOverrides:false});};
$('importPlanBtn').onclick=()=>$('importPlanFile').click();$('importPlanFile').onchange=e=>{const f=e.target.files[0];e.target.value='';importProject(f)};$('savePlanBtn').onclick=downloadJson;$('exportBtn').onclick=showExport;$('startExport').onclick=renderExport;$('cancelRender').onclick=()=>{app.abort=true;$('exportStatus').textContent='Cancelling…';};$('closeExport').onclick=()=>{if(!app.exporting)$('exportDialog').close()};$('exportDialog').oncancel=e=>{if(app.exporting){e.preventDefault();app.abort=true}};
window.addEventListener('resize',()=>{paintWave();if(!app.playing&&!app.exporting)draw(true)});
document.addEventListener('keydown',e=>{if(e.key===' '&&!['TEXTAREA','INPUT','SELECT','BUTTON'].includes(e.target.tagName)&&!$('exportDialog').open){e.preventDefault();play()}});
const saved=restore();$('aiDirection').value=typeof saved?.aiDirection==='string'?saved.aiDirection:'';if(Number.isInteger(saved?.artSeed))app.artSeed=saved.artSeed;if(Number.isInteger(saved?.take))app.take=saved.take;if(saved?.scenePlan)$('scenePlanInput').value=JSON.stringify(saved.scenePlan,null,2);if(['balanced','film','classic'].includes(saved?.look))app.look=saved.look;$('renderLook').value=app.look;$('directorPrompt').value=typeof saved?.directorPrompt==='string'?saved.directorPrompt.slice(0,16000):'';promptMode(saved?.directorMode,{dirty:false});$('lyricInput').value=saved?.text||DEMO_TEXT;$('projectName').value=saved?.name||'A little light';if(saved?.style&&['railway','city','valley'].includes(saved.style))app.style=saved.style;
renderer=createRenderer(canvas,mode=>{$('rendererBadge').textContent=mode==='3D voxel'?'3D':mode==='CPU 3D'?'3D · CPU':'2.5D';$('rendererBadge').title=mode;});
for(const b of document.querySelectorAll('.style-card')){b.classList.toggle('selected',b.dataset.style===app.style);b.setAttribute('aria-pressed',String(b.dataset.style===app.style));}
if(!generate({notify:false,restoredOverrides:saved?.overrides})){
 const invalid=$('lyricInput').value,mode=app.directorMode;
 if(mode==='prompt'||mode==='json'){promptMode('auto',{dirty:false});generate({notify:false,keepOverrides:false});promptMode(mode,{dirty:false});markDirty();}
 else{$('lyricInput').value=DEMO_TEXT;generate({notify:false});$('lyricInput').value=invalid;markDirty();}
}
if(new URLSearchParams(location.search).get('director')==='json'&&app.directorMode!=='json')promptMode('json');
window.lyricFrame={app,generate,seek,renderer,cinema:()=>cinemaDraw?.stats?.(),...(window.TEST?{renderFrame:drawFrame}: {})};window.addEventListener('pagehide',()=>{disposeCinema()});updateButtons();
