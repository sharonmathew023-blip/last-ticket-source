// Musical dynamics inform motion and light, while the lyric decides what happens.
// Audio RMS is relative to this track; it is not a claim of music/emotion recognition.
import {clamp,mix} from './director.mjs?v=unified4';
const profiles={
 dark:[.19,.30,'#5368ab','#11182e'],light:[.85,.53,'#ffe0a1','#5b3e42'],
 love:[.83,.43,'#ffb5b7','#6b365a'],joy:[.88,.91,'#ffe0a0','#3c5c49'],
 sorrow:[.14,.20,'#91b6e9','#172644'],rain:[.27,.44,'#b2d8ff','#243a5a'],
 farewell:[.47,.24,'#f2b48c','#4c405c'],waiting:[.48,.18,'#f5cd9d','#45465e'],
 memory:[.63,.36,'#ebc3ff','#6b537b'],letter:[.73,.37,'#ffe1ad','#625447'],
 gift:[.90,.68,'#ffcb9e','#754858'],family:[.67,.42,'#f2d1ae','#645148'],
 conflict:[.24,.72,'#ff977f','#3f233e'],hope:[.94,.50,'#ffe39a','#6b6651'],
 journey:[.62,.75,'#b4e1eb','#3d576a'],fuel:[.69,.84,'#ffd198','#674238'],
 shy:[.62,.56,'#ffc8af','#74556a'],reflect:[.53,.34,'#d3e3f6','#414c61'],
 instrumental:[.53,.5,'#d3e3f6','#414c61']
};
export const moodProfile=key=>profiles[key]||profiles.reflect;
export function energyAround(analysis,t,radius=.22,fallback=.45){
 const values=analysis?.energy,n=values?.length||0,d=analysis?.duration;
 if(!n||!(d>0))return clamp(Number.isFinite(fallback)?fallback:.45);
 const a=clamp(Math.floor((t-radius)/d*n),0,n-1),b=clamp(Math.ceil((t+radius)/d*n),0,n-1);
 let sum=0,peak=0;
 for(let i=a;i<=b;i++){const v=clamp(Number(values[i])||0);sum+=v;peak=Math.max(peak,v);}
 return clamp(.72*sum/(b-a+1)+.28*peak);
}
export function moodAt(key,t,analysis,fallback=.45){
 const [warmth,drive,highlight,shadow]=moodProfile(key);
 const energy=energyAround(analysis,t,.21,fallback);
 const before=energyAround(analysis,t-.30,.13,fallback),after=energyAround(analysis,t+.15,.13,fallback);
 const onset=clamp((after-before)*2.4),rhythm=clamp(mix(drive,energy,.32));
 return {warmth,drive,energy,onset,rhythm,highlight,shadow,
  light:mix(.77,1.19,energy),motion:mix(.62,1.28,rhythm)};
}
