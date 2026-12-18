# Guess the Country · Antigravity

Implement a focused upgrade to Guess the Country in Bored?. Inspect `/play/guess-the-country`, `/quiz/guess-the-country`, `CountryGeoMap.tsx`, and `GuessTheCountry.tsx`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/guess-the-country` and `/quiz/guess-the-country`.
- **Rules**: Recognize countries from Natural Earth 50m GeoJSON mainland outlines (excluding distant island zoom distortion) and pick the right country name or clues.

## Motion and feel

1. **Vector outline draw & camera fit**: Smoothly frame each country's mainland bounding box inside the dark slate map canvas and pulse the highlighted territory fill on reveal.
2. **Option feedback & streak pop**: Highlight matched vs correct country buttons with micro bounce while advancing rounds without GeoJSON re-parsing.

## Controls, sound and one-screen layout

- Fit GeoJSON SVG map, difficulty/region info, and answer choices inside one `100dvh` viewport; parse and cache GeoJSON geometry once per session in browser memory.

## Edge cases and verification

- Test mainland framing for France, Chile, and Norway, missing ISO geometry fallback handling, and zero repeated countries until the pool is exhausted.
