import {parsePlan,parseLyrics,buildPrompt,createPlayer,duration} from './scene-plan.mjs';
const $=s=>document.querySelector(s);
const say=(m,error=false)=>{$('#msg').textContent=m;$('#msg').dataset.error=String(error)};
let draw,start=0,plan,count=0,spent=0,playing=false;
async function loadSample(path){
 try{
  const response=await fetch(path);
  if(!response.ok)throw Error('Unable to load the sample');
  const d=await response.json();
  $('#lyrics').value=d.lyrics;$('#json').value=JSON.stringify(d.version===2?d:{version:d.version??1,shots:d.shots});
  $('#play').click();
 }catch(e){say(e.message,true)}
}
$('#sample').onclick=()=>loadSample('./scene-plan.sample.json');
$('#proceduralSample').onclick=()=>loadSample('./scene-plan.procedural.json');
$('#portalSample').onclick=()=>loadSample('./scene-plan.portal.json');
$('#copy').onclick=async()=>{
 try{
  parseLyrics($('#lyrics').value);
  const p=buildPrompt($('#lyrics').value);
  $('#promptOutput').value=p;$('#promptPanel').hidden=false;
  try{await navigator.clipboard.writeText(p);say('Prompt copied. Paste it into your AI chat.')}
  catch{$('#promptOutput').select();say('Clipboard blocked. Copy the text in the prompt box.')}
 }catch(e){say(e.message,true)}
};
$('#play').onclick=()=>{
 let candidate=null;
 try{
  const cues=parseLyrics($('#lyrics').value),next=parsePlan($('#json').value,{cues});
  const old=$('canvas'),c=old.cloneNode();
  candidate=createPlayer(c,next,cues);
  candidate(0); // A bad render must not replace the currently loaded canvas.
  old.replaceWith(c);draw?.dispose();
  draw=candidate;plan=next;window.draw=draw;start=performance.now();count=spent=0;playing=true;
  say('Playing '+plan.shots.length+' shots. '+plan.warnings.join('. '));
 }catch(e){candidate?.dispose();playing=false;say(e.message+(draw?' · Previous preview paused.':''),true)}
};
function frame(n){
 if(draw&&playing&&!window.TEST){
  try{
   const a=performance.now();draw(Math.max(0,n-start)/1000%duration(plan));spent+=performance.now()-a;
   if(++count===30){$('#fps').textContent='Draw time '+(spent/30).toFixed(1)+' ms per frame';count=spent=0}
  }catch(e){playing=false;say('Preview failed: '+e.message,true)}
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.addEventListener('pagehide',e=>{if(!e.persisted){draw?.dispose();draw=null;playing=false}});
