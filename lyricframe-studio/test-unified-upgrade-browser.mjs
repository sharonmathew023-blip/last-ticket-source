import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
import {timedPrompt,lyrics} from './test-unified-upgrade.mjs';
const root=resolve('dist'),mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.ttf':'font/ttf'};
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root+'/'))throw Error('bad path');res.writeHead(200,{'content-type':mime[extname(path)]??'application/octet-stream'});res.end(await fs.readFile(path))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:412,height:846},isMobile:true,hasTouch:true,acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{window.TEST=true});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>window.lyricFrame?.app?.cinemaPlan);
 await page.locator('#customDirector').click();
 // The full user-shot-shaped test uses original test lyrics (no external track).
 await page.locator('#lyricInput').fill(lyrics);await page.locator('#directorPrompt').fill(timedPrompt);await page.locator('#generateBtn').click();
 await page.waitForFunction(()=>window.lyricFrame.app.cinemaPlan.shots.length===23&&!window.lyricFrame.app.dirty);
 assert.match(await page.locator('#rendererBadge').innerText(),/HDR/);
 const dir=process.env.SHOT_DIR||'/tmp/lyricframe-unified-shots';await fs.mkdir(dir,{recursive:true});
 for(const [label,t] of [['room',1.4],['sky',9.4],['coast',12.5],['train',20.4],['fair',30.3],['moon',35.1]]){
  const shot=await page.evaluate(t=>{const l=window.lyricFrame;l.seek(t);return {png:document.querySelector('#videoCanvas').toDataURL(),film:l.cinema()?.film,error:document.querySelector('#promptError').textContent}},t);
  assert.match(shot.film,/HDR/);assert.equal(shot.error,'');
  await fs.writeFile(dir+'/'+label+'.png',Buffer.from(shot.png.split(',')[1],'base64'));console.log('Rendered',label,t,shot.film);
 }
 const repeat=await page.evaluate(()=>{const l=window.lyricFrame,c=document.querySelector('#videoCanvas');l.seek(20.4);const a=c.toDataURL();l.seek(35.1);l.seek(20.4);return a===c.toDataURL()});
 assert.ok(repeat,'exact seek replay');
 // Use the same editor for AI transfer; no navigation or second page.
 await page.locator('#advancedBrief').click();
 await page.waitForFunction(()=>window.lyricFrame.app.directorMode==='json');
 assert.equal(await page.locator('#aiDirection').inputValue(),timedPrompt);
 if(await page.locator('dialog[open]').count())await page.locator('dialog[open] button').click();
 await page.locator('#generateBtn').click();await page.waitForFunction(()=>!window.lyricFrame.app.dirty);
 assert.equal(new URL(page.url()).pathname,'/');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);
 console.log('PASS: mobile root editor, all 23 shots, actual HDR frames, exact seeks and integrated AI handoff/import; no page errors.');
 // Short offline export through the same canvas & audio controls with a test signal.
 await page.locator('#customDirector').click();
 await page.locator('#lyricInput').fill('0-0.50 A new day');
 await page.locator('#directorPrompt').fill('0-0.50 action: joy; location: train; lighting: gold; cast: couple; prop: vehicle; transition: cut');
 const sr=48000,len=sr/2,buf=Buffer.alloc(44+2*len);
 buf.write('RIFF',0);buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(sr,24);buf.writeUInt32LE(sr*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(2*len,40);
 for(let i=0;i<800;i++)buf.writeInt16LE(Math.round(4500*Math.sin(i*.13)),44+2*i);
 await page.locator('#audioFile').setInputFiles({name:'test.wav',mimeType:'audio/wav',buffer:buf});
 await page.waitForFunction(()=>!document.querySelector('#exportBtn').disabled,{},{timeout:30000});
 await page.locator('#exportBtn').click();await page.locator('#quality').selectOption('720');await page.waitForFunction(()=>!document.querySelector('#startExport').disabled);
 await page.locator('#startExport').click();await page.waitForFunction(()=>!document.querySelector('#downloadVideo').hidden||document.querySelector('#exportStatus').textContent.startsWith('Export failed'),{},{timeout:180000});
 assert.match(await page.locator('#exportStatus').innerText(),/^Ready/);
 const filename=await page.locator('#downloadVideo').getAttribute('download'),bytes=await page.evaluate(async()=>Array.from(new Uint8Array(await (await fetch(document.querySelector('#downloadVideo').href)).arrayBuffer())));
 await fs.writeFile(dir+'/'+filename,Buffer.from(bytes));console.log('Actual export',filename,bytes.length);
 assert.deepEqual(errors,[]);
}finally{await browser?.close();await new Promise(r=>server.close(r))}
