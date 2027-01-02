import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parsePlan} from './dist/scene-plan.mjs';
import {solveTwoBone,pathTrack,footfall,ballisticJump,secondaryResponse} from './dist/scene-plan-physics.mjs';
import {scatterInstances} from './dist/scene-plan-scatter.mjs';
import {filmSettings} from './dist/scene-plan-cinema.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
for(const goal of [[.3,-.6,.15],[0,-1,0],[0,0,0],[9,-9,0],[0,0,1]]){
 const {end,knee}=solveTwoBone(goal,.513,.501);
 near(Math.hypot(...knee),.513);near(dist(end,knee),.501);
 if(Math.hypot(...goal)>.03&&Math.hypot(...goal)<1.013)near(dist(end,goal),0);
}
const track=pathTrack({start:0,position:[0,0,0],rotation:[0,0,0],scale:[1,1,1],motion:[{time:0,position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]},{time:3,position:[3,0,0],rotation:[0,0,0],scale:[1.1,1.1,1.1]}]},3);
near(track.total,3);near(track.yaw(1),Math.PI/2);
const f0=footfall(track,.1,-1),f1=footfall(track,.3,-1);
assert.equal(f0.planted,true);assert.equal(f1.planted,true);assert.deepEqual(f0.position,f1.position);
assert.ok(!footfall(track,.7,-1).planted);assert.ok(footfall(track,.7,-1).lift>0);
near(ballisticJump(.6).height,.62);assert.equal(ballisticJump(1.1).height,0);assert.ok(ballisticJump(1.1).crouch>0);
assert.deepEqual(secondaryResponse(track,1.6),secondaryResponse(track,1.6));
const spec={object:'flower',region:[-4,-4,4,4],avoid:[-1,-4,1,4],seed:21,count:300,scale:[.7,1.4],y:0};
const x=scatterInstances(spec);assert.equal(x.length,300);assert.deepEqual(x,scatterInstances(spec));assert.notDeepEqual(x,scatterInstances({...spec,seed:22}));assert.ok(x.every(i=>Math.abs(i.position[0])>1));
assert.equal(filmSettings({},'classic'),null);assert.equal(filmSettings({cinema:false}),null);assert.equal(filmSettings({cinema:{volume:.9}},'balanced').quality,'balanced');assert.equal(filmSettings({cinema:{volume:.9}}).volume,.9);
const raw=JSON.parse(readFileSync(new URL('./dist/scene-plan.film.json',import.meta.url),'utf8'));
const plan=parsePlan(JSON.stringify(raw));assert.equal(plan.shots.length,6);assert.ok(plan.shots.every(s=>s.scatter.length&&s.cinema));assert.ok(plan.shots[0].objects[0].physics.rightHand);
function reject(edit,pattern){const p=structuredClone(raw);edit(p);assert.throws(()=>parsePlan(JSON.stringify(p)),pattern)}
reject(p=>p.shots[0].cinema.volume=100,/volume/);
reject(p=>p.shots[0].cinema.glsl='evil',/unknown/i);
reject(p=>p.shots[0].scatter[0].count=351,/count/);
reject(p=>p.shots[0].objects[0].physics.rightHand.target='not-here',/target/);
console.log('PASS: two-bone joint lengths, planted anchors under changing speed/scale, swing clearance, ballistic flight, deterministic spring response and seed scatter, film options and bounded data validation.');
