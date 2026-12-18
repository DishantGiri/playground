# True or False · Antigravity

Implement a focused upgrade to True or False in Bored?. Inspect `/play/true-or-false`, `/quiz/true-or-false`, and `TrueOrFalse.tsx`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/true-or-false` and `/quiz/true-or-false`.
- **Rules**: Rapidly judge factual or bizarre statements as True or False before time/lives run out, chaining accuracy combos.

## Motion and feel

1. **Split True/False card stamp**: Tapping or swiping stamps a crisp `TRUE` or `FALSE` badge over the statement card and reveals correctness with subtle vertical bounce or horizontal shake.
2. **Countdown bar urgency**: Smoothly shrink remaining-time fill bar driven by wall clock elapsed time without per-frame React churn.

## Controls, sound and one-screen layout

- Support big thumb-friendly `True` / `False` buttons, `ArrowLeft`/`ArrowRight` or `T`/`F` keys inside one `100dvh` card frame with local state and zero API latency during turns.

## Edge cases and verification

- Test simultaneous left/right key presses, timeout boundary coincident with late click, and full state/timer reset on replay.
