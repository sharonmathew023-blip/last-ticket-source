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
  beat and energy. Phase 4.1 uses motivated 3D match-object inserts or directional camera edits across exact scene boundaries, without blending old rendered frames; repeated matching cues continue the ongoing action. Silent gaps preserve the visual context without lyric text.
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
- **Transitions:** no rendered-frame snapshots or stacked lyric images. Phase 4 originally used clean picture cuts and an optional incoming dip. Phase 4.1 supersedes these dips with motivated matched objects and camera movement; repeated cues continue. The current lyric is drawn after all picture grading/transitions. The depth-of-field approximation now crops the correct source rows instead of stretching the full image into each edge band.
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
- Scene edits use camera or object motion, not ghosted crossfades. No previous frame or lyric can bleed into the next scene. Gaps retain visual context without text; extremely short cues or unchanged actions do not receive a forced transition.
- Preview and export share `drawFrame`. Offline export uses numbered frame times; only the real-time fallback may drop or duplicate frames.
- Phase 3 limitations: over-shoulder shots are offset side framing of two front-facing characters, not true foreground shoulder occlusion. Phase 4 blends compatible pose changes for up to 0.16 s within a location, not full skeletal retargeting. Sitting lowers the body and bends legs with IK over a bench prop, but hands do not contact the bench and cloth/hair secondary motion is procedural. Depth of field is a 2D edge blur, not a physical lens. Phase 4 uses action-specific shot angles and a secondary shot size inside selected long cues; there is no unrestricted shot planner. Adaptive preview only controls preview resolution. Browser performance numbers come from cloud software WebGL, not real phones or desktops; the earlier Phase 3 real-time capture could drop frames; the Phase 3.1 offline path does not advance based on wall-clock time. CPU 3D export was exercised by Node tests, not a real browser encode.
- Next: wider metaphor coverage, real-device GPU QA (Android/iPhone/desktop), optional camera-cut planning inside long cues, AAC-capable browser QA and export memory improvements.

The studio does not bundle the original film soundtrack or lyrics. Use your own or authorized audio.

## Phase 4.1 — Motivated match cuts

- `dist/transitions.mjs` plans a shot-pair edit from adjacent scenes, location and meaning. It matches an original voxel prop (lantern, envelope, gift, heart, suitcase, clock or framed keepsake) across the exact cut, rather than blending finished pictures. Strong prop motifs are preferred; other changed scenes use a directional camera sweep or push.
- The shared time-derived edit grows a real textured object from its scene position or the foreground, into a matched camera-space projection at the boundary, then settles it back into the new shot or lets it pass the lens. Camera dolly and roll follow that movement. Each side is at most 0.48 s and is shortened for short cues; extremely short cues cut cleanly. Repeated scene/action blocks do not unnecessarily transition.
- Current lyric remains the final composited layer; all transitions are functions of the exact playback timestamp. Seeking and numbered WebCodecs export use the same edit. No previous-frame snapshots, duplicate lyrics or added music. Emergency 2.5D uses a simplified matching insert.
- Original models and textures remain bundled locally; no reference footage, character designs, or copyrighted audio from external sources are incorporated.
- `npm test` includes the new transition plan tests (all scene pairs), CPU 3D transition geometry, seek paths and gap safety. The automatic matching is rule-based; custom scene objects, arbitrary eye reflections, complex animated portal scenes, full lens motion blur and real-device performance are not implemented or verified.

## Phase 4.2 — cinematic mood and motivated editing

- Boundary planner chooses eight independent edit families: object match cut, whip pan, foreground wipe (wood, stone or foliage), overhead sweep, light reveal, focus pull, rain-glass wipe and a clean rhythmic cut.
- Choice is based on semantic action, place change, warmth/darkness contrast, smoothed local waveform energy and approximate onset. Immediate repeated families are disallowed, with a penalty for recently used families. Same-action continuous cues and explicit gap entries stay uninterrupted; short cues receive clean cuts.
- Storyboard displays the automatically selected incoming edit. Rebuilding or overriding cues and changing visual world recalculates the plan. The same plan, absolute time and frame path drive preview, seeking and offline export. All effects are picture-only, before the current cue text. No previous finished frame or faded old lyric survives a boundary.
- The new `dist/mood.mjs` samples actual uploaded audio energy over a short window; lyric meaning still controls actions, location and emotional setting. Local energy changes light and camera drive, not cue times. This is an RMS/onset heuristic, not singing recognition or a trained model of musical emotion.
- More original voxel detail: woven interior rug, curtains, books, potted plants, shop windows and awnings, hanging lights, station trims, flowers, layered foliage, contact shadows on WebGL, and emotion-specific particles, wet reflections, grading, light and camera framing. Existing character geometry, fonts, audio and user projects remain intact.
- The director retains rule-based scene interpretation and approximate audio beats. Foreground wipes, focus blur and rain-glass are stylized picture effects rather than physically simulated cinema lenses. CPU/2.5D renderers use lighter approximations; mobile hardware and AAC MP4 need separate QA.
- Run `npm test` and `node test-export.mjs <actual-studio-export> 10 720 --impulses` for the ten-second synthetic timing fixture. Do not substitute an ffmpeg-built video or the visual reference itself for the actual app export.

## Phase 4.3 — custom prompt director

Under **Scene director**, choose **Auto** for the existing lyric-driven director or **Custom prompt** to control the visuals without lyric interpretation. No service, API key or network request is needed. The prompt interpreter plans shots from the existing six locations, eighteen visual actions, original voxel characters, lighting, camera and edit presets; it does not create arbitrary new models or use an LLM.

Examples:

```text
A girl waits alone at the station at sunset. Close-up, slow push in.
```

```text
A boy walks in a rainy street then a couple dances in a garden
```

```text
0-3 action: waiting; location: station; lighting: sunset; shot: close-up; camera: push-in; cast: girl; mood: sorrow
3-6 action: journey; location: street; lighting: rain; shot: tracking; camera: pan-right; cast: boy; transition: whip
6-9 action: love; location: garden; lighting: gold; cast: couple; camera: orbit; transition: light
```

Use times matching your own track length. A single description holds for the whole video. Untimed steps separated by “then”, “followed by”, or newlines use equal visual durations. With timed directions, optional untimed instructions become shared defaults; gaps between directions hold the preceding visual scene. Unrecognized explicit field values are rejected with a list of supported values. Plain prose is matched heuristically, and the storyboard shows the interpretation; unsupported decorative prose cannot create new assets.

The visual shot boundaries are independent of the lyric intervals. The compiler subdivides the scene timeline where necessary but retains the original caption start/end and text (including a blank caption during a lyric gap). The render path continues physical action through lyric-only boundaries in a shot. A chosen transition applies to the incoming visual shot; Auto uses the varied Phase 4.2 planner, and explicit choices can intentionally repeat. Visual-world changes, audio load, and regeneration use the same prompt compiler. Manual shot-card action changes still work; editing the prompt or switching modes starts a new direction plan.

**Copy AI brief** copies a plain text request with the supported fields and the user's current timed lyrics. Paste it into a separate AI chat if you want that AI to act as the creative director. Paste the returned timed shot list back into the prompt field. Nothing is sent to an AI service automatically. **Example** creates a timed example fitted to your project duration.

Project JSON and local project storage retain the mode and prompt; older JSON defaults to Auto. Audio remains on the user's device. Run `npm test` to verify prompt parsing, action/location/lighting/camera/casting, independent lyric timing, explicit transition selection, invalid input, and backward-compatible project handling.

## Experimental AI scene-plan importer (development branch)

Open `dist/scene-plan.html` from the static server; the stable Studio is still `dist/index.html`. Paste timed lyrics, click **Copy AI prompt**, paste the request into an AI chat of your choice, then paste the returned JSON into **Scene plan JSON** and choose **Import and play**. **Load sample** runs a four-shot demo. The site never sends your lyrics or audio to an external AI. The AI output is data only.

The importer validates both a versioned, bounded v1 format and the newer v2 reusable-object format and accepts older unversioned plans. See [SCENE_SCHEMA.md](SCENE_SCHEMA.md) for the actual contract, [ROADMAP.md](ROADMAP.md) and [CHANGELOG.md](CHANGELOG.md) for progress. `fixtures/ai-scene-plan-v1.json` is an independently authored AI scene plan using original captions and a paper boat, lighthouse and floral arch (not prebuilt templates). Copy its lyrics and JSON to exercise the importer.

Run `npm test` for the legacy Studio and scene-plan tests. Optional browser QA: `node test-scene-plan-browser.mjs` with Playwright/Chromium installed. The v1 sample renders one arbitrary hero object per shot; **Load procedural story** demonstrates v2 with many reusable scene objects, independent instance transforms, matte/metal/emissive/glass materials, floor/sky, pixel textures/captions, default dolly and targeted fill-screen covers. Copy AI prompt now generates v2. It does **not** yet use audio as the master clock or export imported plans; the existing main Studio's audio/export functionality remains intact.


**Cinematic upgrade from the supplied song-film engine:** Load cinematic portal story for two original box-built worlds linked by a live, camera-mapped aperture. The v2 AI prompt supports optional camera keyframes (position, target, FOV), color/intensity for key, rim and ambient lights, distance fog and pixel/clay/weave/wood textures. The renderer keeps the original local Three.js bundle and pixel captions; the portal view renders the next scene to a reusable render target. The incoming view starts from the mapped aperture pose rather than blending a previous frame. These options are data-only and old v1/v2 plans still load. That initial upgrade preceded the film and HDR additions documented below; temporal accumulation and new sculpted rigs remain future work.

## AI cinematic film workflow (scene-plan-importer branch)

Open `dist/scene-plan.html` on the same static server as the classic Studio. Try the original six-shot **Try cinematic demo** for authored acting, layered voxel landscapes, lighting, camera motion and object-led edits. This is a data-driven renderer, not a paid AI or automatic video-generation service.

1. Upload your audio and enter timestamped lyrics. Decode and rendering happen locally.
2. Add creative direction (character, mood, story, environment, composition).
3. Generate the AI prompt and paste it into your preferred chat. Import the returned version 2 JSON; the last shot must cover the actual audio duration.
4. Play, pause, seek, click shot blocks, edit selected shot JSON and revalidate, or save/reopen project JSON (audio is never embedded). Choose 9:16, 16:9, 1:1 or 4:5 and a lower preview resolution on slower devices.
5. Export using the same scene-plan renderer and the existing deterministic 30 FPS WebCodecs muxer. MP4 requires both H.264 and AAC support; otherwise VP8/VP9 + Opus WebM is probed. If no pair is supported this editor reports the error; the classic Studio still has its labeled real-time recording fallback.

New v2 fields include reusable original boy/girl rigs, 13 acting primitives, facial states, per-instance absolute motion and explicit joint keys, placement of extruded pixel captions, optional directional shadows and deterministic atmosphere. Transitions include true aperture portal/fly-through, foreground pass, match cut, zoom out, tile reveal, particle reveal, box morph, fill-screen and cut. The box morph pairs arrays of original box shapes and performs a foreground transformation; it is not arbitrary topology retargeting. Particle transitions are screen-space, while atmospheric particles now live in 3D. Match cuts use paired framing rather than guaranteeing pixel-perfect matching. The HDR and contact IK extensions below supersede the original lighting and motion limitations; movement keys are still needed for translation. Rich scenes and shadows can be costly on mobile. No phoneme sync, full physics simulation or real-device guarantee is implied.

## Film quality and grounded acting

The scene-plan editor now defaults to **Film quality**, a real WebGL HDR pipeline (requires renderable half-float color targets). Its lighting includes directional and local emissive illumination, shadow-tested world-space volumetric scattering, multi-scale bloom, depth-texture ambient contact shading and depth-dependent focus, then ACES-style filmic tone mapping. Procedural pixel/clay/weave/wood surfaces add detail and subtle beveled edges without replacing the original rigs or pixel captions. The cinematic demo now uses hundreds of seeded, instanced flowers, grasses, trees and other objects in each set.

Actor tracks drive two-bone leg constraints and distance-based stance/swing foot targets, body lean and inertial secondary movement, ballistic jumps with anticipation and landing, gaze and optional hand constraints to actual named scene instances. No animation simulation depends on the prior frame. Use movement tracks for moving characters, place contact targets within reach, and inspect shot relationships. This is deterministic kinematic IK, not a general rigid-body collision or cloth solver.

Preview offers Film (HDR lighting and multi-pass volumetrics), Balanced (single-pass SDR, 512px shadows, lightweight cube meshes), and Classic (SDR, no dynamic shadows). All three retain authored scene geometry and character motion. The video is encoded from the standard SDR canvas; Film is an internal lighting pipeline. Choose a lower preview resolution on slower devices. Export uses the selected look at the requested output resolution. Unsupported HDR targets fall back to classic lighting, not a claimed HDR render. Software WebGL is substantially slower than a hardware GPU; real-device performance and exact reference-film fidelity are not guaranteed. See SCENE_SCHEMA.md for optional `cinema`, `scatter`, and actor `physics` fields, and QA-SCENE-PLAN-05.json for observed QA.

## Unified branch integration

The project now has one canonical browser directory, `dist/`, containing the classic editor, AI scene-plan director and book transition demo. The duplicate identical JavaScript uploads directly under the Studio directory were removed; their real source remains in `dist/`. The original Last Ticket HTML is unchanged.

- `dist/index.html`: existing Auto/Custom editor and offline video export.
- `dist/scene-plan.html`: external-AI JSON importer/director, HDR/volumetrics, graded bloom/DOF, character contact IK, procedural voxel objects, audio clock and offline export. Phone preview starts in Balanced at 360p; Film is selectable. The chosen look applies to export.
- `dist/book.html`: original silent book match demo, now linked from both editors with play/seek controls.
- Recurring same-definition match cuts align the camera to the prop's local coordinates (exact for uniform scale changes); different shapes use the existing approximate match or morph.
- Both editors share the kinetic extruded font. Bundled, OFL-licensed Noto Sans Malayalam, Tamil and Devanagari fonts remove dependence on unavailable device fonts; top/bottom placement and landscape fitting survive the merge.

Run `npm test` for all portable tests. Optional: `npm install --no-save playwright @napi-rs/canvas`, `npx playwright install chromium`, then `node test-integration-raster.mjs` and `node test-integration-browser.mjs`. No installation or paid API is required to run the actual static app.

The book demo is still a self-contained test, not an automatically selected story template. Imported plans can create an original recurring book using box geometry and a match cut. Reference-level visual quality is an artistic target, not a proven equivalence. Current character physics is deterministic IK/kinematics, not a full rigid-body physics engine; successful cloud tests do not establish real Android/iOS playback or full-length 1080p exports.

## Single integrated Studio

The repository Pages homepage is the canonical Studio. The deploy script stages the contents of `dist/` at the site root and redirects former nested index, director and book-demo URLs to the same app. The existing original film file remains unchanged at its old URL.

Auto locally analyses typed lyrics, generates an editable timed shot prompt and validated procedural v2 cinema plan after a short debounce, and uses the same HDR player for preview/export on capable GPUs. Custom prompt and JSON plan modes are part of the same interface, sharing one audio input, lyric clock, timeline and export. Film/Balanced quality use cinematic render settings; Classic mode retains the former low-power renderer for generated scenes (arbitrary JSON geometry requires WebGL). No external AI call or API key is required. Optional AI briefs may be copied to a chat and its validated JSON pasted back.

The expanded vocabulary includes semantic Tamil/Malayalam/Hindi/English phrases, reading, confession, glance, flower field, library, rooftop, god rays, and explicit `prop:`, `atmosphere:`, `transition:` keywords. Local generation uses original reusable voxel geometry and bounded shot planning, not a general-purpose language model. Long cue timelines may group visual shots into a maximum of 32 while all caption timings remain exact. A JSON plan can describe new geometry beyond the local prop vocabulary.

The checked-in root `index.html` is a generated compatibility entry for Pages installations that serve source directly; its base URL loads the same canonical `dist/` files without changing the root address. Regenerate after changing the canonical HTML using `node lyricframe-studio/build-root-entry.mjs` from the repository root. The build artifact still stages the standalone canonical app at root. The test suite checks the generated entry for drift.

## Storybook art direction

The cinematic plan now chooses among 37 distinct original reusable sets, including an enclosed train carriage, festival wheel, floating islands, paddy field, village street and veranda, classroom and flower-dressed room. Actual cast, geometry and palette change with song fingerprint and seed. Named locations select distinct geometry. Auto prioritizes explicit places and lyric context. Train rides seat actors inside the carriage with moving scenery; the station has a separate grounded platform.

Transitions choose story-appropriate props, doors or foreground scenery rather than rotating a forced lantern through each scene. Same-object cuts retain their local matched camera anchor; morphs ease both worlds behind the physically interpolated object; foreground wipes feather the hidden seam. The brighter, crisp storybook look uses saturated grass/sky, warm highlights, block clouds, layered train geometry and clearer portrait framing; normal captions retain the two-line safe margin and now use gold/white when two lines are present.

`test-storybook.mjs` checks all set definitions, prompt and lyric-dependent variation, grounded deck placement, and motivated cuts. `test-art-direction-browser.mjs` generates a real rendered contact sheet and separate automatic-song frame using original synthetic captions; CI publishes those PNGs for visual inspection. This is still local procedural direction, not an unlimited generative visual model.

Different songs now get their own deterministic art direction. A local audio sample fingerprint (a numeric seed only) and lyrics contribute to location variety, props, shot choice, colour accents, and character wardrobe. The same song and take remain stable when seeking and exporting; **New take** in Auto changes the interpretation without changing lyric timestamps. Explicit Custom locations and shot choices are honoured; arbitrary imported JSON remains unchanged. No audio is sent to an external service.

### Expanded director vocabulary
Custom prompts accept the following actual camera paths: tracking (follows moving cast), truck-left/right, crane-up/down, pedestal-up/down, dolly-zoom, whip-pan, aerial and deterministic handheld. Shot framing also includes low-angle, high-angle, overhead, full-shot, and extreme-wide. Common filmmaking alternative spellings map to available procedural controls; they are not new assets. The copied AI brief lists canonical supported values, and genuinely unsupported fields still give a specific error.

### Cinematic edits
Automatic edits use an actual tracking/pan-style whip for lively movement and softer dissolves for reflection or farewell. A same-object match uses its registered camera anchor; mismatched props fall back to a dissolve instead of being enlarged into unrelated solid panels. Morphs interpolate individual voxels in camera space while a soft aperture reveals the next scene. Foreground wipes retain a bounded real prop with local blur. The browser QA samples motion throughout morph, whip, dissolve and portal edits, checks non-blank frames and deterministic seeking, and saves a contact sheet. These are real-time procedural edits, not a generative film-rendering model.

### Flexible creative input and cast identity
Custom mode accepts natural terms, a creative JSON shot list, or a complete versioned scene plan (switches automatically to strict JSON geometry validation). Inline structured lighting honors bounded key/rim/ambient/fog values. Unfamiliar terms are approximated using lexical matching, semantic categories or a deterministic supported fallback; the UI reports mappings, rather than claiming the exact new object exists. Invalid timestamps and malformed scene geometry are still errors. No LLM, remote service, or paid API is used. The scene plan continues to support exact invented box geometry. Five real extra environment recipes (desert, snow, space, castle and underwater) extend the library to 21 locations. Audio fingerprint and lyrics seed the visual world, wardrobe, character face colors, hair shape, clothing silhouette and accessories once per song. The same song/take stays deterministic across seeking/export. Explicit prompt locations outrank song variety. Versioned module imports prevent cached old keyword lists after deployment.

### Performance-led direction
Auto and Custom now stage actors through coordinated stepping, walking/running, hand contact, gift offering/receiving, reading, shyness, conversation, singing, farewell and expressive reflection. A deterministic pose evaluator adds weight shifts, gaze, body gestures and mouth changes; moving feet use distance-based contact constraints. The camera stays in the authored framing and does not create an automatic prop zoom merely because a symbol repeats. Default edits prefer cuts on action, same-performer matched framing, whip pans or soft blends; explicit portal/morph/prop commands remain available. Browser QA checks actual frames at locked camera positions for animated character regions and deterministic replay.

### Timed narrative briefs
In Custom, paste a timed prose storyboard (for example a 56-second festival short with a recurring mascot, goat and battery HUD). The director recognizes supported original stage props, multi-beat hide/age sequences, recurring animated companion rigs, explicit short action labels and battery levels. It does not replace user lyrics. Character designs and identity persist, and the same story seed remains deterministic. V2 JSON also accepts `hud: {kind:"heart-battery", keys:[{time:0,value:1}, ...]}`, shot `labels`, and original companion rigs `heart-mascot`, `goat`, `parrot`. This is a bounded local director, not arbitrary generative AI; unrecognized story details still map to supported staging. Exact novel geometry can be provided via JSON.

### Distinct architecture and surface profiles
The building recipes now include enclosed bedroom, library and family interiors; road/sidewalk structure; actual temple courtyard, bus shelter, balcony facade, performance-stage backdrop, cafe/arcade, fortune stall, and scenery-only aerial city grid. Per-shot `floorStyle` selects wood planks, tile, stone, asphalt, sand, grass or snow and the world palette uses the appropriate material colors rather than a green floor everywhere. Story parsing prioritizes concrete environments and carries the same location through a multi-beat sequence when no new place is named. City establishing views can omit cast and companions entirely. Dedicated real-browser visual regression compares world renders outside the lyric area with the camera and performance held constant.


### Unified cinematic repair

- The existing Studio is the only editor: Auto, Custom timed direction (including descriptive action verbs and nested lighting), and imported AI JSON use the same preview, audio clock and offline export. **Generate advanced AI brief** carries the current lyrics and custom directions into AI JSON mode; no API key is needed.
- Explicit timed directions preserve up to 60 shots; automatic grouping remains bounded. Caption times are independent. Unknown free-form concepts are approximated locally; an external AI can invent genuinely new geometry through the strict v2 scene-plan contract.
- Train interiors contain a seated cast, planted feet, carriage windows and time-derived passing scenery. Walking/running translate on the ground; hand contact, gift transfer, shy peeking, reading, speaking, shrugging and secondary hair movement use deterministic rig poses and IK. These are procedural motions, not general-purpose rigid-body or cloth simulation.
- Approaching portals and recurring objects align the two camera views; match cuts use localized reveals, mismatched supported objects morph, and a missing target uses an honest safe alternative. The storyboard notes adapted transitions. HDR film rendering keeps shadow, bloom, depth and atmospheric effects during ordinary transitions.
- Emergency rendering is still available; live preview resolution adapts to slow frames, but offline export keeps the selected resolution and timestamps. Physical-device performance, AAC on supported platforms, and parity with the reference films remain to be verified.

Run `npm test` for portable checks. With Playwright Chromium installed, `node test-unified-upgrade-browser.mjs` exercises the full 23-shot prompt in the existing editor, actual frames, seeking, and the local audio/export workflow. The generated root entry is checked by `node build-root-entry.mjs --check`.

### Mobile render and physical blocking
Balanced is the default narrow-screen look and never allocates a half-float HDR target. Classic is the same scene plan with simpler lighting and no dynamic shadows. Film alone opts into HDR lighting; if unavailable it truthfully reports an SDR fallback. The preview adapts resolution, and the selected look is preserved during exact-frame offline export. Collision-aware staging routes actors around solid voxel bounds before their foot tracks are generated. Seats, vehicles and direct hand contacts remain intentional; attached extras follow the corrected path. Generic emotional scenes vary gestures and explicit verbs use distinct acting poses.
