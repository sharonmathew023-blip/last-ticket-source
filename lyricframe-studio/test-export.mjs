// Verify a file downloaded from the actual Studio; never generate a replacement video.
// Usage: node test-export.mjs path/to/export.webm [duration=6] [width=1080] [--impulses]
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {frameCount,FPS} from './dist/offline-export.mjs';

const [file,seconds='6',pixels='1080',...flags]=process.argv.slice(2);
if(!file)throw Error('Pass the actual exported MP4 or WebM path.');
const duration=Number(seconds),width=Number(pixels),height=Math.round(width*16/9);
const probe=args=>JSON.parse(execFileSync('ffprobe',['-v','error',...args,'-of','json',file],{maxBuffer:64*1024*1024}));
const {streams,format}=probe(['-count_frames','-show_streams','-show_format']);
const video=streams.find(s=>s.codec_type==='video'),audio=streams.find(s=>s.codec_type==='audio');
assert(video,'Video track missing');assert(audio,'Audio track missing');
assert.equal(video.width,width);assert.equal(video.height,height);
assert.equal(Number(video.nb_read_frames),frameCount(duration),'Decoded frame count mismatch');
const [n,d]=video.r_frame_rate.split('/').map(Number);
assert.equal(n/d,FPS,'Frame rate mismatch');
assert(['h264','vp8','vp9'].includes(video.codec_name),'Unexpected video codec');
assert.equal(audio.codec_name,video.codec_name==='h264'?'aac':'opus','Wrong audio codec for container');
assert(Math.abs(Number(format.duration)-duration)<0.1,'Container duration mismatch');
const vf=probe(['-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp_time']).frames;
assert.equal(vf.length,frameCount(duration));
for(let i=0;i<vf.length;i++){
 const t=Number(vf[i].best_effort_timestamp_time);
 // WebM has millisecond container precision; MP4 can be finer.
 assert(Math.abs(t-i/FPS)<0.0015,'Unexpected timestamp at frame '+i+': '+t);
}
const af=probe(['-select_streams','a:0','-show_frames','-show_entries','frame=best_effort_timestamp_time,nb_samples']).frames;
assert(af.length>0,'No decodable audio frames');
const first=Number(af[0].best_effort_timestamp_time),last=af.at(-1);
const audioEnd=Number(last.best_effort_timestamp_time)+Number(last.nb_samples)/Number(audio.sample_rate);
assert(Math.abs(first)<0.05,'Audio start is offset');
assert(Math.abs(audioEnd-duration)<0.1,'Audio end is offset');
const result={container:format.format_name,width,height,frames:Number(video.nb_read_frames),fps:n/d,duration:Number(format.duration),videoCodec:video.codec_name,audioCodec:audio.codec_name,audioStart:first,audioEnd};
if(flags.includes('--impulses')){
 // Only decode the exported audio to measure its original QA signal. No re-encoding.
 // Fixture: 45 ms, 1 kHz bursts at seconds 0 through 5, starting at sample zero.
 const signal=execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-ac','1','-ar','48000','-f','f32le','pipe:1'],{maxBuffer:32*1024*1024});
 const samples=signal.length/4,block=240;const onsets=[];
 for(let i=0;i+block<=samples;i+=block){
  let sum=0;for(let j=0;j<block;j++)sum+=signal.readFloatLE((i+j)*4)**2;
  const loud=Math.sqrt(sum/block)>.07;
  if(loud&&(!onsets.length||i/48000-onsets.at(-1)>.5))onsets.push(i/48000);
 }
 assert.equal(onsets.length,Math.ceil(duration),'Missing or extra audio impulses');
 onsets.forEach((t,i)=>assert(Math.abs(t+first-i)<.05,'Impulse '+i+' out of sync: '+t));
 result.impulseSeconds=onsets;
}
console.log(JSON.stringify(result,null,2));console.log('PASS: actual exported video and decoded audio timeline.');
