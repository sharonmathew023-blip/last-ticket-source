import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {SCENES} from './dist/director.mjs';
import {createRenderer} from './dist/renderer.mjs';
import {fitPixelLyrics,measurePixelText} from './dist/pixel-font.mjs';
// Exercise the real scene geometry and CPU projection math with a canvas
// double. This verifies paths and scene modes, not the visual pixel output.
let fills=0;
const gradient={addColorStop(){}};
const ctx=new Proxy({
 createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
 fill:()=>{fills++},fillRect:()=>{fills++},
 measureText:s=>({width:[...s].length*16,actualBoundingBoxAscent:24,actualBoundingBoxDescent:8}),
 getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})
},{get:(o,k)=>k in o?o[k]:(()=>{})});
const canvas=()=>({width:450,height:800,style:{},getContext:type=>type==='2d'?ctx:null});
globalThis.window=globalThis;
globalThis.document={createElement:()=>canvas()};
vm.runInThisContext(fs.readFileSync(new URL('./dist/three.js',import.meta.url),'utf8'));
const c=canvas(),modes=[],r=createRenderer(c,m=>modes.push(m));
assert.equal(r.mode,'CPU 3D','Detailed geometry must initialize without WebGL');
for(const style of ['railway','city','valley'])for(const [key,s] of Object.entries(SCENES)){
 const before=fills;
 r.draw(1,{...s,key,start:0,end:2,text:key==='instrumental'?'':'SAMPLE LYRIC'},style,null,450);
 assert.equal(r.mode,'CPU 3D',style+' '+key+' must not fall back to 2.5D');
 assert.ok(fills>before);
 assert.equal(c.height,800);
}
for(const w of [450,720,1080])for(const t of [0.1,1.9]){
 const f=fitPixelLyrics('This is a longer example of timestamped text',w,{start:0,end:2},t);
 assert.ok(f.rows.length<=2);
 assert.ok(f.rows.every(s=>measurePixelText(s)*f.height/7<=w*.78+.001));
}
r.dispose();
console.log('PASS: all 57 world/scene combinations use CPU 3D, plus pixel-font layout at preview, HD, and Full HD sizes.');
