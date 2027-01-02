// Deterministic export: wall-clock time is only used for progress/ETA.
// Both muxers are vendored, MIT-licensed, and require no network or build.
import {Muxer as Mp4Muxer,ArrayBufferTarget as Mp4Target} from './mp4-muxer.mjs';
import {Muxer as WebmMuxer,ArrayBufferTarget as WebmTarget} from './webm-muxer.mjs';

export const FPS=30;
export const frameTimestamp=i=>Math.round(i*1e6/FPS);
export const frameCount=duration=>Math.max(1,Math.ceil(duration*FPS-1e-9));
export const canProbeOffline=()=>typeof globalThis.VideoEncoder==='function'&&typeof globalThis.AudioEncoder==='function'&&typeof globalThis.VideoFrame==='function'&&typeof globalThis.AudioData==='function';
const yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0));
const abortError=()=>new DOMException('Export cancelled.','AbortError');
const supported=async(encoder,config)=>{try{return (await encoder.isConfigSupported(config)).supported}catch{return false}};
const videoConfig=(width,codec,height=Math.round(width*16/9))=>({codec,width,height,bitrate:width*height>=2_000_000?12_000_000:6_000_000,framerate:FPS,latencyMode:'quality',...(codec.startsWith('avc1')?{avc:{format:'avc'}}:{})});
const audioConfig=(pcm,codec,rate)=>({codec,sampleRate:rate,numberOfChannels:Math.min(2,pcm.numberOfChannels),bitrate:codec==='opus'?160_000:192_000});

export async function detectOfflineMode(width,pcm,height=Math.round(width*16/9)){
 if(!pcm||!canProbeOffline())return null;
 // Probe both encoders at the actual export dimensions, rate and channel count.
 // Opus only supports a limited set of sample rates; normalize to 48 kHz.
 let aac=audioConfig(pcm,'mp4a.40.2',pcm.sampleRate>48000?48000:pcm.sampleRate);
 let aacSupported=await supported(AudioEncoder,aac);
 if(!aacSupported&&aac.sampleRate!==48000){aac=audioConfig(pcm,'mp4a.40.2',48000);aacSupported=await supported(AudioEncoder,aac);}
 if(aacSupported){
  // Baseline AVC avoids reordered B-frames in this simple timestamp mux path.
  for(const codec of ['avc1.420028','avc1.42E028']){
   const video=videoConfig(width,codec,height);
   if(await supported(VideoEncoder,video))return {ext:'mp4',mime:'video/mp4',label:'Deterministic MP4 (H.264 + AAC)',video,audio:aac};
  }
 }
 const opus=audioConfig(pcm,'opus',48000);
 if(await supported(AudioEncoder,opus)){
  for(const codec of ['vp8','vp09.00.40.08']){
   const video=videoConfig(width,codec,height);
   if(await supported(VideoEncoder,video))return {ext:'webm',mime:'video/webm',label:'Deterministic WebM ('+(codec==='vp8'?'VP8':'VP9')+' + Opus)',video,audio:opus};
  }
 }
 return null;
}

// Use the browser's speaker downmix and resampling; never alter the upload.
async function preparePcm(pcm,config){
 if(pcm.sampleRate===config.sampleRate&&pcm.numberOfChannels===config.numberOfChannels)return pcm;
 const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
 if(!Offline)throw Error('Audio resampling is unavailable in this browser.');
 const context=new Offline(config.numberOfChannels,Math.max(1,Math.round(pcm.duration*config.sampleRate)),config.sampleRate);
 const source=context.createBufferSource();
 source.buffer=pcm;source.connect(context.destination);source.start();
 return context.startRendering();
}

// Encode each numbered video frame once, and submit sample-indexed audio blocks.
// No requestAnimationFrame, captureStream, media clock or wall-clock frame skipping.
export async function exportOffline({mode,pcm,duration,canvas,renderFrame,isCancelled=()=>false,onProgress=()=>{}}){
 if(!mode)throw Error('No offline codec pair is supported.');
 const {video,audio,ext,mime}=mode;
 const {width,height}=video;
 let videoEncoder,audioEncoder,failure=null,videoChunks=0,audioChunks=0;
 const timestamps=new Set();
 const check=()=>{if(failure)throw failure;if(isCancelled())throw abortError();};
 const fail=err=>{failure??=err instanceof Error?err:Error(String(err))};
 const callback=fn=>(...args)=>{try{if(!failure&&!isCancelled())fn(...args)}catch(e){fail(e)}};
 const pauseUntilReady=async(encoder,limit)=>{
  while(encoder.encodeQueueSize>limit){check();await yieldTask();}
  check();
 };
 // Wait asynchronously so cancel and encoder errors are observed even during flush.
 const flush=async encoder=>{
  let done=false;
  encoder.flush().then(()=>{done=true},e=>{fail(e);done=true});
  while(!done){check();await yieldTask();}
  check();
 };
 check();
 const buffer=await preparePcm(pcm,audio);check();
 const target=ext==='mp4'?new Mp4Target():new WebmTarget();
 const muxer=ext==='mp4'?
  new Mp4Muxer({target,fastStart:'in-memory',video:{codec:'avc',width,height,frameRate:FPS},audio:{codec:'aac',sampleRate:audio.sampleRate,numberOfChannels:audio.numberOfChannels}}):
  new WebmMuxer({target,video:{codec:video.codec==='vp8'?'V_VP8':'V_VP9',width,height,frameRate:FPS},audio:{codec:'A_OPUS',sampleRate:audio.sampleRate,numberOfChannels:audio.numberOfChannels}});
 const total=frameCount(duration);
 const rate=audio.sampleRate,ch=audio.numberOfChannels;
 const samples=Math.min(buffer.length,Math.round(duration*rate));
 const block=audio.codec==='opus'?960:1024;
 let audioCursor=0;
 const start=performance.now();
 try{
  videoEncoder=new VideoEncoder({output:callback((chunk,meta)=>{
   if(timestamps.has(chunk.timestamp))throw Error('Encoder returned a duplicate frame timestamp.');
   timestamps.add(chunk.timestamp);
   muxer.addVideoChunk(chunk,meta);videoChunks++;
  }),error:fail});
  audioEncoder=new AudioEncoder({output:callback((chunk,meta)=>{muxer.addAudioChunk(chunk,meta);audioChunks++;}),error:fail});
  videoEncoder.configure(video);audioEncoder.configure(audio);
  async function feedAudio(until){
   while(audioCursor<Math.min(samples,until)){
    check();
    const n=Math.min(block,samples-audioCursor);
    const data=new Float32Array(n*ch);
    for(let c=0;c<ch;c++)data.set(buffer.getChannelData(c).subarray(audioCursor,audioCursor+n),n*c);
    const input=new AudioData({format:'f32-planar',sampleRate:rate,numberOfFrames:n,numberOfChannels:ch,timestamp:Math.round(audioCursor*1e6/rate),data});
    try{audioEncoder.encode(input)}finally{input.close();}
    audioCursor+=n;
    await pauseUntilReady(audioEncoder,6);
   }
  }
  for(let i=0;i<total;i++){
   check();
   const timestamp=frameTimestamp(i),next=frameTimestamp(i+1);
   // Render using exact cue time in seconds; only container timestamps are rounded.
   await renderFrame(i/FPS,width,i===0);
   check();
   if(canvas.width!==width||canvas.height!==height)throw Error('Unexpected render resolution.');
   const frame=new VideoFrame(canvas,{timestamp,duration:next-timestamp});
   try{videoEncoder.encode(frame,{keyFrame:i%60===0})}finally{frame.close();}
   await pauseUntilReady(videoEncoder,3);
   await feedAudio(Math.ceil((i+1)*rate/FPS));
   const completed=i+1;
   onProgress({completed,total,time:Math.min(duration,completed/FPS),eta:((performance.now()-start)/1000/completed)*(total-completed)});
   // Always yield, even if hardware encoders have no queued work.
   await yieldTask();
  }
  await feedAudio(samples);
  await flush(videoEncoder);
  await flush(audioEncoder);
  check();
  if(videoChunks!==total||!audioChunks)throw Error('Encoder did not produce every video frame and an audio track.');
  for(let i=0;i<total;i++)if(!timestamps.has(frameTimestamp(i)))throw Error('Encoder returned an unexpected frame timestamp.');
  onProgress({completed:total,total,time:duration,eta:0,finalizing:true});
  await yieldTask();check();
  muxer.finalize();check();
  if(!target.buffer?.byteLength)throw Error('No video was recorded.');
  return new Blob([target.buffer],{type:mime});
 }finally{
  for(const encoder of [videoEncoder,audioEncoder])try{if(encoder&&encoder.state!=='closed')encoder.close()}catch{}
 }
}
