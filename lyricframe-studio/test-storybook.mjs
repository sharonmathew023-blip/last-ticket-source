import assert from 'node:assert/strict';
import {parseLyrics,buildStoryboard} from './dist/director.mjs';
import {autoPrompt,buildCinemaPlan} from './dist/auto-cinema.mjs';
import {compilePrompt} from './dist/prompt-director.mjs';
import {STORY_LOCATIONS,buildStorySet,storySeed} from './dist/storybook-sets.mjs';
const planFor=text=>{const {cues,duration}=parseLyrics(text),p=autoPrompt(buildStoryboard(cues,duration),duration),compiled=compilePrompt(p,cues,duration);return {...buildCinemaPlan(compiled.scenes,duration,cues),p}};
const a=planFor('0-2 Read a book by the window\n2-4 Take my hand in a sunflower field\n4-6 Ride a train through the hills\n6-8 Stars shine above the ocean');
const b=planFor('0-2 Rain falls in the street\n2-4 Goodbye on the rooftop\n4-6 Hope beside the river\n6-8 The festival lights glow');
assert.notDeepEqual(a.groups.map(s=>s.location),b.groups.map(s=>s.location));assert.ok(new Set(a.groups.map(s=>s.location)).size>=3);assert.ok(new Set(b.groups.map(s=>s.location)).size>=3);
assert.ok(a.plan.shots.every(s=>!s.objects.some(o=>o.id==='motif')),'no compulsory lantern');
assert.deepEqual(a.raw,planFor('0-2 Read a book by the window\n2-4 Take my hand in a sunflower field\n4-6 Ride a train through the hills\n6-8 Stars shine above the ocean').raw);
const cues=[{start:0,end:STORY_LOCATIONS.length*2,text:'Original test line'}];
const custom=STORY_LOCATIONS.map((loc,i)=>`${i*2}-${i*2+2} action: joy; location: ${loc}; lighting: day; shot: wide; cast: couple; prop: flower; atmosphere: petals; transition: auto`).join('\n');
const compiled=compilePrompt(custom,cues,cues[0].end);
const c=buildCinemaPlan(compiled.scenes,cues[0].end,cues);
assert.equal(c.plan.shots.length,STORY_LOCATIONS.length);
const signatures=STORY_LOCATIONS.map(loc=>buildStorySet(loc,storySeed(loc),'day','joy').signature.join(','));
assert.equal(new Set(signatures).size,STORY_LOCATIONS.length);
const train=c.plan.shots[c.groups.findIndex(s=>s.location==='train')];
assert.ok(train.objects.some(o=>o.object==='carriage_interior'));assert.ok(train.objects.filter(o=>['boy','girl'].includes(o.object)).every(o=>o.position[1]===0&&o.action==='sit'));
assert.ok(c.plan.shots.filter(s=>s!==train&&s.objects.some(o=>o.object==='teal_train')).length===1,'train appears only in rail settings');
assert.ok(c.plan.shots.every(s=>s.caption.placement==='top'&&s.cinema.saturation>=1.04&&s.cinema.aperture<=.25));
const customSame=compilePrompt('0-2 action: love; location: meadow; prop: heart\n2-4 action: joy; location: meadow; prop: heart\n4-6 action: joy; location: library; prop: book',[{start:0,end:6,text:'Original sample'}],6);
const m=buildCinemaPlan(customSame.scenes,6,[{start:0,end:6,text:'Original sample'}]).plan;
assert.equal(m.shots[0].transition.move,'cut');assert.equal(m.shots[1].transition.move,'match_cut');assert.ok(['boy','girl'].includes(m.shots[1].transition.target));assert.equal(m.shots[1].transition.nextTarget,m.shots[1].transition.target);
console.log('PASS: '+STORY_LOCATIONS.length+' distinct named story sets, lyric-dependent scene selection, no forced lantern, train-deck grounding, clear storybook palettes, and motivated transitions.');
const {audioArtSeed,wardrobeColors}=await import('./dist/storybook-sets.mjs');
const {createProject,parseProject}=await import('./dist/director.mjs');
const pcm=(f)=>({length:8192,sampleRate:44100,numberOfChannels:1,getChannelData:()=>Float32Array.from({length:8192},(_,i)=>Math.sin(i*f)*.4)});
const seeds=[audioArtSeed(pcm(.15)),audioArtSeed(pcm(.75))];assert.notEqual(seeds[0],seeds[1]);assert.equal(seeds[0],audioArtSeed(pcm(.15)));
const l=parseLyrics('0-2 Take my hand\n2-4 The stars shine above\n4-6 A beautiful smile\n6-8 Hope returns');
function seeded(seed){const prompt=autoPrompt(buildStoryboard(l.cues,l.duration),l.duration,'valley',seed);return {prompt,...buildCinemaPlan(compilePrompt(prompt,l.cues,l.duration).scenes,l.duration,l.cues,'valley',seed)}}
const x=seeded(seeds[0]),y=seeded(seeds[1]);assert.notDeepEqual(x.raw,y.raw);assert.deepEqual(x.raw,seeded(seeds[0]).raw);assert.notDeepEqual(x.groups.map(s=>[s.location,s.shot,s.prop,s.camera]),y.groups.map(s=>[s.location,s.shot,s.prop,s.camera]));
for(const z of [x,y]){const cast=z.plan.objects.filter(d=>d.rig);assert.ok(cast.every(d=>d.wardrobe===cast[0].wardrobe));assert.ok(Object.keys(wardrobeColors(cast[0].wardrobe,'boy')).length>0);}
const saved=parseProject(createProject({text:'0-2 A new day',artSeed:seeds[0]}));assert.equal(saved.artSeed,seeds[0]);
console.log('PASS: identical lyric text with distinct audio fingerprints creates distinct reproducible art direction; wardrobe remains coherent within each song.');

const {castAppearance}=await import('./dist/storybook-sets.mjs');
const xCast=x.plan.objects.filter(o=>o.rig),yCast=y.plan.objects.filter(o=>o.rig);
assert.ok(xCast.every(o=>Number.isInteger(o.characterSeed)));
assert.notDeepEqual(xCast.map(o=>castAppearance(o.characterSeed,o.rig)),yCast.map(o=>castAppearance(o.characterSeed,o.rig)),'different audio changes original cast design');
assert.deepEqual(xCast,seeded(seeds[0]).plan.objects.filter(o=>o.rig),'same song keeps stable cast geometry');
const designs=Array.from({length:32},(_,n)=>castAppearance(n,'girl'));assert.equal(new Set(designs.map(o=>o.hair)).size,4);assert.equal(new Set(designs.map(o=>o.outfit)).size,3);assert.ok(new Set(designs.map(o=>JSON.stringify(o.colors))).size>4);
console.log('PASS: stable song-specific characters with varied hairstyles, costume silhouette, complexion, accessories.');

const reunion=planFor('0-2 A warm reunion in a sunflower field\n2-4 Our hearts dance by the river');
assert.equal(reunion.groups[0].cast,'couple','a reunion should show both characters');
