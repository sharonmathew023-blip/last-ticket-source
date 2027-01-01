import assert from 'node:assert/strict';
import {frameTimestamp,frameCount,detectOfflineMode,FPS} from './dist/offline-export.mjs';
assert.equal(FPS,30);
assert.equal(frameCount(6),180);
assert.equal(frameCount(6.001),181);
assert.equal(frameCount(1/30),1);
assert.equal(frameTimestamp(0),0);
assert.equal(frameTimestamp(180),6000000);
for(let i=0;i<180;i++)assert([33333,33334].includes(frameTimestamp(i+1)-frameTimestamp(i)));
const saved={VideoEncoder:globalThis.VideoEncoder,AudioEncoder:globalThis.AudioEncoder,VideoFrame:globalThis.VideoFrame,AudioData:globalThis.AudioData};
try {
 globalThis.VideoFrame=class{};globalThis.AudioData=class{};
 const calls=[];
 globalThis.VideoEncoder=class{static async isConfigSupported(config){calls.push(config);return {supported:true}}};
 globalThis.AudioEncoder=class{static async isConfigSupported(config){calls.push(config);return {supported:config.codec==='opus'}}};
 const pcm={numberOfChannels:1,sampleRate:44100};
 let mode=await detectOfflineMode(1080,pcm);
 assert.equal(mode.ext,'webm');assert.equal(mode.audio.codec,'opus');assert.equal(mode.audio.sampleRate,48000);assert.equal(mode.video.width,1080);assert.equal(mode.video.height,1920);
 globalThis.AudioEncoder=class{static async isConfigSupported(){return {supported:true}}};
 mode=await detectOfflineMode(720,pcm);
 assert.equal(mode.ext,'mp4');assert.equal(mode.video.height,1280);assert.equal(mode.audio.codec,'mp4a.40.2');
 globalThis.AudioEncoder=class{static async isConfigSupported(){return {supported:false}}};
 assert.equal(await detectOfflineMode(1080,pcm),null);
 globalThis.AudioEncoder=class{static async isConfigSupported(config){if(config.codec==='mp4a.40.2')throw Error('unsupported');return {supported:true}}};
 mode=await detectOfflineMode(1080,pcm);
 assert.equal(mode.ext,'webm');
}finally{Object.assign(globalThis,saved)}
console.log('PASS: exact frame timestamps, rounded frame count, portrait codec probing, Opus resampling plan and explicit fallback.');
