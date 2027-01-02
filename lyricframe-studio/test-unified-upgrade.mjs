import assert from 'node:assert/strict';
import {compilePrompt} from './dist/prompt-director.mjs';
import {buildCinemaPlan} from './dist/auto-cinema.mjs';
import {integratedBrief} from './dist/integrated-brief.mjs';
import {parseLyrics} from './dist/director.mjs';
const shots=[
 [0,3,'joy','room','gold','wide','push-in','couple','heart','dust','zoom-out'],
 [3,5,'love','room','gold','medium','orbit','couple','heart','dust','auto'],
 [5,8.1,'shy','room','dream','close-up','slow-pan','couple','none','petals','tile-reveal'],
 [8.1,11.1,'gift','sky','sunset','wide','orbit','auto','heart','dust','morph'],
 [11.1,13.1,'journey','coast','day','medium','pan-right','couple','none','petals','whip'],
 [13.1,14.1,'joy','room','dream','medium','orbit','girl','none','dust','overhead'],
 [14.1,15.1,'joy','room','gold','medium','push-in','girl','none','fireflies','auto'],
 [15.1,17.2,'love','room','dream','close-up','slow-pan','girl','none','petals','focus'],
 [17.2,19.2,'journey','train','sunset','medium','pan-right','couple','vehicle','dust','fly-through'],
 [19.2,21.2,'love','train','night','close-up','pan-left','couple','vehicle','fireflies','auto'],
 [21.2,23.2,'hope','train','night','medium','pull-out','couple','vehicle','dust','match-cut'],
 [23.2,25.2,'reflect','sky','blue','wide','push-in','auto','clock','dust','portal'],
 [25.2,27.3,'joy','coast','blue','medium','orbit','girl','heart','dust','particle-dissolve'],
 [27.3,29.3,'shy','room','dream','close-up','slow-pan','couple','none','petals','tile-reveal'],
 [29.3,31.3,'joy','fair','night','wide','handheld','couple','none','fireflies','whip'],
 [31.3,32.3,'joy','fair','dream','medium','orbit','girl','none','fireflies','auto'],
 [32.3,34.3,'love','fair','night','medium','pan-right','couple','none','petals','light'],
 [34.3,35.4,'love','sky','night','wide','pull-out','couple','moon','fireflies','fill-screen'],
 [35.4,36.4,'light','sky','gold','wide','orbit','couple','moon','dust','light'],
 [36.4,38.4,'love','sky','sunset','close-up','push-in','girl','heart','petals','prop'],
 [38.4,40.4,'hope','sky','night','medium','slow-pan','couple','heart','fireflies','auto'],
 [40.4,42.4,'joy','room','gold','medium','orbit','couple','heart','dust','match-cut'],
 [42.4,45.01,'reflect','room','night','wide','pull-out','auto','heart','dust','zoom-out']
];
const moods=['love','joy','love','joy','love','love','joy','shy','love','shy','love','waiting','love','love','joy','love','joy','shy','joy','shy','love','love','love'];
export const timedPrompt=shots.map(([a,b,action,loc,light,shot,camera,cast,prop,atmosphere,transition],i)=>`${a}-${b} action: ${action}; location: ${loc}; lighting: ${light}; shot: ${shot}; camera: ${camera}; mood: ${moods[i]}; cast: ${cast}; prop: ${prop}; atmosphere: ${atmosphere}; transition: ${transition}`).join('\n');
export const lyrics='0-45.01 Original test caption';
const {cues,duration}=parseLyrics(lyrics);
const plan=buildCinemaPlan(compilePrompt(timedPrompt,cues,duration).scenes,duration,cues);
assert.equal(plan.plan.shots.length,23);
for(let i=0;i<shots.length;i++){
 const [start,end,,location]=shots[i],s=plan.plan.shots[i];
 assert.equal(s.time,start);assert.equal(s.end,end);
 if(location==='train'){
  assert.ok(s.objects.some(o=>o.object==='carriage_interior'));
  assert.ok(!s.objects.some(o=>o.object==='teal_train'||o.object==='vehicle'));
  assert.ok(s.objects.filter(o=>['boy','girl'].includes(o.object)).every(o=>o.action==='sit'&&o.position[1]===0));
  assert.ok(s.objects.some(o=>o.id.startsWith('passing_tree')&&o.motion?.length===2));
 }
 if(location==='sky')assert.equal(s.ground,null);
 if(location==='room')assert.ok(s.objects.some(o=>o.object==='room_shell'));
 if(location==='fair')assert.ok(s.objects.some(o=>o.object==='festival_wheel'));
}
assert.equal(plan.plan.shots[9].objects.find(o=>o.object==='boy').face,'shy');
const gift=plan.plan.shots[3].objects.find(o=>o.id==='prop_heart').motion; assert.ok(gift.length>=3);assert.ok(gift[0].position[0]<0&&gift.at(-1).position[0]>0);
assert.ok(plan.plan.objects.find(o=>o.id==='moon').boxes.length>10);
assert.ok(new Set(plan.plan.shots.map(s=>s.transition.move)).size>=6);
assert.deepEqual(plan.raw,buildCinemaPlan(compilePrompt(timedPrompt,cues,duration).scenes,duration,cues).raw);
const brief=integratedBrief(lyrics,timedPrompt,duration);
assert.ok(brief.includes(timedPrompt)&&brief.includes('45.010000')&&brief.includes('previous shot’s outgoing transition'));
console.log('PASS: all 23 requested shot boundaries; enclosed sets, seated train rides, moving scenery, sky and fair objects; deterministic plans and integrated AI JSON brief.');

// Authored regional set and acting regression: do not turn unfamiliar verbs into idle.
const regionalActions=[
 ['proud-walk','paddy-field','walk'],['chase-butterfly','paddy-field','run'],
 ['hide-and-peek','village-door','peek'],['flip-book','classroom','read'],
 ['head-scratch','flower-room','shrug'],['talk','village-street','talk']
];
const regionalLyrics=[{start:0,end:12,text:'Original regional scene'}];
const regionalPrompt=regionalActions.map(([action,location],i)=>`${i*2}-${i*2+2} action: ${action}; location: ${location}; cast: boy; camera: tracking; prop: none`).join('\n');
const region=buildCinemaPlan(compilePrompt(regionalPrompt,regionalLyrics,12).scenes,12,regionalLyrics);
assert.deepEqual(region.groups.map(s=>s.location),regionalActions.map(s=>s[1]));
assert.deepEqual(region.plan.shots.map(s=>s.objects.find(o=>o.object==='boy').action),regionalActions.map(s=>s[2]));
assert.ok(region.plan.shots[1].objects.find(o=>o.object==='boy').motion.length>=2);
assert.ok(region.plan.objects.some(o=>o.id==='rice_terraces'));
assert.ok(region.plan.objects.some(o=>o.id==='classroom_board'));
assert.ok(region.plan.shots[4].objects.some(o=>o.object==='flower_garland'));
assert.equal(plan.plan.shots[20].transition.move,'match_cut');
assert.equal(plan.plan.shots[20].transition.target,plan.plan.shots[20].transition.nextTarget);
assert.equal(plan.plan.shots[18].transition.move,'morph');
const manyLyrics=[{start:0,end:34,text:'Original test'}];
const manyPrompt=Array.from({length:34},(_,i)=>`${i}-${i+1} action: walk; location: sky; cast: girl; prop: none; transition: cut`).join('\n');
const many=buildCinemaPlan(compilePrompt(manyPrompt,manyLyrics,34).scenes,34,manyLyrics);
assert.equal(many.plan.shots.length,34);
assert.deepEqual(many.plan.shots.map(s=>s.time),Array.from({length:34},(_,i)=>i));
console.log('PASS: regional locations, six literal action verbs, grounded motion, matching and morphing prop IDs, more than 32 explicit shots preserved.');
