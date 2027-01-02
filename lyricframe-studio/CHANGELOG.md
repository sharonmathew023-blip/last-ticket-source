# Changelog

## HDR artifact hotfix

- Reproduced a deterministic black rectangle in the 0.9 s train shot, in raw HDR frames and the actual VP8 export. Non-finite half-float color samples propagated through the bloom blur. Guard HDR radiance, recover isolated invalid source texels, and bound transmittance before the film passes. Keep normal HDR lighting, depth of field and glow.
- Check the exact defective region in the browser canvas and in frame 27 of the actual offline export; version the render dependency chain together.

## Unified cinematic repair

- Reconciled the flexible-director update with the integrated Studio cinematic upgrade. Added five regional environments, train interior staging, seeded dressing, literal action verbs, role-specific gesture/IK, and an integrated external AI brief.
- Preserved all explicitly timed shots up to the schema limit. Improved portal alignment, local object reveals, prop morphs and honest transition fallback notes. Refined HDR grade and volumetric lighting; restored slow-preview adaptation and exact audio pause.
- Added regression checks for the full 23-shot example, six distinct physical actions, train seating, morph/match target validity, regional geometry, 34 authored shots and AI brief handoff.


## Scene-plan importer — checkpoint 1

- Audited actual branch head `e2f64b6` (successor to `8630c32`), verified Studio source blob hashes, ran original test suite.
- Reproduced negative/zero geometry, string transition duration, unbounded timing, unknown schema version and unknown-field validation bugs before fixing them.
- Introduced version 1 strict validation, geometry/time/resource budgets, legacy normalization, shared Studio lyric parser, caption coverage validation.
- Added independent original AI-authored plan fixture and automated regression tests.
- Fixed long lyric timing (pass real cue timestamps), exact caption boundaries and gap behavior at final frame.
- Made UI import atomic and paused prior preview on errors; disposed prior player resources; kept generated prompt separate from import text.
- No changes to original Auto/custom directors, Studio audio/export path, or main branch. Experimental importer remains a silent browser preview.

Verification: all eight npm test scripts passed. Cloud Chromium at 393×852 rendered the original four-shot sample and independent three-shot plan; center cover RGB [143,211,255] matched immediately before and at the first cut, full canvas data matched after a nonsequential seek, invalid JSON preserved the paused prior preview, previous player disposal was verified, and copying the brief preserved the JSON input. No page errors were observed in that run. This is an emulated mobile viewport, not a physical Android/iOS GPU test.

## Scene-plan importer — checkpoint 2

- Added v2 data-only format: reusable box definitions, stable instance IDs, individual world transforms, local box rotations and four bounded procedural materials. Existing v1 imports, sample and stable Studio stay compatible.
- Added a multi-object original sample featuring a recurring lantern, cottage, tree, bridge, water and stars; AI brief now requests v2.
- Added lazy two-scene cache and instanced opaque geometry with shared materials/texture; transparent glass has independent sorting. Targeted fill_screen moves the actual chosen object using world-space corner bounds; the same instance can retreat from the next scene's cover.
- Fixed trimmed Three.js compatibility (Group/Matrix4 instead of unavailable Object3D/Box3 constructors) after the first browser attempt caught it.
- npm test passes nine scripts. Mobile-sized cloud Chromium rendered all three distinct scenes, identical full pixels after returning to a time, matching cover RGB [255,220,130] at both cut boundaries, exactly two cached scenes, v2 brief and no observed page errors. 540×960 canvas. No physical device, audio export, or extra transition claimed.


## Scene-plan importer — cinematic checkpoint 3

- Adapted the supplied song-film engine's aperture-space camera mapping, monotone camera interpolation and warm/cool cinematic lighting concepts to strict optional v2 JSON fields. No copied song-specific scenes or replacement renderer.
- Added live `portal` transition through an actual authored box-frame opening, rendering the destination in a reusable render target. The matching camera pose is used on both sides of the cut; captions are drawn only after the picture.
- Added key/rim/ambient lights, fog, deterministic clay/weave/wood texture options, and an original portal sample. No extra CDN or vendor dependency.
- All 10 npm test scripts passed. Mobile-sized Chromium: portal at 540×960, 393×852 viewport, deterministic full-canvas seek, two-scene cache, mean absolute channel difference 1.117/255 across the portal boundary in the picture region below captions (small edge differences; not pixel-perfect), old v1/v2 exact cover checks still pass. Initial console logged a missing resource (404); subsequent sample requests and page errors were clear. No real device or scene-plan audio/export test.

## Cinematic scene-plan film editor
- Added original character acting, face states, animated instance transforms and custom joint tracks.
- Added six-shot original cinematic sample with dense voxel props, shadow lighting, atmosphere, pass, portal, morph, particle reveal and matched framing.
- Expanded transitions and validation while preserving legacy plans and classic Studio.
- Integrated local audio decode and master playback timeline, scene editing, creative-direction prompt, project JSON, four ratios, preview resolution selection, and existing offline audio/video muxer.
- Added pure schema/acting regression tests. Browser/device and codec verification results are reported separately.

### Scene-plan film quality upgrade
- HDR render targets, depth-aware cinematic focus and contact AO, real shadow-tested volumetric lights, softened multi-scale bloom, ACES-style color, 3D sky and atmosphere.
- Physical-material variations, beveled voxel surfaces, seeded instanced scenery with object budgets; redesigned original six-shot sample.
- Distance-driven planted-foot gait, two-bone arms/legs, gaze, contact targets, ballistic jumps and deterministic secondary response.
- Film/Balanced/Classic GPU modes, unchanged audio-master timeline and offline export; stricter optional fields plus physics/scatter regressions.
