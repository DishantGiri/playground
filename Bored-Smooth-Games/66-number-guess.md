# Number Guess · Antigravity

Implement a focused upgrade to Number Guess in Bored?. Inspect `/play/number-guess`, `/multiplayer`, `NumberGuess.tsx`, and `OnlineNumberGuess.tsx`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/number-guess` (solo) and `/multiplayer` (`number-guess`, 1v1 turn-based).
- **Rules**: Find the hidden integer (`1–100`) in minimal attempts using `Too High` / `Too Low` / proximity temperature clues; online players race turn by turn.

## Motion and feel

1. **Range thermometer slider**: Animate narrowing legal `[min, max]` bounds visually along a horizontal range bar as players eliminate impossible values.
2. **Heat chip pop**: Tag each submitted guess chip (`Burning`, `Warm`, `Cold`) with subtle entry scale and celebration burst when hitting the exact number.

## Controls, sound and one-screen layout

- Provide numeric keypad / input + quick preset chips inside `100dvh`, retaining input focus across guesses; keep target number client-side in solo and server-secret in online 1v1.

## Edge cases and verification

- Test out-of-range/NaN input validation, out-of-turn submission rejection in multiplayer, and exhausting max attempts cleanly revealing the secret number.
