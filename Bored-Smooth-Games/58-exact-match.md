# Exact Match · Antigravity

Implement a focused upgrade to Exact Match in Bored?. Inspect its entry path (`/play/exact-match`, `/multiplayer`, `ArcadeGameRenderer.tsx`, `OnlineExactMatch.tsx`, `src/lib/games/exactMatch.ts`). Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/exact-match` (solo/bot) and `/multiplayer` (`exact-match`, 1v1 turn-based).
- **Rules**: Each player chooses a secret permutation of 5 unique digits from 1–5 and locks it before turns begin. Players alternate submitting 5-digit guesses and receive the count of exact positional matches (0–5) until one reaches 5/5.

## Motion and feel

1. **Setup lock-in & digit tray snap**: Tapping digits pops tiles smoothly into slots `P1–P5`, shaking lightly if submitting incomplete sets and snapping the lock badge shut once locked.
2. **Guess evaluation pulse & reveal**: Submitting a guess flips each positional counter chip cleanly and flashes the `X / 5 exact` score pill, with winner secret reveal on the final podium.

## Controls, sound and one-screen layout

- Provide click/tap digit tiles plus keyboard `1–5`, `Backspace`, and `Enter` in one `100dvh` responsive viewport with dark charcoal/lime styling, reduced-motion support, and muted-by-choice click/lock/win SFX.
- Run solo rendering and bot guessing purely client-side; keep secret permutations server-authoritative until win in online 1v1 matches.

## Edge cases and verification

- Test duplicate digit selection rejection, out-of-turn / setup-phase guess blocking, and reconnect privacy so opponent's unrevealed secret stays hidden until completion.
