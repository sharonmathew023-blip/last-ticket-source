// Optional end-to-end test for the real Studio UI.
// Requirements: npm install --no-save playwright; npx playwright install chromium;
// ffmpeg and ffprobe on PATH. Run: node test-browser-export.mjs
// Delays are injected into encoder calls only; the app itself remains unmodified.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';

const dir=fileURLToPath(new URL('./dist/',import.meta.url));
const out=await mkdtemp(join(tmpdir(),'lyricframe-export-'));
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css'};
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=resolve(dir,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(dir))throw Error('invalid path');
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});
  res.end(await readFile(file));
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const rate=44100,length=rate*6,fixture=Buffer.alloc(44+length*2);
fixture.write('RIFF',0);fixture.writeUInt32LE(fixture.length-8,4);fixture.write('WAVEfmt ',8);fixture.writeUInt32LE(16,16);fixture.writeUInt16LE(1,20);fixture.writeUInt16LE(1,22);fixture.writeUInt32LE(rate,24);fixture.writeUInt32LE(rate*2,28);fixture.writeUInt16LE(2,32);fixture.writeUInt16LE(16,34);fixture.write('data',36);fixture.writeUInt32LE(length*2,40);
for(let i=0;i<length;i++)if(i%rate<rate*.045)fixture.writeInt16LE(Math.round(11000*Math.sin(2*Math.PI*1000*i/rate)),44+i*2);
const wav=join(out,'impulses.wav');await writeFile(wav,fixture);
const browser=await chromium.launch({headless:true});
const lyrics='0-1 Happy sunshine\n1-2 I miss you\n3-4 I bring a gift\n4-5 Waiting on a bench\n5-6 Hope will rise';
async function open(delay=0,fallback=false){
 const page=await browser.newPage({acceptDownloads:true});
 await page.addInitScript(({delay,fallback})=>{
  if(fallback){Object.defineProperty(window,'VideoEncoder',{value:undefined,configurable:true});return;}
  if(delay&&window.VideoEncoder){
   const original=VideoEncoder.prototype.encode;
   VideoEncoder.prototype.encode=function(...args){
    const end=performance.now()+delay;while(performance.now()<end){}
    return original.apply(this,args);
   };
  }
 },{delay,fallback});
 await page.goto(base);
 await page.locator('#lyricInput').fill(lyrics);
 await page.locator('#audioFile').setInputFiles(wav);
 await page.waitForFunction(()=>!document.getElementById('exportBtn').disabled);
 await page.locator('#exportBtn').click();
 await page.waitForFunction(()=>!document.getElementById('startExport').disabled);
 return page;
}
async function exportFile(page,name){
 await page.locator('#startExport').click();
 await page.waitForFunction(()=>!document.getElementById('downloadVideo').hidden||document.getElementById('exportStatus').textContent.startsWith('Export failed'),{},{timeout:900000});
 assert((await page.locator('#exportStatus').innerText()).startsWith('Ready'),await page.locator('#exportStatus').innerText());
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#downloadVideo').click()]);
 const path=join(out,name+'.'+download.suggestedFilename().split('.').at(-1));
 await download.saveAs(path);
 return path;
}
try{
 for(const delay of [0,100,400]){
  const page=await open(delay);
  assert.match(await page.locator('#formatInfo').innerText(),/Deterministic/);
  if(delay===0){
   await page.locator('#startExport').click();
   await page.waitForFunction(()=>document.getElementById('progressBar').value>0);
   await page.locator('#cancelRender').click();
   await page.waitForFunction(()=>document.getElementById('exportStatus').textContent==='Export cancelled.');
   assert.equal(await page.locator('#downloadVideo').isVisible(),false);
  }
  const path=await exportFile(page,'offline-'+delay);
  console.log(execFileSync(process.execPath,[fileURLToPath(new URL('./test-export.mjs',import.meta.url)),path,'6','1080','--impulses'],{encoding:'utf8'}));
  await page.close();
 }
 const page=await open(0,true);
 await page.locator('#quality').selectOption('720');
 await page.waitForFunction(()=>!document.getElementById('startExport').disabled);
 assert.match(await page.locator('#formatInfo').innerText(),/not guaranteed 30 FPS/);
 const fallbackPath=await exportFile(page,'realtime-fallback');
 const fallbackProbe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',fallbackPath],{encoding:'utf8'}));
 assert(fallbackProbe.streams.some(s=>s.codec_type==='video'));
 assert(fallbackProbe.streams.some(s=>s.codec_type==='audio'));
 console.log('PASS: unsupported offline codec path labeled explicitly; real-time fallback has both tracks.');
 await page.close();
 console.log('Exports saved at '+out);
}finally{await browser.close();server.close();}
