# AI scene-plan roadmap

**Current checkpoint — unified cinematic repair:** Auto, Custom and imported v2 JSON now share the Studio. The 26 procedural locations, prop-led transitions, seeded cast, cameras, IK, film pipeline and deterministic exporter are integrated. Next: physical Android/iOS performance and memory testing, more expressive interaction/contact and world construction, reference-quality review of complete songs, and long 1080p export validation. Historical phase table below describes earlier checkpoints, not the current capability list.

Primary branch: `scene-plan-importer`. Do not merge into main without Sharon's explicit approval.

Architecture: external AI = creative planning; versioned JSON = communication; deterministic renderer = execution. No mandatory AI subscription, backend or arbitrary imported code. The existing Studio (Auto and Custom prompt modes, character models, local audio, export) remains unchanged until a new scene-plan mode is tested.

| Phase | Status | Work |
| --- | --- | --- |
| 01 JSON importer | Verified, hardened | Sample and independent AI-authored fixture; invalid plans cannot replace a good preview |
| 02 Procedural box generator | v2 verified | Multi-object scenes, placements/rotations/scales, recurring IDs and bounded geometry instancing |
| 03 fill_screen | Targeted v2 verified | Actual object bounds and stable instance ID select movement, matching color cover; portal available in phase 05 |
| 04 Validation | v1 complete | Strict fields, positive sizes, time/resource limits, legacy import and actionable errors |
| 05 Universal transitions | Portal implemented | Live scene-space aperture and mapped camera join; pass_in_front, morph, fly_through, match_cut, tile_reveal, zoom_out, particle_dissolve pending |
| 06 Materials / textures | Basic v2 integrated | Pixel/clay/weave/wood, matte/metal/emissive/glass, configurable key/rim/ambient/fog; cinematic shadows/bloom/refraction pending |
| 07 Character animation | Existing Studio only | Connect original rig and joint tracks to scene plans |
| 08 Cameras | Keyframes implemented | Optional camera positions, targets and FOV with monotone interpolation; default dolly preserved |
| 09 AI prompt | v2 contract | Stable recurring props and reusable environments; camera, lighting and portal instructions; character expansion pending |
| 10 Audio and lyrics | Captions verified | Shared exact timestamp parser; audio as scene-plan playback clock pending |
| 11 Story continuity | Pending | Stable actor IDs and recurring prop IDs with continuity state |
| 12 Studio integration | Pending | Add scene-plan mode to existing editor without breaking Auto/custom modes |
| 13 Editing | Pending | Scene/timeline controls, object and camera editing, project persistence |
| 14 Export | Existing Studio only | Reuse deterministic export with actual scene-plan frame path |
| 15 Mobile | Browser layout only | Device memory/thermal/performance testing, ratio support and CPU fallback |

Next: implement pass_in_front, morph and fly_through transitions against the v2 instance IDs and bounds, then additional transitions. Keep tests and the old schema working.

### Cinematic film integration

Implemented: original actor rigs + absolute motion/joints, expanded transition engine, directional shadows and procedural atmosphere, upgraded separate Studio workflow with audio, exact timeline, shot JSON editing, project saves, four ratios and deterministic exporter. Remaining: physical contact/IK and rig customization, more realistic volumetric lighting and real 3D word placement, mobile profiling and device codec QA, real-time fallback in the new editor, richer graphical timeline and object manipulation.

### Film quality checkpoint
Implemented: real HDR/depth film pipeline, world-space shadowed volumetric illumination, deterministic IK/contact/secondary-motion primitives, seeded shader-safe geometry scatter, quality modes. Next: improve authoring of hand-off/collision interactions and environment-specific blocking, more detailed facial/rhythm choreography, physically simulated cloth/collisions if needed, richer textures, and hardware/mobile performance measurements. Existing art direction is preserved; full external reference fidelity still depends on the AI-authored scene plan and hardware.
