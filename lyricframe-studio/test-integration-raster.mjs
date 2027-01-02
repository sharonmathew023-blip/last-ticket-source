// Optional verification: npm install --no-save @napi-rs/canvas
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const {createCanvas,GlobalFonts}=createRequire(import.meta.url)('@napi-rs/canvas');
for(const name of ['Malayalam','Tamil','Devanagari'])assert.ok(GlobalFonts.registerFromPath(fileURLToPath(new URL('./dist/fonts/NotoSans'+name+'-Bold.ttf',import.meta.url)),'Lyric '+name));
globalThis.document={createElement:()=>createCanvas(1,1)};
const {drawPixelLyrics}=await import('./dist/pixel-font.mjs');let samples=0;
for(const [w,h] of [[360,640],[720,1280],[1280,720],[1080,1920],[720,900],[720,720]])for(const text of ['A light along the road','മഴയിൽ ഒരു പുഞ്ചിരി','நீ என் மகிழ்ச்சி','तुम मेरी रोशनी हो','A very long line of words that should divide into two readable rows instead of shrinking all the letters'])for(const t of [0,.13,.8,1.8])for(const placement of ['top','bottom']){
 const c=createCanvas(w,h),ctx=c.getContext('2d');drawPixelLyrics(ctx,text,t,{start:0,end:2},w,h,{placement});
 const pixels=ctx.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pixels[4*(y*w+x)+3]>10){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 assert.ok(x1>=0&&x0>=w*.1-1&&x1<=w*.9&&y0>=0&&y1<h,JSON.stringify({w,h,text,t,placement,x0,x1,y0,y1}));samples++;
}
console.log('PASS:',samples,'native canvas Latin/Malayalam/Tamil/Hindi raster samples with real bundled fonts.');
