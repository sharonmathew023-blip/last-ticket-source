// Original block-letter alphabet for the generated video. No external game font.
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
const cache=new Map();
const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;};
function getMask(str){
 const text=normalized(str);
 if(cache.has(text))return cache.get(text);
 const ascii=[...text].every(c=>c===' '||glyphs[c]);
 let mask,units,bodyH;
 if(ascii){
  units=[...text].reduce((n,c)=>n+(c===' '?3:glyphs[c][0].length+1),0)-1;units=Math.max(1,units);bodyH=7;
  mask=makeCanvas(units,bodyH);const m=mask.getContext('2d');m.fillStyle='#fff';let x=0;
  for(const c of text){if(c===' '){x+=3;continue;}let g=glyphs[c];for(let y=0;y<7;y++)for(let i=0;i<g[y].length;i++)if(g[y][i]==='1')m.fillRect(x+i,y,1,1);x+=g[0].length+1;}
 }else{
  const probe=makeCanvas(4,4).getContext('2d');probe.font='900 25px sans-serif';
  const measured=probe.measureText(str),ascent=Math.ceil(measured.actualBoundingBoxAscent||24),descent=Math.ceil(measured.actualBoundingBoxDescent||8),pad=2;
  bodyH=ascent+descent+pad*2;const width=Math.ceil(measured.width)+pad*2;
  units=width*7/bodyH;mask=makeCanvas(width,bodyH);
  const m=mask.getContext('2d');m.font='900 25px sans-serif';m.textBaseline='alphabetic';m.fillStyle='#fff';m.fillText(str,pad,pad+ascent);
  const pixels=m.getImageData(0,0,mask.width,mask.height);for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=pixels.data[i]>125?255:0;m.putImageData(pixels,0,0);
 }
 const layers={};for(const [name,color] of [['outline','#30223e'],['side','#9d4450'],['lit','#fff7b8']]){
  const c=makeCanvas(mask.width,mask.height),cx=c.getContext('2d');cx.drawImage(mask,0,0);cx.globalCompositeOperation='source-in';
  if(name==='lit'){const g=cx.createLinearGradient(0,0,0,c.height);g.addColorStop(0,'#fff8b0');g.addColorStop(.48,'#fff3d5');g.addColorStop(.52,'#ffe18a');g.addColorStop(1,'#ffb94e');cx.fillStyle=g;}else cx.fillStyle=color;
  cx.fillRect(0,0,c.width,c.height);layers[name]=c;
 }
 const result={units,mask,bodyH,layers};if(cache.size>300)cache.clear();cache.set(text,result);return result;
}
let measureCtx;
export function measurePixelText(str){
 const text=normalized(str);
 if([...text].every(c=>c===' '||glyphs[c]))return Math.max(1,[...text].reduce((n,c)=>n+(c===' '?3:glyphs[c][0].length+1),0)-1);
 if(!measureCtx){measureCtx=makeCanvas(2,2).getContext('2d');measureCtx.font='900 25px sans-serif';}
 const m=measureCtx.measureText(str),height=Math.ceil(m.actualBoundingBoxAscent||24)+Math.ceil(m.actualBoundingBoxDescent||8)+4;
 return (Math.ceil(m.width)+4)*7/height;
}
export function fitPixelLyrics(text,w,scene,t){
 const words=text.trim().split(/\s+/),maxWidth=w*.78,maxHeight=w*.126,minHeight=w*.076;
 function fit(a){const row=a.join(' ');let rs=[row],most=measurePixelText(row);if(most*maxHeight/7>maxWidth&&a.length>1){
   for(let j=1;j<a.length;j++){const candidate=[a.slice(0,j).join(' '),a.slice(j).join(' ')],size=Math.max(...candidate.map(measurePixelText));if(size<most){rs=candidate;most=size;}}
  }return {rows:rs,height:Math.min(maxHeight,maxWidth*7/Math.max(1,most))};}
 let f=fit(words);if(f.height<minHeight&&words.length>2){let best=null;for(let i=1;i<words.length;i++){let a=fit(words.slice(0,i)),b=fit(words.slice(i)),score=Math.min(a.height,b.height);if(!best||score>best.score)best={i,a,b,score};}
 if(best)f=t<scene.start+(scene.end-scene.start)*best.i/words.length?best.a:best.b;}
 return f;
}
export function drawPixelLyrics(ctx,text,t,scene,w,h,style){
 if(!text)return;const f=fitPixelLyrics(text,Math.min(w,h*1.1),scene,t),unit=f.height/7,rowHeight=f.height+unit*2.5,top=style?.placement==='bottom'?h*.90-f.rows.length*rowHeight:h*.085;
 ctx.save();ctx.imageSmoothingEnabled=false;
 f.rows.forEach((row,i)=>{
  const m=getMask(row),width=m.units*unit,height=f.height,x=Math.round(w*.5-width*.5),y=Math.round(top+i*rowHeight),edge=Math.max(1,unit*.58),extrude=Math.max(2,unit*.85);
  for(let z=0;z<=2;z++)for(const [dx,dy] of [[-edge,0],[edge,0],[0,-edge],[0,edge],[-edge,-edge],[edge,edge],[-edge,edge],[edge,-edge]])ctx.drawImage(m.layers.outline,x+dx+z*extrude*.34,y+dy+z*extrude*.66,width,height);
  ctx.drawImage(m.layers.side,x+extrude*.55,y+extrude*1.17,width,height);
  ctx.drawImage(m.layers.lit,x,y,width,height);
 });
 ctx.restore();
}
