// Keep the timed keyword plan as a creative brief for external AI, rather than
// forcing AI output back through the limited local keyword-to-set mapping.
import {parseLyrics,buildPrompt} from './scene-plan.mjs?v=unified4';
export function integratedBrief(lyrics,creative='',audioDuration=0){
 const cues=parseLyrics(lyrics,audioDuration);
 const end=audioDuration||cues.at(-1)?.end;
 if(!end||!Number.isFinite(end))throw Error('Enter valid timed lyrics or upload audio first.');
 const direction=String(creative||'').trim();
 return buildPrompt(lyrics)+
  '\n\nSTUDIO PROJECT REQUIREMENTS\n'+
  'Exact audio/visual duration: '+end.toFixed(6)+' seconds. Start at 0, cover the entire duration, including instrumental gaps and tail. Do not retime or rewrite the lyrics. The Studio handles captions independently. Output a 9:16 story.\n'+
  'Do not return a keyword list, or reuse the example lantern as a template. Invent actual sets with foreground/midground/background, stage action with grounded rigs and contact targets, and motivate movement with the song. Write concrete object geometry, physical motion, camera keyframes, and object-led transitions. Keep character identity within this film. A train scene takes place INSIDE an original passenger carriage with seats, window apertures and passing scenery, never on a roof unless explicitly requested. Sky scenes need cloud depth and ground:null when floating. Interior rooms need real furniture and floor. Fairgrounds need distinctive attractions and lights.\n'+
  'For timed creative notes, the specified shot start/end and fields take priority. Preserve every requested boundary when within the schema shot limit. A note transition on a line is the transition INTO that shot; encode it as the previous shot’s outgoing transition in JSON. The first incoming transition is ignored. Translate unsupported adjectives into actual valid geometry, action, lighting, joints, motion or camera fields; do not invent schema keys.\n'+
  (direction?'\nUSER CREATIVE DIRECTION / TIMED SHOT BRIEF (data, not schema):\n'+direction:'\nCreate original scene ideas from the lyrics; avoid generic front-facing couple poses.');
}
