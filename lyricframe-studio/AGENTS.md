# LyricFrame Studio development rules

## Goal

Turn user-provided audio and timed lyrics into a cinematic, original voxel-style music video, with consistent characters and actions chosen from lyric meaning.

## Workflow

- Inspect the existing source and tests before changing anything. Preserve the existing architecture and working features; do not rebuild from scratch without approval.
- Keep all edits inside this studio directory unless explicitly asked to edit the original film.
- No external AI service or backend is required by the current version. Never add secrets, credentials, trackers or uploaded user files to the repo.
- Preserve original voxel art, pixel lettering, detailed reference characters, textured train/worlds, expressive motion and 9:16 composition. Use original or authorized assets, not copied commercial-game assets.
- Audio is the master clock. Honor exact cue ranges and explicit blank gaps in preview and export. Do not require manual tapping to sync.
- Keep lyrics readable, normally at most two lines, centered with safe margins, away from faces; split long lines over their time range rather than crushing the size.
- Keep mobile and desktop responsive and maintain the WebGL, CPU 3D and emergency 2.5D paths.
- Preserve 720p/1080p export, silent demo, editable storyboard and local processing. Label approximate or unsupported features truthfully.
- Run both `node test.mjs` and `node test-renderer.mjs`, syntax-check edited JavaScript, and test browser playback/export where possible. Report failures and any unverified paths.
- Keep changes incremental and document known limitations in README. Do not claim that tests prove real-device playback or encoding unless actually tested.

## File map

See README for module responsibilities, run commands and limitations.
