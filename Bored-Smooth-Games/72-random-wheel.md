# Random Wheel · Antigravity

Implement a focused upgrade to Random Wheel in Bored?. Inspect `/play/random-wheel`, `ArcadeGameRenderer.tsx`, `RandomWheel.tsx`, and `src/lib/games/randomWheel.ts`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/random-wheel`.
- **Rules**: Customize or pick wheel presets (Yes/No, Party Dare, Game Picker, Custom Entries), spin with realistic deceleration, and resolve the exact slice aligned under the top pointer.

## Motion and feel

1. **Easing deceleration & flapper tick deflection**: Spin wheel smoothly via elapsed-time `requestAnimationFrame` deceleration while deflecting the top pointer pin subtly each time a spoke passes.
2. **Winner slice highlight & banner pop**: Pulse the winning wedge and pop the result banner + optional "Remove Winner" / "Spin Again" actions.

## Controls, sound and one-screen layout

- Fit editable entry chips/preset selector, Canvas/SVG wheel, and Spin button inside `100dvh` (`360×640` and `1366×768`) with muted-by-choice peg tick Web Audio synced to spoke crossings.

## Edge cases and verification

- Test exact winner angle resolution at `0°/360°` seam boundaries, disabling spin edits while the wheel is turning, and minimum 2-entry guard.
