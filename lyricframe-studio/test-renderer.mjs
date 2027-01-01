import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {SCENES,sceneAt,parseLyrics} from './dist/director.mjs';
import {compilePrompt} from './dist/prompt-director.mjs';
import {createRenderer} from './dist/renderer.mjs';
import {transitionAt,buildEditPlan} from './dist/transitions.mjs';
import {fitPixelLyrics,measurePixelText} from './dist/pixel-font.mjs';
// Exercise the real scene geometry and CPU projection math with a canvas
// double. This verifies paths and scene modes, not the visual pixel output.
let fills=0;
const gradient={addColorStop(){}};
function makeCtx(){
 const o={calls:[],
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
  fill:()=>{fills++},fillRect:()=>{fills++},drawImage:(...args)=>{o.calls.push(args)},
  measureText:s=>({width:[...s].length*16,actualBoundingBoxAscent:24,actualBoundingBoxDescent:8}),
  getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 };
 return new Proxy(o,{get:(o,k)=>k in o?o[k]:(()=>{})});
}
const canvas=()=>{const c={width:450,height:800,style:{}};c.getContext=type=>{if(type!=='2d')return null;if(!c._ctx)c._ctx=makeCtx();return c._ctx};return c};
globalThis.window=globalThis;
globalThis.document={createElement:()=>canvas()};
vm.runInThisContext(fs.readFileSync(new URL('./dist/three.js',import.meta.url),'utf8'));
const c=canvas(),modes=[],r=createRenderer(c,m=>modes.push(m));
assert.equal(r.mode,'CPU 3D','Detailed geometry must initialize without WebGL');
for(const style of ['railway','city','valley'])for(const [key,s] of Object.entries(SCENES)){
 const before=fills;
 r.draw(1,{...s,key,start:0,end:2,text:key==='instrumental'?'':'SAMPLE LYRIC'},style,null,450);
 assert.equal(r.mode,'CPU 3D',style+' '+key+' must not fall back to 2.5D');
 assert.ok(fills>before);
 assert.equal(c.height,800);
}
for(const w of [450,720,1080])for(const t of [0.1,1.9]){
 const f=fitPixelLyrics('This is a longer example of timestamped text',w,{start:0,end:2},t);
 assert.ok(f.rows.length<=2);
 assert.ok(f.rows.every(s=>measurePixelText(s)*f.height/7<=w*.78+.001));
}
r.draw(0.2,{...SCENES.joy,start:0,end:2,text:'SAMPLE LYRIC',transition:'dip'},'railway',null,450);
assert.equal(r.mode,'CPU 3D','Scene transition and facial-expression path must stay on CPU 3D');
const bigDraws=()=>c._ctx.calls.filter(a=>a[0]&&a[0].width===450&&a[0].height===800).length;
// Transition into a silent gap must not blend the previous lyric frame.
c._ctx.calls.length=0;
r.draw(0.2,{...SCENES.joy,start:0,end:2,text:'OLD LYRIC'},'railway',null,450,true);
c._ctx.calls.length=0;
r.draw(2.1,{...SCENES.instrumental,start:2,end:3,text:''},'railway',null,450);
assert.equal(bigDraws(),1,'Gap transition drew a stale frame');
// Direct seek (instant) clears any active transition and stale snapshot.
c._ctx.calls.length=0;
r.draw(0.2,{...SCENES.sorrow,start:0,end:2,text:'NEW'},'railway',null,450,true);
assert.equal(bigDraws(),1,'Instant seek drew a stale frame');
// Sequential playback/export uses clean cuts, never an old fully rendered snapshot.
c._ctx.calls.length=0;
r.draw(2.05,{...SCENES.rain,start:2,end:4,text:'NEW',transition:'dip'},'railway',null,450,false,{...SCENES.sorrow,start:0,end:2});
assert.equal(bigDraws(),1,'Scene boundary composited a stale prior frame');
// DOF must crop the matching source rows; it must not stretch a whole image into each band.
for(const call of c._ctx.calls.filter(a=>a.length===9)){const [src,sx,sy,sw,sh,dx,dy,dw,dh]=call;assert.ok(Math.abs(sy/src.height-dy/c.height)<1e-6);assert.ok(Math.abs(sh/src.height-dh/c.height)<1e-6);}
// Phase 3: cinematic shot types, IK pose paths, continuity blending and atmosphere overlays.
for(const shot of ['wide','close-up','tracking','over-shoulder','medium'])for(const key of ['joy','love','sorrow','waiting','journey','farewell']){
 const before=fills;
 r.draw(0.6,{...SCENES[key],key,shot,prevKey:key==='joy'?null:'joy',start:0,end:2,text:'SHOT TEST'},'city',null,450,true);
 assert.equal(r.mode,'CPU 3D',shot+' '+key+' must stay on CPU 3D');
 assert.ok(fills>before);
}
// Long action blend and sit/stand IK path must run in sequential playback.
for(const t of [0.05,0.3,0.9,1.8]){
 const before=fills;
 r.draw(t,{...SCENES.waiting,shot:'medium',prevKey:'sorrow',start:0,end:2,text:'WAIT'},'valley',null,450);
 assert.equal(r.mode,'CPU 3D');assert.ok(fills>before);
}
// Actual 3D transition geometry, with deterministic seek and sequential paths.
for(const [a,b] of [['light','letter'],['love','journey'],['letter','gift'],['gift','rain'],['waiting','hope'],['memory','joy'],['journey','sorrow'],['joy','rain']]){
 const pair=[{...SCENES[a],start:0,end:2,text:'OUT'},{...SCENES[b],start:2,end:4,text:'IN'}];
 for(const t of [1.72,1.98,2,2.21]){const i=t<2?0:1;c._ctx.calls.length=0;
  r.draw(t,pair[i],'railway',null,450,true,pair[i-1],transitionAt(pair,i,t,'railway'));
  assert.equal(r.mode,'CPU 3D',a+' '+b);assert.equal(bigDraws(),1,'Never composite old frame during match cut');
 }
}
const keys=['dark','light','joy','journey','sorrow','rain','love','letter','memory','hope','gift','family','conflict','farewell','waiting','joy','rain'];
const song=keys.map((key,i)=>({...SCENES[key],start:i*2,end:i*2+2,text:key,energy:i%3===0?.8:.4}));
const edits=buildEditPlan(song,'railway');
for(let i=0;i<edits.length;i++)for(const t of [edits[i].at-.10,edits[i].at,edits[i].at+.10]){
 const k=t<edits[i].at?i:i+1;c._ctx.calls.length=0;
 r.draw(t,song[k],'railway',null,450,true,song[k-1],transitionAt(song,k,t,'railway',edits));
 assert.equal(r.mode,'CPU 3D',edits[i].kind);assert.equal(bigDraws(),1,'Only current 3D frame, never a stale full image');
}
const {cues,duration}=parseLyrics('0-2 Dance together\n2-4 I miss you\n5-6 Farewell');
const promptScenes=compilePrompt('0-3 action: waiting; cast: girl; location: garden; shot: close-up; mood: sorrow\n3-6 action: journey; cast: boy; location: street; lighting: rain; transition: whip; shot: wide',cues,duration).scenes;
const promptEdits=buildEditPlan(promptScenes,'railway');
for(const t of [1.2,2.96,3,3.10,4.4,5.5]){
 const i=sceneAt(promptScenes,t),scene=promptScenes[i];c._ctx.calls.length=0;
 r.draw(t,{...scene,blockStart:scene.promptStart,blockEnd:scene.promptEnd},'railway',null,450,true,promptScenes[i-1],transitionAt(promptScenes,i,t,'railway',promptEdits));
 assert.equal(r.mode,'CPU 3D','Prompt cast and scene must render on CPU');assert.equal(bigDraws(),1);
}
r.dispose();
console.log('PASS: all 57 world/scene combinations use CPU 3D, camera moves, expressions, ghost-free cuts, gap-safe transitions, aligned blur crops and instant seeks run, plus shot types, IK action blends and pixel-font layout at preview, HD, and Full HD sizes.');
