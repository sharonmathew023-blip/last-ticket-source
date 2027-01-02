// Mood-aware editing. All camera/transition values are derived from absolute cue time.
import {clamp,smooth} from './director.mjs?v=unified4';
import {locationFor} from './staging.mjs';
import {moodAt,moodProfile} from './mood.mjs';
const MOTIFS={dark:'lantern',light:'lantern',love:'heart',letter:'letter',gift:'gift',journey:'suitcase',farewell:'suitcase',waiting:'clock',memory:'photo'};
export const MOTIF_WIDTH={lantern:.70,heart:.92,letter:1.04,gift:.75,suitcase:.79,clock:.80,photo:.80};
export const EDIT_LABELS={prop:'Object match cut',whip:'Whip pan',occlusion:'Foreground wipe',overhead:'Overhead sweep',light:'Light reveal',focus:'Focus pull',rain:'Rain-glass wipe',cut:'Rhythmic cut'};
const durations={prop:.47,whip:.25,occlusion:.40,overhead:.44,light:.33,focus:.48,rain:.37,cut:0};
const calm=new Set(['sorrow','waiting','farewell','reflect','memory','dark']);
const active=new Set(['joy','journey','fuel','conflict','shy']);
const visualAt=(scenes,i)=>scenes[i]?.key==='instrumental'&&i>0?scenes[i-1]:scenes[i];
export function buildEditPlan(scenes,style,analysis=null){
 const plans=Array(Math.max(0,scenes.length-1)).fill(null),recent=[];
 for(let i=0;i<plans.length;i++){
  const from=scenes[i],b=scenes[i+1],a=visualAt(scenes,i);
  if(!a||!b||b.key==='instrumental'||Math.abs(from.end-b.start)>.001)continue;
  const locA=locationFor(a,style,scenes[i-1]),locB=locationFor(b,style,from);
  const customBoundary=b.promptBlock!=null&&a.promptBlock!==b.promptBlock;
  const forced=customBoundary&&b.promptTransition&&b.promptTransition!=='auto'&&Object.hasOwn(EDIT_LABELS,b.promptTransition)?b.promptTransition:null;
  // A lyric-only boundary during the same prompt shot does not introduce another edit.
  if(b.promptBlock!=null&&a.promptBlock===b.promptBlock&&a.key===b.key&&locA===locB)continue;
  if(!customBoundary&&a.key===b.key&&locA===locB)continue;
  const locChange=locA!==locB,at=b.start;
  const lengthA=customBoundary?from.end-(from.promptStart??from.start):from.end-from.start;
  const lengthB=customBoundary?(b.promptEnd??b.end)-b.start:b.end-b.start;
  const space=Math.min(lengthA,lengthB)*.43;
  if(space<.10)continue;
  const ma=moodAt(a.promptMood||a.key,at-.15,analysis,a.energy),mb=moodAt(b.promptMood||b.key,at+.15,analysis,b.energy);
  const lightShift=mb.warmth-ma.warmth,energy=Math.max(ma.energy,mb.energy),hit=Math.max(ma.onset,mb.onset);
  const motif=MOTIFS[a.key]||MOTIFS[b.key]||(forced==='prop'?'photo':null);
  const scores={prop:motif?5:-Infinity,whip:active.has(b.key)||active.has(a.key)?5:1,occlusion:locChange?4:1,
   overhead:locChange&&(active.has(b.key)||b.key==='hope')?5:1,light:lightShift>.35||b.key==='light'||b.key==='hope'?8:1,
   focus:calm.has(b.key)||b.key==='love'||b.key==='letter'?6:2,rain:b.key==='rain'||a.key==='rain'?9:-Infinity,cut:2};
  if(motif&&['letter','gift','memory','waiting'].includes(a.key))scores.prop+=2;
  if(motif&&['letter','gift','love'].includes(b.key))scores.prop+=1.4;
  if(energy>.60||hit>.34){scores.whip+=2;scores.cut+=2;scores.overhead+=.6;scores.focus-=1;}
  if(energy<.30||calm.has(b.key)){scores.focus+=2;scores.whip-=2;scores.cut-=.3;}
  if(b.key==='conflict')scores.cut+=3.2;
  if(locChange&&['room','street','station','courtyard'].includes(locA))scores.occlusion+=1.8;
  if(active.has(b.key)&&locChange)scores.overhead+=1.1;
  // Recent edit families are strongly penalized; exact repeats never occur when a viable alternative exists.
  const ranked=Object.keys(scores).filter(k=>Number.isFinite(scores[k])&&(k==='cut'||space>=.10)).sort((x,y)=>{
   const score=k=>scores[k]-(recent.at(-1)===k?100:0)-(recent.at(-2)===k?3.3:0)-(recent.at(-3)===k?1.2:0);
   return score(y)-score(x);
  });
  const kind=forced||ranked[0],base=durations[kind],pace=kind==='whip'||kind==='cut'?1:calm.has(b.key)?1.13:energy>.65?.86:1;
  const limit=base*pace;
  const direction=((i+locA.length+locB.length)%2===0?1:-1);
  plans[i]={at,out:Math.min(limit,lengthA*.43),into:Math.min(limit,lengthB*.43),
   kind,motif:kind==='prop'?motif:null,direction,from:a.key,to:b.key,locA,locB,
   // Both sides share the same occluding material, light and motion vector.
   tone:lightShift>.20?'#ffe1ad':lightShift<-.25?'#9db8de':moodProfile(b.promptMood||b.key)[2],
   material:locA==='room'||locA==='courtyard'?'wood':locA==='street'||locA==='station'?'stone':'foliage'};
  recent.push(kind);
 }
 return plans;
}
export function planBoundary(scenes,i,style,analysis=null){return buildEditPlan(scenes,style,analysis)[i]||null;}
export function transitionAt(scenes,i,t,style,plans=null){
 const p=plans||buildEditPlan(scenes,style);let incoming=p[i-1],outgoing=p[i];
 // A prompt shot can span several captions. Find its nearest visual edit
 // even when the transition envelope crosses a lyric-only subdivision.
 const block=scenes[i]?.promptBlock;
 if(block!=null){
  for(let j=i;!incoming&&j>0&&scenes[j-1].promptBlock===block;j--)incoming=p[j-2];
  for(let j=i;!outgoing&&j+1<scenes.length&&scenes[j+1].promptBlock===block;j++)outgoing=p[j+1];
 }
 let plan,side,progress;
 if(incoming?.into>0&&t>=incoming.at&&t<incoming.at+incoming.into){plan=incoming;side='in';progress=1-(t-plan.at)/plan.into;}
 else if(outgoing?.out>0&&t>=outgoing.at-outgoing.out&&t<outgoing.at){plan=outgoing;side='out';progress=1-(plan.at-t)/plan.out;}
 else return null;
 return {...plan,side,strength:smooth(clamp(progress)),progress:clamp(progress)};
}
