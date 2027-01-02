import {story as festivalStory} from './test-story-fixture.mjs';
// The artifact is generated from actual app renderer frames and synthetic text,
// not reference images or fabricated screenshots. No protected audio is used.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {chromium} from 'playwright';
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas');
const root=fileURLToPath(new URL('./dist/',import.meta.url)),output=fileURLToPath(new URL('./qa-art/',import.meta.url));
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.ttf':'font/ttf'};
const server=createServer(async(req,res)=>{
 try{const u=new URL(req.url,'http://localhost'),f=resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root.replace(/\/$/,'')+sep))throw Error('invalid path');const data=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]??'application/octet-stream'});res.end(data)}
 catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{window.TEST=true});
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.lyricFrame?.app.cinemaPlan);
 await page.locator('#renderLook').selectOption('film');

 const places=['bedroom','street','library','coast','temple','stage','cityscape','forest'];
 await page.locator('#lyricInput').fill('0-24 Original world comparison');
 await page.waitForFunction(()=>!window.lyricFrame.app.dirty&&window.lyricFrame.app.duration===24);
 await page.locator('#customDirector').click();
 await page.locator('#directorPrompt').fill(places.map((place,i)=>`${i*3}-${(i+1)*3} action: reflect; location: ${place}; lighting: day; shot: wide; cast: ${place==='cityscape'?'none':'boy'}; camera: static; prop: none; atmosphere: none; transition: cut`).join('\n'));
 await page.locator('#generateBtn').click();await page.waitForFunction(()=>window.lyricFrame.app.cinemaPlan?.shots.length===8&&!window.lyricFrame.app.dirty);
 const plan=await page.evaluate(()=>window.lyricFrame.app.cinemaPlan);
 assert.equal(new Set(plan.shots.map(s=>s.floorStyle+'|'+s.ground)).size,8);
 const sheet=createCanvas(4*260,2*480),c=sheet.getContext('2d');c.fillStyle='#15151d';c.fillRect(0,0,sheet.width,sheet.height);
 const signatures=[];
 for(let i=0;i<places.length;i++){
  const data=await page.evaluate(t=>{window.lyricFrame.renderFrame(t,540,true);return document.querySelector('#videoCanvas').toDataURL('image/png').split(',')[1]},i*3+1.2);
  const img=await loadImage(Buffer.from(data,'base64')),x=i%4*260,y=Math.floor(i/4)*480;
  c.drawImage(img,x+4,y+4,252,448);c.fillStyle='#fff3dd';c.font='bold 16px sans-serif';c.fillText(places[i]+' · '+plan.shots[i].floorStyle,x+8,y+470);
  // Compare frame content with the caption band excluded. Different physical
  // sets must actually generate substantially different screen pixels.
  const probe=createCanvas(64,112),pc=probe.getContext('2d');pc.drawImage(img,0,0,64,112);signatures.push(pc.getImageData(0,30,64,80).data);
 }
 for(let i=0;i<signatures.length;i++)for(let j=i+1;j<signatures.length;j++){
  let sum=0;const a=signatures[i],b=signatures[j];for(let k=0;k<a.length;k+=4)sum+=Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]);assert.ok(sum/(a.length/4*3)>8,'locations must differ visually: '+places[i]+' vs '+places[j]);
 }
 await mkdir(output,{recursive:true});await writeFile(resolve(output,'location-architecture-sheet.png'),sheet.toBuffer('image/png'));
 assert.match(await page.locator('#rendererBadge').innerText(),/HDR/);
 assert.deepEqual(errors,[]);console.log('PASS: eight genuinely different rendered locations, measured outside caption band.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
