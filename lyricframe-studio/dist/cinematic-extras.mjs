// Original stage props and miniature animated sidekicks. No downloaded models.
const b=(size,position,color,material='matte',texture='pixel',rotation=[0,0,0])=>({size,position,color,material,texture,rotation});
const D=(id,boxes)=>({id,boxes});
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i)).flat();
const gold='#ffca4b',red='#e95067',cream='#ffe8bb',teal='#229bad',navy='#263e62';
export const EXTRA_DEFS=[
 D('bed',[b([2.7,.28,2],[0,.28,0],'#815a49','matte','wood'),b([2.62,.26,1.92],[0,.54,0],'#d5e6e8'),b([2.45,.16,1.25],[0,.73,.23],'#426c9d','matte','weave'),b([1.05,.2,.61],[0,.76,-.57],cream),b([2.7,.83,.19],[0,.63,-1.0],'#805045','matte','wood')]),
 D('bulb',[b([.13,1.3,.13],[0,1.45,0],navy),b([.52,.23,.52],[0,.76,0],gold,'metal'),b([.7,.7,.7],[0,.36,0],'#fff0a0','emissive'),b([.44,.18,.44],[0,.02,0],'#ffd66d','emissive')]),
 D('scooter',[b([.64,.3,1.88],[0,.55,0],teal),b([.61,.59,.62],[0,.77,-.54],teal),b([.7,.2,.78],[0,1.12,-.46],navy),b([.14,.8,.16],[0,1.05,.58],'#59757c','metal'),b([.91,.13,.18],[0,1.42,.58],navy),b([.44,.29,.15],[0,1.24,.72],cream,'emissive'),...[-.68,.7].flatMap(z=>[b([.27,.55,.55],[0,.30,z],'#242539'),b([.29,.28,.28],[0,.30,z],'#829199')])]),
 D('petrol_can',[b([.48,.64,.28],[0,.32,0],'#ea3c47'),b([.14,.17,.3],[.14,.72,0],navy),b([.25,.10,.14],[-.09,.74,0],gold)]),
 D('clay_pot',[b([1.42,.31,1.4],[0,.20,0],'#b96134'),b([1.73,.76,1.67],[0,.66,0],'#dc833e'),b([1.3,.35,1.29],[0,1.14,0],'#f0a658'),b([1.45,.12,1.44],[0,1.38,0],'#b96536'),b([1.05,.07,1.04],[0,1.45,0],'#63382d')]),
 D('buffalo',[b([1.9,.83,.78],[0,1.0,0],'#434450'),b([.68,.62,.68],[.95,1.16,0],'#565765'),b([.34,.21,.68],[1.22,.99,0],'#817979'),...[-1,1].flatMap(x=>[-1,1].map(z=>b([.22,.67,.22],[x*.67,.36,z*.28],'#373943'))),...[-1,1].map(z=>b([.42,.1,.15],[.99,1.53,z*.37],cream,'matte','solid',[0,0,z*.4]))]),
 D('wings',[-1,1].flatMap(side=>range(5,i=>b([.32,.82-i*.075,.12],[side*(.18+i*.28),1.12+i*.16,.02],'#fff7e6','matte','solid',[0,0,-side*.48]))).concat([b([.91,.1,.85],[0,2.28,0],gold,'emissive'),b([.71,.12,.68],[0,2.34,0],'#fff8cf','emissive')])),
 D('cradle',[b([1.65,.22,.95],[0,.46,0],'#aa6f47','matte','wood'),...[-1,1].map(s=>b([1.7,.5,.11],[0,.7,s*.48],'#cc9363','matte','wood')),b([1.5,.14,.8],[0,.61,0],cream,'matte','weave'),...[-1,1].map(s=>b([.16,.5,.9],[s*.8,.25,0],'#82583b'))]),
 D('tricycle',[b([.18,.56,.18],[0,.50,0],red),b([.45,.13,.58],[0,.78,-.22],gold),...[-.4,.4].map(x=>b([.15,.42,.42],[x,.22,-.44],navy)),b([.15,.61,.61],[0,.33,.63],navy),b([.16,.6,.16],[0,.64,.51],red),b([.68,.11,.15],[0,.99,.51],teal)]),
 D('bicycle',[...[-.72,.72].map(z=>b([.15,.72,.72],[0,.37,z],navy)),b([.13,.12,1.3],[0,.57,0],teal,'metal'),b([.12,.64,.12],[0,.66,-.34],teal,'metal','pixel',[.35,0,0]),b([.43,.10,.32],[0,.96,-.42],navy),b([.14,.61,.13],[0,.75,.65],teal,'metal'),b([.66,.12,.12],[0,1.1,.65],navy)]),
 D('vending',[b([1.68,2.48,.74],[0,1.24,0],'#f593b5'),b([1.26,1.2,.08],[0,1.70,.41],'#a4eef2','glass'),b([1.25,.20,.1],[0,.43,.43],navy),...range(6,i=>b([.24,.24,.22],[-.42+(i%3)*.42,1.42+Math.floor(i/3)*.5,.33],red,'emissive'))]),
 D('balcony',[b([4.8,3.5,1.5],[0,1.75,0],'#ec98b0'),b([4.9,.22,1.7],[0,2.1,.46],cream),b([2.2,1.8,.15],[0,2.1,.82],'#87568d'),...range(9,i=>b([.10,.76,.14],[-2.1+i*.52,2.5,1.08],gold)),b([4.55,.13,.19],[0,2.91,1.1],gold)]),
 D('boxes',range(4,i=>b([1.12,.68,.9],[.27*i,.34+i*.68,0],i%2?'#d59a61':'#bc794f','matte','wood'))),
 D('rainbow_umbrella',[b([.10,2.45,.10],[0,1.22,0],navy),...range(7,i=>b([.39,.25,1.12],[(i-3)*.39,2.41+(.35-Math.abs(i-3)*.08),0],['#fc6174','#ff9e55','#ffe05a','#57cc80','#55c4e1','#777cd9','#c276db'][i])),b([2.75,.12,.16],[0,2.43,.53],cream)]),
 D('fortune_table',[b([2.28,.15,1.05],[0,.88,0],'#b77a4e','matte','wood'),...[-1,1].flatMap(x=>[-1,1].map(z=>b([.15,.84,.15],[x*.98,.42,z*.40],'#945e3c'))),...range(5,i=>b([.28,.035,.41],[-.64+i*.31,.99,.12],i%2?'#fbe8bc':'#fff4e0','matte','weave',[0,i*.2,0]))]),
 D('house',[b([1.8,1.3,1.46],[0,.65,0],'#efb8aa'),b([2.03,.24,1.65],[0,1.42,0],red),b([1.46,.28,1.23],[0,1.67,0],red),b([.46,.70,.1],[0,.35,.77],navy)]),
 D('coins',range(6,i=>b([.48,.13,.48],[(i%3-1)*.36,.16+Math.floor(i/3)*.18,0],gold,'metal'))),
 D('keys',[b([.18,.62,.13],[0,.31,0],gold,'metal'),b([.42,.32,.14],[0,.70,0],gold,'metal'),b([.3,.12,.13],[.20,.13,0],gold,'metal')]),
 D('temple_gate',[b([4.4,.42,1.75],[0,.21,0],cream),...range(6,i=>[b([3.95-i*.54,.52,1.48-i*.15],[0,.74+i*.53,0],['#f5c468','#e99476','#6dc9af','#b3a6db','#edb45f','#f7d468'][i]),...[-1,1].map(x=>b([.16,.36,.19],[x*(1.55-i*.22),.76+i*.53,.79-i*.075],gold))]),b([.9,1.3,.15],[0,.70,.89],navy)]),
 D('festival_flags',[...[-1,1].map(x=>b([.13,4.5,.13],[x*3.1,2.25,0],navy)),b([6.3,.075,.075],[0,4.38,0],gold),...range(12,i=>b([.37,.37,.08],[-2.8+i*.51,4.17,0],[red,gold,teal,'#a894e2'][i%4],'matte','weave',[0,0,i%2?.13:-.13]))]),
 D('school_gate',[b([3.8,2.85,.6],[0,1.42,0],'#edddba'),b([1.28,1.95,.08],[0,.98,.35],teal),...[-1,1].map(x=>b([.72,.72,.10],[x*1.30,1.7,.33],navy)),b([4.2,.27,.78],[0,2.96,0],red)])
];
export const COMPANION_DEFS=['heart-mascot','goat','parrot'].map(rig=>({id:rig,rig,boxes:[]}));
export const EXTRA_RIGS=COMPANION_DEFS.map(o=>o.rig);
export const rigCost=rig=>!rig?0:EXTRA_RIGS.includes(rig)?55:240;
export function createCompanion(T,library,def,o){
 const root=new T.Group(),body=new T.Group(),limbs=[];root.add(body);
 const put=(g,boxes)=>library.populate(g,boxes);
 const part=(position,boxes,phase=0)=>{const group=new T.Group();group.position.set(...position);body.add(group);put(group,boxes);limbs.push({group,phase});return group;};
 if(def.rig==='heart-mascot'){
  const rows=['.xx.xx.','xxxxxxx','xxxxxxx','.xxxxx.','..xxx..','...x...'];
  put(body,rows.flatMap((row,j)=>[...row].flatMap((v,x)=>v==='x'?[b([.16,.16,.32],[(x-3)*.16,1.12-j*.16,0],red)]:[])));
  for(const s of [-1,1]){put(body,[b([.11,.15,.035],[s*.23,.82,.19],navy),b([.055,.055,.04],[s*.23-.02,.86,.22],'#ffffff')]);part([s*.53,.66,0],[b([.12,.30,.12],[0,-.15,0],red),b([.19,.17,.18],[0,-.31,0],cream)],s);part([s*.17,.32,0],[b([.12,.28,.14],[0,-.14,0],red),b([.26,.16,.37],[0,-.26,.12],'#fff4e7'),b([.26,.06,.37],[0,-.33,.12],red)],s);}
  put(body,[b([.24,.07,.05],[0,.56,.2],navy)]);
 }else if(def.rig==='goat'){
  put(body,[b([.80,.51,.47],[0,.68,0],'#f8f4e5'),b([.39,.43,.38],[.51,.91,0],'#fff8e8'),b([.20,.23,.30],[.71,.80,0],'#d6b6a5'),b([.08,.1,.08],[.63,.98,.22],navy),b([.08,.1,.08],[.63,.98,-.22],navy),b([.11,.27,.10],[.45,1.17,.12],'#d2bd93'),b([.11,.27,.1],[.45,1.17,-.12],'#d2bd93')]);
  for(const x of [-.28,.29])for(const z of [-.15,.15])part([x,.51,z],[b([.12,.40,.13],[0,-.20,0],'#faf7ed'),b([.16,.11,.18],[0,-.41,.02],'#786e65')],x*z>0?1:-1);
 }else{
  put(body,[b([.3,.52,.39],[0,.43,0],'#5fc45d'),b([.39,.36,.36],[0,.80,.02],'#79d85f'),b([.16,.17,.22],[0,.80,.25],'#ed7258'),b([.08,.09,.05],[.11,.87,.21],navy),b([.21,.39,.12],[0,.20,-.31],'#369c68')]);
  for(const s of [-1,1])part([s*.17,.48,0],[b([.18,.32,.33],[s*.09,0,0],'#348a59'),b([.15,.31,.22],[s*.18,-.08,0],'#65be5b')],s);
 }
 if(def.boxes?.length)put(root,def.boxes);
 const localCenter=new T.Vector3(0,.65,0),v={group:root,rig:null,basePosition:root.position.clone(),baseScale:root.scale.clone(),localCenter,center:localCenter.clone(),offset:localCenter.clone(),radius:.8,spec:o};
 v.pose=t=>{const a=t*(o.action==='run'?12:o.action==='dance'?9:7),amp=o.action==='idle'?.06:.32;body.position.y=Math.abs(Math.sin(a))*amp*.18;body.rotation.z=Math.sin(a*.5)*.085;body.scale.set(1+.025*Math.sin(a),1-.04*Math.sin(a),1);limbs.forEach(({group,phase})=>{if(def.rig==='parrot')group.rotation.z=phase*(.25+Math.sin(a)*.65);else group.rotation.x=Math.sin(a+phase*Math.PI/2)*amp*1.3});};
 return v;
}
export function heartBatteryValue(keys,time){
 if(!keys?.length)return null;let last=keys[0];for(let i=1;i<keys.length;i++){const next=keys[i];if(time<next.time){const u=Math.max(0,Math.min(1,(time-last.time)/(next.time-last.time)));return Math.round(last.value+(next.value-last.value)*u)}last=next}return last.value;
}
export function drawHeartBattery(ctx,keys,t,w,h){
 const value=heartBatteryValue(keys,t);if(value==null)return;
 const x=w*.045,y=h*.023,u=Math.max(1,Math.round(w/120)),bw=21*u,bh=12*u;
 ctx.save();ctx.fillStyle='#261c30';ctx.fillRect(x-u,y-u,bw+4*u,bh+2*u);
 ctx.fillStyle='#fff0d6';ctx.fillRect(x,y,bw,bh);ctx.fillRect(x+bw,y+4*u,2*u,4*u);
 ctx.fillStyle='#382435';ctx.fillRect(x+u,y+u,bw-2*u,bh-2*u);
 ctx.fillStyle=value<20?'#fe596a':value<60?'#ecc24f':'#80e77e';ctx.fillRect(x+2*u,y+2*u,Math.max(1,(bw-4*u)*value/100),bh-4*u);
 ctx.font='bold '+Math.round(w*.037)+'px monospace';ctx.textBaseline='middle';ctx.fillStyle='#fff4dd';ctx.fillText(value+'%',x+bw+5*u,y+bh/2);ctx.fillStyle='#ff5470';for(const [j,row] of ['.xx.xx.','xxxxxxx','.xxxxx.','..xxx..','...x...'].entries())for(const [i,c] of [...row].entries())if(c==='x')ctx.fillRect(x+bw+20*u+i*u,y+3*u+j*u,u,u);ctx.restore();
}
