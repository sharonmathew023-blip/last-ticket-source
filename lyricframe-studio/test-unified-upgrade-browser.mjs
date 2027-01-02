import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {resolve,extname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright';
import {timedPrompt,lyrics} from './test-unified-upgrade.mjs';
const root=resolve('dist'),mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.ttf':'font/ttf'};
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root+'/'))throw Error('bad path');res.writeHead(200,{'content-type':mime[extname(path)]??'application/octet-stream'});res.end(await fs.readFile(path))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:412,height:846},isMobile:true,hasTouch:true,acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{window.TEST=true});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>window.lyricFrame?.app?.cinemaPlan);
 await page.locator('#renderLook').selectOption('film');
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
 await page.locator('#lyricInput').fill('0-0.70 A new day\n0.8-1.48 The journey begins\n1.5-2.2 A bright horizon');
 await page.locator('#directorPrompt').fill('0-0.8 action: joy; location: room; lighting: gold; cast: couple; prop: heart; transition: cut\n0.8-1.5 action: journey; location: train; lighting: sunset; cast: couple; prop: vehicle; transition: fly-through\n1.5-2.2 action: hope; location: sky; lighting: dream; cast: couple; prop: moon; transition: tile-reveal');
 const sr=48000,len=Math.round(sr*2.2),buf=Buffer.alloc(44+2*len);
 buf.write('RIFF',0);buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(sr,24);buf.writeUInt32LE(sr*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(2*len,40);
 for(const t of [0,.8,1.5])for(let i=0;i<500;i++)buf.writeInt16LE(Math.round(6000*Math.sin(i*.37)*Math.exp(-i/150)),44+2*(Math.round(t*sr)+i));
 await page.locator('#audioFile').setInputFiles({name:'test.wav',mimeType:'audio/wav',buffer:buf});
 await page.waitForFunction(()=>!document.querySelector('#exportBtn').disabled,{},{timeout:30000});
 // The old HDR pipeline produced an opaque black 130x136 rectangle here.
 // Check the real source canvas, not just a frame count or valid file header.
 const blockCheck=await page.evaluate(()=>{const l=window.lyricFrame;
   const results=[];for(const t of [.8666667,.9,.9333333,.9]){l.renderFrame(t,720,true);const c=document.querySelector('#videoCanvas'),p=c.getContext('2d').getImageData(24,800,96,96).data;let black=0;for(let i=0;i<p.length;i+=4)if(Math.max(p[i],p[i+1],p[i+2])<6)black++;results.push(black/(96*96))}
   return results});
 assert.ok(blockCheck.every(x=>x<.05),'HDR bloom propagated invalid light into a black tile: '+blockCheck.join(', '));
 assert.match(await page.locator('#rendererBadge').innerText(),/HDR/);
 console.log('PASS: raw HDR train frames have no black block around 0.9s');
 await page.locator('#exportBtn').click();await page.locator('#quality').selectOption('720');await page.waitForFunction(()=>!document.querySelector('#startExport').disabled);
 await page.locator('#startExport').click();await page.waitForFunction(()=>!document.querySelector('#downloadVideo').hidden||document.querySelector('#exportStatus').textContent.startsWith('Export failed'),{},{timeout:180000});
 assert.match(await page.locator('#exportStatus').innerText(),/^Ready/);
 const filename=await page.locator('#downloadVideo').getAttribute('download'),bytes=await page.evaluate(async()=>Array.from(new Uint8Array(await (await fetch(document.querySelector('#downloadVideo').href)).arrayBuffer())));
 await fs.writeFile(dir+'/'+filename,Buffer.from(bytes));console.log('Actual export',filename,bytes.length);
 const probe=spawnSync('ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',dir+'/'+filename],{encoding:'utf8'});
 assert.equal(probe.status,0,probe.stderr||'ffprobe must be installed for this test');
 const output=JSON.parse(probe.stdout),video=output.streams.find(s=>s.codec_type==='video'),audio=output.streams.find(s=>s.codec_type==='audio');
 assert.ok(audio,'encoded audio must be present');assert.equal(video.width,720);assert.equal(video.height,1280);
 assert.equal(Number(video.nb_read_frames),66);assert.equal(video.avg_frame_rate,'30/1');
 assert.ok(Math.abs(Number(output.format.duration)-2.2)<.08);
 // Verify the same region in the decoded offline movie at frame 27.
 const decoded=spawnSync('ffmpeg',['-v','error','-i',dir+'/'+filename,'-vf','select=eq(n\\,27),crop=96:96:24:800','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{maxBuffer:1000000});
 assert.equal(decoded.status,0,decoded.stderr?.toString());assert.equal(decoded.stdout.length,96*96*3);
 let black=0;for(let i=0;i<decoded.stdout.length;i+=3)if(Math.max(decoded.stdout[i],decoded.stdout[i+1],decoded.stdout[i+2])<8)black++;
 assert.ok(black/(96*96)<.05,'encoded movie contains the HDR black tile');
 const pcm=spawnSync('ffmpeg',['-v','error','-i',dir+'/'+filename,'-map','0:a:0','-f','s16le','-ac','1','-ar','48000','pipe:1'],{maxBuffer:4e6});
 assert.equal(pcm.status,0,pcm.stderr?.toString());
 for(const onset of [0,.8,1.5]){
  let peak=0,at=0;for(let i=Math.max(0,Math.round((onset-.025)*48000));i<Math.min(pcm.stdout.length/2,Math.round((onset+.025)*48000));i++){const a=Math.abs(pcm.stdout.readInt16LE(i*2));if(a>peak){peak=a;at=i/48000}}
  assert.ok(peak>1000&&Math.abs(at-onset)<.025,'missing or shifted audio impulse at '+onset);
 }
 console.log('PASS: actual offline movie contains 66 decoded frames and synchronized-duration audio',video.codec_name,audio.codec_name,output.format.duration);
 assert.deepEqual(errors,[]);
}finally{await browser?.close();await new Promise(r=>server.close(r))}
