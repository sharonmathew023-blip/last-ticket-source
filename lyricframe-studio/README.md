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

## Architecture

- `dist/index.html`, `dist/style.css`: responsive editing interface.
- `dist/app.mjs`: audio decode, player, timeline, editor, local persistence, project import/export and MediaRecorder export.
- `dist/director.mjs`: timestamp parser, multilingual phrase-based scene selection, gap handling, BPM/energy analysis and project JSON validation.
- `dist/renderer.mjs`: 3D scene/choreography, procedural textures, lighting, camera, compositing and software fallback.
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

Both passed at export. The second script checks every visual world/scene combination and typography size constraints, not actual rendered pixels or browser encoding. Earlier builds passed a live browser 720p export check; this restored visual revision still needs a fresh real-device browser and export pass.

## Known limitations and next steps

- The director is phrase-based, not an LLM: metaphor, negation, unusual languages or complex narrative may require editing a scene.
- Estimated beats are approximate. Line timestamps are authoritative; word timing and lip sync are not implemented.
- Export is real time and browser-dependent. MP4 is selected when supported, otherwise WebM. Slow phones may drop frames; background tabs may throttle rendering. 4K support is not yet implemented.
- Audio uploads are not persistently saved. Project length and audio size are capped.
- The GPU and CPU paths have different shading; the emergency 2.5D fallback has simpler geometry.
- Project JSON does not include audio, rendered video or local storage history.
- Next: stronger semantic director, smoother scene transitions, performance work, real-device QA (Android/iPhone/desktop) and deterministic frame-by-frame export.

The studio does not bundle the original film soundtrack or lyrics. Use your own or authorized audio.
