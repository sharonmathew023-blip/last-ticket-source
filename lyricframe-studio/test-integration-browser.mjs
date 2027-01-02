import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const dist=fileURLToPath(new URL('./dist/',import.meta.url)),mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.ttf':'font/ttf'};
const server=createServer(async(req,res)=>{
 try{const url=new URL(req.url,'http://localhost');const f=resolve(dist,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!f.startsWith(dist.replace(/\/$/,'')+sep))throw Error('invalid path');const data=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]??'application/octet-stream'});res.end(data)}
 catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{window.TEST=true});
 const base='http://127.0.0.1:'+server.address().port;
 await page.goto(base);await page.waitForFunction(()=>window.lyricFrame);
 const fonts=await page.evaluate(()=>[...document.fonts].map(f=>({family:f.family.replace(/["']/g,''),status:f.status})));
 assert.equal(fonts.filter(f=>f.family.startsWith('Lyric')&&f.status==='loaded').length,3,JSON.stringify(fonts));
 assert(await page.locator('#autoDirector').isVisible());
 await page.locator('#lyricInput').fill('0-1 A little light\n1.5-3 മഴയിൽ ഒരു പുഞ്ചിരി');
 await page.locator('#generateBtn').click();await page.waitForFunction(()=>window.lyricFrame.app.cues.length===2);await page.evaluate(()=>window.lyricFrame.seek(1.25));
 await page.locator('#customDirector').click();await page.locator('#directorPrompt').fill('A couple waits at the station at sunset; shot: close-up; camera: push-in');await page.locator('#generateBtn').click();await page.waitForFunction(()=>window.lyricFrame.app.directorMode==='prompt'&&window.lyricFrame.app.promptBlocks.length>0);
 await page.getByRole('link',{name:'Open AI cinematic director'}).click();
 await page.waitForFunction(()=>document.querySelector('#renderLook').value==='balanced');
 await page.locator('#cinemaDemo').click();await page.waitForFunction(()=>window.draw&&document.querySelector('#msg').textContent.startsWith('Playing 6 shots'),{},{timeout:120000});
 const result=await page.evaluate(()=>{
  const c=document.querySelector('canvas'),snap=t=>{window.draw(t);return c.toDataURL()};const a=snap(1.1),b=snap(4.1),d=snap(7.1);return {varied:a!==b&&b!==d,deterministic:a===snap(1.1),mode:window.draw.stats().film,fit:document.documentElement.scrollWidth<=innerWidth}
 });
 assert(result.varied&&result.deterministic&&result.fit);assert.match(result.mode,/HDR|Classic/);
 await page.getByRole('link',{name:'Book transition demo'}).click();await page.waitForFunction(()=>typeof window.draw==='function');
 const book=await page.evaluate(()=>{const c=document.querySelector('canvas'),snap=t=>{window.draw(t);return c.toDataURL()};const a=snap(.8),b=snap(2.8);return a!==b&&a===snap(.8)});
 assert(book);assert.deepEqual(errors,[]);
 console.log('PASS: combined routes, mobile defaults, bundled fonts, Auto/Custom, six-shot scene-plan rendering and deterministic book demo. Renderer:',result.mode);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
