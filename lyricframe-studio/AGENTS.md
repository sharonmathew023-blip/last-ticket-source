# LyricFrame Studio development rules

## Goal

Turn user-provided audio and timed lyrics into a cinematic, original voxel-style music video, with consistent characters and actions chosen from lyric meaning.

## Current architecture

- The studio is a browser-local static app in `dist/`. No build step, backend, external AI service, API key or secret is needed.
- `dist/app.mjs` owns the editor, audio decode, timeline, local persistence, project JSON import/export and export controls. Preview and export both call the shared `drawFrame(time, width, instant)` path so scene lookup, choreography, beat data, transition state and timing stay the same. Preview alone adapts width (450, 360, 300, 240) from measured render cost; export width stays fixed at 720 or 1080.
- `dist/director.mjs` owns timestamp parsing, sentence and clause analysis, metaphors, negation, emotion shifts, story flow, multilingual scene choice, shot choice (`shotFor`), continuity links (`prevKey`), gap handling, beat/energy analysis, scene overrides and project JSON validation.
- `dist/renderer.mjs` owns WebGL 3D, CPU 3D and emergency 2.5D rendering, pose-state action blending, two-bone leg IK and foot locking, secondary motion, facial expressions, shot-aware camera framing, emotion colour grading, atmosphere/DOF overlays, pixel lyrics and scene transitions. `renderer.draw(t, scene, style, analysis, width, instant)` accepts `instant=true` for seeks, style changes, reloads and the first export frame; all shots are timestamp-derived with no stale render snapshot.
- Preview runs at a 30 FPS cap using audio or the silent demo clock. Offline export uses exact numbered frames at 30 FPS and an independent sample-clock audio track; line ranges stay exact.
- Phase 4.1 scene edits use exact timestamp cuts, continuous matching cue blocks, matched 3D props and directional camera motion. Never retain a previous rendered frame or crossfade lyrics. A silent gap retains visual context but has no text. `dist/staging.mjs` selects semantic locations and actor blocking; the theme is an art direction choice, not a permanent train platform.
- `dist/reference-models.mjs` holds original character and locomotive geometry. `dist/pixel-font.mjs` holds the bitmap alphabet, extrusion and fitting. `dist/three.js` is bundled Three.js r170 with its MIT license.
- Project JSON stores the name, lyrics text, style, duration, audio file name, approximate BPM and manual scene overrides. It does not embed audio.

## Current features

- Timestamp formats, explicit gaps, overlap rejection, editable storyboard and manual scene overrides.
- Sentence-aware scene direction with clause boundaries, contrast words, negation, metaphor phrases, emotion shifts, story phases and story threads.
- English, Malayalam, Tamil, Hindi and romanised transliteration support through one rule-based pipeline.
- Character actions and props with smooth action-to-action blending, leg IK, walking/running/dancing/sitting/standing, hand gestures, facial expressions, secondary hair/bag motion, camera moves, shot types (wide, medium, tracking, close-up, over-shoulder), depth-of-field edge blur, lighting/fog/atmosphere layers, emotion colour grading, beat/energy pulse and gap-safe scene transitions.
- Saves and imports project JSON; restores manual overrides and legacy cue-only files.
- Preview and deterministic WebCodecs export (H.264/AAC MP4, else VP8/VP9/Opus WebM, else clearly labeled real-time MediaRecorder) at 720×1280 or 1080×1920, with an emergency 2.5D fallback.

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
- Offline codec support varies by browser. Export uses in-memory muxers; long high-resolution exports may exceed memory. Real-time MediaRecorder fallback may drop frames.
- Audio and rendered video are not saved in project JSON. Uploads have size and duration caps.
- The GPU and CPU 3D paths shade differently; the emergency 2.5D fallback has simpler geometry.
- No previous-frame crossfades. A seek and sequential render at the same time use the same staging and time-derived edit effects.
- Node renderer tests use a canvas double for paths and draw calls. Real browser export is exercised separately; real-device performance and compatibility still need a fresh pass.
- Phase 3 limits: over-shoulder shots use offset side framing of two front-facing characters, not true shoulder occlusion. Compatible same-location action blending lasts at most 0.16 s, not skeletal retargeting. Sitting uses IK over a bench prop without hand contact; hair/bag secondary motion is procedural. DOF is 2D edge blur. Selected long cues add a motivated change of shot size; the rest cut at scene boundaries. Cloud software WebGL measured about 320 ms/frame direct at 1080 × 1920 and 87 ms at 450 wide; export averaged about 360–380 ms/frame with capture. These Phase 3 performance measurements predate offline export; the fallback still uses MediaRecorder capture and can drop frames. Real-device GPU performance and browser CPU 3D export are unverified.
- Next steps: wider metaphor coverage, real-device GPU QA, AAC-capable browser QA and export memory improvements.

## Phase 3.1 export rules

- `dist/offline-export.mjs` selects compatible video and audio encoders, uses fixed frame indices and sample-indexed audio, and muxes actual WebCodecs chunks. It is separate from the renderer; call the shared `drawFrame` for every frame. Never use wall-clock time to pick offline frames.
- Check both codecs at the selected dimensions, sample rate and channels; never present video-only output as successful. Close inputs immediately after submission, respect backpressure, yield for cancellation, close encoders, discard partial files and reset preview. Report unsupported codec and real-time fallback honestly.
- Vendored `mp4-muxer.mjs` 5.2.2 and `webm-muxer.mjs` 5.1.4 are MIT-licensed; do not add a runtime CDN.
- Test with `npm test`. `test-browser-export.mjs` is optional real browser QA and `test-export.mjs` independently decodes actual exported files. Never use an ffmpeg-created replacement video as evidence that the Studio exporter works.
- Linux Chromium normal, +100 ms and +400 ms WebM exports passed actual frame/timeline/audio verification; cancellation/retry and labeled real-time fallback were also verified. AAC MP4 and real-device compatibility remain unverified.

## Phase 4 staging rules

- Do not put actors on the train roof or force the train into unrelated lyrics. Station shots place it behind a grounded platform. Use semantic places and retain the original voxel identity.
- Use deterministic, time-derived actor translations, root rotations, role-specific actions and prop contact approximations. Tracking camera follows the action. Keep both heads visible when both actors matter, and follow the active actor.
- Keep lyrics above picture effects and never composite the prior finished frame, including in gaps and instant seeks. DOF source bands must match destination bands.
- `npm test` now also runs `test-staging.mjs`. Inspect actual rendered frames and test the unchanged offline export path when adjusting shots.

## File map

- `dist/index.html`, `dist/style.css`: editor interface.
- `dist/app.mjs`: editor, audio, timeline, project JSON and shared preview/export frame path.
- `dist/offline-export.mjs`: deterministic export and muxer selection.
- `dist/director.mjs`: parsing, direction, story flow, audio analysis and project schema.
- `dist/staging.mjs`: semantic sets, blocking, shot plan and transitions.
- `dist/renderer.mjs`: 3D/2.5D rendering, choreography, expressions, camera and transitions.
- `dist/reference-models.mjs`: original character and train geometry.
- `dist/pixel-font.mjs`: pixel lyric alphabet and fitting.
- `dist/three.js`: bundled Three.js.
- `test.mjs`, `test-renderer.mjs`: Node tests.

See README for run commands and full notes.

## Phase 4.1 transition rules

- `dist/transitions.mjs` is the pure boundary planner. It uses adjacent semantic actions and the current timestamp to produce the same motif and framing target on both sides of a cut. Keep the cue start/end exact. Do not force effects on unchanged semantic blocks, gap entry, or very short cues.
- Render matching props as original 3D geometry using camera-space projection and draw text only after picture effects. Do not cache or blend old lyric frames or introduce new external assets. Keep the emergency 2.5D path usable.
- Run `node test-transitions.mjs`, `node test-renderer.mjs` and the full test suite. Verify real exported output rather than a stand-in video. Distinguish creative approximation and browser/device validation limits.

## Phase 4.2 mood and editing rules

- `dist/mood.mjs` adds deterministic short-window energy and onset estimates, and lyric-derived warmth/drive profiles. Never reinterpret an explicitly sad lyric as a cheerful scene solely because the audio is loud.
- `dist/transitions.mjs` precomputes edit families from adjacent actions, places, mood and energy. Avoid repeating the same family at adjacent boundaries and penalize recently used families. Render distinct camera paths and picture effects. Keep the same plan for seeking, preview and export; rebuild on style, override, audio or storyboard change.
- Do not copy reference artwork/music or cache an old lyric-bearing frame. Keep all current cue text on the final layer and respect blank gaps.
- Test all eight transition families, all world/scene combinations, mood response, repeated cut avoidance and actual browser export. Keep the previous deterministic WebCodecs path unchanged. Real-device GPU performance and AAC MP4 are not established by Node or Linux Chromium checks.

## Phase 4.3 custom prompt director

- `dist/prompt-director.mjs` compiles the user's creative direction independently of lyric meaning; never call the automatic lyric classifier when Custom prompt is selected. No credentials or API integration; document constrained local interpretation clearly.
- Prompt shot boundaries are distinct from lyric timing. The combined segments retain `lyricStart`, `lyricEnd`, exact text, and blank lyric gaps. Continue action clock through lyric-only subdivisions and apply user-selected transition only at visual boundaries.
- A valid explicit prompt location, cast, shot type, lighting, camera and mood takes precedence over heuristic lyric attributes. Auto director remains available and backward-compatible. Keep the current rendering engine, original character/sets and deterministic audio export.
- Persist mode and prompt in local storage/project JSON. Generate only after input validation; never silently run an old plan as the new prompt. Copy AI brief only on explicit user action, and never send user lyrics/audio to a third-party service automatically.
- Run `npm test`, exercise UI mode switching, prompt persistence and project import, mobile layout, exact caption boundaries and actual offline export. Disclose untested physical devices or arbitrary generative visual instructions.

## Experimental scene-plan importer

- Continue on `scene-plan-importer`; do not merge to main without the user's explicit approval.
- `dist/scene-plan.mjs` validates data only, renders box geometry and evaluates picture transitions from absolute time; `dist/scene-plan-page.mjs` is the separate prototype UI. Maintain strict versioned schema, limits and backwards compatibility. Never execute AI input or load URLs from it.
- Treat the original Studio as the stable path until imported-plan preview, audio clock and export can share its frame pipeline. Preserve existing rigs, fonts, source assets and supported workflows.
- Follow SCENE_SCHEMA.md, ROADMAP.md and CHANGELOG.md. Run all prior tests, importer regressions and actual browser tests (when available). Never call a silent prototype a completed audio-synced exporter.
- Use original AI-authored test fixtures, not copyrighted or user-uploaded assets. Update docs and commit incrementally at each verified phase.

- Version 2 normalizes reusable object definitions and stable instance placements in dist/scene-plan-v2.mjs; shared limits live in dist/scene-plan-schema.mjs. dist/scene-plan-objects.mjs uses only original bundled Three.js exports. dist/scene-plan-player-v2.mjs caches at most two scene groups and uses shared geometry/materials. Keep version 1 parser and sample compatible.
- Transition targets are actual instance IDs in their departing shot; use stable definitions and deterministic absolute-time transforms. Do not treat new object names as existing templates.

## Cinematic scene-plan extension

- `dist/scene-plan-camera.mjs`: timestamp-only monotone camera tracks, aperture-space pose mapping, pose interpolation. The v2 player renders the destination through the outgoing object's local XY opening; the incoming camera must start at the same mapped pose. Keep captions separate from render target and clear/dispose it responsibly.
- Optional v2 camera and lighting fields plus local procedural textures are strictly validated; older plans retain the original defaults. Do not copy the supplied film's song-specific scenes, replace the voxel models/fonts, add external dependencies or claim the source film's full HDR/character engine is integrated. Keep the stable Studio/audio/export untouched.
- Run `test-scene-plan-cinema.mjs` plus the full suite and real browser portal sample tests. Validate the picture join and deterministic seeks, not just the math. Portal geometry can be obstructed by a poorly authored scene; inspect the preview.

## Cinematic scene-plan editor

- Keep the stable Studio intact. Scene-plan v2 now shares the actual deterministic offline encoder and a single timestamp-driven renderer between preview/export. The uploaded audio clock drives preview; silent samples use a silent clock. Never include user audio/reference uploads in Git or site deployment.
- `scene-plan-actors.mjs` uses the original reference character geometry and timestamp-derived acting. `motion` tracks move actual roots; action/joint keys animate limbs independently. Preserve the original appearance and strict geometry/track limits.
- `scene-plan-page.mjs` owns the audio decode, import validation, transport, aspect ratios, scene editing, project JSON and cancellation. Don't publish stale or partial exports. `scene-plan-player-v2.mjs` implements transition picture rendering from fresh current-time scenes, never prior lyric frames.
- `npm test` includes `test-scene-plan-film.mjs`. Use real browser tests and actual encoded output for export evidence. Distinguish browser verification from device and MP4 compatibility; preserve the separate branch and do not merge main without explicit approval.

## Film quality renderer
- `scene-plan-cinema.mjs`: linear half-float color and depth, quarter-resolution world-space volume rays tested against the key shadow map, bright-pass bloom, depth AO/DOF, filmic output, 3D atmosphere and sky. Keep deterministic, locally bundled, and explicit about HDR fallback. Avoid changing the original rig/texture/font assets.
- `scene-plan-physics.mjs`: pure absolute-time arc-length gait, two-bone contact solving and analytic jump/inertial response. `scene-plan-actors.mjs` attaches the original model geometry to these constraints; contacts are bounded by reach, not full-body dynamics. Keep exact seeks and export match.
- `scene-plan-scatter.mjs` and `scene-plan-objects.mjs`: seeded reusable geometry with bounded instancing and keep-clear regions. No user shaders, scripts, URLs or unbounded AI object placement. Preserve old plans. Test all new fields and the actual browser output, not an unrelated FFmpeg reference clip.

## Unified integration rules

- Keep `dist/` the single canonical source directory; no duplicate root JavaScript uploads. Preserve both Classic and Scene Plan page routes, standalone book demo, original film, and bundled font licenses.
- Load local Indic fonts before drawing; caption fitting includes per-word extrusion bounds, both placements and all four supported aspect ratios. Preserve the exact cue/gap semantics.
- Recurring object match-cut joins must use a consistent prop-local camera anchor, not approximate screen position; nonuniform scale and mismatched definitions are not guaranteed exact.
- The integrated browser tests exercise mobile control defaults, both editors and the book demo. Do not conflate CPU or canvas tests with full GPU or phone performance.

## One Studio entry point

Preserve the single root entry point and three integrated director modes. Auto must regenerate the editable local shot prompt from actual lyric timing and semantics; external scene JSON is validated data, never executable. Use the shared v2 player for generated and imported cinematic scenes; do not silently render an arbitrary imported plan using unrelated Classic scenes. Keep the independent audio clock, caption gaps, original movie and export dimensions. `build-pages.mjs` stages the canonical static assets at the Pages root and old bookmarks redirect. Keep source in `lyricframe-studio/dist/`, not duplicate files at the repository root.

The root `index.html` is generated by `build-root-entry.mjs` for source-backed Pages compatibility. Never edit it independently. Regenerate it after changes to canonical HTML.

- Preserve the 16 distinct storybook sets and semantic scene selection; avoid forcing the same lantern or train into unrelated lyrics. Exact user-authored JSON plans are not rewritten by the automatic story director.
- Validate actual rendered reference-style shots and transition boundaries with the cinema contact sheet. Keep contrast, character scale, sky/lyric safe space, deterministic seeking, and the original pixel-voxel art identity. Do not claim reference parity based solely on syntax or schema tests.

## Integrated upgrade rules

- Keep the normal root Studio, its project/audio/lyrics/timeline, and one export path. The **AI cinematic plan** shortcut copies the strict versioned JSON brief with the actual timed creative notes and opens only the integrated JSON mode. Do not redirect to a second editor.
- Local Auto/Custom remains deterministic and recipe-based. Explicit mood drives face/color grading independently of action. Keep shots and captions on the exact audio clock. A train journey uses a carriage interior and seated characters (not a locomotive roof); sky uses a genuinely raised original island with no ground plane. Maintain set/box budgets and keep cast identities stable within a song.
- When cinematic rendering fails, notify the user; do not silently export the classic renderer. Preserve an explicit Classic choice. Test actual HDR frames and actual browser-encoded output.
- `test-unified-upgrade.mjs` exercises the 23-shot regression with an original placeholder caption. The optional `test-unified-upgrade-browser.mjs` uses real Chromium; software GPU verification does not establish real Android/iOS performance.
