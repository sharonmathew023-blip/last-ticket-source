# Changelog

## Scene-plan importer — checkpoint 1

- Audited actual branch head `e2f64b6` (successor to `8630c32`), verified Studio source blob hashes, ran original test suite.
- Reproduced negative/zero geometry, string transition duration, unbounded timing, unknown schema version and unknown-field validation bugs before fixing them.
- Introduced version 1 strict validation, geometry/time/resource budgets, legacy normalization, shared Studio lyric parser, caption coverage validation.
- Added independent original AI-authored plan fixture and automated regression tests.
- Fixed long lyric timing (pass real cue timestamps), exact caption boundaries and gap behavior at final frame.
- Made UI import atomic and paused prior preview on errors; disposed prior player resources; kept generated prompt separate from import text.
- No changes to original Auto/custom directors, Studio audio/export path, or main branch. Experimental importer remains a silent browser preview.

Verification: all eight npm test scripts passed. Cloud Chromium at 393×852 rendered the original four-shot sample and independent three-shot plan; center cover RGB [143,211,255] matched immediately before and at the first cut, full canvas data matched after a nonsequential seek, invalid JSON preserved the paused prior preview, previous player disposal was verified, and copying the brief preserved the JSON input. No page errors were observed in that run. This is an emulated mobile viewport, not a physical Android/iOS GPU test.
