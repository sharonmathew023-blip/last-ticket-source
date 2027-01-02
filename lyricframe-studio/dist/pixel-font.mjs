// Reference-style 3D extruded blocky voxel typography with kinetic pop-in animation.
// Original bitmap alphabet for ASCII + crisp pixelated rasterization for Indic/Unicode scripts.
const rows={
 A:'01110/11011/11011/11111/11011/11011/11011',B:'11110/11011/11011/11110/11011/11011/11110',
 C:'01111/11000/11000/11000/11000/11000/01111',D:'11110/11011/11011/11011/11011/11011/11110',
 E:'11111/11000/11000/11110/11000/11000/11111',F:'11111/11000/11000/11110/11000/11000/11000',
 G:'01111/11000/11000/11011/11011/11011/01111',H:'11011/11011/11011/11111/11011/11011/11011',
 I:'111/010/010/010/010/010/111',J:'00111/00011/00011/00011/11011/11011/01110',
 K:'11011/11011/11110/11100/11110/11011/11011',L:'11000/11000/11000/11000/11000/11000/11111',
 M:'1100011/1110111/1111111/1101011/1100011/1100011/1100011',N:'110011/111011/111011/110111/110111/110011/110011',
 O:'01110/11011/11011/11011/11011/11011/01110',P:'11110/11011/11011/11110/11000/11000/11000',
 Q:'01110/11011/11011/11011/11111/01110/00111',R:'11110/11011/11011/11110/11100/11010/11011',
 S:'01111/11000/11000/01110/00011/00011/11110',T:'11111/00100/00100/00100/00100/00100/00100',
 U:'11011/11011/11011/11011/11011/11011/01110',V:'11011/11011/11011/11011/11011/01110/00100',
 W:'1101011/1101011/1101011/1101011/1111111/1110111/0100010',X:'11011/11011/01110/00100/01110/11011/11011',
 Y:'11011/11011/01110/00100/00100/00100/00100',Z:'11111/00011/00110/01100/11000/11000/11111',
 0:'01110/11011/11011/11011/11011/11011/01110',1:'011/111/011/011/011/011/111',
 2:'11110/00011/00011/00110/01100/11000/11111',3:'11110/00011/00011/01110/00011/00011/11110',
 4:'11011/11011/11011/11111/00011/00011/00011',5:'11111/11000/11000/11110/00011/00011/11110',
 6:'01111/11000/11000/11110/11011/11011/01110',7:'11111/00011/00011/00110/01100/01100/01100',
 8:'01110/11011/11011/01110/11011/11011/01110',9:'01110/11011/11011/01111/00011/00011/11110',
 '.':'0/0/0/0/0/1/1',',':'00/00/00/00/00/01/10','!':'11/11/11/11/00/11/11','?':'1110/0011/0011/0110/0100/0000/0100',
 "'":'11/11/01/00/00/00/00','"':'101/101/101/000/000/000/000',':':'00/11/11/00/11/11/00',';':'00/11/11/00/00/01/10',
 '-':'000/000/000/111/000/000/000','_':'0000/0000/0000/0000/0000/0000/1111','/':'0001/0001/0010/0010/0100/0100/1000',
 '(':'01/10/10/10/10/10/01',')':'10/01/01/01/01/01/10','&':'0110/1001/1010/0100/1011/1001/0111',
 '+':'000/010/010/111/010/010/000','=':'000/000/111/000/111/000/000','%':'11001/11010/00010/00100/01000/01011/10011'
};
const glyphs=Object.fromEntries(Object.entries(rows).map(([k,r])=>[k,r.split('/')]));
const normalized=text=>text.toUpperCase().replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-');
const hasNonLatin=str=>/[^\x00-\x7F]/.test(str);
const cache=new Map();
const indicFonts=[
 ['Lyric Malayalam','NotoSansMalayalam-Bold.ttf'],
 ['Lyric Tamil','NotoSansTamil-Bold.ttf'],
 ['Lyric Devanagari','NotoSansDevanagari-Bold.ttf']
];
const rasterFont='700 28px "Lyric Malayalam", "Lyric Tamil", "Lyric Devanagari", sans-serif';
let fontsReady;
export function preparePixelFonts(){
 if(!fontsReady)fontsReady=(async()=>{
  if(typeof FontFace==='undefined'||!document.fonts)return;
  await Promise.allSettled(indicFonts.map(async([family,file])=>{
   const face=new FontFace(family,'url('+new URL('./fonts/'+file,import.meta.url).href+')',{weight:'700'});
   document.fonts.add(await face.load());
  }));
  cache.clear();measureCtx=undefined;
 })();
 return fontsReady;
}
const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;};

// Reference video dual-theme palettes:
// 'gold': vibrant golden-orange face with deep amber-crimson 3D side (used for Indic/title lines)
// 'coral': crisp white face with punchy red-coral 3D side (used for English/dialogue lines)
const THEMES={
 gold:{
  outline:'#4a140c',
  sideDark:'#8f240e',
  side:'#d44510',
  stops:[[0,'#fff35c'],[.42,'#ffbe1a'],[.78,'#ff7d14'],[1,'#e84a12']]
 },
 coral:{
  outline:'#471219',
  sideDark:'#8e1b26',
  side:'#dc2d3a',
  stops:[[0,'#ffffff'],[.62,'#fff7f7'],[.88,'#ffe3e6'],[1,'#ffd0d6']]
 }
};

function getMask(str,themeName='coral'){
 const text=normalized(str),key=themeName+'|'+text;
 if(cache.has(key))return cache.get(key);
 const ascii=[...text].every(c=>c===' '||glyphs[c]);
 let mask,units,bodyH;
 if(ascii){
  units=[...text].reduce((n,c)=>n+(c===' '?3:glyphs[c][0].length+1),0)-1;units=Math.max(1,units);bodyH=7;
  mask=makeCanvas(units,bodyH);const m=mask.getContext('2d');m.fillStyle='#fff';let x=0;
  for(const c of text){if(c===' '){x+=3;continue;}let g=glyphs[c];for(let y=0;y<7;y++)for(let i=0;i<g[y].length;i++)if(g[y][i]==='1')m.fillRect(x+i,y,1,1);x+=g[0].length+1;}
 }else{
  const probe=makeCanvas(4,4).getContext('2d');probe.font=rasterFont;
  const measured=probe.measureText(str),ascent=Math.ceil(measured.actualBoundingBoxAscent||26),descent=Math.ceil(measured.actualBoundingBoxDescent||8),pad=2;
  bodyH=ascent+descent+pad*2;const width=Math.ceil(measured.width)+pad*2;
  units=width*7/bodyH;mask=makeCanvas(width,bodyH);
  const m=mask.getContext('2d');m.font=rasterFont;m.textBaseline='alphabetic';m.fillStyle='#fff';m.fillText(str,pad,pad+ascent);
  const pixels=m.getImageData(0,0,mask.width,mask.height);for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=pixels.data[i]>115?255:0;m.putImageData(pixels,0,0);
 }
 const theme=THEMES[themeName]||THEMES.coral;
 const layers={};
 for(const [name,color] of [['outline',theme.outline],['sideDark',theme.sideDark],['side',theme.side],['lit',null]]){
  const c=makeCanvas(mask.width,mask.height),cx=c.getContext('2d');cx.drawImage(mask,0,0);cx.globalCompositeOperation='source-in';
  if(name==='lit'){
   const g=cx.createLinearGradient(0,0,0,c.height);
   for(const [stop,col] of theme.stops)g.addColorStop(stop,col);
   cx.fillStyle=g;
  }else cx.fillStyle=color;
  cx.fillRect(0,0,c.width,c.height);layers[name]=c;
 }
 const result={units,mask,bodyH,layers,ascii};
 if(cache.size>360)cache.clear();
 cache.set(key,result);
 return result;
}

let measureCtx;
export function measurePixelText(str){
 const text=normalized(str);
 if([...text].every(c=>c===' '||glyphs[c]))return Math.max(1,[...text].reduce((n,c)=>n+(c===' '?3:glyphs[c][0].length+1),0)-1);
 if(!measureCtx){measureCtx=makeCanvas(2,2).getContext('2d');measureCtx.font=rasterFont;}
 const m=measureCtx.measureText(str),height=Math.ceil(m.actualBoundingBoxAscent||26)+Math.ceil(m.actualBoundingBoxDescent||8)+4;
 return (Math.ceil(m.width)+4)*7/height;
}

const charAnimated=row=>!hasNonLatin(row)&&[...normalized(row)].every(c=>c===' '||glyphs[c])&&normalized(row).length<=14;
const rowUnits=row=>charAnimated(row)?measurePixelText(row):Math.max(measurePixelText(row),row.split(/\s+/).reduce((n,word)=>n+measurePixelText(word),0)+Math.max(0,row.split(/\s+/).length-1)*3);
export function fitPixelLyrics(text,w,scene,t){
 const words=text.trim().split(/\s+/),maxWidth=w*.70,maxHeight=w*.134,minHeight=w*.078;
 function fit(a){
  const row=a.join(' ');let rs=[row],most=rowUnits(row);
  if(most*maxHeight/7>maxWidth&&a.length>1){
   for(let j=1;j<a.length;j++){
    const candidate=[a.slice(0,j).join(' '),a.slice(j).join(' ')],size=Math.max(...candidate.map(rowUnits));
    if(size<most){rs=candidate;most=size;}
   }
  }
  return {rows:rs,height:Math.min(maxHeight,maxWidth*7/Math.max(1,most))};
 }
 let f=fit(words);
 if(f.height<minHeight&&words.length>2){
  let best=null;
  for(let i=1;i<words.length;i++){
   let a=fit(words.slice(0,i)),b=fit(words.slice(i)),score=Math.min(a.height,b.height);
   if(!best||score>best.score)best={i,a,b,score};
  }
  if(best)f=t<scene.start+(scene.end-scene.start)*best.i/words.length?best.a:best.b;
 }
 return f;
}

// Deterministic spring overshoot curve for playful reference-style word/letter pop-in.
function springPop(dt){
 if(dt<=0)return .82;
 if(dt>=.30)return 1;
 const u=dt/.30;
 return Math.max(.82,Math.min(1.06,1-Math.exp(-8.5*u)*Math.cos(u*Math.PI*2.4)));
}

function drawChunk3D(ctx,m,x,y,width,height,unit){
 const edge=Math.max(1.2,unit*.56),depth=Math.max(3,unit*1.25);
 // Deep stepped 3D voxel extrusion + crisp dark border
 for(let step=4;step>=1;step--){
  const frac=step/4,ox=depth*.44*frac,oy=depth*.92*frac;
  for(const [dx,dy] of [[-edge,0],[edge,0],[0,-edge],[0,edge],[-edge,edge],[edge,edge]]){
   ctx.drawImage(m.layers.outline,x+dx+ox,y+dy+oy,width,height);
  }
  ctx.drawImage(step>2?m.layers.sideDark:m.layers.side,x+ox,y+oy,width,height);
 }
 // Crisp face outline
 for(const [dx,dy] of [[-edge,0],[edge,0],[0,-edge],[0,edge],[-edge,-edge],[edge,-edge],[-edge,edge],[edge,edge]]){
  ctx.drawImage(m.layers.outline,x+dx,y+dy,width,height);
 }
 // Bright lit front face
 ctx.drawImage(m.layers.lit,x,y,width,height);
}

export function drawPixelLyrics(ctx,text,t,scene,w,h,style){
 if(!text?.trim())return;
 // Preserve the kinetic Unicode font from main and the chosen caption
 // placement/aspect-ratio fit from the scene-plan director.
 const f=fitPixelLyrics(text,Math.min(w,h*.85),scene,t),unit=f.height/7,rowHeight=f.height+unit*2.9,
  top=style?.placement==='bottom'?h*.90-f.rows.length*rowHeight:Math.max(h*.082,unit*3.6);
 const elapsed=Math.max(0,t-(scene?.start??0));
 ctx.save();
 ctx.imageSmoothingEnabled=false;
 f.rows.forEach((row,rowIdx)=>{
  const indic=hasNonLatin(row);
  // Reference style: Indic/non-Latin or single punchy exclamation words get vibrant gold-orange;
  // regular English dialogue lines get crisp white with coral-red 3D extrusion.
  const themeName=(f.rows.length===2&&rowIdx===0)||indic||(f.rows.length===1&&row.length<=8&&/[!?]$/.test(row))?'gold':'coral';
  const rowWidth=measurePixelText(row)*unit;
  const startX=w*.5-rowWidth*.5,baseY=top+rowIdx*rowHeight;

  // Animate per-word for multi-word rows, or per-character for short ASCII punchlines
  const normalizedRow=normalized(row);
  const canCharAnim=charAnimated(row);
  if(canCharAnim){
   let cursorX=startX;
   [...normalizedRow].forEach((ch,idx)=>{
    if(ch===' '){cursorX+=3*unit;return;}
    const m=getMask(ch,themeName),cw=m.units*unit,chH=f.height;
    const delay=rowIdx*.07+idx*.024,dt=Math.max(0,elapsed-delay);
    const sc=Math.max(.01,springPop(dt));
    const tumble=dt<.24?(1-dt/.24)*((idx%2?1:-1)*.22):0;
    const bob=Math.sin(t*4.6+idx*.55+rowIdx)*unit*.28;
    const cx=cursorX+cw*.5,cy=baseY+chH*.5+bob-(1-Math.min(1,dt/.18))*unit*2.2;
    ctx.save();
    ctx.translate(Math.round(cx),Math.round(cy));
    if(tumble)ctx.rotate(tumble);
    ctx.scale(sc,sc);
    drawChunk3D(ctx,m,-cw*.5,-chH*.5,cw,chH,unit);
    ctx.restore();
    cursorX+=(m.units+1)*unit;
   });
  }else{
   // Word-by-word pop-in for longer English sentences or Indic scripts
   const words=row.split(/\s+/);
   const spaceW=3*unit;
   const widths=words.map(wd=>measurePixelText(wd)*unit);
   const totalW=widths.reduce((a,b)=>a+b,0)+Math.max(0,words.length-1)*spaceW;
   let cursorX=w*.5-totalW*.5;
   words.forEach((wd,idx)=>{
    const m=getMask(wd,themeName),ww=widths[idx],wh=f.height;
    const delay=rowIdx*.08+idx*.045,dt=Math.max(0,elapsed-delay);
    const sc=Math.max(.01,springPop(dt));
    const tilt=dt<.24?(1-dt/.24)*((idx%2?1:-1)*.12):0;
    const bob=Math.sin(t*4.2+idx*.7+rowIdx)*unit*.25;
    const cx=cursorX+ww*.5,cy=baseY+wh*.5+bob-(1-Math.min(1,dt/.18))*unit*2.0;
    ctx.save();
    ctx.translate(Math.round(cx),Math.round(cy));
    if(tilt)ctx.rotate(tilt);
    ctx.scale(sc,sc);
    drawChunk3D(ctx,m,-ww*.5,-wh*.5,ww,wh,unit);
    ctx.restore();
    cursorX+=ww+spaceW;
   });
  }
 });
 ctx.restore();
}
