import assert from 'node:assert/strict';
import {parseLyrics,buildStoryboard,createProject,parseProject} from './dist/director.mjs';
import {autoPrompt,buildCinemaPlan} from './dist/auto-cinema.mjs';
import {compilePrompt} from './dist/prompt-director.mjs';
import {captionAt,parsePlan} from './dist/scene-plan.mjs';
const timed='0-2 Read a letter by the window\n2-4 Our hearts meet in the flower field\n5-7 Look up at the stars\n7-9 A new dawn gives us hope';
const {cues,duration}=parseLyrics(timed),scenes=buildStoryboard(cues,duration),prompt=autoPrompt(scenes,duration);
assert.match(prompt,/prop: letter|prop: book/);assert.match(prompt,/prop: heart/);assert.match(prompt,/prop: moon/);
const compiled=compilePrompt(prompt,cues,duration,'valley');
const result=buildCinemaPlan(compiled.scenes,duration,cues);
assert.equal(result.plan.shots[0].time,0);assert.equal(result.plan.shots.at(-1).end,duration);
assert.deepEqual(result.raw,buildCinemaPlan(compiled.scenes,duration,cues).raw);
assert.ok(result.plan.shots.every(s=>s.cinema&&s.lighting.shadows&&s.objects.some(o=>o.object==='boy'||o.object==='girl')));
assert.equal(captionAt(cues,4.5),null);assert.equal(captionAt(cues,2).text,cues[1].text);
const custom=compilePrompt('0-4 action: reading; location: library; lighting: god rays; shot: macro; camera: arc shot; mood: love; cast: couple; prop: book; atmosphere: fireflies; transition: cut\n4-9 action: shy glance; location: flower field; prop: butterfly; atmosphere: petals; transition: morph',cues,duration,'valley');
const p=buildCinemaPlan(custom.scenes,duration,cues).plan;
assert.ok(p.shots[0].objects.some(o=>o.object==='book'));assert.ok(p.shots[1].objects.some(o=>o.object==='butterfly'));assert.equal(p.shots[0].transition.move,'morph');assert.equal(p.shots[0].atmosphere.kind,'fireflies');
const dense=Array.from({length:220},(_,i)=>i+'-'+(i+1)+' I see a new dawn').join('\n'),d=parseLyrics(dense),ds=buildStoryboard(d.cues,d.duration);
const dp=autoPrompt(ds,d.duration),dc=compilePrompt(dp,d.cues,d.duration),dr=buildCinemaPlan(dc.scenes,d.duration,d.cues);
assert.ok(dr.plan.shots.length<=32);assert.equal(dr.plan.shots.at(-1).end,220);assert.equal(d.cues.length,220);
const stored=createProject({text:timed,duration,directorMode:'json',scenePlan:result.raw,look:'film',cues});const restored=parseProject(JSON.stringify(stored));assert.equal(restored.directorMode,'json');assert.equal(restored.look,'film');assert.deepEqual(parsePlan(JSON.stringify(restored.scenePlan),{cues}),result.plan);
console.log('PASS: automatic semantic shot plan, real props and lighting, expanded custom keywords, independent captions and gaps, shot limits, imported JSON persistence.');

const transitionPrompt=compilePrompt('0-2 action: joy; location: garden; prop: heart\n2-4 action: journey; location: street; prop: vehicle; transition: whip pan\n4-6 action: reflect; location: coast; prop: moon; transition: crossfade', [{start:0,end:6,text:'A fictional journey'}],6);
const transitionPlan=buildCinemaPlan(transitionPrompt.scenes,6,[{start:0,end:6,text:'A fictional journey'}]).plan;
assert.deepEqual(transitionPlan.shots.slice(0,2).map(s=>s.transition.move),['whip_pan','cross_dissolve']);
const unrelated=compilePrompt('0-3 action: joy; prop: heart\n3-6 action: waiting; prop: clock; transition: match cut',[{start:0,end:6,text:'Fictional scene'}],6);
assert.equal(buildCinemaPlan(unrelated.scenes,6,[{start:0,end:6,text:'Fictional scene'}]).plan.shots[0].transition.move,'morph','different supported shapes morph instead of a false match');
console.log('PASS: real whip and cross dissolve, safe unrelated-object match fallback.');

const portalPrompt=compilePrompt('0-3 action: joy; location: train; cast: couple; prop: heart\n3-6 action: reading; location: library; transition: portal',[{start:0,end:6,text:'Fictional scene'}],6);
const portalShot=buildCinemaPlan(portalPrompt.scenes,6,[{start:0,end:6,text:'Fictional scene'}]).plan.shots[0];
const portalDoor=portalShot.objects.find(o=>o.id==='visual_door'),portalActors=portalShot.objects.filter(o=>['boy','girl'].includes(o.object));
assert.ok(portalActors.every(a=>portalDoor.position[2]>a.position[2]+2&&portalDoor.position[1]===a.position[1]),'portal must be in front of the cast, at their floor height');

// Character movement, not lens movement, must drive the new default.
const actionCues=[{start:0,end:12,text:'Original performance test'}];
const actions=compilePrompt('0-3 action: dance; location: courtyard; cast: couple; camera: static\n3-6 action: hold hands; location: meadow; cast: couple; camera: static; transition: action-match\n6-9 action: gift; location: library; cast: couple; prop: flower; camera: static; transition: auto\n9-12 action: read; location: room; cast: girl; prop: book; camera: static; transition: auto',actionCues,12);
const performance=buildCinemaPlan(actions.scenes,12,actionCues).plan;
const [dance,hold,gift,read]=performance.shots;
assert.ok(dance.objects.filter(o=>o.object==='boy'||o.object==='girl').every(o=>o.action==='dance'&&o.motion.length===5));
assert.ok(hold.objects.filter(o=>o.object==='boy'||o.object==='girl').every(o=>o.action==='hold-hands'&&o.motion.length>=3&&o.physics.gaze));
assert.equal(dance.transition.move,'match_cut');assert.ok(['boy','girl'].includes(dance.transition.target));assert.equal(dance.transition.nextTarget,dance.transition.target);
const offering=gift.objects.find(o=>o.object==='flower');assert.equal(offering.motion.length,5);assert.ok(offering.motion[0].position[0]<0&&offering.motion.at(-1).position[0]>0);
assert.equal(gift.objects.find(o=>o.object==='boy').action,'offer');assert.equal(gift.objects.find(o=>o.object==='girl').action,'receive');
assert.equal(read.objects.find(o=>o.object==='girl').action,'read');
for(const shot of performance.shots){assert.deepEqual(shot.camera[0].position,shot.camera.at(-1).position,'camera stays static even when cast performs')}
const {actorPose}=await import('./dist/scene-plan-actors.mjs');
for(const act of ['talk','listen','read','offer','receive','shy','wonder','hold-hands','sing','work','sway','hug','wave','cry']){
 const early=actorPose(act,.12,'calm',3),late=actorPose(act,1.15,'calm',3);assert.notDeepEqual(early,late,act+' has an actual animated pose');
}
console.log('PASS: character-driven blocking, hand contact, gift handover, acting and performer-based match cut with locked camera.');
