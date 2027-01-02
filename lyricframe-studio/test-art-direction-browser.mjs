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
 await page.locator('#lyricInput').fill('0-2.5 Ride a bright train\n2.5-5 Our hearts dance together\n5-7.5 Read a letter by the window\n7.5-10 The moon watches over us');
 await page.waitForFunction(()=>window.lyricFrame.app.cues.length===4&&!window.lyricFrame.app.dirty);
 await page.locator('#customDirector').click();await page.locator('#directorPrompt').fill('0-2.5 action: joy; location: train; lighting: day; cast: couple; shot: wide; camera: push-in; prop: heart; atmosphere: petals; transition: cut\n2.5-5 action: love; location: meadow; lighting: gold; cast: couple; shot: medium; camera: orbit; prop: flower; atmosphere: petals; transition: morph\n5-7.5 action: reading; location: library; lighting: day; cast: girl; shot: medium; prop: book; atmosphere: dust; transition: portal\n7.5-10 action: hope; location: sky; lighting: night; cast: couple; shot: wide; prop: moon; atmosphere: fireflies; transition: zoom-out');
 await page.locator('#generateBtn').click();await page.waitForFunction(()=>window.lyricFrame.app.directorMode==='prompt'&&!window.lyricFrame.app.dirty&&window.lyricFrame.app.cinemaPlan.shots.length===4);
 assert.match(await page.locator('#rendererBadge').innerText(),/HDR/);
 await mkdir(output,{recursive:true});
 const frame=async(t)=>Buffer.from(await page.evaluate(t=>{window.lyricFrame.renderFrame(t,720,true);return document.querySelector('#videoCanvas').toDataURL('image/png').split(',')[1]},t),'base64');
 const moments=[1.15,3.65,6.15,8.65,2.49,2.50,4.99,5.00],labels=['Train deck','Sunflower meadow','Library','Floating sky','Morph before','Morph at join','Portal before','Portal at join'];
 const sheet=createCanvas(4*320,2*600);const c=sheet.getContext('2d');c.fillStyle='#14141c';c.fillRect(0,0,sheet.width,sheet.height);
 const frames=[];
 for(let i=0;i<moments.length;i++){
  const f=await frame(moments[i]);frames.push(f);await writeFile(resolve(output,'frame-'+i+'.png'),f);const im=await loadImage(f);const x=i%4*320,y=Math.floor(i/4)*600;
  c.drawImage(im,x+6,y+6,308,548);c.fillStyle='#fff5d8';c.font='bold 17px sans-serif';c.fillText(labels[i],x+12,y+580);
 }
 assert.ok(!frames[0].equals(frames[1])&&!frames[1].equals(frames[2])&&!frames[2].equals(frames[3]));
 assert.ok(frames[0].equals(await frame(moments[0])),'seek must reproduce identical actual pixels');
 await page.locator('#autoDirector').click();
 await page.locator('#lyricInput').fill('0-2 A coffee shop waits by the rain\n2-4 Farewell beside the ocean\n4-6 Festival lights brighten the street');
 await page.waitForFunction(()=>window.lyricFrame.app.directorMode==='auto'&&window.lyricFrame.app.cues.length===3&&!window.lyricFrame.app.dirty);
 const other=await frame(1.1);assert.ok(!other.equals(frames[0]));await writeFile(resolve(output,'different-auto-song.png'),other);
 const beforeTake=await page.evaluate(()=>JSON.stringify(window.lyricFrame.app.cinemaRaw));await page.locator('#newTake').click();await page.waitForFunction(()=>window.lyricFrame.app.take===1&&!window.lyricFrame.app.dirty);assert.notEqual(await page.evaluate(()=>JSON.stringify(window.lyricFrame.app.cinemaRaw)),beforeTake);
 await writeFile(resolve(output,'contact-sheet.png'),sheet.toBuffer('image/png'));
 assert.deepEqual(errors,[]);console.log('PASS: rendered four distinct storybook environments and sampled morph/portal boundary frames with deterministic 720p replay.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
