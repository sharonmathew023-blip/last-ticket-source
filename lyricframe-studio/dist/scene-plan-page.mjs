import {preparePixelFonts} from './pixel-font.mjs';
import {parsePlan,parseLyrics,buildPrompt,createPlayer,duration,frameState} from './scene-plan.mjs?v=unified4';
import {detectOfflineMode,exportOffline} from './offline-export.mjs';
await preparePixelFonts();
const $=s=>document.querySelector(s);
const say=(m,error=false)=>{$('#msg').textContent=m;$('#msg').dataset.error=String(error)};
let draw,plan,cues=[],rawPlan,playing=false,time=0,origin=0,lastDraw=0,selected=0,pcm=null,audioUrl='',downloadUrl='',exporting=false,cancelled=false,audioLoad=0,dirty=false;
const audio=new Audio();audio.preload='auto';
// Mobile starts with a smaller preview canvas; the selected export resolution is independent.
if(matchMedia('(max-width: 740px)').matches){$('#previewQuality').value='360';$('#renderLook').value='balanced';}
const stamp=t=>Math.floor(t/60).toString().padStart(2,'0')+':'+Math.floor(t%60).toString().padStart(2,'0');
const dimensions=(quality,ratio)=>{
 const [a,b]=ratio.split(':').map(Number);return a>b?[Math.round(quality*a/b/2)*2,quality]:[quality,Math.round(quality*b/a/2)*2];
};
const length=()=>plan?duration(plan):0;
function update(){
 $('#seek').disabled=!plan||exporting;$('#toggle').disabled=!plan||exporting;$('#toggle').textContent=playing?'Pause':'Play';
 $('#savePlan').disabled=!plan||exporting||dirty;$('#export').disabled=!plan||!pcm||exporting||dirty;
 $('#ratio').disabled=exporting;$('#previewQuality').disabled=exporting;$('#renderLook').disabled=exporting;$('#removeAudio').disabled=exporting||!pcm;$('#clock').textContent=stamp(time)+'.'+Math.floor(time%1*10)+' / '+stamp(length());$('#seek').value=time;
 for(const selector of ['#audio','#lyrics','#json','#creative','#play','#loadPlan','#quality','#cinemaDemo','#sample','#proceduralSample','#portalSample','#shotEdit','#applyShot'])$(selector).disabled=exporting||((selector==='#shotEdit'||selector==='#applyShot')&&!plan);
}
function pause(){if(playing&&pcm)time=Math.min(length(),audio.currentTime);playing=false;audio.pause();update();}
async function resume(){
 if(!plan||exporting)return;if(time>=length()-.001)seek(0);
 try{if(pcm){audio.currentTime=time;await audio.play()}origin=performance.now()-time*1000;playing=true;update()}catch(e){say('Playback could not start: '+e.message,true)}
}
function seek(t){if(!plan)return;time=Math.max(0,Math.min(length(),Number(t)));if(pcm)audio.currentTime=time;origin=performance.now()-time*1000;draw(time);update();highlight();}
function highlight(){if(!plan)return;const active=frameState(plan,time).i;$('#timeline').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',active===i));}
function chooseShot(i){selected=i;const shot=rawPlan.shots[i];$('#shotInfo').textContent='Shot '+(i+1)+' · '+shot.time+'–'+(shot.end??plan.shots[i].end)+'s';$('#shotEdit').value=JSON.stringify(shot,null,2);$('#shotEdit').disabled=false;$('#applyShot').disabled=false;}
function timeline(){
 const container=$('#timeline');container.replaceChildren();
 plan.shots.forEach((s,i)=>{const b=document.createElement('button');b.textContent=stamp(s.time)+' · '+(s.transition.move??'scene').replaceAll('_',' ');b.title=b.textContent;b.onclick=()=>{pause();seek(s.time);chooseShot(i)};container.append(b)});
 chooseShot(Math.min(selected,plan.shots.length-1));highlight();
}
function validateDuration(p){if(pcm&&Math.abs(duration(p)-pcm.duration)>.075)throw Error('Scene plan must end at '+pcm.duration.toFixed(3)+'s (uploaded audio duration). Edit the last shot end or regenerate the AI prompt.')}
function importPlan({autoplay=true,keepTime=false}={}){
 let candidate;
 try{
  const nextCues=parseLyrics($('#lyrics').value,pcm?.duration??0),clean=$('#json').value.trim().replace(/^```(?:json)?[ \t]*\r?\n/i,'').replace(/\r?\n[ \t]*```$/,''),
   nextRaw=JSON.parse(clean),next=parsePlan($('#json').value,{cues:nextCues});
  validateDuration(next);
  const old=$('canvas'),c=old.cloneNode();[c.width,c.height]=dimensions(+$('select#previewQuality').value,$('#ratio').value);
  candidate=createPlayer(c,next,nextCues,{look:$('#renderLook').value});const at=keepTime?Math.min(time,duration(next)):0;candidate(at);
  pause();old.replaceWith(c);draw?.dispose();draw=candidate;plan=next;cues=nextCues;rawPlan=nextRaw;dirty=false;time=at;window.draw=draw;$('#seek').max=duration(plan);timeline();update();
  $('#renderMode').textContent=draw.stats?.().film??'Legacy renderer';say('Playing '+plan.shots.length+' shots. '+plan.warnings.join('. '));if(autoplay)resume();return true;
 }catch(e){candidate?.dispose();pause();say((/WebGL context/i.test(e.message)?'WebGL could not start. Try a GPU-capable browser or use Classic studio.':e.message)+(draw?' · Previous preview paused.':''),true);return false}
}
async function loadSample(path){
 try{if(pcm){say('Remove your audio before loading a silent demo.',true);return}
  const response=await fetch(path);if(!response.ok)throw Error('Unable to load sample');
  const d=await response.json();$('#lyrics').value=d.lyrics;$('#json').value=JSON.stringify(d.version===2?d:{version:d.version??1,shots:d.shots});importPlan();
 }catch(e){say(e.message,true)}
}
$('#sample').onclick=()=>loadSample('./scene-plan.sample.json');
$('#proceduralSample').onclick=()=>loadSample('./scene-plan.procedural.json');
$('#portalSample').onclick=()=>loadSample('./scene-plan.portal.json');
$('#cinemaDemo').onclick=()=>loadSample('./scene-plan.film.json');
$('#audio').onchange=async()=>{
 const file=$('#audio').files?.[0],ticket=++audioLoad;if(!file)return;pause();
 let ctx;
 try{
  if(file.size>150*1024*1024)throw Error('Audio exceeds 150 MB.');
  const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)throw Error('Audio decoding is not available.');
  ctx=new AudioContext();const decoded=await ctx.decodeAudioData(await file.arrayBuffer());if(ticket!==audioLoad)return;
  if(!decoded.duration||decoded.duration>900)throw Error('Audio must be 0–900 seconds.');
  if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl=URL.createObjectURL(file);audio.src=audioUrl;pcm=decoded;time=0;
  $('#audioInfo').textContent=file.name+' · '+decoded.duration.toFixed(3)+'s · decoded locally';
  if(plan){try{validateDuration(plan);seek(0)}catch(e){draw?.dispose();draw=null;plan=null;rawPlan=null;cues=[];$('#timeline').replaceChildren();$('#shotEdit').value='';$('#shotInfo').textContent='Import a matching plan.';window.draw=null;say(e.message,true)}}
  update();
 }catch(e){say('Audio could not load: '+e.message,true)}finally{try{await ctx?.close()}catch{}}
};
$('#removeAudio').onclick=()=>{++audioLoad;pause();audio.removeAttribute('src');audio.load();if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl='';pcm=null;$('#audio').value='';$('#audioInfo').textContent='Silent preview until you upload audio.';time=0;if(plan)seek(0);update()};
for(const id of ['#lyrics','#json'])$(id).addEventListener('input',()=>{if(plan){dirty=true;pause();say('Unapplied edits. Import the updated plan to preview or export.');update()}});
$('#copy').onclick=async()=>{
 try{
  parseLyrics($('#lyrics').value,pcm?.duration??0);const p=buildPrompt($('#lyrics').value)+'\n\nAspect ratio: '+$('#ratio').value+'\n'+(pcm?'Exact audio duration: '+pcm.duration.toFixed(6)+' seconds. Last shot end must match this duration, including instrumental tail.\n':'')+'User creative direction:\n'+$('#creative').value;
  $('#promptOutput').value=p;$('#promptPanel').hidden=false;
  try{await navigator.clipboard.writeText(p);say('Prompt copied. Paste it into your AI chat.')}catch{$('#promptOutput').select();say('Clipboard blocked. Copy the text in the prompt box.')}
 }catch(e){say(e.message,true)}
};
$('#play').onclick=()=>importPlan();
$('#toggle').onclick=()=>playing?pause():resume();
$('#seek').oninput=()=>{const destination=+$('input#seek').value;pause();seek(destination)};
for(const id of ['#ratio','#previewQuality','#renderLook'])$(id).onchange=()=>{if(plan&&!dirty)importPlan({autoplay:false,keepTime:true})};
$('#applyShot').onclick=()=>{
 if(dirty){say('Import your other changes before editing a shot.',true);return}
 const old=$('#json').value;
 try{const draft=structuredClone(rawPlan);draft.shots[selected]=JSON.parse($('#shotEdit').value);$('#json').value=JSON.stringify(draft,null,2);if(!importPlan({autoplay:false,keepTime:true}))$('#json').value=old}catch(e){say('Shot edit rejected: '+e.message,true)}
};
$('#savePlan').onclick=()=>{
 const blob=new Blob([JSON.stringify({...rawPlan,lyrics:$('#lyrics').value},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='lyricframe-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
};
$('#loadPlan').onchange=async()=>{try{const f=$('#loadPlan').files?.[0];if(!f)return;if(f.size>3e6)throw Error('Project is too large.');const d=JSON.parse(await f.text());if(typeof d.lyrics!=='string')throw Error('Project is missing timed lyrics.');$('#lyrics').value=d.lyrics;$('#json').value=JSON.stringify(d,null,2);importPlan({autoplay:false})}catch(e){say(e.message,true)}};
$('#cancel').onclick=()=>{cancelled=true;$('#exportStatus').textContent='Cancelling…'};
$('#export').onclick=async()=>{
 if(!plan||!pcm||exporting||dirty)return;pause();exporting=true;cancelled=false;update();
 $('#progress').hidden=false;$('#progress').value=0;$('#cancel').hidden=false;$('#download').hidden=true;
 if(downloadUrl){URL.revokeObjectURL(downloadUrl);downloadUrl=''}
 let renderer;
 try{
  validateDuration(plan);const [w,h]=dimensions(+$('select#quality').value,$('#ratio').value),mode=await detectOfflineMode(w,pcm,h);
  if(!mode)throw Error('No supported offline video/audio codec pair. Try another browser; the classic Studio has a real-time fallback.');
  $('#exportFormat').textContent=mode.label+' · '+w+'×'+h;$('#exportStatus').textContent='Preparing render…';
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;renderer=createPlayer(canvas,plan,cues,{look:$('#renderLook').value});
  const blob=await exportOffline({mode,pcm,duration:Math.min(duration(plan),pcm.duration),canvas,renderFrame:t=>renderer(t),isCancelled:()=>cancelled,onProgress:p=>{$('#progress').value=p.completed/p.total;$('#exportStatus').textContent=p.finalizing?'Finalizing audio and video…':p.completed+'/'+p.total+' frames · '+Math.ceil(p.eta)+'s left'}});
  if(cancelled)throw new DOMException('Export cancelled.','AbortError');
  downloadUrl=URL.createObjectURL(blob);$('#download').href=downloadUrl;$('#download').download='lyricframe-film.'+mode.ext;$('#download').textContent='Download '+mode.ext.toUpperCase();$('#download').hidden=false;$('#exportStatus').textContent='Ready · '+(blob.size/1048576).toFixed(1)+' MB';
 }catch(e){$('#exportStatus').textContent=e.name==='AbortError'?'Export cancelled.':'Export failed: '+e.message}
 finally{renderer?.dispose();exporting=false;$('#cancel').hidden=true;update()}
};
function frame(n){
 if(draw&&playing&&!window.TEST&&n-lastDraw>=1000/30-.5){
  try{const a=performance.now();time=Math.min(length(),pcm?audio.currentTime:(n-origin)/1000);draw(time);lastDraw=n;$('#fps').textContent='Draw '+Math.round(performance.now()-a)+' ms';if(time>=length()-.001||pcm&&audio.ended)pause();update();highlight()}
  catch(e){pause();say('Preview failed: '+e.message,true)}
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.addEventListener('pagehide',e=>{if(!e.persisted){pause();draw?.dispose();draw=null;if(audioUrl)URL.revokeObjectURL(audioUrl);if(downloadUrl)URL.revokeObjectURL(downloadUrl)}});
