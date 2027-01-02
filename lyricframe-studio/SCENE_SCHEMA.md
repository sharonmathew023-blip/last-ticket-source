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
