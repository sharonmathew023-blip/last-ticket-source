// Visual geometry reused from the user's original film, The Last Ticket.
export function referenceModels({root,group,box,rng}){
 const {sin,cos,abs}=Math,pi=Math.PI,sides=[-1,1];
 const gold='ffb628',lemon='ffe879',cream='fff5d9',ink='17253a',dark='111a30',rose='ff304e';
 const cube=(p,x,y,z,w,c)=>box(p,x,y,z,w,w,w,c);
 const pick=a=>a[Math.floor(rng()*a.length)];
 function pixels(p,pattern,x,y,z,size,palette,d=size){
  pattern.forEach((row,j)=>[...row].forEach((k,i)=>{if(palette[k])box(p,x+(i-(row.length-1)/2)*size,y+((pattern.length-1)/2-j)*size,z,size*1.003,size*1.003,d,palette[k])}));
 }
 const love=['.rr.rr.','rwwrrrr','rwrrrrr','srrrrrs','.srrrs.','..srs..','...s...'];
 function heart(p,x,y,z,u,c='ff3050'){pixels(p,love,x,y,z,u,{r:c,w:'ffaba0',s:'d51342'})}
 function ring(p,y,z,R,u,fill,edge){
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){let r=Math.hypot(i,j);if(r<R+.35)box(p,i*u,y+j*u,z,u*1.002,u*1.002,r<R-.65?.13:.21,r<R-.65?fill:edge)}
 }
function detailedCharacter(side,parent=root,wardrobe='railway',appearance=null){
 const girl=side>0,skin=girl?'dd8658':'ce7349',light=girl?'ffba86':'f3a673',shadow=girl?'ce6144':'b4593d',
 hair=girl?'351e32':'251b2a',mid=girl?'542836':'43282a',high=girl?'713d42':'633633',
 suit=girl?'e42561':'215ac5',trim=girl?'ff6d76':'3e9df6',belt=girl?'aa185a':'193077',pants=girl?'461d53':'20365d',
 shoes=girl?'ff9923':'2981eb',sole='fff0c5',black='201523'
 const base=group(parent),hips=group(base),body=group(hips),head=group(body,0,1.606,.015)
 const hairStyle=appearance?.hair||(girl?'braids':'swept'),outfit=appearance?.outfit||(girl?'dress':'jacket');
 // Neck, jacket, sash and seams
 box(body,0,.914,0,.39,.35,.41,shadow)
 box(body,0,.441,0,.862,.907,.543,suit)
 box(body,0,.775,0,.942,.261,.596,trim)
 box(body,0,.079,0,.909,.167,.57,belt)
 box(hips,0,-.018,0,.801,.292,.502,pants)
 if(girl&&outfit==='dress'){
  box(hips,0,.0,0,1.041,.335,.687,'bd1857')
  box(hips,0,-.177,0,1.187,.188,.741,'f73e59')
  box(hips,0,-.252,0,1.197,.058,.751,'ffe064')
  box(hips,0,-.322,0,1.261,.083,.786,'91154b')
  for(let i=-3;i<=3;i++)cube(hips,i*.166,-.141,.369,.063,'ffdc45')
  box(body,0,.161,.025,.944,.118,.61,gold)
  for(let i=0;i<7;i++)box(body,.402-i*.126,.879-i*.109,.361,.314,.142,.151,i%2?'ff9427':'ffba36')
  for(let i=-2;i<=2;i++)cube(body,i*.107,.654+abs(i)*.083,.466,.081,gold)
  cube(body,0,.612,.49,.133,lemon)
 }else if(girl){
  const length=outfit==='coat'?.56:.28;
  box(hips,0,-.10,0,.98,length,.66,suit);
  box(body,0,.5,.31,.11,.68,.052,trim);
  for(let i=0;i<3;i++)cube(body,.1,.3+i*.22,.354,.075,gold);
  box(body,0,.12,.03,.91,.11,.60,trim);
 }else{
  box(body,0,.471,.29,.375,.845,.061,cream)
  for(let s of sides){
   box(body,s*.252,.459,.327,.116,.807,.124,trim)
   box(body,s*.367,.305,.3,.131,.069,.041,belt)
   box(body,s*.278,.823,.311,.234,.192,.186,suit)
   cube(body,s*.227,.281,.407,.05,cream)
  }
  if(outfit==='hoodie'){
   box(body,0,.86,-.28,.71,.33,.35,trim);
   for(const k of sides)box(body,k*.13,.58,.38,.042,.4,.05,cream);
  }else if(outfit==='shirt'){
   for(let i=0;i<4;i++)cube(body,0,.24+i*.19,.34,.058,belt);
  }else{
  box(body,0,.831,.34,.675,.223,.26,'fb531c')
  box(body,-.211,.661,.392,.178,.343,.112,'ff7626',-.26)
  box(body,-.24,.52,.402,.195,.077,.133,cream,-.26)
  box(body,0,.704,.36,.431,.09,.215,'c42a25')
  }
 }
 // A stepped jaw, ears, nose, highlights and rosy cheeks
 box(head,0,.019,0,1.453,1.17,1.193,skin)
 box(head,0,-.039,.409,1.411,.944,.446,light)
 box(head,0,-.517,.037,1.194,.247,1.084,skin)
 box(head,0,-.526,.426,1.147,.182,.354,light)
 box(head,0,-.176,.647,.118,.091,.089,skin)
 box(head,0,-.218,.652,.097,.034,.088,shadow)
 let eyes=[],trails=[],brows=[],closed=[]
 for(const s of sides){
  box(head,s*.76,-.108,0,.183,.32,.263,skin)
  cube(head,s*.81,-.129,.1,.102,shadow)
  if(girl){cube(head,s*.797,-.244,.16,.144,lemon);cube(head,s*.797,-.353,.175,.101,gold)}
  box(head,s*.506,-.245,.638,.227,.105,.029,girl?'fb7463':'e77654')
  const e=group(head,s*.34,-.046,.656)
  box(e,0,0,0,.244,.291,.066,black)
  box(e,0,-.098,.039,.177,.081,.03,'6e3531')
  box(e,-.038,.066,.047,.089,.094,.04,'fffefa')
  cube(e,.057,-.068,.053,.043,'ffd399')
  if(girl)box(e,s*.128,.119,.02,.107,.071,.062,black)
  const brow=group(head,s*.338,.21,.651)
  box(brow,0,0,0,.279,.075,.045,mid)
  brows.push(brow)
  const laugh=group(head,s*.34,-.04,.668)
  for(let k of sides)box(laugh,k*.066,0,0,.205,.079,.052,black,-k*.67)
  closed.push(laugh)
  eyes.push(e)
 }
 if(girl)cube(head,0,.166,.664,.073,'dd1644')
 const mouth=group(head,0,-.385,.653)
 box(mouth,0,0,0,.307,.157,.038,'641922')
 for(let s of sides)box(mouth,s*.162,.061,.001,.068,.119,.041,'6f2529')
 box(mouth,0,.046,.024,.255,.051,.023,cream)
 box(mouth,0,-.064,.027,.177,.057,.024,'fb6773')
 // Layered chunky hair
 box(head,0,.374,-.206,1.579,.783,1.16,hair)
 box(head,0,.627,.024,1.639,.398,1.446,hair)
 box(head,.043,.821,-.039,1.288,.192,1.236,mid)
 for(const s of sides) {
  box(head,s*.712,.316,.18,.191,.557,.917,hair)
  box(head,s*.746,.188,.504,.129,.471,.376,mid)
 }
 if(!girl){
  for(let i=0;i<8;i++){
   let x=-.714+i*.205,h=hairStyle==='crop'?.08:hairStyle==='quiff'?(.16+.3*Math.sin(i*Math.PI/8)**2):[.22,.281,.113,.19,.154,.107,.23,.226][i]
   box(head,x,.515-h/2,.697,.212,h+.209,.179,i%3===0?mid:hair)
   box(head,x,.771+.086*sin(i*3.1+1)+(hairStyle==='quiff'?.16*sin(i*Math.PI/8):hairStyle==='crop'?-.11:0),.539,.211,hairStyle==='crop'?.13:.29,.55,mid)
   if(i%3!==0)box(head,x,.79+.1*cos(i*2),.822,.161,.073,.046,high)
  }
  // The railway cap belongs to rail stories; other outfits keep the styled hair.
  if(wardrobe==='railway'||hairStyle==='cap'){
  box(head,0,.746,-.036,1.72,.46,1.56,'204f99')
  box(head,0,.994,-.047,1.4,.164,1.32,'2379dd')
  box(head,0,.618,0,1.755,.107,1.597,'182b57')
  box(head,0,.698,0,1.764,.048,1.602,gold)
  box(head,0,.555,.873,1.65,.103,.503,'153374')
  box(head,0,.576,1.112,1.538,.067,.057,'357cde')
  for(let s of sides){
   box(head,s*.292,.854,.771,.29,.071,.087,lemon)
   box(head,s*.211,.757,.771,.213,.06,.087,gold)
  }
  cube(head,0,.811,.812,.26,gold)
  box(head,0,.815,.96,.123,.123,.036,cream,.785)
  }
 }else{
  box(head,0,hairStyle==='bob'?.10:-.061,-.475,1.699,hairStyle==='bob'?1.17:1.499,.671,hair)
  for(const s of sides){
   for(let i=0;i<4;i++){
    box(head,s*(.101+.193*i),.592-.084*i,.706,.222,.305,.144,i%3?hair:mid)
    box(head,s*(.101+.193*i),.759-.077*i,.782,.195,.066,.045,high)
   }
   box(head,s*.723,-.157,.32,.109,.686,.334,hair)
   box(head,s*.682,.776,-.14,.349,.303,.732,hair)
   if(hairStyle==='braids'){let braid=group(head,s*.714,-.226,-.493)
   for(let j=0;j<4;j++)cube(braid,s*.06*sin(j*4),-.191-j*.24,.023*j,.389-j*.033,j%2?mid:hair)
   box(braid,0,-1,.09,.293,.152,.321,'ffa423')
   cube(braid,0,-1.162,.116,.24,hair)
   trails.push(braid)
   }else if(hairStyle==='long'){let lock=group(head,s*.64,-.20,-.49);box(lock,0,-.43,0,.39,1.08,.46,hair);box(lock,0,-.83,.12,.29,.39,.30,mid);trails.push(lock)}
  }
  if(hairStyle==='bun'){box(head,0,.79,-.63,.71,.58,.68,mid);box(head,0,1.01,-.63,.56,.20,.54,hair)}
  if(hairStyle==='braids')for(let s of sides){
   box(head,s*.685,.75,-.386,.621,.54,.759,mid)
   box(head,s*.724,.931,-.345,.475,.298,.566,hair)
   box(head,s*.743,.621,.045,.507,.134,.164,'ff5368',-.258*s)
  }
  // A sun-coloured flower and small pearl drops
  if(!appearance||appearance.accessory==='hairclip'){const flower=group(head,.706,.524,.728)
  for(let i=0;i<5;i++)cube(flower,.176*sin(i*1.257),.176*cos(i*1.257),0,.202,i%2?'ffb01b':'ffdb44')
  cube(flower,0,0,.102,.202,rose)
  for(let i=0;i<4;i++)cube(head,.85,.346-i*.103,.489-i*.068,.122,cream)}
 }
 if(appearance?.accessory==='glasses'){for(const s of sides){const x=s*.34;for(const y of [-.20,.12])box(head,x,y,.735,.38,.035,.04,ink);for(const dx of [-.18,.18])box(head,x+dx,-.04,.735,.035,.33,.04,ink)}box(head,0,-.035,.735,.33,.04,.04,ink)}
 if(appearance?.accessory==='scarf'){box(body,0,.85,.33,.74,.18,.18,trim);box(body,.26,.62,.38,.19,.37,.10,trim)}
 if(appearance?.headWidth&&head.scale?.set)head.scale.set(appearance.headWidth,1,1);
 // Two arms and two legs, each with its own functioning joint
 const limbs=sides.map(s=>{
  const arm=group(body,s*.502,.736,.015),fore=group(arm,0,-.487),hand=group(fore,0,-.414)
  box(arm,0,-.165,0,.341,.531,.45,suit)
  box(arm,0,-.29,0,.354,.099,.46,trim)
  box(arm,0,-.426,0,.298,.228,.353,girl?skin:suit)
  box(fore,0,-.141,0,.289,.397,.331,girl?light:suit)
  box(fore,0,-.279,0,.311,.099,.354,girl?gold:cream)
  if(girl)box(fore,0,-.18,0,.299,.052,.343,rose)
  box(hand,0,-.049,0,.324,.329,.358,light)
  box(hand,-s*.147,.009,.108,.133,.152,.179,skin)
  const thigh=group(hips,s*.221,0,0),shin=group(thigh,0,-.513),foot=group(shin,0,-.501)
  box(thigh,0,-.248,0,.368,.594,.441,pants)
  box(shin,0,-.19,0,.352,.486,.43,pants)
  box(shin,0,-.319,0,.375,.123,.46,girl?'982955':'395988')
  box(shin,0,-.444,0,.318,.208,.385,cream)
  box(foot,0,-.048,.083,.422,.232,.609,shoes)
  box(foot,0,-.16,.1,.449,.081,.64,sole)
  box(foot,0,-.091,.323,.431,.098,.194,cream)
  for(let n=0;n<2;n++)box(foot,0,.071,.174+n*.098,.239,.027,.043,cream)
  return {s,arm,fore,hand,thigh,shin,foot}
 })
 // A second, closed-mouth expression for the first beats and her mock scowl
 const pout=group(head,0,-.364,.651)
 box(pout,0,.02,0,.264,.054,.048,'722039')
 for(const s of sides)box(pout,s*.129,-.018,0,.058,.071,.04,'722039')
 const blush=group(head)
 for(let s of sides)for(let k=-1;k<=1;k++)box(blush,s*.487+.064*k,-.244,.661,.032,.093,.028,'f04258',-.36)
 const baby=group(head)
 box(baby,0,-.385,.728,.352,.219,.125,'ffecce')
 cube(baby,0,-.419,.796,.17,girl?'ff6389':'56ccfd')
 const bag=group(body)
 box(bag,0,.472,-.448,.958,.997,.39,girl?'ecb511':'c94630')
 for(let s of sides)box(bag,s*.343,.556,.345,.112,.745,.12,'fdc446')
 const stub=group(body,-.244,.457,.43)
 if(!girl){
  const pass=box(stub,0,0,0,.285,.188,.04,cream,-.16)
  stub.userData.paper=pass
  box(stub,0,.021,.022,.177,.023,.017,ink,-.16)
  box(stub,0,-.064,.041,.301,.115,.076,'2c88f1')
 }
 baby.visible=false;bag.visible=false;stub.visible=false;blush.visible=false;pout.visible=false;
 return {q:base,hips,torso:body,head,arms:limbs.map(({s,arm,fore,hand})=>({s,upper:arm,fore,hand})),legs:limbs.map(({s,thigh,shin,foot})=>({s,thigh,shin,foot})),smile:mouth,frown:pout,eyes,brows,closed,trails,blush,baby,bag,stub,girl,reference:true};
}

function detailedLocomotive(parent=root){
 let p=group(parent)
 const red='08868b',red2='15c2bd',metal='21374b',teal='144460',edge='15314c'
 // Polished timber stage and layered cab roof
 box(p,0,-.16,-.86,5.15,.25,4.04,teal)
 for(let j=0;j<16;j++) box(p,0,-.048,1.055-j*.254,5.06,.096,.248,pick(['e48240','fbac57','f99e51','e8904f','f4a457']))
 box(p,0,-.128,-.85,5.22,.082,4.14,gold)
 box(p,0,-.239,-.86,5.25,.115,4.18,'0f3447')
 box(p,0,-.32,-.84,5.06,.075,4.05,'288494')
 box(p,0,-1.54,-.98,4.46,2.42,3.63,edge)
 box(p,0,-1.54,.813,4.44,2.34,.13,red)
 // Split glass with stepped reflections
 for(const s of sides){
  let x=s*1.07
  box(p,x,-.98,.894,1.95,1.23,.21,'0c586f')
  box(p,x,-.98,.96,1.81,1.13,.15,gold)
  box(p,x,-.98,1.02,1.72,1.04,.118,ink)
  box(p,x,-1,1.076,1.59,.90,.06,'246277')
  box(p,x,-1.19,1.114,1.59,.49,.02,'3b8da0')
  for(let i=0;i<6;i++){
   box(p,x-.41+i*.102,-1.37+i*.14,1.131,.22,.14,.022,i<3?'74c6cb':'478da3')
   box(p,x-.1+i*.102,-1.37+i*.14,1.131,.065,.14,.02,i<3?'62afbc':'3d8195')
  }
  box(p,x,-1.56,1.04,1.97,.077,.31,'ffb223')
  box(p,s*2.11,-1.43,.99,.18,2.13,.24,red2)
  box(p,s*2.19,-1.8,.956,.061,1.49,.175,gold)
  for(let i=0;i<4;i++)cube(p,s*(.48+i*.57),-.218,1.243,.055,'79b4ac')
  // Winding gold stripes, headlamps
  for(let i=0;i<2;i++)box(p,s*1.45,-1.78-i*.18,.928,1.43,.09,.1,i?gold:lemon)
  const lamp=group(p,1.68*s,-2.058,1.36)
  box(lamp,0,0,-.19,.64,.59,.66,edge)
  ring(lamp,0,.14,3,.104,'ffda57','95502d')
  ring(lamp,0,.225,2,.117,'fffdda','ffbd34')
  box(lamp,0,0,.344,.28,.28,.096,'ffffec')
  // Wheels and buffers
  for(let k=0;k<3;k++){
   let wh=group(p,s*1.73,-2.99,1-k*1.6);wh.rotation.y=s*pi/2
   ring(wh,0,0,4,.164,red,metal)
   cube(wh,0,0,.129,.19,gold)
   box(p,1.39*s,-3.13,.58-k*1.6,.42,1.04,.94,dark)
  }
  box(p,s*2.22,-2.48,-.16,.26,.19,3.96,metal)
 }
 box(p,0,-2.58,.045,4.82,.33,3.4,edge)
 box(p,0,-2.53,1.72,4.85,.24,.19,red2)
 box(p,0,-2.391,1.62,4.83,.062,.33,lemon)
 box(p,0,-2.778,1.54,4.44,.19,.42,dark)
 for(let i=-8;i<=8;i++){
  let f=abs(i)/8
  box(p,i*.225,-3.122,1.93-.4*f,.154,.81-.15*f,.28,i%2?'077585':red2,-i*.018)
 }
 box(p,0,-3.5,1.94,4.07,.12,.26,edge)
 for(let s of sides){
  let q=group(p,s*1.77,-2.744,1.963)
  box(q,0,0,-.21,.34,.33,.59,'172138')
  ring(q,0,0,2,.135,'2c3f50',dark)
  cube(q,0,.012,.113,.15,'739097')
  for(let i=0;i<3;i++)cube(p,s*(1+i*.27),-2.529,1.837,.076,'fff09f')
 }
 // Stepped brass boiler door
 box(p,0,-1.801,1.336,1.57,1.48,.834,teal)
 ring(p,-1.787,1.802,7,.129,'1c5562','102837')
 ring(p,-1.787,1.89,6,.139,'295163','317686')
 ring(p,-1.787,2.003,5,.147,'122f45',gold)
 ring(p,-1.787,2.091,4,.141,'11354c','9c5c25')
 // Mail slot and fluted wings
 for(let s of sides){
  for(let k=0;k<3;k++)box(p,s*(1.15+.066*k),-1.32+.14*k,1.375,.51+.145*k,.081,.2,k===1?gold:lemon)
  for(let j=0;j<6;j++)cube(p,s*(.34+.308*j),-.377,1.124,.07,lemon)
 }
 box(p,0,-1.68,2.18,1.64,.164,.09,ink)
 heart(p,0,-1.63,2.24,.084)
 
 for(let i=0;i<12;i++)cube(p,.843*sin(i*pi/6),-1.787+.843*cos(i*pi/6),2.017,.081,lemon)
 for(let s of sides){
  // Side exhausts emerge at the rear edge of the roof.
  let q=group(p,s*2.195,0,-2.52)
  box(q,0,.429,0,.397,1,.402,ink)
  box(q,0,.08,0,.614,.152,.613,teal)
  box(q,0,.716,0,.447,.11,.45,gold)
  box(q,0,.953,0,.516,.217,.516,'204651')
  box(q,0,1.097,0,.653,.115,.655,ink)
  box(q,0,1.166,0,.594,.052,.589,gold)
  box(q,0,1.203,0,.43,.028,.433,dark)
 }

 for(let j=0;j<2;j++){
  const q=group(p,0,-1.56,-5.5-j*4.96)
  box(q,0,-.26,0,4,2.75,4.68,j%2?red:'f57b28')
  box(q,0,.504,0,4.1,1.256,4.68,cream)
  box(q,0,1.22,0,4.31,.33,4.87,teal)
  box(q,0,1.43,0,3.82,.19,4.87,'30898e')
  for(const s of sides)for(let i=-1;i<=1;i++)box(q,s*2.05,.515,i*1.46,.052,.836,1.23,'275267')
 }
 return p;
}

return {detailedCharacter,detailedLocomotive};
}
