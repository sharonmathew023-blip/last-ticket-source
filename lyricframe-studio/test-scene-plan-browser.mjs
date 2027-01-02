// Optional real Chromium QA. npm install --no-save playwright; npx playwright install chromium.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=fileURLToPath(new URL('./',import.meta.url)),dir=resolve(root,'dist');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json'};
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const f=resolve(dir,'.'+pathname);
  if(!f.startsWith(dir+sep))throw Error('invalid path');
  res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'});
  res.end(await readFile(f));
 }catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.TEST=true});
 await page.goto('http://127.0.0.1:'+server.address().port+'/scene-plan.html');
 await page.locator('#previewQuality').selectOption('540');
 await page.locator('#renderLook').selectOption('classic');
 await page.locator('summary').click();
 await page.locator('#sample').click();
 await page.waitForFunction(()=>window.draw&&document.querySelector('#msg').textContent.startsWith('Playing 4 shots'));
 const sample=await page.evaluate(()=>{
  const p=t=>{window.draw(t);return Array.from(document.querySelector('canvas').getContext('2d').getImageData(270,480,1,1).data)};
  window.previousPlayer=window.draw;
  return {before:p(2.999999),after:p(3),afterSeek:(p(5),p(3)),fits:document.documentElement.scrollWidth<=innerWidth};
 });
 assert.deepEqual(sample.before,sample.after);assert.deepEqual(sample.afterSeek,sample.after);assert(sample.fits);
 await page.locator('#json').fill('{"version":999,"shots":[]}');await page.locator('#play').click();
 assert.match(await page.locator('#msg').innerText(),/Unsupported.*Previous preview paused/);
 assert(await page.evaluate(()=>window.draw===window.previousPlayer));
 const aiText=await readFile(resolve(root,'fixtures/ai-scene-plan-v1.json'),'utf8'),fixture=JSON.parse(aiText);
 await page.locator('#lyrics').fill(fixture.lyrics);await page.locator('#json').fill(aiText);await page.locator('#play').click();
 await page.waitForFunction(()=>document.querySelector('#msg').textContent.startsWith('Playing 3 shots'));
 const ai=await page.evaluate(()=>{
  const snap=t=>{window.draw(t);return document.querySelector('canvas').toDataURL()};
  const first=snap(4.1);snap(2.0);const again=snap(4.1);snap(6.3);let disposed=false;
  try{window.previousPlayer(0)}catch(e){disposed=/disposed/.test(e.message)}
  return {repeat:first===again,disposed};
 });
 assert(ai.repeat,'same time must render identical full pixels after seek');assert(ai.disposed,'previous renderer was not released');
 await page.locator('#copy').click();
 assert.match(await page.locator('#promptOutput').inputValue(),/"version":2/);
 assert.equal(await page.locator('#json').inputValue(),aiText);
 await page.locator('#proceduralSample').click();
 await page.waitForFunction(()=>document.querySelector('#msg').textContent.startsWith('Playing 3 shots')&&typeof window.draw.stats==='function');
 const procedural=await page.evaluate(()=>{
  const c=document.querySelector('canvas'),x=c.getContext('2d');
  const snap=t=>{window.draw(t);return c.toDataURL()};
  const pixel=t=>{window.draw(t);return Array.from(x.getImageData(270,480,1,1).data)};
  const a=snap(1),b=snap(4.3),d=snap(7.2),repeat=snap(1);
  return {varied:a!==b&&b!==d&&d!==a,repeat:a===repeat,before:pixel(2.999999),at:pixel(3),before2:pixel(5.999999),at2:pixel(6),cached:window.draw.stats().cachedScenes};
 });
 assert(procedural.varied&&procedural.repeat);
 assert.deepEqual(procedural.before,procedural.at);assert.deepEqual(procedural.before2,procedural.at2);
 assert.deepEqual(procedural.at,[255,220,130,255]);assert(procedural.cached<=2);
 await page.locator('#portalSample').click();
 await page.waitForFunction(()=>document.querySelector('#msg').textContent.startsWith('Playing 2 shots'));
 const cinema=await page.evaluate(()=>{
  const c=document.querySelector('canvas'),x=c.getContext('2d');
  const snap=t=>{window.draw(t);return c.toDataURL()};
  const first=snap(1.1);snap(4.2);const repeat=first===snap(1.1);
  window.draw(2.999999);const a=x.getImageData(0,250,540,710).data;
  window.draw(3);const b=x.getImageData(0,250,540,710).data;
  let sum=0;for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);
  return {repeat,meanDifference:sum/a.length,cache:window.draw.stats().cachedScenes};
 });
 assert(cinema.repeat&&cinema.cache<=2);assert(cinema.meanDifference<5,'visible portal seam: '+cinema.meanDifference);
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('PASS: mobile-sized browser sample, exact cut coverage, deterministic seeking, invalid import, independent AI fixture, resource disposal, prompt-copy separation, v2 material geometry, recurring objects, targeted cut coverage and bounded scene cache, live portal cut and seek stability.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
