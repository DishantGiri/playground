# Flag & Country Quiz · Antigravity

Implement a focused upgrade to Flag & Country Quiz in Bored?. Inspect `/play/flag-country-quiz`, `/quiz/flag-country-quiz`, `FlagCountryQuiz.tsx`, and `/api/countries`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/flag-country-quiz` and `/quiz/flag-country-quiz`.
- **Rules**: Identify the country matching the rendered flag silhouette/artwork from four shuffled choices per question without repeating countries in a session.

## Motion and feel

1. **Flag frame settle & option press**: Crisp cross-fade/scale reveal on new flag SVG/art plus immediate tactile press feedback on choice tiles.
2. **Streak badge pulse**: Animate streak multiplier glow subtly on consecutive correct answers while keeping layout geometry fixed.

## Controls, sound and one-screen layout

- Fit flag stage, score/streak bar, and 2×2 choice tiles cleanly inside `100dvh` on mobile (`360×640`) and desktop (`1366×768`) with keys `1–4` and local session caching.

## Edge cases and verification

- Test duplicate choice prevention, fallback rendering when an external flag image fails, and keyboard numeric shortcuts after round completion.
