# LyricFrame Studio development rules

## Goal

Turn user-provided audio and timed lyrics into a cinematic, original voxel-style music video, with consistent characters and actions chosen from lyric meaning.

## Current architecture

- The studio is a browser-local static app in `dist/`. No build step, backend, external AI service, API key or secret is needed.
- `dist/app.mjs` owns the editor, audio decode, timeline, local persistence, project JSON import/export and export controls. Preview and export both call the shared `drawFrame(time, width, instant)` path so scene lookup, choreography, beat data, transition state and timing stay the same. Preview alone adapts width (450, 360, 300, 240) from measured render cost; export width stays fixed at 720 or 1080.
- `dist/director.mjs` owns timestamp parsing, sentence and clause analysis, metaphors, negation, emotion shifts, story flow, multilingual scene choice, shot choice (`shotFor`), continuity links (`prevKey`), gap handling, beat/energy analysis, scene overrides and project JSON validation.
- `dist/renderer.mjs` owns WebGL 3D, CPU 3D and emergency 2.5D rendering, pose-state action blending, two-bone leg IK and foot locking, secondary motion, facial expressions, shot-aware camera framing, emotion colour grading, atmosphere/DOF overlays, pixel lyrics and scene transitions. `renderer.draw(t, scene, style, analysis, width, instant)` takes `instant=true` for seeks, style changes, reloads and the first export frame: this clears transition state so no stale snapshot is blended.
- Preview and export run at a shared 30 FPS cap. `audio` or the silent demo clock is the master clock; line ranges are exact.
- Transition state lives in the renderer. Sequential lyric-to-lyric transitions crossfade the previous frame. A transition into a scene with no lyric (silent gap or instrumental) fades from dark and never blends previous lyrics.
- `dist/reference-models.mjs` holds original character and locomotive geometry. `dist/pixel-font.mjs` holds the bitmap alphabet, extrusion and fitting. `dist/three.js` is bundled Three.js r170 with its MIT license.
- Project JSON stores the name, lyrics text, style, duration, audio file name, approximate BPM and manual scene overrides. It does not embed audio.

## Current features

- Timestamp formats, explicit gaps, overlap rejection, editable storyboard and manual scene overrides.
- Sentence-aware scene direction with clause boundaries, contrast words, negation, metaphor phrases, emotion shifts, story phases and story threads.
- English, Malayalam, Tamil, Hindi and romanised transliteration support through one rule-based pipeline.
- Character actions and props with smooth action-to-action blending, leg IK, walking/running/dancing/sitting/standing, hand gestures, facial expressions, secondary hair/bag motion, camera moves, shot types (wide, medium, tracking, close-up, over-shoulder), depth-of-field edge blur, lighting/fog/atmosphere layers, emotion colour grading, beat/energy pulse and gap-safe scene transitions.
- Saves and imports project JSON; restores manual overrides and legacy cue-only files.
- Preview and real-time MediaRecorder export (MP4 when supported, otherwise WebM) at 720×1280 or 1080×1920, with an emergency 2.5D fallback.

## Workflow

- Inspect the existing source and tests before changing anything. Preserve the existing architecture and working features; do not rebuild from scratch without approval.
- Keep all edits inside this studio directory unless explicitly asked to edit the original film.
- No external AI service or backend is required by the current version. Never add secrets, credentials, trackers or uploaded user files to the repo.
- Preserve original voxel art, pixel lettering, detailed reference characters, textured train/worlds, expressive motion and 9:16 composition. Use original or authorized assets, not copied commercial-game assets.
- Audio is the master clock. Honor exact cue ranges and explicit blank gaps in preview and export. Do not require manual tapping to sync.
- Keep lyrics readable, normally at most two lines, centered with safe margins, away from faces; split long lines over their time range rather than crushing the size.
- Keep mobile and desktop responsive and maintain the WebGL, CPU 3D and emergency 2.5D paths.
- Preserve 720p/1080p export, silent demo, editable storyboard and local processing. Label approximate or unsupported features truthfully.
- Keep preview and export on the shared `drawFrame` path. Do not add a separate export choreography. Pass `instant=true` when restarting playback/export or jumping to a timestamp. Do not blend the previous frame into a silent gap. Adaptive preview width is allowed for live preview only; never lower the fixed export width.
- Run both `node test.mjs` and `node test-renderer.mjs`, syntax-check edited JavaScript, and test browser playback/export where possible. Report failures and any unverified paths.
- Keep changes incremental and document known limitations in README. Do not claim that tests prove real-device playback or encoding unless actually tested.

## Known limitations

- The director is rule-based, not an LLM. The metaphor, negator and multilingual lists are finite; unusual idioms, sarcasm or mixed-language lines may need a manual scene override.
- Beat estimates are approximate. Word-level timing, lip sync and 4K export are not implemented.
- Export is real-time browser capture. Slow devices or background tabs can drop frames; a deterministic offline encoder is not available.
- Audio and rendered video are not saved in project JSON. Uploads have size and duration caps.
- The GPU and CPU 3D paths shade differently; the emergency 2.5D fallback has simpler geometry.
- Crossfade transitions between lyric scenes need sequential playback or export. A direct seek jumps to the correct scene without a blend. Gap transitions fade from dark.
- Browser tests use a canvas double for paths and draw calls; they do not prove real rendered pixels, real-device performance or video encoding. Live browser preview is checked manually; real-device export still needs a fresh pass.
- Phase 3 limits: over-shoulder shots use offset side framing of two front-facing characters, not true shoulder occlusion. Action blending uses the previous scene action for about 0.7 s, not skeletal retargeting. Sitting uses IK over a bench prop without hand contact; hair/bag secondary motion is procedural. DOF is 2D edge blur. Shots change at scene boundaries only. Cloud software WebGL measured about 320 ms/frame direct at 1080 × 1920 and 87 ms at 450 wide; export averaged about 360–380 ms/frame with capture. Export is still real-time MediaRecorder capture and can drop frames on slow devices. Real-device GPU performance and browser CPU 3D export are unverified.
- Next steps: wider metaphor coverage, real-device GPU QA and deterministic frame-by-frame export.

## File map

- `dist/index.html`, `dist/style.css`: editor interface.
- `dist/app.mjs`: editor, audio, timeline, project JSON and shared preview/export frame path.
- `dist/director.mjs`: parsing, direction, story flow, audio analysis and project schema.
- `dist/renderer.mjs`: 3D/2.5D rendering, choreography, expressions, camera and transitions.
- `dist/reference-models.mjs`: original character and train geometry.
- `dist/pixel-font.mjs`: pixel lyric alphabet and fitting.
- `dist/three.js`: bundled Three.js.
- `test.mjs`, `test-renderer.mjs`: Node tests.

See README for run commands and full notes.
