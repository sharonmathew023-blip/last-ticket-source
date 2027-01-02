import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {drawPixelLyrics,fitPixelLyrics} from './dist/pixel-font.mjs';
import {recurringMatchPose} from './dist/scene-plan-camera.mjs';
import {captionAt} from './dist/scene-plan.mjs';

// Track transformed glyph rectangles, including all extrusion layers. This is
// a geometry test, not proof of device font availability or GPU rendering.
let bounds=[];
function context(output=false){
 let m=[1,0,0,1,0,0],stack=[];
 const transform=(a,b,c,d,e,f)=>{const [A,B,C,D,E,F]=m;m=[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F]};
 return {
  save(){stack.push(m.slice())},restore(){m=stack.pop()},
  translate(x,y){transform(1,0,0,1,x,y)},scale(x,y){transform(x,0,0,y,0,0)},
  rotate(r){transform(Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0)},
  fillRect(){},fillText(){},putImageData(){},createLinearGradient(){return {addColorStop(){}}},
  measureText(s){return {width:[...s].length*18,actualBoundingBoxAscent:25,actualBoundingBoxDescent:7}},
  getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)}},
  drawImage(im,x,y,w,h){if(!output||!Number.isFinite(w))return;for(const xx of [x,x+w])for(const yy of [y,y+h])bounds.push([m[0]*xx+m[2]*yy+m[4],m[1]*xx+m[3]*yy+m[5]])}
 };
}
globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>context()})};
const cue={start:0,end:2},sample=['HELLO!','A little light in the night','മഴയിൽ ഒരു പുഞ്ചിരി','நீ என் மகிழ்ச்சி','A very long line of words that should divide into two readable rows instead of shrinking all the letters'];
for(const [w,h] of [[360,640],[720,1280],[1080,1920],[1280,720],[720,720],[720,900]]){
 for(const text of sample)for(const t of [0,.06,.13,.28,.9,1.6,1.99])for(const placement of ['top','bottom']){
  bounds=[];drawPixelLyrics(context(true),text,t,cue,w,h,{placement});
  assert.ok(bounds.length,'caption at exact cue start must be visible');
  assert.ok(bounds.every(([x,y])=>x>=w*.1-1&&x<=w*.9+1&&y>=0&&y<=h),JSON.stringify({text,t,w,h,placement,min:Math.min(...bounds.map(p=>p[0])),max:Math.max(...bounds.map(p=>p[0]))}));
  assert.ok(bounds.every(([,y])=>placement==='top'?y<h*.5:y>h*.5),JSON.stringify({text,t,w,h,placement,minY:Math.min(...bounds.map(p=>p[1])),maxY:Math.max(...bounds.map(p=>p[1]))}));
  assert.ok(fitPixelLyrics(text,Math.min(w,h*.85),cue,t).rows.length<=2);
 }
}
bounds=[];drawPixelLyrics(context(true),'',1,cue,360,640);assert.equal(bounds.length,0);
assert.equal(captionAt([{...cue,text:'HELLO'},{start:3,end:4,text:'WORLD'}],2.5),null);
globalThis.window=globalThis;
vm.runInThisContext(fs.readFileSync(new URL('./dist/three.js',import.meta.url),'utf8'));
const T=globalThis.THREE,localCenter=new T.Vector3(.15,.4,.2),matchRadius=1.4;
function project(position,rotation,scale,aspect){
 const group=new T.Group();group.position.set(...position);group.rotation.set(...rotation);group.scale.setScalar(scale);
 const p=recurringMatchPose(T,{group,matchCenter:localCenter,matchRadius},aspect);
 const cam=new T.PerspectiveCamera(p.fov,aspect,.01,320);cam.position.copy(p.position);cam.quaternion.copy(p.quaternion);cam.updateMatrixWorld(true);
 return [localCenter,new T.Vector3(-.4,.3,.3),new T.Vector3(.4,.6,.2)].map(v=>group.localToWorld(v.clone()).project(cam).toArray().slice(0,2));
}
for(const aspect of [9/16,16/9,1,4/5]){
 const a=project([1,2,-3],[.3,.6,.1],.65,aspect),b=project([-3,.2,10],[-.5,1.2,-.2],2.2,aspect);
 for(let i=0;i<a.length;i++)for(let j=0;j<2;j++)assert.ok(Math.abs(a[i][j]-b[i][j])<1e-7,'recurring prop screen projection jumps');
}
const main=fs.readFileSync(new URL('./dist/index.html',import.meta.url),'utf8');assert.doesNotMatch(main,/Open AI cinematic director|Try book match transition|Visual world/);assert.match(main,/id="scenePlanInput"/);
assert.ok(!fs.existsSync(new URL('./pixel-font.mjs',import.meta.url))&&!fs.existsSync(new URL('./renderer.mjs',import.meta.url)));
console.log('PASS: unified Studio navigation, exact caption start/gaps, Latin/Indic geometry, top/bottom placement, safe margins and recurring object match projection in all four aspect ratios.');
