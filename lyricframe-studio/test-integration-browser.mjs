import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
const sourceRoot=fileURLToPath(new URL('../',import.meta.url));
const root=fileURLToPath(new URL('../_site/',import.meta.url)),mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.ttf':'font/ttf'};
execFileSync(process.execPath,[fileURLToPath(new URL('./build-pages.mjs',import.meta.url))]);
const server=createServer(async(req,res)=>{
 try{const url=new URL(req.url,'http://localhost');const mirror=url.pathname.startsWith('/last-ticket-source/'),dir=mirror?sourceRoot:root;let request=mirror?url.pathname.slice('/last-ticket-source'.length):url.pathname;if(request.endsWith('/'))request+='index.html';const f=resolve(dir,'.'+request);if(!f.startsWith(dir.replace(/\/$/,'')+sep))throw Error('invalid path');const data=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]??'application/octet-stream'});res.end(data)}
 catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{window.TEST=true});
 const base='http://127.0.0.1:'+server.address().port;
 await page.goto(base);await page.waitForFunction(()=>window.lyricFrame&&window.lyricFrame.app.cinemaPlan);
 assert(!await page.getByText('Visual world',{exact:true}).count());assert(!await page.getByText('Open AI cinematic director',{exact:true}).count());assert(!await page.getByText('Try book match transition',{exact:true}).count());
 const fonts=await page.evaluate(()=>[...document.fonts].map(f=>({family:f.family.replace(/["']/g,''),status:f.status})));assert.equal(fonts.filter(f=>f.family.startsWith('Lyric')&&f.status==='loaded').length,3,JSON.stringify(fonts));
 assert.equal(await page.locator('#renderLook').inputValue(),'balanced');
 await page.locator('#lyricInput').fill('0-1 Read a book by the window\n1.5-3 A new dawn gives us hope');
 await page.waitForFunction(()=>window.lyricFrame.app.cues.length===2&&document.querySelector('#directorPrompt').value.includes('prop: book')&&!window.lyricFrame.app.dirty);
 const result=await page.evaluate(()=>{const c=document.querySelector('canvas'),snap=t=>{window.lyricFrame.seek(t);return c.toDataURL()};const a=snap(.4),b=snap(2.2);return {varied:a!==b,deterministic:a===snap(.4),mode:window.lyricFrame.cinema()?.film,fit:document.documentElement.scrollWidth<=innerWidth,prompt:document.querySelector('#directorPrompt').value}});
 assert(result.varied&&result.deterministic&&result.fit);assert.match(result.mode,/Balanced · SDR/);
 for(const [look,hdr,shadow] of [['classic',false,0],['film',true,2048],['balanced',false,512]]){await page.locator('#renderLook').selectOption(look);const stats=await page.evaluate(()=>window.lyricFrame.cinema());assert.equal(stats.look,look);assert.equal(stats.hdr,hdr);assert.equal(stats.shadowMap,shadow);}
 await page.locator('#customDirector').click();await page.locator('#directorPrompt').fill('0-1.5 action: reading; location: library; lighting: god rays; prop: book; atmosphere: fireflies; cast: boy; camera: tracking\n1.5-3 action: shy glance; location: flower field; prop: butterfly; transition: morph; cast: couple; camera: crane up; shot: high angle');await page.locator('#generateBtn').click();
 await page.waitForFunction(()=>window.lyricFrame.app.directorMode==='prompt'&&!window.lyricFrame.app.dirty);
 assert(await page.evaluate(()=>window.lyricFrame.app.cinemaPlan.shots[0].objects.some(o=>o.object==='book')&&window.lyricFrame.app.cinemaPlan.shots[0].transition.move==='morph'&&window.lyricFrame.app.cinemaGroups[0].camera==='tracking'&&window.lyricFrame.app.cinemaGroups[1].camera==='crane-up'));
 // Unknown creative terms and comma-containing nested lighting do not reject the prompt.
 await page.locator('#directorPrompt').fill('lighting: {"key":{"color":"#ffd6a0","intensity":2}}\n0-1.5 action: joy; location: underwater castle; camera: super-smooth tracking; cast: couple\n1.5-3 action: wonder; location: celestial garden; camera: hyperlapse; prop: unicorn');
 await page.locator('#generateBtn').click();await page.waitForFunction(()=>!window.lyricFrame.app.dirty);
 assert.match(await page.locator('#promptStatus').innerText(),/creative terms interpreted/);
 assert.equal(await page.evaluate(()=>window.lyricFrame.app.cinemaPlan.shots[0].lighting.key.color),'#ffd6a0');
 assert.match(await page.locator('#rendererBadge').innerText(),/SDR · Balanced/);
 // Full valid versioned scene-plan JSON pasted into Custom automatically opens JSON mode.
 const completeJSON=await page.locator('#scenePlanInput').inputValue();await page.locator('#directorPrompt').evaluate((el,value)=>{const data=new DataTransfer();data.setData('text/plain',value);el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}))},completeJSON);await page.waitForFunction(()=>window.lyricFrame.app.directorMode==='json');await page.locator('#generateBtn').click();
 await page.waitForFunction(()=>window.lyricFrame.app.directorMode==='json'&&!window.lyricFrame.app.dirty);
 assert.match(await page.locator('#rendererBadge').innerText(),/SDR · Balanced/);
 await page.locator('#jsonDirector').click();await page.locator('#generateBtn').click();await page.waitForFunction(()=>window.lyricFrame.app.directorMode==='json'&&!window.lyricFrame.app.dirty);
 assert.match(await page.locator('#rendererBadge').innerText(),/SDR · Balanced/);
 const old=await page.locator('#scenePlanInput').inputValue();await page.locator('#scenePlanInput').fill('{"version":999}');await page.locator('#generateBtn').click();assert.match(await page.locator('#promptError').innerText(),/Unsupported|unknown/i);await page.locator('#scenePlanInput').fill(old);await page.locator('#generateBtn').click();await page.waitForFunction(()=>!window.lyricFrame.app.dirty);
 // Real renderer collision check: actor attempts to cross an authored solid pillar.
 const blocker={version:2,objects:[{id:'boy',rig:'boy',boxes:[]},{id:'pillar',boxes:[{size:[1,3,1],position:[0,1.5,0],color:'#bc8155'}]}],shots:[{time:0,end:3,background:'#b8dcea',ground:'#aad078',objects:[{id:'boy',object:'boy',position:[-3,0,0],action:'walk',motion:[{time:0,position:[-3,0,0]},{time:3,position:[3,0,0]}]},{id:'pillar',object:'pillar',position:[0,0,0]}],camera:[{time:0,position:[0,4,12],target:[0,2,0]},{time:3,position:[0,4,12],target:[0,2,0]}],transition:{move:'cut',target:'boy',seconds:.2}}]};
 await page.locator('#scenePlanInput').fill(JSON.stringify(blocker));await page.locator('#generateBtn').click();
 await page.waitForFunction(()=>!window.lyricFrame.app.dirty&&window.lyricFrame.app.cinemaPlan?.shots.length===1);
 const physical=await page.evaluate(()=>{const l=window.lyricFrame,c=document.querySelector('#videoCanvas');l.seek(.2);const left=c.toDataURL();l.seek(1.5);const middle=c.toDataURL();l.seek(2.8);const right=c.toDataURL();l.seek(1.5);return{varied:left!==middle&&middle!==right,repeat:middle===c.toDataURL(),stats:l.cinema()}});
 assert.ok(physical.varied&&physical.repeat);assert.ok(physical.stats.blockedActors>=1);assert.equal(physical.stats.hdr,false);
 assert.equal(new URL(page.url()).pathname,'/');
 const short=await page.request.get(base+'/lyricframe-studio/dist/index.html');assert.match(await short.text(),/url=..\/..\//);
 const redirect=await page.request.get(base+'/scene-plan.html');assert.match(await redirect.text(),/director=json/);
 // Short two-shot real export uses synthetic test impulses, not any song.
 await page.locator('#autoDirector').click();
 await page.locator('#lyricInput').fill('0-0.4 A light appears\n0.6-1 A new dawn');
 const sr=44100,len=sr,fixture=Buffer.alloc(44+len*2);
 fixture.write('RIFF',0);fixture.writeUInt32LE(fixture.length-8,4);fixture.write('WAVEfmt ',8);fixture.writeUInt32LE(16,16);fixture.writeUInt16LE(1,20);fixture.writeUInt16LE(1,22);fixture.writeUInt32LE(sr,24);fixture.writeUInt32LE(sr*2,28);fixture.writeUInt16LE(2,32);fixture.writeUInt16LE(16,34);fixture.write('data',36);fixture.writeUInt32LE(len*2,40);
 for(let i=0;i<len;i++)if(i<1000)fixture.writeInt16LE(Math.round(6000*Math.sin(i*.15)),44+i*2);
 await page.locator('#audioFile').setInputFiles({name:'test.wav',mimeType:'audio/wav',buffer:fixture});await page.waitForFunction(()=>!document.getElementById('exportBtn').disabled);
 await page.locator('#exportBtn').click();await page.locator('#quality').selectOption('720');await page.waitForFunction(()=>!document.getElementById('startExport').disabled);
 await page.locator('#startExport').click();await page.waitForFunction(()=>!document.getElementById('downloadVideo').hidden||document.getElementById('exportStatus').textContent.startsWith('Export failed'),{},{timeout:180000});
 assert.match(await page.locator('#exportStatus').innerText(),/^Ready/);
 assert.equal(await page.evaluate(()=>window.lyricFrame.cinema().hdr),false);
 const mirror=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 await mirror.addInitScript(()=>{window.TEST=true});await mirror.goto(base+'/last-ticket-source/');
 await mirror.waitForFunction(()=>window.lyricFrame&&window.lyricFrame.app.cinemaPlan);
 assert.equal(new URL(mirror.url()).pathname,'/last-ticket-source/');assert.match(await mirror.locator('#rendererBadge').innerText(),/SDR · Balanced/);
 await mirror.goto(base+'/last-ticket-source/lyricframe-studio/dist/');
 await mirror.waitForURL(base+'/last-ticket-source/');await mirror.waitForFunction(()=>window.lyricFrame);
 await mirror.close();assert.deepEqual(errors,[]);
 console.log('PASS: root Studio, removed launcher/theme controls, automatic lyric prompt, verified SDR/HDR mode switching, custom keywords, integrated JSON validation, old-link redirect and real short 720p export. Renderer:',result.mode);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
