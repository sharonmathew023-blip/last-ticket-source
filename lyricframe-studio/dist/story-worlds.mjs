// Architectural stage shapes: each location has a distinct silhouette,
// material palette and depth arrangement, rather than a common green plane.
const b=(size,position,color,material='matte',texture='pixel',rotation=[0,0,0])=>({size,position,color,material,texture,rotation});
const d=(id,boxes)=>({id,boxes}),range=(n,f)=>Array.from({length:n},(_,i)=>f(i)).flat();
const room=(id,wall,side,trim)=>d(id,[
 b([12,13,.32],[0,6.5,-4.8],wall,'matte','clay'),
 b([.25,13,9.5],[-6,6.5,-.20],side,'matte','clay'),b([.25,13,9.5],[6,6.5,-.20],side,'matte','clay'),
 b([12,.30,.45],[0,.16,-4.60],trim,'matte','wood'),b([12,.22,.35],[0,5.7,-4.6],trim),
 ...[-1,1].flatMap(s=>[b([.29,.28,9.35],[s*5.84,.15,-.2],trim,'matte','wood'),b([.31,5.7,.38],[s*5.1,2.85,-4.53],trim,'matte','wood')]),
 b([12,.14,.36],[0,1.35,-4.57],trim,'matte','wood'),b([12,.16,.38],[0,6.1,-4.57],trim),...range(3,i=>b([.08,4.6,.10],[-3.5+i*3.5,8.45,-4.55],trim,'matte','wood'))
]);
export const WORLD_DEFS=[
 room('bedroom_shell','#6c638d','#57577b','#bfa1bb'),
 room('library_shell','#a27c5d','#795f50','#573f36'),
 room('family_shell','#f2d7ad','#c79b75','#8e6241'),
 room('shop_shell','#c298ab','#876c91','#614a75'),
 d('road_surface',[b([5.1,.075,19],[0,.04,-4],'#494854','matte','clay'),...range(12,i=>b([.12,.025,.64],[0,.09,-11+i*1.35],'#f9dba4')), ...[-1,1].flatMap(s=>[b([1.04,.24,19],[s*3.12,.11,-4],'#b9a99c','matte','clay'),b([.13,.10,19],[s*2.58,.14,-4],'#eee0c3')])]),
 d('bus_shelter',[b([3.6,.14,1.85],[0,3.05,0],'#357d8a','metal','pixel'),...[-1,1].flatMap(s=>[b([.15,3.1,.15],[s*1.64,1.55,-.78],'#3b626f','metal'),b([1.58,.12,1.0],[s*.83,2.87,0],'#c6d5db')]),b([3.18,1.70,.09],[0,1.55,-.77],'#9fced1','glass'),b([2.64,.16,.78],[0,.73,-.16],'#cea46e','matte','wood'),b([1.34,.34,.08],[0,2.72,.98],'#f4c957')]),
 d('stage_backdrop',[b([12,5.8,.27],[0,2.9,-.3],'#3c397f'),...range(16,i=>{const a=(i/15-.5)*Math.PI*1.1;return b([.32,4.8,.10],[Math.sin(a)*3.1,Math.cos(a)*1.4+2.0,-.12],i%2?'#b5a5f3':'#efd07c','emissive','solid',[0,0,-a])}),b([1.45,1.45,.15],[0,2.4,.07],'#ffecad','emissive')]),
 d('stage_platform',[b([7.3,.26,4.8],[0,.12,0],'#b58bba','matte','wood'),b([7.55,.16,5.1],[0,.30,0],'#d6b0db'),b([6.8,.22,.68],[0,.1,2.85],'#9a77a2')]),
 d('city_tower',[b([2.15,4.5,2.1],[0,2.25,0],'#374365','matte','clay'),b([2.38,.21,2.31],[0,4.56,0],'#7088a5'),...range(12,i=>b([.48,.39,.06],[(i%2?1:-1)*.55,.65+Math.floor(i/2)*.60,1.08],i%3?'#f9ce78':'#63c0d9','emissive')), ...range(5,i=>b([.06,.39,.49],[1.09,.65+i*.64,0],i%2?'#ffba65':'#7ec4cf','emissive'))]),
 d('city_grid',[b([18,.08,18],[0,.04,-2],'#303a58','matte','clay'),...[-6,0,6].flatMap(x=>[b([1.8,.04,18],[x,.1,-2],'#46516d'),b([18,.04,1.8],[0,.1,x-2],'#46516d'),...range(9,i=>b([.08,.02,.40],[x,.14,-9+i*1.7],'#dfd3b0'))])]),
 d('astro_canopy',[...[-1,1].map(s=>b([.18,3.3,.18],[s*2.2,1.65,-.5],'#825c45','matte','wood')),...range(9,i=>b([.5,.17,2.5],[-2+i*.5,3.4,-.3],i%2?'#d67b57':'#eac77a','matte','weave')),b([4.45,2.4,.18],[0,1.3,-1.48],'#aa805a','matte','wood'),...range(5,i=>b([.59,.74,.08],[-1.5+i*.75,2.20,-1.34],i%2?'#f2c67e':'#f1dfb6'))]),
 d('arcade_counter',[b([4.8,1.15,.8],[0,.58,-.2],'#5a457d'),b([4.9,.2,.95],[0,1.21,-.2],'#e8b0c2'),...range(5,i=>b([.65,.32,.22],[-1.68+i*.84,1.53,-.25],['#ffce70','#79c7d4','#e894b5'][i%3]))]),
 d('balcony_facade',[b([11,5.8,.7],[0,2.9,-.5],'#c5849e','matte','clay'),b([11,.24,.87],[0,3.15,-.05],'#e8b8b0'),...[-3,3].flatMap(x=>[b([1.55,1.6,.15],[x,3.9,-.06],'#6f829e','glass'),b([1.68,.12,.22],[x,3.06,.03],'#ffdbc2')]),b([2.4,2.3,.17],[0,1.2,-.04],'#8d5d7b'),b([3.5,.24,1.7],[0,2.1,.62],'#f4ccb1'),...range(7,i=>b([.1,.72,.15],[-1.58+i*.51,2.56,1.39],'#c99d72','metal')),b([3.5,.14,.18],[0,2.93,1.39],'#f2d0a5')])
];
export const WORLD_STYLE={
 room:{floor:'wood',ground:null,sky:'#51425e'},bedroom:{floor:'wood',ground:'#816778',sky:'#493e65'},library:{floor:'wood',ground:'#906a48',sky:'#615042'},cafe:{floor:'tile',ground:'#b9a198',sky:'#b8a197'},'family-room':{floor:'tile',ground:'#b69573',sky:'#a5856d'},arcade:{floor:'tile',ground:'#777ca2',sky:'#64507c'},
 street:{floor:'asphalt',ground:'#575764'},festival:{floor:'asphalt',ground:'#545461'},station:{floor:'stone',ground:'#b2a29a'},'bus-stop':{floor:'asphalt',ground:'#565e6b'},school:{floor:'stone',ground:'#c7ad8c'},courtyard:{floor:'stone',ground:'#c1a487'},temple:{floor:'tile',ground:'#bfa078',sky:'#f1c1a3'},astrology:{floor:'sand',ground:'#c3a17a'},stage:{floor:'wood',ground:'#a58bb5',sky:'#3c3878'},balcony:{floor:'tile',ground:'#c894a4',sky:'#e2c5d4'},cityscape:{floor:'asphalt',ground:'#303a58',sky:'#202c53'},
 garden:{floor:'grass',ground:'#83b75a'},meadow:{floor:'grass',ground:'#98c968'},forest:{floor:'grass',ground:'#4d8757',sky:'#8db69d'},hill:{floor:'grass',ground:'#94ba72'},coast:{floor:'sand',ground:'#e8c58f'},riverside:{floor:'grass',ground:'#80ad73'},rooftop:{floor:'stone',ground:'#b6a49d'},train:{floor:'wood',ground:null},classroom:{floor:'wood',ground:null},'flower-room':{floor:'wood',ground:null},'paddy-field':{floor:'grass',ground:'#91b87a'},'village-street':{floor:'stone',ground:'#b9a18d'},'village-door':{floor:'stone',ground:'#cfac8a'},fair:{floor:'stone',ground:'#deb27a'},sky:{floor:'grass',ground:null},space:{floor:'stone',ground:'#7776a1'},underwater:{floor:'sand',ground:'#6baea8'},desert:{floor:'sand',ground:'#e7bb75'},snow:{floor:'snow',ground:'#d6e7ed'},castle:{floor:'stone',ground:'#b7a9a8'}
};
export function worldDecor(location,seed,put){
 const side=seed%2?1:-1;
 if(location==='bedroom')put('bedroom_interior','bedroom_shell',[0,0,0]);
 else if(location==='library')put('library_interior','library_shell',[0,0,0]);
 else if(location==='family-room')put('family_interior','family_shell',[0,0,0]);
 else if(location==='arcade')put('shop_interior','shop_shell',[0,0,0]);
 if(['street','festival','bus-stop'].includes(location))put('city_road','road_surface',[0,0,0]);
 if(location==='stage'){put('stage_back','stage_backdrop',[0,0,-4.2]);put('stage_deck','stage_platform',[0,-.34,0]);}
 if(location==='cityscape'){
  put('night_grid','city_grid',[0,0,0]);
  for(let i=0;i<9;i++){const x=(i%3-1)*5.5,z=(Math.floor(i/3)-1)*5.2-3.5;if(i!==4)put('city_block'+i,'city_tower',[x+.92,0,z+.8],.82+(i%3)*.17);}
 }
 if(location==='astrology')put('fortune_canopy','astro_canopy',[0,0,-3.0],1.05);
 if(location==='balcony')put('pink_house','balcony_facade',[0,0,-3.3]);
 if(location==='bus-stop')put('stop_structure','bus_shelter',[side*1.5,0,-3.7]);
 if(location==='arcade')put('arcade_desk','arcade_counter',[0,0,-3.7]);
}
