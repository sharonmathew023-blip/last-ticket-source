# LyricFrame Studio

A browser-local, cinematic voxel lyric-video generator. Upload your own audio, paste timestamped lyrics, generate and edit a storyboard, preview it and export a vertical video.

This is the existing ChatGPT Site project, exported from saved source commit `cda30441d557b6c034c0e1ad10ae12e3ce00b919` and supplemented with the visual edits recorded in the original development conversation (pixel lettering, reference film geometry, textured terrain and steam). It is not a rewrite. The original film remains separately at the repository root.

## Run independently

No install, build step, API key, AI service, backend, or ChatGPT account is needed.

From this directory, run:

```sh
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Serve the contents of `dist/` on any static host. Do not use file:// because the browser may block ES modules.

## Use

1. Upload an audio file.
2. Enter one timed lyric per line, e.g. `0.0-2.5 Your first line` and `[00:03.00] Next line`.
3. Generate the storyboard, select a visual world and optionally override each scene.
4. Preview, then export 720 × 1280 or 1080 × 1920 at a target 30 FPS.

**Save project JSON** stores the project name, lyrics text, visual world, cue list and manual scene overrides. **Import project JSON** restores them and rebuilds the storyboard. Audio is not embedded in the file; upload the matching track again to play or export. Older storyboard JSON files without lyrics text are also accepted and converted from their cue list.

Explicit gaps contain no lyric overlay. Audio playback drives the master clock. The built-in demo is silent; your own uploaded audio is used for video export. Audio is processed locally. Only lyric text, style, project name and manual scene selections are saved in local storage; audio must be re-uploaded after a reload.

## Intelligent Scene Director

The scene director reads each lyric as clauses and sentences, not single words.

- **Sentence context:** it finds negators, contrast words and clause boundaries,
  then chooses the emotion at the end of the line and records any change in
  `emotionShift` (for example, joy shifting to sorrow).
- **Metaphors:** a phrase table catches lines such as "tears like rain"
  (sorrow in a rain setting), "you are my light" (love in golden light) or
  "dancing in the rain" (joy, still in the rain).
- **Negation:** words such as *no, never, don't, without, nahi, illa, illai,
  vendam, இல்லை, इल्लै and नहीं* reverse nearby keywords. "Don't cry" becomes
  hope; "don't leave me" becomes love; "no more rain" becomes light.
- **Story flow:** `buildStoryboard` keeps the previous scene as context for
  vague lines, marks repeated motifs as continuations, groups scenes into a
  story thread (`together`, `apart`, `solo`, `alone`) and adds story phases
  (`opening`, `development`, `turn`, `climax`, `resolution`, `bridge`).
- **Direction:** every scene gets a character action and prop, a facial
  expression (`smile`, `tears`, `fear`, `angry`, `dreamy`, `longing`, `shy`,
  `surprised`, `hopeful`, `determined`, `calm`), a camera move (`push-in`,
  `pull-out`, `orbit`, `pan-left`, `pan-right`, `tilt-up`, `tilt-down`,
  `handheld`, `slow-pan`) and a transition (`dissolve`, `dip`, `flash`).
- **Beat sync:** character motion and a small camera pulse follow the analysed
  beat and energy. Scene transitions blend the previous frame into the new
  scene during the first part of each cue. If the new scene has no lyric (a
  silent gap or instrumental), the transition fades from dark instead and never
  shows the previous lyric.
- **Seeking and timing:** Preview and video export use one frame path
  (`drawFrame` in `dist/app.mjs`): the same scene lookup, choreography, beat
  data, transition state and 30 FPS cap. A direct seek, style change or
  project reload clears the transition state and draws a fresh frame with no
  stale snapshot. Export resets the frame state before frame zero.
- **Languages:** English, Malayalam, Tamil, Hindi and romanised transliterations
  share the same clause, negation and metaphor pipeline. The lexicon is broad
  but finite.

## Cinematic animation, camera and performance (Phase 3)

Phase 3 extends the existing renderer and director. It does not replace the visual identity, pixel font, project format or scene selection.

- **Character animation:** each action is built as a deterministic pose state. The renderer blends from the previous lyric scene's action (`prevKey`) into the new action, then uses a two-bone leg IK solver for foot targets, foot locking and body height. Walking, running, dancing, sitting (`waiting` on a bench), standing, hand gestures, object actions, blinking, tear eyes, brow shapes and smiles use the same solver. Braids, blush, bag, shoulder bag and bundled luggage sway as secondary motion. Family figures add a small arm wave.
- **Cinematic camera:** the director assigns each scene one of five shots through `shotFor`: `wide` establishing, `medium`, `tracking`, `close-up` and `over-shoulder`. Shot size depends on the action and story phase, and existing camera moves (`push-in`, `pull-out`, `orbit`, `pan`, `tilt`, `handheld`, `slow-pan`) still run on top. Camera framing keeps the couple below the pixel-lyric band; close-ups back off enough to keep both heads in frame. Frame edges get a soft 2D depth-of-field blur that leaves the centre sharp.
- **Visual quality:** new original voxel dressing adds street lamps, fence rails, valley rocks, a bench and a suitcase. A cool/warm fill light, shot-aware fog ranges, emotion colour grading, contact shadow, horizon mist, light shafts, dust, petals, fireflies, city haze and rain splashes sit over the existing steam, shadows and textured terrain. All overlays work in WebGL, CPU 3D and emergency 2.5D paths.
- **Story continuity:** `prevKey` links scenes for action blending, repeated motifs keep the previous setting, and repeated shots or lyrics reuse the same characters, clothing, props and world. Transitions remain gap-safe.
- **Performance:** preview resolution adapts from 450 to 360, 300 or 240 wide when measured frame cost stays above 24 ms, and recovers when cost falls below 12 ms. The choice only affects live preview. Export always uses the fixed 720 or 1080 width through the same `drawFrame` path, so preview and export share choreography, timing and determinism. CPU 3D and 2.5D fallbacks remain.

## Architecture

- `dist/index.html`, `dist/style.css`: responsive editing interface.
- `dist/app.mjs`: audio decode, player, timeline, editor, local persistence, project import/export, adaptive preview width, shared preview/export frame path (`drawFrame`) and MediaRecorder export.
- `dist/director.mjs`: timestamp parser, clause/sentence analysis, metaphors, negation, story flow, multilingual scene selection, shot choice (`shotFor`), continuity links (`prevKey`), gap handling, BPM/energy analysis and project JSON validation.
- `dist/renderer.mjs`: 3D scene/choreography, pose-state blending, two-bone leg IK, secondary motion, expressions, shot-aware camera moves, emotion grading, atmosphere and depth-of-field overlays, gap-safe scene transitions, seek/instant frame reset, procedural textures, lighting, compositing and software fallback.
- `dist/reference-models.mjs`: detailed original character and locomotive geometry adapted from the reference film.
- `dist/pixel-font.mjs`: original bitmap alphabet, extrusion and fitting; other scripts use pixelated native text.
- `dist/three.js`: bundled Three.js r170 library with its included MIT license; no CDN dependency.
- `test.mjs`: pure parsing, planning, overrides, project JSON round-trip and audio-analysis tests.
- `test-renderer.mjs`: CPU projection and scene initialization smoke tests with a canvas double.

## Tests

```sh
node test.mjs
node test-renderer.mjs
```

Both passed after Phase 3. `test.mjs` now also checks shot choices, `prevKey` continuity links and shot updates after overrides. `test-renderer.mjs` now also renders all five shot types across six actions, checks IK sit/stand blending from a previous action, and checks that every path stays on CPU 3D. The second script uses a canvas double, so it checks draw calls and paths, not actual rendered pixels or browser encoding.

Phase 3 browser checks used the live preview in the cloud browser with WebGL 3D: storyboard generation, playback, pause, seek to a silent gap with `instant=true`, adaptive preview, and a 6-second 1080 × 1920 export with a synthetic WAV. The export produced a 0.5 MB MP4, called the renderer at 1080 × 1920 for the export, and covered joy, instrumental, gift and waiting scenes. In that cloud browser (software WebGL), direct renderer timing averaged 87 ms at 450 wide, 70 ms at 360, 58 ms at 300, 46 ms at 240 and 322 ms at 1080 × 1920; during export, frames averaged about 360–380 ms including capture, so export ran below 30 FPS there. Adaptation reduced preview to 240 wide under added load. Real-device GPU performance is not yet measured.

## Known limitations and next steps

- The director is rule-based, not an LLM. It handles the listed metaphors, negators and five language families, but unusual idioms, sarcasm or mixed-language lines may still need a manual scene choice.
- Estimated beats are approximate. Line timestamps are authoritative; word timing and lip sync are not implemented.
- Export is real time and browser-dependent. MP4 is selected when supported, otherwise WebM. Slow phones may drop frames; background tabs may throttle rendering. 4K support is not yet implemented.
- Audio uploads are not persistently saved. Project length and audio size are capped.
- The GPU and CPU paths have different shading; the emergency 2.5D fallback has simpler geometry.
- Project JSON does not include audio, rendered video or local storage history.
- Scene transitions between lyric scenes blend the previous rendered frame, so the crossfade depends on sequential playback or export. A direct seek jumps to the scene without a blend, which is intentional and clears stale frames. Transitions into silent gaps or instrumentals fade from dark and do not show the previous lyric.
- Preview and export share the same choreography and timing code (`drawFrame`), but export is still real-time MediaRecorder capture, not a deterministic offline encoder. Device frame drops can still change smoothness.
- Phase 3 limitations: over-shoulder shots are offset side framing of two front-facing characters, not true foreground shoulder occlusion. Action changes blend toward the new action for about 0.7 s using the previous scene action, not full skeletal retargeting. Sitting lowers the body and bends legs with IK over a bench prop, but hands do not contact the bench and cloth/hair secondary motion is procedural. Depth of field is a 2D edge blur, not a physical lens. Shot changes still occur at scene boundaries; there is no separate camera-cut planner inside long cues. Adaptive preview only controls preview resolution. Browser performance numbers come from cloud software WebGL, not real phones or desktops; export still uses real-time MediaRecorder capture, so slow devices can drop frames. CPU 3D export was exercised by Node tests, not a real browser encode.
- Next: wider metaphor coverage, real-device GPU QA (Android/iPhone/desktop), optional camera-cut planning inside long cues and deterministic frame-by-frame export.

The studio does not bundle the original film soundtrack or lyrics. Use your own or authorized audio.
