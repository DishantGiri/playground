# Click Frenzy · Antigravity

Implement a focused upgrade to Click Frenzy in Bored?. Inspect `/play/click-frenzy`, `ArcadeGameRenderer.tsx`, and `ClickFrenzy.tsx`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/click-frenzy`.
- **Rules**: Score maximum valid taps/clicks within the fixed 10-second burst timer, tracking live CPS (clicks per second) and personal bests.

## Motion and feel

1. **Click pad compression & floating `+1` bursts**: Instant tactile button depress on `pointerdown` and pooled lightweight `+1` / ripple markers at the tap coordinates without DOM leaks.
2. **CPS intensity ring**: Smooth progress ring showing time left and speed tier transitions rendered via `requestAnimationFrame`.

## Controls, sound and one-screen layout

- Measure `pointerdown` (and single-trigger `Space`/`Enter` non-repeat) inside one centered `100dvh` arena with high-contrast target pad, live CPS, and muted-by-choice synth ticks.

## Edge cases and verification

- Test holding down `Space` key auto-repeat filtering (`e.repeat`), preventing post-expiry extra taps from counting after `0.0s`, and clean reset between back-to-back runs.
