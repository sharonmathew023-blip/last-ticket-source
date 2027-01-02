import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parsePlan,parseLyrics,buildPrompt,frameState,cameraAt,duration} from './dist/scene-plan.mjs';
const sample=JSON.parse(readFileSync(new URL('./dist/scene-plan.sample.json',import.meta.url)));
const fresh=()=>structuredClone({shots:sample.shots});
const bad=(change,re)=>{const p=fresh();change(p.shots);assert.throws(()=>parsePlan(JSON.stringify(p)),re)};
const plan=parsePlan(JSON.stringify(fresh()));
assert.equal(plan.shots.length,4);assert.deepEqual(plan.warnings,['Gap from 9s to 10s']);assert.equal(duration(plan),13);
assert.equal(parsePlan('```json\n'+JSON.stringify(fresh())+'\n```').shots.length,4);
for(const text of ['','{oops','null','{}','{"shots":[]}','{"shots":[null]}'])assert.throws(()=>parsePlan(text),Error);
bad(s=>delete s[0].time,/time is missing/);bad(s=>delete s[0].background,/background/);bad(s=>delete s[0].object,/boxes/);
bad(s=>delete s[0].object.boxes[0].pos,/bad box/);bad(s=>s[1].time=0,/go up/);bad(s=>s[0].end=4,/overlaps/);
bad(s=>s[0].transition.move='portal',/unknown move/);bad(s=>delete s[0].transition.seconds,/seconds/);
assert.equal(parseLyrics(sample.lyrics).length,4);
assert.throws(()=>parseLyrics('0-4 a\n3-6 b'),/overlaps/);assert.throws(()=>parseLyrics('hello'),/0-2.5 lyrics|start-end/);assert.throws(()=>parseLyrics('3-2 a'),/invalid timestamp|after start/);
assert(buildPrompt(sample.lyrics).includes(sample.lyrics));
for(const t of [3,6,10]){assert(frameState(plan,t-1e-6).k>.99);assert(frameState(plan,t).k>.99);assert.equal(frameState(plan,t-1e-6).door,frameState(plan,t).door)}
assert.equal(frameState(plan,9.3).gap,true);assert.equal(frameState(plan,1.5).k,0);
// camera moves smoothly except while the screen is fully covered
for(let t=0;t<13;t+=1/30){const a=cameraAt(plan,t),b=cameraAt(plan,t+1/30);if(frameState(plan,t).k<.95&&frameState(plan,t+1/30).k<.95)assert(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.35,'camera jump at '+t)}
console.log('PASS: scene plan import, invalid input, missing fields, gaps, overlaps, prompt, transition cover and camera smoothness.');
