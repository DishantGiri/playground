# Whack-a-Mole · Antigravity

Implement a focused upgrade to Whack-a-Mole in Bored?. Inspect `/play/whack-a-mole`, `ArcadeGameRenderer.tsx`, and `WhackAMole.tsx`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/whack-a-mole`.
- **Rules**: Tap/hit moles rising from the burrow grid before they duck back down during the round timer, while avoiding decoy/bomb burrows or combo drops.

## Motion and feel

1. **Burrow spring-up & whack squash**: Animate mole emergence along `translateY` from the burrow lip, squashing downward with a brief score pop (`+10` / combo) on direct hit.
2. **Miss ring & combo surge**: Show an instant miss ripple where taps miss and subtle burrow edge highlight during fever/streak states without shaking clickable holes.

## Controls, sound and one-screen layout

- Measure pointerdown hits (and optional keys `1–9` mapped to 3×3 grid) cleanly inside one `100dvh` responsive frame, running elapsed-time `requestAnimationFrame` spawns locally with Web Audio bonk/miss cues and reduced motion support.

## Edge cases and verification

- Test double-taps on an already-whacked mole, simultaneous hole transitions across frame spikes, and tab blur pausing the active round timer.
