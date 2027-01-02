# AI scene-plan roadmap

Primary branch: `scene-plan-importer`. Do not merge into main without Sharon's explicit approval.

Architecture: external AI = creative planning; versioned JSON = communication; deterministic renderer = execution. No mandatory AI subscription, backend or arbitrary imported code. The existing Studio (Auto and Custom prompt modes, character models, local audio, export) remains unchanged until a new scene-plan mode is tested.

| Phase | Status | Work |
| --- | --- | --- |
| 01 JSON importer | Verified, hardened | Sample and independent AI-authored fixture; invalid plans cannot replace a good preview |
| 02 Procedural box generator | Prototype | One arbitrary box object per shot; multi-object scene/world, reuse, materials pending |
| 03 fill_screen | Prototype verified | Timestamp-driven scaling + matched color cover; improve physical object coverage |
| 04 Validation | v1 complete | Strict fields, positive sizes, time/resource limits, legacy import and actionable errors |
| 05 Universal transitions | Pending | portal, pass_in_front, morph, fly_through, match_cut, tile_reveal, zoom_out, particle_dissolve |
| 06 Materials / textures | Prototype | Shared pixel texture, materials and emissive/glass/metal support pending |
| 07 Character animation | Existing Studio only | Connect original rig and joint tracks to scene plans |
| 08 Cameras | Prototype | One deterministic dolly; AI camera targets, keyframes, shot grammar pending |
| 09 AI prompt | Initial contract | Reusable objects, story continuity and richer schema vocabulary pending |
| 10 Audio and lyrics | Captions verified | Shared exact timestamp parser; audio as scene-plan playback clock pending |
| 11 Story continuity | Pending | Stable actor IDs and recurring prop IDs with continuity state |
| 12 Studio integration | Pending | Add scene-plan mode to existing editor without breaking Auto/custom modes |
| 13 Editing | Pending | Scene/timeline controls, object and camera editing, project persistence |
| 14 Export | Existing Studio only | Reuse deterministic export with actual scene-plan frame path |
| 15 Mobile | Browser layout only | Device memory/thermal/performance testing, ratio support and CPU fallback |

Next: finish the universal object generator with bounded multi-object geometry and material properties, then implement target-based transitions against the new schema. Keep tests and the old schema working.
