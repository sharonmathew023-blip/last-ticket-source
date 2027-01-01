import assert from 'node:assert/strict';
import {SCENES} from './dist/director.mjs';
import {planBoundary,buildEditPlan,transitionAt,MOTIF_WIDTH,EDIT_LABELS} from './dist/transitions.mjs';
import {moodAt,energyAround} from './dist/mood.mjs';
const s=(key,start,end,text='',energy=.45)=>({...SCENES[key],start,end,text,energy});
const scenes=[s('light',0,2),s('letter',2,4),s('letter',4,6),s('instrumental',6,7),s('journey',7,9,'train'),s('joy',9,11),s('rain',11,13)];
const plans=buildEditPlan(scenes,'railway');
const plan=plans[0];assert.equal(plan.kind,'prop');assert.equal(plan.motif,'lantern');assert.equal(plan.at,2);
assert.equal(transitionAt(scenes,0,1,'railway',plans),null);
const before=transitionAt(scenes,0,2-1e-6,'railway',plans),after=transitionAt(scenes,1,2,'railway',plans);
assert.equal(before.motif,after.motif);assert.equal(before.direction,after.direction);assert.equal(before.tone,after.tone);
assert.equal(before.side,'out');assert.equal(after.side,'in');assert.ok(Math.abs(before.strength-after.strength)<1e-8);
assert.equal(transitionAt(scenes,1,2.6,'railway',plans),null);
assert.equal(plans[1],null,'Repeated cue motion stays continuous');
assert.equal(plans[2],null,'No edit into silent gap');
assert.equal(plans[3].from,'letter','Gap-to-cue uses previous visual context');
assert.equal(planBoundary([s('love',0,.1),s('gift',.1,.2)],0,'railway'),null);
const keys=['dark','light','joy','journey','sorrow','rain','love','letter','memory','hope','gift','family','conflict','farewell','waiting','joy','rain'];
const song=keys.map((key,i)=>s(key,2*i,2*i+2,'',i%3===0?.8:.4));
const edits=buildEditPlan(song,'railway');
assert.equal(new Set(edits.map(p=>p.kind)).size,Object.keys(EDIT_LABELS).length,'Varied song must exercise every kind');
for(let i=1;i<edits.length;i++)assert.notEqual(edits[i].kind,edits[i-1].kind,'Do not repeat transition family at successive cuts');
assert.deepEqual(buildEditPlan(song,'railway'),edits,'Deterministic editing');
assert.equal(edits[0].kind,'light');assert.equal(edits[3].kind,'focus');assert.equal(edits[4].kind,'rain');
assert.equal(edits[12].kind,'focus');
const quiet={duration:6,energy:new Float32Array(600).fill(.12)},loud={duration:6,energy:new Float32Array(600).fill(.9)};
assert.ok(moodAt('joy',2,loud).motion>moodAt('joy',2,quiet).motion);
const musicalPair=[s('light',0,2),s('joy',2,4)];
assert.equal(buildEditPlan(musicalPair,'railway',quiet)[0].kind,'overhead');
assert.equal(buildEditPlan(musicalPair,'railway',loud)[0].kind,'whip','Same lyric cues can receive different cuts based on the track dynamics');
assert.ok(moodAt('sorrow',2,loud).warmth<moodAt('joy',2,quiet).warmth,'Meaning remains authoritative even over loud music');
assert.ok(energyAround(loud,6)>.8);
const pulse={duration:3,energy:Float32Array.from({length:300},(_,i)=>i<150?.1:.9)};
assert.ok(moodAt('joy',1.5,pulse).onset>.5);
for(const style of ['railway','city','valley'])for(const a of Object.keys(SCENES))for(const b of Object.keys(SCENES)){
 const pair=[s(a,0,2),s(b,2,4)],p=buildEditPlan(pair,style);
 for(const t of [1.55,1.8,1.999,2,2.2,2.45]){
  const e=transitionAt(pair,t<2?0:1,t,style,p);
  if(e){assert.ok(e.strength>=0&&e.strength<=1);if(e.kind==='prop')assert.ok(MOTIF_WIDTH[e.motif]>.55);assert.ok(EDIT_LABELS[e.kind]);}
 }
}
console.log('PASS: eight edit families, mood-sensitive choice, no consecutive repeats, smoothed audio energy/onsets, exact cuts, gap and short cue safety, all scene pairs.');
