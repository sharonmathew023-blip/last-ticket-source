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

## Architecture

- `dist/index.html`, `dist/style.css`: responsive editing interface.
- `dist/app.mjs`: audio decode, player, timeline, editor, local persistence, project import/export, shared preview/export frame path (`drawFrame`) and MediaRecorder export.
- `dist/director.mjs`: timestamp parser, clause/sentence analysis, metaphors, negation, story flow, multilingual scene selection, gap handling, BPM/energy analysis and project JSON validation.
- `dist/renderer.mjs`: 3D scene/choreography, expressions, camera moves, gap-safe scene transitions, seek/instant frame reset, procedural textures, lighting, compositing and software fallback.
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

Both passed after Phase 2. The second script checks every visual world/scene combination, typography size constraints, transition blending between lyric scenes, gap-safe transitions that do not draw the previous lyric frame, and instant seeks that clear stale transition state. It uses a canvas double, so it checks draw calls and paths, not actual rendered pixels or browser encoding. Live browser preview checks passed for the Phase 2 storyboard, seek and transition drawing. A fresh real-device browser export pass is still needed.

## Known limitations and next steps

- The director is rule-based, not an LLM. It handles the listed metaphors, negators and five language families, but unusual idioms, sarcasm or mixed-language lines may still need a manual scene choice.
- Estimated beats are approximate. Line timestamps are authoritative; word timing and lip sync are not implemented.
- Export is real time and browser-dependent. MP4 is selected when supported, otherwise WebM. Slow phones may drop frames; background tabs may throttle rendering. 4K support is not yet implemented.
- Audio uploads are not persistently saved. Project length and audio size are capped.
- The GPU and CPU paths have different shading; the emergency 2.5D fallback has simpler geometry.
- Project JSON does not include audio, rendered video or local storage history.
- Scene transitions between lyric scenes blend the previous rendered frame, so the crossfade depends on sequential playback or export. A direct seek jumps to the scene without a blend, which is intentional and clears stale frames. Transitions into silent gaps or instrumentals fade from dark and do not show the previous lyric.
- Preview and export share the same choreography and timing code (`drawFrame`), but export is still real-time MediaRecorder capture, not a deterministic offline encoder. Device frame drops can still change smoothness.
- Next: wider metaphor coverage, performance work, real-device QA (Android/iPhone/desktop) and deterministic frame-by-frame export.

The studio does not bundle the original film soundtrack or lyrics. Use your own or authorized audio.
