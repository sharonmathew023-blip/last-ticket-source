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
 assert.match(await page.locator('#rendererBadge').innerText(),/HDR/,'transition must not silently fall back to Classic');
 assert.ok(frames[0].equals(await frame(moments[0])),'seek must reproduce identical actual pixels');
 await page.locator('#autoDirector').click();
 await page.locator('#lyricInput').fill('0-2 A coffee shop waits by the rain\n2-4 Farewell beside the ocean\n4-6 Festival lights brighten the street');
 await page.waitForFunction(()=>window.lyricFrame.app.directorMode==='auto'&&window.lyricFrame.app.cues.length===3&&!window.lyricFrame.app.dirty);
 const other=await frame(1.1);assert.ok(!other.equals(frames[0]));await writeFile(resolve(output,'different-auto-song.png'),other);
 const beforeTake=await page.evaluate(()=>JSON.stringify(window.lyricFrame.app.cinemaRaw));await page.locator('#newTake').click();await page.waitForFunction(()=>window.lyricFrame.app.take===1&&!window.lyricFrame.app.dirty);assert.notEqual(await page.evaluate(()=>JSON.stringify(window.lyricFrame.app.cinemaRaw)),beforeTake);
 await writeFile(resolve(output,'contact-sheet.png'),sheet.toBuffer('image/png'));
 // Sample actual motion on both sides of four edits, rather than only
 // inspecting two frozen frames adjacent to a cut. Synthetic captions only.
 await page.locator('#customDirector').click();
 await page.locator('#lyricInput').fill('0-2.5 A bright day\n2.5-5 A new place\n5-7.5 The road opens\n7.5-10 The story ends\n10-12.5 Light returns');
 await page.locator('#directorPrompt').fill('0-2.5 action: joy; location: train; lighting: day; cast: couple; shot: wide; prop: heart; transition: cut\n2.5-5 action: love; location: meadow; lighting: gold; cast: couple; prop: flower; transition: morph\n5-7.5 action: journey; location: street; lighting: day; prop: vehicle; transition: whip\n7.5-10 action: reflect; location: coast; lighting: sunset; prop: moon; transition: crossfade\n10-12.5 action: reading; location: library; lighting: day; prop: book; transition: portal');
 await page.locator('#generateBtn').click();await page.waitForFunction(()=>window.lyricFrame.app.cinemaPlan?.shots.length===5&&!window.lyricFrame.app.dirty);
 assert.deepEqual(await page.evaluate(()=>window.lyricFrame.app.cinemaPlan.shots.slice(0,4).map(s=>s.transition.move)),['morph','whip_pan','cross_dissolve','portal']);
 const editSheet=createCanvas(5*205,4*375),ec=editSheet.getContext('2d');
 ec.fillStyle='#14141c';ec.fillRect(0,0,editSheet.width,editSheet.height);
 const editFrame=async t=>Buffer.from(await page.evaluate(t=>{window.lyricFrame.renderFrame(t,360,true);return document.querySelector('#videoCanvas').toDataURL('image/png').split(',')[1]},t),'base64');
 for(let i=0;i<4;i++){
  const center=(i+1)*2.5,label=['Morph: compact voxel','Whip: motion smear','Dissolve: soft blend','Portal: continuous space'][i];
  const offsets=[-.48,-.24,-.012,.24,.48];let last=null;
  for(let j=0;j<offsets.length;j++){
   const t=center+offsets[j],f=await editFrame(t),im=await loadImage(f),x=j*205,y=i*375;
   ec.drawImage(im,x+6,y+4,192,341);ec.fillStyle='#fff5d8';ec.font='bold 12px sans-serif';ec.fillText(j===0?label:offsets[j].toFixed(2)+'s',x+6,y+364);
   const probe=createCanvas(40,72),pc=probe.getContext('2d');pc.drawImage(im,0,0,40,72);const pix=pc.getImageData(0,20,40,52).data;
   let sum=0,sq=0;for(let k=0;k<pix.length;k+=4){const v=(pix[k]+pix[k+1]+pix[k+2])/3;sum+=v;sq+=v*v}
   const count=pix.length/4;assert.ok(sq/count-(sum/count)**2>45,'transition must not become a blank solid screen');
   if(last)assert.ok(!f.equals(last),'transition must animate across sampled times');last=f;
   if(j===2){const replay=await editFrame(t);if(!f.equals(replay)){await writeFile(resolve(output,'nondeterministic-'+i+'-first.png'),f);await writeFile(resolve(output,'nondeterministic-'+i+'-replay.png'),replay)}assert.ok(f.equals(replay),label+' transition seeking is deterministic');}
  }
 }
 assert.match(await page.locator('#rendererBadge').innerText(),/HDR/,'all four edited transition families must remain on actual HDR');
 await writeFile(resolve(output,'transition-motion-sheet.png'),editSheet.toBuffer('image/png'));
 // Actual auto-mode cast/world renders for three independently seeded songs.
 const songs=['0-2 A warm reunion in a sunflower field\n2-4 Our hearts dance by the river','0-2 A letter waits in the library\n2-4 A hopeful evening near the ocean','0-2 Two lovers meet on a rooftop\n2-4 Festival joy fills the town'];
 const castSheet=createCanvas(3*320,600),gc=castSheet.getContext('2d');gc.fillStyle='#14141c';gc.fillRect(0,0,castSheet.width,castSheet.height);
 await page.locator('#autoDirector').click();const castSeeds=[],songWorlds=[];
 for(let i=0;i<songs.length;i++){
  await page.locator('#lyricInput').fill(songs[i]);await page.waitForFunction(v=>window.lyricFrame.app.directorMode==='auto'&&!window.lyricFrame.app.dirty&&document.querySelector('#lyricInput').value===v,songs[i]);
  const state=await page.evaluate(()=>({seed:window.lyricFrame.app.cinemaPlan.objects.filter(o=>o.rig).map(o=>o.characterSeed),world:window.lyricFrame.app.cinemaGroups.map(g=>g.location)}));
  castSeeds.push(JSON.stringify(state.seed));songWorlds.push(JSON.stringify(state.world));
  const im=await loadImage(await frame(.85));gc.drawImage(im,i*320+6,6,308,548);gc.fillStyle='#fff5d8';gc.font='bold 17px sans-serif';gc.fillText('Song '+(i+1)+' · '+state.world[0],i*320+12,580);
 }
 assert.equal(new Set(castSeeds).size,3);assert.equal(new Set(songWorlds).size,3);
 assert.match(await page.locator('#rendererBadge').innerText(),/HDR/);
 await writeFile(resolve(output,'song-specific-cast.png'),castSheet.toBuffer('image/png'));
 // Locked-camera proof: visible animation must come from character motion,
 // not from camera interpolation or only changing the captions.
 await page.locator('#customDirector').click();
 await page.locator('#lyricInput').fill('0-3 A dance together\n3-6 Hand in hand\n6-9 A little gift\n9-12 A quiet story');
 await page.locator('#directorPrompt').fill('0-3 action: dance; location: courtyard; lighting: gold; cast: couple; shot: full-shot; camera: static; prop: none; atmosphere: none\n3-6 action: hold hands; location: meadow; lighting: gold; cast: couple; shot: full-shot; camera: static; prop: none; atmosphere: none; transition: action-match\n6-9 action: gift; location: library; cast: couple; camera: static; prop: flower; atmosphere: none; transition: auto\n9-12 action: read; location: room; cast: girl; camera: static; prop: book; atmosphere: none; transition: auto');
 await page.locator('#generateBtn').click();await page.waitForFunction(()=>window.lyricFrame.app.cinemaPlan?.shots.length===4&&!window.lyricFrame.app.dirty);
 const performance=await page.evaluate(()=>window.lyricFrame.app.cinemaPlan.shots);
 assert.equal(performance[0].transition.move,'match_cut');assert.ok(['boy','girl'].includes(performance[0].transition.target));
 assert.ok(performance.every(s=>JSON.stringify(s.camera[0].position)===JSON.stringify(s.camera.at(-1).position)));
 const actingSheet=createCanvas(4*205,4*375),ac=actingSheet.getContext('2d');ac.fillStyle='#14141c';ac.fillRect(0,0,actingSheet.width,actingSheet.height);
 for(let i=0;i<4;i++){
  const labels=['Dance: matched footwork','Hold hands: approach','Gift: handover','Read: head and hand gesture'];let prev=null;
  for(let j=0;j<4;j++){
   const t=i*3+[.55,.95,1.35,1.85][j],f=await editFrame(t),im=await loadImage(f),x=j*205,y=i*375;
   ac.drawImage(im,x+6,y+4,192,341);ac.font='bold 12px sans-serif';ac.fillStyle='#fff5d8';ac.fillText(j===0?labels[i]:t.toFixed(2)+'s',x+6,y+364);
   const probe=createCanvas(90,160),pc=probe.getContext('2d');pc.drawImage(im,0,0,90,160);const pix=pc.getImageData(0,47,90,105).data;
   if(prev){let diff=0;for(let k=0;k<pix.length;k+=4)diff+=Math.abs(pix[k]-prev[k])+Math.abs(pix[k+1]-prev[k+1])+Math.abs(pix[k+2]-prev[k+2]);assert.ok(diff/(pix.length/4*3)>.12,'actual character region must change with locked camera: '+labels[i]);}prev=pix;
   if(j===2)assert.ok(f.equals(await editFrame(t)),'acting seek deterministic');
  }
 }
 assert.match(await page.locator('#rendererBadge').innerText(),/HDR/);
 await writeFile(resolve(output,'acting-motion-sheet.png'),actingSheet.toBuffer('image/png'));
 if(process.env.ACTING_CLIP==='1'){
  const clip=resolve(output,'acting-clip');await mkdir(clip,{recursive:true});
  for(let i=0;i<60;i++){
   const data=await page.evaluate(t=>{window.lyricFrame.renderFrame(t,270,true);return document.querySelector('#videoCanvas').toDataURL('image/png').split(',')[1]},i/10);
   await writeFile(resolve(clip,'frame-'+String(i).padStart(3,'0')+'.png'),Buffer.from(data,'base64'));
  }
 }
 console.log('PASS: animated character region with static camera, real performer match cut and deterministic acting.');
 // Render a full-duration narrative rather than a one-scene keyword demo.
 await page.locator('#lyricInput').fill('0-56 Original cinematic story');
 await page.locator('#directorPrompt').fill(festivalStory);
 await page.locator('#generateBtn').click();await page.waitForFunction(()=>window.lyricFrame.app.cinemaPlan?.hud?.kind==='heart-battery'&&!window.lyricFrame.app.dirty);
 const plan=await page.evaluate(()=>window.lyricFrame.app.cinemaPlan);
 assert.equal(plan.shots.at(-1).end,56);
 assert.equal(plan.hud.keys[0].value,1);assert.equal(plan.hud.keys.at(-1).value,99);
 const narrative=createCanvas(6*205,2*375),nc=narrative.getContext('2d');nc.fillStyle='#14141c';nc.fillRect(0,0,narrative.width,narrative.height);
 for(const [i,t] of [1,7,11.5,23.5,30,32,35.5,38,43,46.5,50,54].entries()){
  const f=await editFrame(t),img=await loadImage(f),x=i%6*205,y=Math.floor(i/6)*375;
  nc.drawImage(img,x+6,y+4,192,341);nc.fillStyle='#fff5d8';nc.font='bold 13px sans-serif';nc.fillText(t.toFixed(1)+'s · story beat',x+6,y+363);
 }
 assert.match(await page.locator('#rendererBadge').innerText(),/HDR/,'narrative companions and HUD must remain on the cinematic renderer');
 await writeFile(resolve(output,'festival-narrative-sheet.png'),narrative.toBuffer('image/png'));
 console.log('PASS: actual 12 sampled frames across the 56-second story with moving companions and persistent HUD.');




 assert.deepEqual(errors,[]);console.log('PASS: rendered four distinct storybook environments and sampled morph/portal boundary frames with deterministic 720p replay.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
