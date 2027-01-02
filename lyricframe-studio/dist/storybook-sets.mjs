// Original cheerful voxel environments. These are reusable geometry recipes,
// not song templates. A story can choose, combine and rescale them.
export const STORY_LOCATIONS=['room','station','street','garden','hill','courtyard','library','cafe','meadow','forest','coast','rooftop','riverside','train','fair','sky'];
export const LOCATION_FALLBACK={library:'room',cafe:'room',meadow:'garden',forest:'garden',coast:'hill',rooftop:'hill',riverside:'garden',train:'station',fair:'street',sky:'hill'};
const b=(size,position,color,material='matte',texture='pixel',rotation=[0,0,0])=>({size,position,color,material,texture,rotation});
const def=(id,boxes)=>({id,boxes});
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i)).flat();
const leafColors=['#73c856','#5bb54c','#94d660','#3ba267','#b1d66d'];
const clouds=def('cotton_cloud',[b([2.8,.8,1.3],[0,0,0],'#e4f4ff'),b([1.6,1.05,1.5],[-.4,.44,0],'#ffffff'),b([1.35,.64,1.3],[1.1,.14,0],'#f5fcff'),b([.9,.45,.8],[-1.45,-.04,0],'#cee4ed')]);
const tree=def('storybook_tree',[b([.55,3.5,.55],[0,1.75,0],'#92633b','matte','wood'),b([.72,.36,.7],[0,.16,0],'#634d34'),...range(17,i=>{const a=i*2.399,layer=i%4,r=layer===3?.35:1.02;return b([1.12+layer*.09,.76,1.18],[Math.sin(a)*r,2.65+layer*.6,Math.cos(a)*r],leafColors[i%leafColors.length])})]);
const sunflower=def('sunflower',[b([.105,1.2,.105],[0,.6,0],'#348b4a'),b([.34,.12,.18],[.15,.48,.02],'#79c744','matte','pixel',[0,0,.35]),b([.34,.12,.18],[-.15,.73,.01],'#61aa3a','matte','pixel',[0,0,-.35]),...range(12,i=>b([.16,.31,.16],[Math.sin(i*Math.PI/6)*.28,1.29+Math.cos(i*Math.PI/6)*.28,0],i%2?'#ffda36':'#ffbe22','matte','pixel',[0,0,-i*Math.PI/6])),b([.36,.36,.22],[0,1.29,.04],'#855030'),b([.2,.2,.06],[0,1.29,.17],'#c88a37')]);
const tulip=def('tulip',[b([.075,.43,.08],[0,.216,0],'#58a743'),b([.27,.19,.25],[0,.48,0],'#fb7295'),b([.16,.10,.16],[0,.60,0],'#ffd2a4')]);
const terrain=def('terraced_hill',range(12,i=>{const h=2.4+(Math.sin(i*2.01)**2)*2.1,x=(i-5.5)*3.3;return [b([3.25,h,5.1],[x,h*.5,-13],'#83c687'),b([3.25,.17,5.1],[x,h+.02,-13],'#99d780'),b([2.4,h*.54,4.2],[x+.32,h*.27,-10.4],'#81c970')]}));
const train=def('teal_train',[
 b([5.2,.18,3.9],[0,-.09,0],'#103746','metal'),...range(14,i=>b([5.08,.09,.269],[0,.039,-1.85+i*.278],i%3===0?'#ffcb70':'#ed9a51','matte','wood')),
 b([5.27,.12,3.98],[0,-.13,0],'#ffc84e','metal'),b([4.55,2.12,3.75],[0,-1.22,-.08],'#168f97'),
 b([4.7,.21,3.9],[0,-2.5,0],'#163c50','metal'),b([4.6,.29,.18],[0,-2.15,1.91],'#f3b438'),
 ...[-1,1].flatMap(s=>[b([1.88,1.08,.12],[s*1.08,-.94,1.87],'#ffc344'),b([1.69,.9,.11],[s*1.08,-.94,1.94],'#183849'),b([1.51,.76,.06],[s*1.08,-.94,2.005],'#347e99'),
 ...range(4,i=>b([.19,.13,.04],[s*1.08-.48+i*.18,-1.18+i*.14,2.05],'#a4d9df')),
 b([.63,.63,.32],[s*1.67,-1.86,2.06],'#19354c','metal'),b([.46,.46,.16],[s*1.67,-1.86,2.28],'#ffdf63','emissive'),
 b([.27,.28,.04],[s*1.67,-1.86,2.39],'#fffbd8','emissive'),
 ...range(3,i=>[b([.34,.84,.91],[s*2.15,-2.68,1.25-i*1.35],'#17364b','metal'),b([.1,.39,.46],[s*2.34,-2.68,1.25-i*1.35],'#667580','metal')])]),
 ...range(13,i=>b([.23,.53,.21],[(i-6)*.32,-2.44,2.12],i%2?'#17858c':'#26babb','metal')),
 b([1.08,1.04,.21],[0,-1.62,2.06],'#f2b833','metal'),b([.8,.78,.14],[0,-1.62,2.22],'#215467','metal'),
 ...range(6,i=>b([.09,.09,.06],[(i-2.5)*.14,-1.86,2.34],'#ffe7a6')),
 b([4.9,.13,.36],[0,-2.77,2.18],'#143c51','metal')
]);
const rails=def('rail_track',[...[-1,1].map(s=>b([.17,.16,28],[s*1.02,.15,-8],'#465dcc','metal')),...range(16,i=>b([3.35,.13,.28],[0,.07,4-i*1.7],'#936447','matte','wood'))]);
const bench=def('park_bench',[b([2.64,.18,.78],[0,.72,0],'#c38c51','matte','wood'),...range(3,i=>b([2.64,.16,.14],[0,1.02+i*.18,-.4],'#e0af65','matte','wood')),...[-1,1].map(s=>b([.18,.69,.64],[s*.96,.35,0],'#365b60','metal'))]);
const bookshelf=def('bookshelf',[b([2.6,3.6,.55],[0,1.8,-.16],'#a7724f','matte','wood'),...range(4,j=>[b([2.55,.15,.72],[0,.18+j*.86,.12],'#d5aa72','matte','wood'),...range(10,i=>b([.19,.54+(i%3)*.06,.38],[-1.1+i*.245,.49+j*.86,.19],['#29a49b','#dc7773','#f1c65a','#8e81cc','#4676bb'][i%5]))])]);
const reading_table=def('reading_table',[b([2.5,.18,1.2],[0,1.19,0],'#d9a25d','matte','wood'),...[-1,1].flatMap(s=>[-1,1].map(z=>b([.17,1.12,.17],[s*1.05,.58,z*.47],'#8e5f42'))),b([.8,.06,.58],[0,1.32,.15],'#f5e7c2'),b([.31,.32,.31],[.68,1.43,.05],'#5bb9b8')]);
const window=def('arched_window',[b([5.7,4.2,.28],[0,2.1,-.4],'#ffdfaa','matte','clay'),b([3.1,2.35,.14],[0,2.53,-.18],'#8dd7ec','glass'),...[-1,1].map(s=>b([.18,2.55,.16],[s*1.58,2.53,-.06],'#966a49','matte','wood')),b([3.35,.17,.19],[0,1.31,-.03],'#966a49'),b([3.35,.17,.19],[0,3.72,-.03],'#966a49'),b([.12,2.45,.18],[0,2.53,-.02],'#dca765'),b([3.2,.12,.18],[0,2.53,-.02],'#dca765'),...[-1,1].flatMap(s=>range(4,i=>b([.23,2.75,.22],[s*(1.85+.18*i),2.55,.03],i%2?'#e9b1b3':'#f4cdce','matte','weave')))]);
const stall=def('market_stall',[b([2.85,.32,1.62],[0,.95,0],'#d18e50','matte','wood'),...[-1,1].flatMap(s=>[-1,1].map(z=>b([.16,2.65,.16],[s*1.33,1.33,z*.72],'#825840','matte','wood'))),...range(8,i=>b([.38,.12,1.88],[-1.3+i*.38,2.72,0],i%2?'#fbe7b0':'#ee7c80','matte','weave')),...range(8,i=>b([.23,.25,.24],[-1.07+i*.30,1.24,.29],['#f99b4a','#b7d65b','#f26379'][i%3]))]);
const tower=def('townhouse',[b([2.76,4.75,2.5],[0,2.375,0],'#f0cdac','matte','clay'),b([2.95,.18,2.7],[0,4.83,0],'#d98d75'),...range(6,i=>[b([.74,.88,.12],[(i%2?1:-1)*.71,1.7+Math.floor(i/2)*1.06,1.27],'#3d919f'),b([.84,.08,.19],[(i%2?1:-1)*.71,1.2+Math.floor(i/2)*1.06,1.34],'#f3e2b9')]),b([.85,1.37,.15],[0,.7,1.29],'#a9714f','matte','wood')]);
const cafe=def('cafe_front',[b([3.55,2.8,1.5],[0,1.4,0],'#efd4ad','matte','clay'),b([1.02,1.74,.14],[-.96,.87,.82],'#b98554','matte','wood'),b([1.42,1.2,.13],[.78,1.55,.82],'#60b2b9','glass'),...range(9,i=>b([.43,.13,.78],[-1.7+i*.43,2.48,1.02],i%2?'#fff1cb':'#e38b6e','matte','weave')),b([1.83,.28,.08],[0,2.94,.85],'#33746d','matte','wood')]);
const bridge=def('wood_bridge',[...range(17,i=>b([2.9,.11,.46],[0,.15,-3.7+i*.46],i%3?'#d6a26b':'#b98451','matte','wood')),...[-1,1].flatMap(s=>[b([.12,.13,7.9],[s*1.42,.86,-.05],'#7d5842','matte','wood'),...range(5,i=>b([.14,.89,.15],[s*1.42,.45,-3.5+i*1.72],'#7d5842','matte','wood'))])]);
const river=def('river_ribbon',[b([7.3,.08,22],[0,.04,-5],'#37b6cb','matte','clay'),...range(18,i=>b([.32+(i%4)*.3,.012,.08],[Math.sin(i*2.4)*3,.09,-12+i*.9],'#8be2e8'))]);
const sand=def('shore',[b([9,.10,18],[0,.02,-6],'#f2d492','matte','clay'),b([9,.11,7],[0,.03,-13],'#39b7cd'),...range(11,i=>b([.8,.04,.18],[-4+i*.8,.11,-9.8],'#e4f5eb'))]);
const palm=def('palm',[b([.31,3.8,.31],[0,1.9,0],'#a77c43','matte','wood',[0,0,-.08]),...range(8,i=>{const t=i*Math.PI/4;return b([.58,.18,1.71],[Math.sin(t)*.68+.15,3.9,Math.cos(t)*.68],'#49ae63','matte','pixel',[.25,t,0])})]);
const roof=def('rooftop_deck',[b([7,.14,5],[0,-.06,-.5],'#ccb4a5'),b([7,.54,.18],[0,.27,-3],'#e6aa87'),...[-1,1].map(s=>b([.18,.54,5],[s*3.5,.27,-.5],'#e6aa87'))]);
const fair=def('festival_arch',[...[-1,1].map(s=>b([.3,4.65,.32],[s*2.2,2.33,0],'#965c6e','matte','wood')),b([4.8,.29,.32],[0,4.7,0],'#c47b89'),...range(13,i=>b([.19,.19,.19],[-2.2+i*.37,4.33-.24*Math.sin(i*Math.PI/12),.18],i%3===0?'#ffd447':i%3===1?'#ff9fa8':'#a8e6df','emissive'))]);
const skyisland=def('floating_island',[b([6,.3,4.6],[0,-.15,0],'#8bd56b'),b([5.3,.7,4],[0,-.63,0],'#bd955f'),b([3.8,.75,2.9],[0,-1.32,0],'#af8050'),b([2.6,.7,1.9],[0,-2,0],'#986b48'),b([1.1,.42,.9],[0,-2.55,0],'#805842')]);
const bookPortal=def('storybook_frame',[b([.40,4.45,.65],[-1.84,2.23,0],'#a87342','matte','wood'),b([.40,4.45,.65],[1.84,2.23,0],'#a87342','matte','wood'),b([4.08,.35,.72],[0,4.57,0],'#e4b252'),b([4.22,.1,.78],[0,4.77,0],'#ffe5a3'),...[-1,1].map(s=>b([.16,3.9,.08],[s*2.05,2.35,.37],'#f3d38c'))]);

// Cutaway interiors: the front is deliberately open for the cinematic camera;
// window apertures are genuine holes, with landscapes visible behind.
const carriage=def('carriage_interior',[
 b([7.6,.24,6.8],[0,-.12,-.5],'#235851','metal'),
 ...range(15,i=>b([.49,.045,6.65],[-3.45+i*.49,.023,-.5],i%3?'#a9744e':'#c49465','matte','wood')),
 b([7.5,1.05,.24],[0,.55,-3.7],'#226a71','matte','clay'),
 b([7.5,.87,.25],[0,4.05,-3.7],'#e7d8b2','matte','clay'),
 ...[-3.55,0,3.55].map(x=>b([.29,2.95,.28],[x,2.28,-3.7],'#a77748','matte','wood')),
 ...[-1,1].flatMap(s=>[
 b([3.15,.12,.31],[s*1.76,1.07,-3.55],'#ceab77','matte','wood'),
 b([3.15,.12,.31],[s*1.76,3.55,-3.55],'#ceab77','matte','wood'),
 b([.12,2.48,.19],[s*1.76,2.31,-3.55],'#ae865c','matte','wood'),
 b([.29,1.02,6.8],[s*3.77,.5,-.5],'#27777e'),
 b([.29,.75,6.8],[s*3.77,4.08,-.5],'#e9d1a6'),
 b([.28,3.28,.3],[s*3.77,2.45,-.5],'#99704e','matte','wood'),
 b([.35,3.4,.3],[s*3.77,2.45,-3.63],'#99704e','matte','wood')]),
 b([7.6,.19,6.8],[0,4.57,-.5],'#967c62','matte','wood'),
 ...range(3,i=>b([1.28,.12,.38],[0,4.39,-2.75+i*2.05],'#ffdc9a','emissive')),
 b([4.08,.15,1.05],[0,.55,-.34],'#59516a','matte','weave'),
 b([4.08,.15,.98],[0,.69,-.34],'#b56463','matte','weave'),
 b([4.08,.62,.24],[0,1.04,-.88],'#ad565a','matte','weave'),
 ...[-1,1].map(x=>b([.18,.57,.75],[x*1.83,.28,-.34],'#5a5152','metal'))
]);
const roomShell=def('room_shell',[
 b([10.4,.24,18],[0,-.12,3],'#9c6544','matte','wood'),
 ...range(19,i=>b([.54,.04,18],[-4.85+i*.54,.022,3],i%3?'#bc906b':'#d7aa79','matte','wood')),
 b([8.4,1.15,.23],[0,.575,-4.85],'#d7aa84','matte','clay'),
 b([10.4,4.2,.23],[0,5.50,-4.85],'#c9a487','matte','clay'),
 ...[-1,1].flatMap(x=>[
 b([3.4,2.8,.23],[x*3.5,2.5,-4.85],'#d7aa84','matte','clay'),
 b([.18,2.8,.19],[x*1.8,2.5,-4.65],'#774c3b','matte','wood'),
 b([.21,7.6,18],[x*5.18,3.78,3],'#e5bc91','matte','clay'),
 b([.20,.14,18],[x*5.05,.12,3],'#8f5b43','matte','wood')]),
 b([3.75,.16,.33],[0,1.15,-4.65],'#96684b','matte','wood'),
 b([3.75,.15,.23],[0,3.40,-4.65],'#96684b','matte','wood'),
 b([.13,2.25,.2],[0,2.28,-4.65],'#96684b','matte','wood'),
 b([3.75,.10,.19],[0,2.28,-4.65],'#96684b','matte','wood'),
 ...[-1,1].flatMap(x=>range(5,i=>b([.22,2.86,.28],[x*(1.47+i*.17),2.70,-4.51],i%2?'#c67679':'#e4ac9f','matte','weave'))),
 b([3.2,.045,2.6],[0,.055,.18],'#a9737e','matte','weave'),
 ...range(4,i=>b([2.95,.016,.11],[0,.085,-.87+i*.68],'#edbc99','matte','weave'))
]);
const festiveWheel=def('festival_wheel',[
 ...[-1,1].map(x=>b([.23,5.2,.34],[x*1.34,2.5,0],'#427d91','metal','pixel',[0,0,x*.22])),
 b([.68,.68,.54],[0,4.05,0],'#edb454','metal'),
 ...range(12,i=>{const a=i*Math.PI/6,x=Math.sin(a),y=Math.cos(a);return [
 b([.13,2.92,.13],[1.46*x,4.05+1.46*y,0],'#dfac69','metal','pixel',[0,0,-a]),
 b([.22,.82,.23],[2.88*x,4.05+2.88*y,0],'#ffcf72','emissive','pixel',[0,0,(-a-Math.PI/2)%(Math.PI*2)]),
 b([.64,.42,.60],[2.88*x,3.89+2.88*y,.2],['#cb5977','#3d9cb3','#e6b447'][i%3]),
 b([.56,.08,.63],[2.88*x,4.20+2.88*y,.2],'#f5d29c')]
 })
]);
const festivalLantern=def('festival_lantern',[b([.09,1.42,.09],[0,.71,0],'#774a5d','metal'),b([.50,.56,.50],[0,1.51,0],'#ffd37f','emissive'),b([.63,.10,.63],[0,1.86,0],'#c46c81'),b([.54,.11,.54],[0,1.19,0],'#875066')]);

export const STORY_DEFS=[clouds,tree,sunflower,tulip,terrain,train,rails,bench,bookshelf,reading_table,window,stall,tower,cafe,bridge,river,sand,palm,roof,fair,skyisland,bookPortal,carriage,roomShell,festiveWheel,festivalLantern];
// FNV-1a seeded by scene words and the user's prompt; repeatable seeking/export.
export function storySeed(text){let n=2166136261;for(const c of String(text??'')){n=Math.imul(n^c.charCodeAt(0),16777619)}return n>>>0}
const groups={
 room:['room_shell','reading_table'],library:['bookshelf','reading_table'],cafe:['cafe_front','reading_table'],courtyard:['market_stall','storybook_tree'],
 street:['townhouse','market_stall'],station:['rail_track','teal_train'],train:['carriage_interior','terraced_hill'],
 garden:['storybook_tree','park_bench'],meadow:['sunflower','terraced_hill'],forest:['storybook_tree','terraced_hill'],
 hill:['terraced_hill','park_bench'],coast:['shore','palm'],riverside:['river_ribbon','wood_bridge'],rooftop:['rooftop_deck','townhouse'],fair:['festival_arch','festival_wheel'],sky:['floating_island','cotton_cloud']
};
export function buildStorySet(location,seed,setting,action){
 const out=[],scatter=[],day=!['night','blue','rain'].includes(setting),r=(n)=>((Math.imul(seed^(n*7919),1664525)+1013904223)>>>0)/4294967296;
 const put=(id,object,position,scale=1,rotation=[0,0,0])=>out.push({id,object,position,rotation,scale:[scale,scale,scale]});
 const scenic=!['room','library','cafe','train'].includes(location);
 const flora=(amount,kind='tulip')=>scatter.push({object:kind,count:amount,region:[-8,-12,8,4],avoid:[-2.45,-8,2.45,5],seed:seed>>>0,scale:kind==='sunflower'?[.55,1.12]:[.65,1.4]});
 const landscapes=()=>{put('horizon_hill','terraced_hill',[0,0,0]);for(let i=0;i<3;i++)put('scenic_tree'+i,'storybook_tree',[(i%2?-1:1)*(4.6+i*1.0),0,-6-i*2],.74+r(i)*.42);};
 let deck=0;
 switch(location){
 case 'room':put('room_interior','room_shell',[0,0,0]);put('reading_desk','reading_table',[-2.85,0,-2],.76);put('room_landscape','terraced_hill',[0,0,-1]);break;
 case 'library':put('bookcase_left','bookshelf',[-2.4,0,-3.5],1.02);put('bookcase_right','bookshelf',[2.4,0,-3.5],1.02);put('reading_desk','reading_table',[0,0,-.8],.82);break;
 case 'cafe':put('coffee_front','cafe_front',[0,0,-4],1.35);put('cafe_table','reading_table',[2.4,0,-.7],.8);put('cafe_tree','storybook_tree',[-4,0,-4],.78);break;
 case 'courtyard':put('garden_arch','storybook_frame',[0,0,-5]);put('courtyard_stall','market_stall',[3.1,0,-4],.85);put('court_tree','storybook_tree',[-3.6,0,-5],.9);flora(35);break;
 case 'street':for(let i=0;i<3;i++)put('street_home'+i,'townhouse',[(i-1)*3.5,0,-7.8],1.08);put('street_market','market_stall',[-3.9,0,-2.5],.81);put('street_seat','park_bench',[3.1,0,-3],.76);break;
 case 'station':put('station_track','rail_track',[3.4,0,-5]);put('station_train','teal_train',[3.7,3,-5.6],.84,[0,-Math.PI/2,0]);put('station_seat','park_bench',[-2.8,0,-3],.83);put('station_frame','storybook_frame',[0,0,-6],1);break;
 case 'train':put('train_cabin','carriage_interior',[0,0,0]);put('train_landscape','terraced_hill',[0,-.7,-1]);for(let i=0;i<3;i++)put('passing_tree'+i,'storybook_tree',[(i-1)*4.4,0,-8-i*1.8],.88);break;
 case 'meadow':landscapes();flora(76,'sunflower');flora(40);break;
 case 'forest':landscapes();for(let i=0;i<5;i++)put('forest_tree'+i,'storybook_tree',[(i%2?-1:1)*(3.8+r(i)*1.4),0,-2-i*1.9],1.15+r(i+4)*.32);flora(48);break;
 case 'hill':landscapes();put('overlook_seat','park_bench',[2.5,0,-2],.89);flora(27,'sunflower');break;
 case 'coast':put('shore','shore',[0,0,0]);put('coast_palm_l','palm',[-3.5,0,-3.4],1.25);put('coast_palm_r','palm',[3.9,0,-5.4],.9);break;
 case 'riverside':landscapes();put('river','river_ribbon',[0,0,-4]);put('bridge','wood_bridge',[0,0,0]);deck=.22;flora(28);break;
 case 'rooftop':deck=.12;put('roof','rooftop_deck',[0,0,0]);for(let i=0;i<3;i++)put('roof_city'+i,'townhouse',[(i-1)*4.1,-.7,-8-i%2*2],1.15);break;
 case 'fair':put('fair_gate','festival_arch',[0,0,-4],.94);put('fair_stall_l','market_stall',[-3.6,0,-4],.85);put('fair_stall_r','market_stall',[3.8,0,-5],1.04);put('fair_wheel','festival_wheel',[.8,0,-12],1.25);put('fair_lantern_l','festival_lantern',[-2.65,0,1.6],1.05);put('fair_lantern_r','festival_lantern',[2.65,0,1.6],1.05);break;
 case 'sky':put('island','floating_island',[0,0,0]);for(let i=0;i<5;i++)put('sky_cloud'+i,'cotton_cloud',[(i-2)*3.5,-1.8+i*.32,-5-i*1.5],1.2+r(i)*.8);break;
 default:landscapes();put('garden_bench','park_bench',[3,0,-3],.8);flora(36,'sunflower');flora(34);
 }
 if(scenic&&day&&location!=='sky')for(let i=0;i<3;i++)put('day_cloud'+i,'cotton_cloud',[(i-1)*5.6+r(i+17)*1.3,6.3+r(i+10)*2,-17-i*2],1.2+r(i+7)*.52);
 return {out,scatter,deck,signature:groups[location]??groups.garden};
}

// Small irreversible-to-human numeric identity from evenly spread audio
// samples. Nothing is sent out of the browser. Used only to choose the art.
export function audioArtSeed(pcm){
 if(!pcm?.length||typeof pcm.getChannelData!=='function')return 0;
 const data=pcm.getChannelData(0);let hash=storySeed(pcm.length+':'+pcm.sampleRate+':'+pcm.numberOfChannels);
 for(let n=0;n<96;n++){const start=Math.floor((data.length-1)*n/95);let energy=0;for(let k=0;k<24;k++)energy+=Math.abs(data[Math.min(data.length-1,start+k)]||0);hash=Math.imul(hash^Math.round(energy*8192),16777619);}
 return hash>>>0;
}
export const WARDROBES=['railway','mint','amber','violet','coral','navy','forest'];
export function wardrobeColors(variant,side){
 if(variant==='railway')return {};
 const colorMap={
  mint:['159c95','7ee0ca','164e52','176b70','245b56','b4f0cc','b7e8d1','eaffda'],
  amber:['b76b26','f3ba57','935135','e3aa44','6c4b36','ca6b48','ffbc66','fff0cb'],
  violet:['7956b7','a994f5','47376a','62458d','49346c','c26e9f','ffd8f5','f2e4ff'],
  coral:['c85371','f899a4','7d3655','ae5367','643a56','e6804e','ffda91','fff0cb'],
  navy:['416aa6','7cc1eb','1a385d','31588c','253e65','85b1db','b6e6ff','f2f8ff'],
  forest:['438654','9dda79','28543b','4d7857','394f3b','dbad55','d4ef95','fbf3d0']
 };
 const c=colorMap[variant]||colorMap.mint;
 return side==='girl'?Object.fromEntries(['e42561','ff6d76','aa185a','461d53','bd1857','f73e59','ff9923','fff0c5'].map((k,i)=>[k,c[(i+3)%c.length]])):Object.fromEntries(['215ac5','3e9df6','193077','20365d','2981eb','fb531c','ff7626','fff0c5'].map((k,i)=>[k,c[i]]));
}
