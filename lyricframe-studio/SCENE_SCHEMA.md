# Scene plan JSON schema — version 1

This is the experimental scene-plan importer's data-only contract. It is separate from the legacy Studio project format. No code, expressions, file paths, external assets or URLs are executed or loaded from a scene plan.

```json
{
  "version": 1,
  "shots": [
    {
      "time": 0,
      "end": 3,
      "background": "#1b2454",
      "object": {
        "name": "Paper lantern",
        "boxes": [
          {"color": "#ffb13b", "size": [2, 2, 2], "pos": [0, 3.5, 0]},
          {"color": "#fff1a8", "size": [1, 1, 0.15], "pos": [0, 3.5, 1.05]}
        ]
      },
      "transition": {"move": "fill_screen", "seconds": 0.6}
    }
  ]
}
```

- Root: `version` (1), `shots` (1–60); optional `lyrics` text (metadata only; the user's lyric input is authoritative).
- Shot: `time`, `end`, `background`, `object`, `transition`. Times are finite numeric seconds, first shot starts at 0, strictly increasing, non-overlapping, max 900 seconds. Explicit gaps are allowed and reported. The last shot must cover the last lyric.
- Object: optional descriptive `name` (1–80 characters), required `boxes` (1–400).
- Box: `color` six-digit hex, `size` three finite numbers from 0.01 to 50, `pos` three finite numbers from −50 to 50. Y is up; the floor is y=0 and camera starts at positive Z. Positive size only.
- Total budget: 6,000 boxes across shots, 1.5 million JSON characters. No extra fields or unknown versions. Markdown JSON fences are accepted.
- Transition: leaves its shot and covers the next shot boundary, `move` must be `fill_screen`, `seconds` must be a numeric 0.2–2.0. The requested span is shortened for very short adjacent shots. The current prototype scales the hero object and uses a matching solid-color cover at the cut; it is not a true scene-space portal or mesh morph.
- Legacy unversioned plans are accepted and normalized to version 1. Missing ends are inferred from the next shot, or last start + 3 seconds; missing transition uses fill_screen/0.6 seconds. Unknown versions and keys fail with a location-specific error.
- Captions are independently parsed by the original Studio parser. No old caption is reused across a gap or cut. Rendering is timestamp-driven, but this separate preview is still silent and does not have the Studio audio/export integration.

The next schema revision will add ID-addressable reusable objects, materials, character rigs, camera paths and more transition modes. Do not ask an AI to emit unsupported fields before implementation and schema tests exist.

## Version 2 — reusable procedural scene composition

This is the current **Copy AI prompt** authoring format. Version 1 remains importable and the old sample still works.

```json
{
  "version": 2,
  "objects": [
    {"id": "lamp_model", "name": "Paper lantern", "boxes": [
      {"size": [1, 1, 1], "position": [0, 0, 0], "color": "#ffdc82", "material": "emissive"},
      {"size": [1.2, 0.15, 1.2], "position": [0, -0.58, 0], "color": "#694435", "material": "metal"}
    ]}
  ],
  "shots": [
    {"time": 0, "end": 3, "background": "#1b2454", "ground": "#6a5a80",
     "objects": [{"id": "recurring_lamp", "object": "lamp_model", "position": [0, 3.4, 0]}],
     "transition": {"move": "fill_screen", "seconds": 0.6, "target": "recurring_lamp"}}
  ]
}
```

- Root fields: version (2), objects (1–120 definitions), shots (1–60), optional lyrics metadata.
- Definition: id (unique 1–64 characters, ASCII letter followed by letters/digits/underscore/hyphen), optional name, boxes. Names do not choose presets. All geometry comes from the supplied box list.
- Box: required size (three positive dimensions 0.01–50), position (three numbers −50–50), color (hex); optional rotation (XYZ radians, −2π..2π, default zero), material (matte, metal, emissive, glass; default matte), texture (pixel, clay, weave, wood; default pixel). Position is local to its object.
- Shot: required time and end, first time 0, nonoverlapping; background, objects; optional ground (hex or null, default muted gray), transition, camera and lighting.
- Instance: id (unique in shot, stable across the story), object (definition ID, defaults to same as instance ID), optional position (−50..50, default origin), rotation (−2π..2π, default zero), scale (three numbers 0.05..10, default one). Reusing a stable instance ID requires reusing the same definition throughout. Multiple different IDs can reference the same shape; no hardcoded object library.
- Expanded budgets: <=400 boxes per definition, <=6000 unique boxes, <=40 instances and <=800 expanded boxes per shot, <=24000 expanded boxes across all shots. Strict keys/types and numeric ranges are enforced.
- Transition leaves a shot; target names an instance in that shot, move fill_screen or portal, seconds 0.2–2. Object motion is calculated from actual world-space box bounds, with a matching cover to conceal the cut. If that same instance exists in the next shot, it pulls back from the cover. Very short shots shorten both adjacent transition halves to avoid overlapping.
- V2 gaps hold the prior environment until the next visual shot; captions still disappear at their exact ends. The per-shot geometry cache is bounded to two scenes; instanced opaque boxes share material/geometry, glass is rendered as sorted transparent meshes.
- This is still a silent prototype. Motion of objects outside transitions, programmable joints, true bloom, morphs, audio clock and export are not yet supported in v2. Emissive material gives self-lit color, not a fully simulated light source. Glass is stylized transparency, not refraction.

Test with `dist/scene-plan.procedural.json` (Load procedural story). The recurring lantern is the same definition in a cottage courtyard, on a bridge, and among stars; the house, river, bridge, flowers, and sky props are constructed from supplied boxes rather than named templates.


## V2 cinematic extensions (optional, backward-compatible)

- Camera: a shot may contain 1–24 keys, each `{"time":0,"position":[0,3,12],"target":[0,3,0],"fov":45}`. Absolute seconds, first key equals shot start, later keys strictly increase and stay within the shot. Position/target components −100..100; distance at least 0.1; FOV 20–85 degrees. Interpolation is monotone cubic per component with held end values; no keys retains the original dolly.
- Lighting: optional `{"key":{"color":"#ffc184","intensity":2,"position":[4,8,9]},"rim":{"color":"#a4b9ff","intensity":1.7,"position":[-4,6,-6]},"ambient":{"color":"#b6a8d9","intensity":1.2},"fog":{"color":"#393451","near":14,"far":36}}`. All subfields optional; when supplied, each light requires color and intensity 0–5, directional position components −50..50 optional; fog requires color, near 0–150, far > near and ≤160.
- Texture: local deterministic 16×16 pixel/clay/weave/wood patterns, shared by material/texture/color. No URLs or imported code.
- Portal example: `{"move":"portal","seconds":1.8,"target":"gate","portal":{"size":[3.2,3.8],"offset":[0,0,0.38],"entry":[0,2.45,9],"scale":1.1,"yaw":0}}`. Target must be an instance in the departing shot, with X/Y scale ≥0.2. It must be authored as an actual hollow frame with an opening on its local XY plane facing +Z, not a solid box. Size 0.5–20 in each axis, offset −50..50 (default zero), entry −100..100, travel scale 0.25–4 (default 1), destination yaw ±2π (default 0). Portal requires a contiguous next shot. No portal fields on fill_screen. The portal draws the live next world in a depth-tested opening using screen-space sampling and the mapped camera pose. At the cut the incoming camera starts from that exact pose. Camera paths and authored object geometry still need creative verification: the validator cannot prove the aperture is unobstructed or that the camera never intersects geometry.
- Load `dist/scene-plan.portal.json` to inspect an original night-to-sunrise two-shot story with varied textures, cinematic lighting, a recurring lantern and a true portal. No song-specific scene templates were copied. The experimental engine remains silent; the stable Studio still handles audio and video export.

### Optional cinematic fields (version 2, backward-compatible)

- Object definition: `rig: "boy" | "girl"` with optional `boxes: []`. A rig counts as 240 boxes toward geometry budgets. Uses original reference-model geometry, not an externally loaded asset.
- Instance: optional `motion` array (1–24 keys, first at shot time, strictly increasing absolute seconds within shot). Each key: `time`, optional `position`, `rotation`, `scale`; omitted components use base transform. Angles are radians, Y up.
- Rig instance: optional `action` (idle, walk, run, dance, jump, sit, wave, hold, point, reach, cry, ride, hug), `face` (calm, smile, sad, shy, surprised, angry) and `joints` mapping head, torso, left_arm, right_arm, left_forearm, right_forearm, left_leg, right_leg, left_shin, right_shin to 1–24 keys with `time` and `rotation`. Joint keys override acting on those joints. Use root motion for walking/running.
- Shot: optional `atmosphere: {kind, color, density}` with kind dust, rain, snow, fireflies or petals, hex color, density 0–1. Lighting supports boolean `shadows`. Caption supports `{placement: "top" | "bottom"}`.
- Transitions: `fly_through` is the portal mapping engine; `pass_in_front` uses the named physical prop as foreground cover; `tile_reveal` and `particle_dissolve` reveal independently rendered next scene; `cut` is direct. `match_cut`, `zoom_out` and `morph` require `nextTarget` ID in next shot. Morph requires two non-rig definitions of max 120 boxes and interpolates box transforms/colors. Aperture targets must be stationary non-rig geometry. All require existing departing target and seconds 0.2–2, including cut (duration ignored visually).
- All existing v1 and v2 files remain readable; new fields are data only, bounded and validated. See `dist/scene-plan.film.json` for a complete original example.

### Optional film and rig extensions (v2)
Shot `cinema`: `false` disables the film post pass for that shot, otherwise an object with optional numbers `exposure` (0.3–2.5), `bloom` (0–1.5), `aperture` (0–2), `volume` (0–1.5), `ambientOcclusion` (0–1), `saturation` (0.5–1.6), `grain` (0–0.15), `vignette` (0–0.8), `focus` (0.25–100 world units; absent = camera target distance), and `sky` (six-digit hex). The selected renderer quality affects resolution/samples, not timeline.
Shot `scatter`: up to five specs, each with reusable box-definition `object`, integer `count` (1–350), `region` [minX,minZ,maxX,maxZ] within ±60, optional same-format `avoid` region, `scale` [min,max] within 0.05–6, unsigned integer `seed`, `y` ±20. Total cost ≤15,000 source boxes/shot. Avoid areas keep paths clear; scatter objects cannot be individual transition/contact targets. Placement is deterministic and batched.
A rig instance can specify `physics`: optional `facing` ("path" or "authored"), and `leftHand`, `rightHand`, `gaze` each with `target` (another instance ID in the same shot) and `offset` (3 numbers within ±20 in that target's local frame). Hands use reach-limited IK; explicit joint tracks retain their animation override. Walking/running requires actual motion keys. Do not assume full collision physics.


### Integrated custom director

Custom timed directions support up to 60 authored shots and keep independent captions. The incoming instruction's transition describes the join from the prior shot; v2 JSON instead assigns the outgoing transition to that prior shot. New original actions include `run`, `read`, `talk`, `shrug`, and `peek`. Prefer explicit named target IDs for physical contact, recurring-object matches and portable portal anchors. For new geometry use the validated box definitions rather than assuming every descriptive prop is a built-in. All pose and object animation remains data-only and deterministic.
