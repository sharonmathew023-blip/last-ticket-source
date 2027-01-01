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
4. Preview, then export 720 × 1280 or 1080 × 1920 at 30 FPS when deterministic offline export is supported.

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
  `handheld`, `slow-pan`) and a transition (`cut`, `continuous`, or a short `dip`).
- **Beat sync:** character motion and a small camera pulse follow the analysed
  beat and energy. Phase 4 cuts to the new scene without blending old rendered frames; repeated matching cues continue the ongoing action. Silent gaps preserve the visual context without lyric text.
- **Seeking and timing:** Preview and video export use one frame path
  (`drawFrame` in `dist/app.mjs`): the same scene lookup, choreography, beat
  data and exact shot timing. A seek draws the same timestamp as export; no stale snapshot is retained. The preview keeps its 30 FPS cap.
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
- `dist/app.mjs`: audio decode, player, timeline, editor, local persistence, project import/export, adaptive preview width, shared preview/export frame path (`drawFrame`) and the offline/MediaRecorder export controls.
- `dist/offline-export.mjs`: codec detection, exact frame scheduling, sample-clock audio, backpressure, cancel and deterministic muxing.
- `dist/mp4-muxer.mjs` and `dist/webm-muxer.mjs`: vendored MIT muxers, versions 5.2.2 and 5.1.4 respectively; licenses alongside the modules.
- `dist/director.mjs`: timestamp parser, clause/sentence analysis, metaphors, negation, story flow, multilingual scene selection, shot choice (`shotFor`), continuity links (`prevKey`), gap handling, BPM/energy analysis and project JSON validation.
- `dist/staging.mjs`: semantic location selection, actor blocking and shot planning.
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
node test-offline.mjs
```

The director and renderer tests passed after Phase 3 and Phase 3.1. `test.mjs` now also checks shot choices, `prevKey` continuity links and shot updates after overrides. `test-renderer.mjs` now also renders all five shot types across six actions, checks IK sit/stand blending from a previous action, and checks that every path stays on CPU 3D. The second script uses a canvas double, so it checks draw calls and paths, not actual rendered pixels or browser encoding.

Phase 3 browser checks used the live preview in the cloud browser with WebGL 3D: storyboard generation, playback, pause, seek to a silent gap with `instant=true`, adaptive preview, and a 6-second 1080 × 1920 export with a synthetic WAV. The export produced a 0.5 MB MP4, called the renderer at 1080 × 1920 for the export, and covered joy, instrumental, gift and waiting scenes. In that cloud browser (software WebGL), direct renderer timing averaged 87 ms at 450 wide, 70 ms at 360, 58 ms at 300, 46 ms at 240 and 322 ms at 1080 × 1920; during export, frames averaged about 360–380 ms including capture, so export ran below 30 FPS there. Adaptation reduced preview to 240 wide under added load. Real-device GPU performance is not yet measured.

## Phase 3.1 — Deterministic offline video export

- Selects H.264 + AAC in MP4 if both encoders support the chosen portrait resolution; otherwise tries VP8 (then VP9) + Opus in WebM. Only when no compatible offline pair is supported does the original real-time MediaRecorder path run, labeled **not guaranteed 30 FPS**.
- Exact render time is frame index / 30 seconds; timestamps are rounded to integer microseconds. Every frame is submitted, even if rendering takes longer than 33 ms. Video rounds up to cover the final audio sample (less than one video frame of extension). The WebM container uses millisecond timestamp precision.
- Audio is encoded from uploaded decoded PCM with sample-based timestamps. Opus uses 48 kHz (resample/downmix locally when needed), while AAC uses the supported rate specified by the probe. The upload is unchanged, but output audio is lossy AAC or Opus, not a bit-for-bit copy.
- Preview and export use the same render path. Export resets transitions at frame zero; quality remains 720 × 1280 or 1080 × 1920. The progress display shows frames and measured ETA. Cancel discards any incomplete output, closes encoders and restores preview.
- Local muxers are bundled, not loaded from a CDN. Upstream repositories: https://github.com/Vanilagy/mp4-muxer and https://github.com/Vanilagy/webm-muxer. Both are older, archived MIT builds; the exact licenses are beside the modules.
- Browser QA: a real 6-second Full HD Studio WebM export in Linux Chromium produced 180 decoded VP8 frames, 30 FPS, 1080 × 1920, 6.000 s container duration, playable Opus audio. The decoded audio started at 0.007 s and ended at 6.020 s; six nonmusical impulse onsets were detected at seconds 0–5. Normal, +100 ms and +400 ms encoder-delay browser runs all produced identical verified 180-frame/6 s/30 FPS timing and decoded impulses. Mid-export cancel discarded the partial file; retry succeeded. An unsupported-offline-codec test produced a real-time 720 × 1280 video/audio file with variable frame rate (19 decoded frames, 7.233 s) under cloud load, as warned. The silent-gap frame had no lyric. See QA-RESULTS.json for measured results. No replacement clip was generated. H.264 and AAC must both be available for MP4; AAC was not available in this Chromium build, so actual AAC/MP4 export is unverified.
- `npm test` includes the pure frame scheduling and codec selection tests. To independently inspect an actual downloaded test file, run `node test-export.mjs export.webm 6 1080 --impulses` (requires ffprobe and ffmpeg for decoding). Omit `--impulses` for other supplied audio. For reproducible real-browser tests install Playwright locally with `npm install --no-save playwright` and `npx playwright install chromium`, then run `node test-browser-export.mjs`. The harness creates a temporary impulse WAV, drives the actual UI, validates downloads with ffprobe, tests cancellation/retry and injects delays; it does not manufacture test videos.

## Phase 4 — Meaning-driven sets and clean cinematic edits

The railway theme no longer forces everyone to stand on the locomotive. The director selects a set from the scene meaning and explicit place words: room, street, garden, courtyard, station platform or hill overlook. A station train is grounded on track behind the actors. Each location has original voxel geometry (windows, furniture, paths, station canopy, roadside and landscape dressing). The existing character and locomotive models, texture style and pixel font are preserved.

- **Blocking:** actors actually translate through space, turn toward or away from each other, approach, dance, hand over a gift/letter, shelter, sit alone or depart. Held props follow articulated hand transforms. Some solo scenes intentionally omit the other character.
- **Camera:** action-driven angle, target and distance track the moving actors and widen for separation. Selected longer scenes cut between medium and closer coverage. Consecutive cues with the same action and location share a continuous blocking timeline.
- **Transitions:** no rendered-frame snapshots or stacked lyric images. Most edits are clean picture cuts; repeated cues continue, and a brief incoming-only dip can soften an emotional location change. The current lyric is drawn after all picture grading/transitions. The depth-of-field approximation now crops the correct source rows instead of stretching the full image into each edge band.
- **Gaps:** no lyric is drawn; previous scene blocking and set persist where available.
- `test-staging.mjs` asserts location selection and actual actor displacement/rotation, sitting, handover roles, continuity and transition duration. The renderer path test asserts that no full old frame is composed on a cut and the depth-of-field source crop matches the screen band.
- Actual browser QA: the revised WebGL preview rendered 12 representative shots in five sets. A six-second actual Studio export at 720 × 1280 decoded as 180 VP8 frames at 30 FPS with Opus audio and six correctly placed pulses. Frames 44/45, 89/90 and 134/135 were inspected on either side of the three cuts; none contained the old lyric or ghosted prior picture. See QA-PHASE4.json.
- Still procedural, rule-based acting and set selection, not motion capture or arbitrary generative filmmaking. Hand contact is approximate, and the emergency 2.5D mode is less detailed.

## Known limitations and next steps

- The director is rule-based, not an LLM. It handles the listed metaphors, negators and five language families, but unusual idioms, sarcasm or mixed-language lines may still need a manual scene choice.
- Estimated beats are approximate. Line timestamps are authoritative; word timing and lip sync are not implemented.
- Offline encoding depends on browser codec support and available memory. The in-memory muxers can exhaust RAM on long Full HD projects. Real-time fallback can drop frames on slow phones or background tabs. 4K and disk-streamed export are not implemented.
- Audio uploads are not persistently saved. Project length and audio size are capped.
- The GPU and CPU paths have different shading; the emergency 2.5D fallback has simpler geometry.
- Project JSON does not include audio, rendered video or local storage history.
- Scene edits are clean cuts, not ghosted crossfades. A short incoming-only dip is reserved for an emotional change of location; no previous frame or lyric can bleed into the next scene. The gap retains previous visual context without overlay text.
- Preview and export share `drawFrame`. Offline export uses numbered frame times; only the real-time fallback may drop or duplicate frames.
- Phase 3 limitations: over-shoulder shots are offset side framing of two front-facing characters, not true foreground shoulder occlusion. Phase 4 blends compatible pose changes for up to 0.16 s within a location, not full skeletal retargeting. Sitting lowers the body and bends legs with IK over a bench prop, but hands do not contact the bench and cloth/hair secondary motion is procedural. Depth of field is a 2D edge blur, not a physical lens. Phase 4 uses action-specific shot angles and a secondary shot size inside selected long cues; there is no unrestricted shot planner. Adaptive preview only controls preview resolution. Browser performance numbers come from cloud software WebGL, not real phones or desktops; the earlier Phase 3 real-time capture could drop frames; the Phase 3.1 offline path does not advance based on wall-clock time. CPU 3D export was exercised by Node tests, not a real browser encode.
- Next: wider metaphor coverage, real-device GPU QA (Android/iPhone/desktop), optional camera-cut planning inside long cues, AAC-capable browser QA and export memory improvements.

The studio does not bundle the original film soundtrack or lyrics. Use your own or authorized audio.
