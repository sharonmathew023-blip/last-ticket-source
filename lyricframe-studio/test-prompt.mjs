import assert from 'node:assert/strict';
import {parseLyrics,buildStoryboard,createProject,parseProject,sceneAt} from './dist/director.mjs';
import {compilePrompt,promptBrief,PROMPT_LIMIT} from './dist/prompt-director.mjs';
import {stagingAt,locationFor} from './dist/staging.mjs';
import {buildEditPlan,transitionAt} from './dist/transitions.mjs';
const lyrics='0-2 We dance together\n2-4 I miss you\n5-6 The train leaves';
const {cues,duration}=parseLyrics(lyrics);
const directions='0-3 action: waiting; location: garden; lighting: sunset; shot: close-up; camera: push-in; cast: girl; mood: sorrow\n3-6 action: journey; location: street; lighting: rain; transition: whip; shot: wide; cast: boy';
const plan=compilePrompt(directions,cues,duration,'railway');
assert.equal(plan.blocks.length,2);
assert.deepEqual(plan.scenes.map(s=>[s.start,s.end,s.key,s.text]),[
 [0,2,'waiting','We dance together'],[2,3,'waiting','I miss you'],[3,4,'journey','I miss you'],[4,5,'journey',''],[5,6,'journey','The train leaves']
]);
assert.equal(plan.scenes[2].lyricStart,2);assert.equal(plan.scenes[2].lyricEnd,4);
assert.equal(plan.scenes[2].promptLocation,'street');
assert.equal(locationFor(plan.scenes[4]),'street','Lyrics say train, prompt says street: prompt wins');
assert.equal(plan.scenes[0].camera,'push-in');assert.equal(plan.scenes[0].promptMood,'sorrow');assert.equal(plan.scenes[0].face,'tears');
assert.equal(plan.scenes[2].shot,'wide');
const stage=stagingAt(plan.scenes[0],'railway',.5);
assert.equal(stage.actors[0].visible,false);assert.equal(stage.actors[1].visible,true);assert.equal(stage.actors[1].seat,true);assert.equal(stage.shot,'close-up');
const stage2=stagingAt(plan.scenes[2],'railway',3.5);assert.equal(stage2.shot,'wide');assert.equal(stage2.actors[0].visible,true);assert.equal(stage2.actors[1].visible,false);
const edits=buildEditPlan(plan.scenes,'railway');
assert.equal(edits[0],null,'Lyric-only boundary does not cut a prompt shot');
assert.equal(edits[1].kind,'whip');assert.equal(edits[1].at,3);
assert.equal(edits[2],null);assert.equal(edits[3],null,'Blank lyric gap continues visual direction');
assert.equal(transitionAt(plan.scenes,1,2.99,'railway',edits).side,'out');
assert.equal(transitionAt(plan.scenes,2,3,'railway',edits).side,'in');
assert.equal(sceneAt(plan.scenes,2.99),1);assert.equal(sceneAt(plan.scenes,3),2);
const free=compilePrompt('A girl waits alone at the station at sunset. Close-up, slow push in.',cues,duration);
assert.equal(free.blocks[0].key,'waiting');assert.equal(free.blocks[0].promptLocation,'station');assert.equal(free.blocks[0].camera,'push-in');
assert.equal(free.blocks[0].promptCast,'girl');
const seq=compilePrompt('A boy walks in a rainy street then a couple dances in a garden',cues,duration);
assert.deepEqual(seq.blocks.map(b=>[b.start,b.end,b.key,b.promptLocation,b.setting]),[[0,3,'journey','street','rain'],[3,6,'joy','garden','day']]);
const inherited=compilePrompt('lighting: night; shot: medium\n1-2 action: waiting; location: station\n4-5 action: journey; location: street',cues,duration);
assert.deepEqual(inherited.blocks.map(b=>[b.start,b.end,b.setting]),[[0,1,'night'],[1,4,'night'],[4,6,'night']]);
const same=compilePrompt('0-3 action: love; location: garden; shot: wide\n3-6 action: love; location: garden; shot: close-up; transition: cut',cues,duration);
assert.equal(buildEditPlan(same.scenes,'railway')[1].kind,'cut');
const narrow=parseLyrics('0-2.96 First\n2.96-3.03 Second\n3.03-6 Third');
const narrowPlan=compilePrompt(directions,narrow.cues,narrow.duration),narrowEdits=buildEditPlan(narrowPlan.scenes,'railway');
assert.equal(transitionAt(narrowPlan.scenes,0,2.85,'railway',narrowEdits).kind,'whip','Outgoing envelope spans lyric-only boundaries');
assert.equal(transitionAt(narrowPlan.scenes,3,3.15,'railway',narrowEdits).kind,'whip','Incoming envelope spans lyric-only boundaries');
const conflicting=buildStoryboard(cues,duration);assert.notEqual(conflicting[0].key,plan.scenes[0].key);
assert.throws(()=>compilePrompt('',cues,duration),/Enter a director prompt/);
assert.throws(()=>compilePrompt('0-5 action: joy\n4-6 action: waiting',cues,duration),/cannot overlap/);
assert.throws(()=>compilePrompt('0-9 action: joy',cues,duration),/must fit/);
assert.throws(()=>compilePrompt('0-2',cues,duration),/range and visual direction/);
assert.equal(compilePrompt('location: moon',cues,duration).blocks[0].cinemaLocation,'sky');
assert.ok(compilePrompt('A purple octopus pilots a submarine',cues,duration).notes.length>0);
assert.throws(()=>compilePrompt('x'.repeat(PROMPT_LIMIT+1),cues,duration),/under/);
assert.deepEqual(compilePrompt(directions,cues,duration),compilePrompt(directions,cues,duration),'Pure timestamp deterministic compilation');
const json=createProject({text:lyrics,cues,duration,scenes:plan.scenes,directorMode:'prompt',directorPrompt:directions});
const restored=parseProject(JSON.stringify(json));assert.equal(restored.directorMode,'prompt');assert.equal(restored.directorPrompt,directions);assert.deepEqual(compilePrompt(restored.directorPrompt,cues,duration),plan);
assert.equal(parseProject({text:lyrics}).directorMode,'auto');
assert.ok(promptBrief(lyrics,duration).includes(lyrics));
console.log('PASS: custom visual prompt ignores lyric semantics, plain-language and timed shot lists, independent caption timing/gaps, explicit camera/cast/mood/location/edit, continuous shot blocks, validation, deterministic compile, and project JSON persistence.');

// Regression: the customer's ninth timed direction used camera: tracking.
const nine=Array.from({length:9},(_,i)=>i+'-'+(i+1)+' action: journey; location: street; camera: '+(i===8?'tracking':'static')).join('\n');
const nineCues=[{start:0,end:9,text:'A fictional journey'}];
const ninePlan=compilePrompt(nine,nineCues,9);
assert.equal(ninePlan.blocks[8].camera,'tracking');
const {buildCinemaPlan}=await import('./dist/auto-cinema.mjs');
const cinema=buildCinemaPlan(ninePlan.scenes,9,nineCues).plan;
const follow=cinema.shots.at(-1),actor=follow.objects.find(o=>o.object==='boy');
for(const i of [0,2]){
 const d=actor.motion.at(-1).position[i]-actor.motion[0].position[i];
 assert.ok(Math.abs(follow.camera.at(-1).position[i]-follow.camera[0].position[i]-d)<1e-8,'tracking camera follows the character motion');
 assert.ok(Math.abs(follow.camera.at(-1).target[i]-follow.camera[0].target[i]-d)<1e-8);
}
const cameraTerms={'slow tracking shot':'tracking','slider left':'truck-left','dolly right':'truck-right','jib up':'crane-up','boom down':'crane-down','vertical rise':'pedestal-up','vertical drop':'pedestal-down','vertigo shot':'dolly-zoom','swish pan':'whip-pan','drone shot':'aerial','subtle handheld':'handheld'};
const paths=new Set();
for(const [alias,key] of Object.entries(cameraTerms)){
 const p=compilePrompt('action: journey; location: meadow; camera: '+alias,nineCues,9);
 assert.equal(p.blocks[0].camera,key);
 const camera=buildCinemaPlan(p.scenes,9,nineCues).plan.shots[0].camera;
 paths.add(JSON.stringify(camera));
 assert.ok(camera.length>=2&&camera.every(k=>k.position.every(Number.isFinite)&&k.target.every(Number.isFinite)&&k.fov>=20&&k.fov<=85));
}
assert.equal(paths.size,Object.keys(cameraTerms).length,'new camera moves are actually distinct');
for(const shot of ['low-angle','high-angle','overhead','full-shot','extreme-wide']){
 const p=compilePrompt('action: reflect; shot: '+shot,nineCues,9);
 assert.equal(p.blocks[0].shot,shot);assert.ok(buildCinemaPlan(p.scenes,9,nineCues).plan.shots[0].camera.length);
}
const aliasPlan=compilePrompt('action: smile; location: ocean shore; lighting: volumetric lighting; camera: slow tracking shot; shot: full body; atmosphere: falling petals; mood: playful; prop: rose; cast: two people; transition: foreground pass',nineCues,9);
assert.deepEqual([aliasPlan.blocks[0].key,aliasPlan.blocks[0].cinemaLocation,aliasPlan.blocks[0].setting,aliasPlan.blocks[0].camera,aliasPlan.blocks[0].shot,aliasPlan.blocks[0].cinemaAtmosphere,aliasPlan.blocks[0].promptMood,aliasPlan.blocks[0].cinemaProp,aliasPlan.blocks[0].promptCast,aliasPlan.blocks[0].cinemaTransition],['joy','coast','gold','tracking','full-shot','petals','joy','flower','couple','occlusion']);
assert.match(promptBrief('Original text',9),/camera: .*tracking.*dolly-zoom/);
assert.equal(compilePrompt('camera: rocket teleport',nineCues,9).blocks[0].camera,'slow-pan');
console.log('PASS: ninth-line tracking regression, 11 distinct motion paths, expanded shot framing and cinematic synonyms.');

const customLighting=compilePrompt('lighting: {"key":{"color":"#ffd6a0","intensity":2.5,"position":[2,4,6]},"rim":{"color":"#99ccff"}}\n0-3 camera: gliding follow shot; location: underwater castle; character: man and woman; prop: unicorn\n3-6 camera: hyperlapse; action: heartfelt reunion',cues,duration);
assert.equal(customLighting.blocks[0].camera,'tracking');assert.equal(customLighting.blocks[0].cinemaLocation,'underwater');assert.equal(customLighting.blocks[0].promptCast,'couple');
const lights=buildCinemaPlan(customLighting.scenes,duration,cues).plan.shots[0].lighting;
assert.deepEqual(lights.key,{color:'#ffd6a0',intensity:2.5,position:[2,4,6]});assert.equal(lights.rim.color,'#99ccff');
assert.ok(customLighting.notes.some(n=>n.requested==='unicorn'&&n.approximate));
assert.ok(customLighting.notes.some(n=>n.requested==='hyperlapse'));
const structured=compilePrompt(JSON.stringify({shots:[{start:0,end:3,location:'a cathedral',camera:'crane up',lighting:{key:{color:'#ffd6a0',intensity:2}}},{start:3,end:6,action:'reunion',location:'forest'}]}),cues,duration);
assert.equal(structured.blocks[0].camera,'crane-up');assert.equal(structured.blocks[0].cinemaLocation,'courtyard');assert.equal(structured.blocks[1].cinemaLocation,'forest');
assert.equal(buildCinemaPlan(structured.scenes,duration,cues).plan.shots[0].lighting.key.color,'#ffd6a0');
assert.throws(()=>compilePrompt('0-5 camera: hyperlapse\n4-6 action: waiting',cues,duration),/cannot overlap/,'malformed timings still rejected');
console.log('PASS: unknown terms interpreted openly, nested JSON lighting retained and creative JSON shot list accepted.');
