import {worldDecor} from './story-worlds.mjs?v=world1';
// Original cheerful voxel environments. These are reusable geometry recipes,
// not song templates. A story can choose, combine and rescale them.
export const STORY_LOCATIONS=['room','station','street','garden','hill','courtyard','library','cafe','meadow','forest','coast','rooftop','riverside','train','fair','sky','desert','snow','space','castle','underwater','temple','festival','school','bedroom','bus-stop','stage','balcony','cityscape','family-room','arcade','astrology'];
export const LOCATION_FALLBACK={library:'room',cafe:'room',meadow:'garden',forest:'garden',coast:'hill',rooftop:'hill',riverside:'garden',train:'station',fair:'street',sky:'hill',desert:'hill',snow:'hill',space:'hill',castle:'courtyard',underwater:'hill',temple:'courtyard',festival:'street',school:'courtyard',bedroom:'room','bus-stop':'station',stage:'courtyard',balcony:'hill',cityscape:'street','family-room':'room',arcade:'room',astrology:'courtyard'};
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
// Additional real environment recipes for open-ended scene directions.
const dunes=def('sand_dunes',range(7,i=>{const x=(i-3)*3.3,h=1.3+Math.sin(i*2.2)**2*2.8;return [b([3.65,h,5.5],[x,h*.5,-9],'#e5ac66','matte','clay'),b([3.2,.22,5],[x,h,-9],'#f3cf83'),b([2.55,h*.5,4.1],[x+.4,h*.25,-6],'#edbd78')]}));
const cactus=def('desert_cactus',[b([.44,2.45,.45],[0,1.22,0],'#3f9d77'),b([.72,.31,.42],[.37,1,0],'#4dad78'),b([.31,.9,.42],[.65,1.48,0],'#59b978'),b([.55,.25,.34],[-.3,.65,0],'#4dad78'),b([.25,.74,.34],[-.55,.94,0],'#4dad78')]);
const snowPine=def('snow_pine',[b([.33,3.1,.33],[0,1.55,0],'#806b5f'),...range(5,i=>[b([2.2-i*.34,.65,2.2-i*.34],[0,1.25+i*.64,0],'#517b7f'),b([2.26-i*.34,.16,2.26-i*.34],[0,1.57+i*.64,0],'#effaff')])]);
const icyRidge=def('ice_ridge',range(8,i=>{const h=2.7+(i%4)*.7;return [b([3.2,h,4],[(i-3.5)*3.1,h/2,-10],'#9dcada','matte','clay'),b([2.4,.38,3.9],[(i-3.5)*3.1,h+.05,-10],'#f1f9fc')]}));
const starscape=def('planet_ring',[b([3.1,2.7,2.9],[0,0,0],'#ac8ce8'),...range(12,i=>{const a=i*Math.PI/6;return b([.63,.12,.72],[Math.sin(a)*2.5,Math.sin(a)*.47,Math.cos(a)*2.5],'#fbce83','emissive','solid',[0,a,.16])})]);
const moonRock=def('moon_rock',[b([2,.63,1.5],[0,.32,0],'#776c9a'),b([1.25,.44,1.15],[-.24,.73,.1],'#a69bbd'),b([.48,.25,.6],[.4,.48,.47],'#b9adce')]);
const castleTurret=def('castle_turret',[b([2.2,4.7,2.2],[0,2.35,0],'#a9a3bb','matte','clay'),b([2.55,.21,2.55],[0,4.75,0],'#d9c6cb'),...[-1,1].flatMap(x=>[-1,1].map(z=>b([.53,.5,.53],[x*.96,5.06,z*.96],'#d9c6cb'))),b([.46,1.08,.12],[0,3.1,1.14],'#493f73'),b([.84,.24,.15],[0,2.55,1.21],'#e5ca91')]);
const castleWall=def('castle_wall',[b([5.8,3.5,.6],[0,1.75,0],'#bdb0bb','matte','clay'),...range(7,i=>b([.51,.52,.69],[-2.64+i*.88,3.68,0],'#e0ccd0')),b([1.7,2.3,.12],[0,1.15,.36],'#785a60','matte','wood'),b([1.84,.13,.16],[0,2.36,.4],'#e0c398')]);
const coral=def('coral_cluster',[b([.36,1.3,.35],[0,.65,0],'#ef7386'),b([.29,.9,.31],[.42,.46,.1],'#ff9e9d'),b([.77,.16,.23],[.3,.68,0],'#ffb297'),b([.28,.8,.28],[-.45,.4,.11],'#ef7982'),b([.65,.16,.21],[-.3,.51,.08],'#fab2ad')]);
const kelp=def('kelp_stem',range(5,i=>b([.23,.53,.2],[Math.sin(i*.85)*.25,.24+i*.45,0],i%2?'#53c5ad':'#379e99','matte','pixel',[0,0,Math.sin(i)*.2])));
const fish=def('reef_fish',[b([.77,.47,.36],[0,0,0],'#ffbf53'),b([.27,.56,.23],[-.55,0,0],'#ff8978'),b([.10,.12,.05],[.23,.08,.20],'#253854'),b([.26,.13,.14],[.04,.3,0],'#ffdf82')]);
export const STORY_DEFS=[clouds,tree,sunflower,tulip,terrain,train,rails,bench,bookshelf,reading_table,window,stall,tower,cafe,bridge,river,sand,palm,roof,fair,skyisland,bookPortal,dunes,cactus,snowPine,icyRidge,starscape,moonRock,castleTurret,castleWall,coral,kelp,fish];
// FNV-1a seeded by scene words and the user's prompt; repeatable seeking/export.
export function storySeed(text){let n=2166136261;for(const c of String(text??'')){n=Math.imul(n^c.charCodeAt(0),16777619)}return n>>>0}
const groups={
 room:['arched_window','reading_table'],library:['bookshelf','reading_table'],cafe:['cafe_front','reading_table'],courtyard:['market_stall','storybook_tree'],
 street:['townhouse','market_stall'],station:['rail_track','teal_train'],train:['teal_train','rail_track'],
 garden:['storybook_tree','park_bench'],meadow:['sunflower','terraced_hill'],forest:['storybook_tree','terraced_hill'],
 hill:['terraced_hill','park_bench'],coast:['shore','palm'],riverside:['river_ribbon','wood_bridge'],rooftop:['rooftop_deck','townhouse'],fair:['festival_arch','market_stall'],sky:['floating_island','cotton_cloud'],desert:['sand_dunes','desert_cactus'],snow:['ice_ridge','snow_pine'],space:['planet_ring','moon_rock'],castle:['castle_turret','castle_wall'],underwater:['coral_cluster','kelp_stem','reef_fish'],temple:['temple_gate','festival_flags'],festival:['festival_flags','market_stall','townhouse'],school:['school_gate','park_bench'],bedroom:['bedroom_shell','arched_window','bed'],stage:['stage_backdrop','stage_platform'],balcony:['balcony_facade'],cityscape:['city_grid','city_tower'],'family-room':['family_shell','reading_table'],arcade:['shop_shell','arcade_counter'],astrology:['astro_canopy','fortune_table'],'bus-stop':['bus_shelter','road_surface']
};
export function buildStorySet(location,seed,setting,action){
 const out=[],scatter=[],day=!['night','blue','rain'].includes(setting),r=(n)=>((Math.imul(seed^(n*7919),1664525)+1013904223)>>>0)/4294967296;
 const put=(id,object,position,scale=1,rotation=[0,0,0])=>out.push({id,object,position,rotation,scale:[scale,scale,scale]});
 const scenic=!['room','bedroom','family-room','library','cafe','arcade','stage','cityscape'].includes(location);
 const flora=(amount,kind='tulip')=>scatter.push({object:kind,count:amount,region:[-8,-12,8,4],avoid:[-2.45,-8,2.45,5],seed:seed>>>0,scale:kind==='sunflower'?[.55,1.12]:[.65,1.4]});
 const landscapes=()=>{put('horizon_hill','terraced_hill',[0,0,0]);for(let i=0;i<3;i++)put('scenic_tree'+i,'storybook_tree',[(i%2?-1:1)*(4.6+i*1.0),0,-6-i*2],.74+r(i)*.42);};
 let deck=0;
 worldDecor(location,seed,put);
 switch(location){
 case 'bedroom':case 'room':put('room_window','arched_window',[0,0,-3]);put('reading_desk','reading_table',[-2.8,0,-1],.84);break;
 case 'family-room':put('family_window','arched_window',[0,0,-3.7],1.02);put('family_table','reading_table',[0,0,-1.0],1.15);break;
 case 'arcade':break;
 case 'stage':break;
 case 'balcony':break;
 case 'cityscape':break;
 case 'astrology':put('fortune_seat','park_bench',[-3.1,0,-2.4],.7);break;
 case 'bus-stop':put('bus_home','townhouse',[-3.9,0,-6.1],1.1);put('bus_tree','storybook_tree',[4.1,0,-5],.88);break;
 case 'library':put('bookcase_left','bookshelf',[-2.4,0,-3.5],1.02);put('bookcase_right','bookshelf',[2.4,0,-3.5],1.02);put('reading_desk','reading_table',[0,0,-.8],.82);break;
 case 'cafe':put('coffee_front','cafe_front',[0,0,-4],1.35);put('cafe_table','reading_table',[2.4,0,-.7],.8);put('cafe_tree','storybook_tree',[-4,0,-4],.78);break;
 case 'courtyard':put('garden_arch','storybook_frame',[0,0,-5]);put('courtyard_stall','market_stall',[3.1,0,-4],.85);put('court_tree','storybook_tree',[-3.6,0,-5],.9);flora(35);break;
 case 'street':for(let i=0;i<3;i++)put('street_home'+i,'townhouse',[(i-1)*3.5,0,-7.8],1.08);put('street_market','market_stall',[-3.9,0,-2.5],.81);put('street_seat','park_bench',[3.1,0,-3],.76);break;
 case 'station':put('station_track','rail_track',[3.4,0,-5]);put('station_train','teal_train',[3.7,3,-5.6],.84,[0,-Math.PI/2,0]);put('station_seat','park_bench',[-2.8,0,-3],.83);put('station_frame','storybook_frame',[0,0,-6],1);break;
 case 'train':deck=3.035;put('running_track','rail_track',[0,0,-3]);put('hero_train','teal_train',[0,deck-.085,-.2]);landscapes();flora(48);break;
 case 'meadow':landscapes();flora(76,'sunflower');flora(40);break;
 case 'forest':landscapes();for(let i=0;i<5;i++)put('forest_tree'+i,'storybook_tree',[(i%2?-1:1)*(3.8+r(i)*1.4),0,-2-i*1.9],1.15+r(i+4)*.32);flora(48);break;
 case 'hill':landscapes();put('overlook_seat','park_bench',[2.5,0,-2],.89);flora(27,'sunflower');break;
 case 'coast':put('shore','shore',[0,0,0]);put('coast_palm_l','palm',[-3.5,0,-3.4],1.25);put('coast_palm_r','palm',[3.9,0,-5.4],.9);break;
 case 'riverside':landscapes();put('river','river_ribbon',[0,0,-4]);put('bridge','wood_bridge',[0,0,0]);deck=.22;flora(28);break;
 case 'rooftop':deck=.12;put('roof','rooftop_deck',[0,0,0]);for(let i=0;i<3;i++)put('roof_city'+i,'townhouse',[(i-1)*4.1,-.7,-8-i%2*2],1.15);break;
 case 'fair':put('fair_gate','festival_arch',[0,0,-4],1.08);put('fair_stall_l','market_stall',[-3.6,0,-4],.85);put('fair_stall_r','market_stall',[3.8,0,-5],1.04);break;
 case 'temple':put('temple_gopuram','temple_gate',[0,0,-6.2],1.33);put('temple_banners','festival_flags',[0,0,-4]);flora(30);break;
 case 'festival':put('festival_banners','festival_flags',[0,0,-3.9]);put('festival_shop_l','market_stall',[-3.7,0,-4],.93);put('festival_shop_r','market_stall',[3.7,0,-5],.95);put('festival_town','townhouse',[0,0,-9],1.1);break;
 case 'school':put('school_building','school_gate',[0,0,-4.5],1.5);put('school_seat','park_bench',[3.2,0,-3]);put('school_tree','storybook_tree',[-3.8,0,-3.9],.8);break;
 case 'desert':put('dune_back','sand_dunes',[0,0,0]);for(let i=0;i<5;i++)put('cactus'+i,'desert_cactus',[(i%2?-1:1)*(3.4+r(i)*2),0,-2-i*1.7],.8+r(i+4)*.44);break;
 case 'snow':put('icy_back','ice_ridge',[0,0,0]);for(let i=0;i<5;i++)put('pine'+i,'snow_pine',[(i%2?-1:1)*(3.5+r(i)*2),0,-3-i*1.7],.8+r(i+4)*.4);break;
 case 'space':put('large_planet','planet_ring',[-3.8,6.3,-15],1.45);for(let i=0;i<5;i++)put('rock'+i,'moon_rock',[(i%2?-1:1)*(3+r(i)*2),0,-2-i*2],.9+r(i+3)*.5);break;
 case 'castle':put('fort_wall','castle_wall',[0,0,-6]);for(const side of [-1,1])put('turret'+(side<0?'l':'r'),'castle_turret',[side*3.4,0,-6.4],1.2);put('court_bench','park_bench',[3,0,-2],.8);flora(28);break;
 case 'underwater':for(let i=0;i<6;i++){put('coral'+i,'coral_cluster',[(i%2?-1:1)*(3.2+r(i)*2),0,-1.8-i*1.5],1.05+r(i+3)*.7);put('kelp'+i,'kelp_stem',[(i%2?1:-1)*(3.6+r(i+3)*2),0,-4-i*1.3],1.3+r(i)*.8)}for(let i=0;i<4;i++)put('fish'+i,'reef_fish',[(i%2?-1:1)*(1+r(i)*4),3.5+r(i+2)*2,-4-i*1.5],.75+r(i)*.4,[0,i%2?Math.PI:0,0]);break;
 case 'sky':put('island','floating_island',[0,0,0]);for(let i=0;i<3;i++)put('sky_cloud'+i,'cotton_cloud',[(i-1)*5,-.8+i*.3,-5-i*1.5],1.2);break;
 default:landscapes();put('garden_bench','park_bench',[3,0,-3],.8);flora(36,'sunflower');flora(34);
 }
 if(scenic&&day&&!['sky','space','underwater','astrology'].includes(location))for(let i=0;i<3;i++)put('day_cloud'+i,'cotton_cloud',[(i-1)*5.6+r(i+17)*1.3,6.3+r(i+10)*2,-17-i*2],1.2+r(i+7)*.52);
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
export const WARDROBES=['railway','mint','amber','violet','coral','navy','forest','tamil-festival'];
export function wardrobeColors(variant,side){
 if(variant==='railway')return {};
 if(variant==='tamil-festival')return side==='girl'?{'e42561':'cf2949','ff6d76':'e2464c','aa185a':'aa1637','461d53':'7f203b','bd1857':'c52240','f73e59':'e13648','ff9923':'ffc043','fff0c5':'fff0c5'}:{'215ac5':'fffdf1','3e9df6':'deded9','193077':'303b5e','20365d':'293550','2981eb':'f3f4f0','fb531c':'e2e3dd','ff7626':'f6f4e9','fff0c5':'ffffff'};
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

// Different original fictional cast designs: seeded once per song and per rig,
// not per shot. Keep skeleton dimensions stable so IK and grounded feet work.
export function castAppearance(seed,side){
 if(seed===undefined)return null;
 const n=storySeed(seed+'|'+side),girl=side==='girl';
 const pick=(arr,salt)=>arr[storySeed(n+salt)%arr.length];
 const tones=[['b87550','e3a170','8c4934'],['d69a6b','ffc48b','a76746'],['a35d41','ce9061','713c30'],['e1a37f','ffd0a7','b97055'],['8e513a','bb7a53','60372b']];
 const hair=[['29202b','443042','6a484c'],['3d271d','573928','895b3a'],['1d1e28','303848','53566c'],['63392c','89563b','b17e57']];
 const [skin,light,shadow]=pick(tones,'skin'),[dark,mid,high]=pick(hair,'hair');
 return {hair:pick(girl?['braids','bob','bun','long']:['swept','crop','quiff','cap'],'cut'),
  outfit:pick(girl?['dress','coat','tunic']:['jacket','hoodie','shirt'],'outfit'),
  accessory:pick(['none','glasses','scarf','hairclip'],'accessory'),headWidth:pick([.92,.98,1.04,1.09],'head'),
  colors:girl?{'dd8658':skin,'ffba86':light,'ce6144':shadow,'351e32':dark,'542836':mid,'713d42':high}:{'ce7349':skin,'f3a673':light,'b4593d':shadow,'251b2a':dark,'43282a':mid,'633633':high}};
}
