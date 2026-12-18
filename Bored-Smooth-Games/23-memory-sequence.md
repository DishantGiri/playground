# Memory Sequence · Antigravity

Implement a focused upgrade to Memory Sequence in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Give each pad a distinct shape, light pulse and pitch. Replay from a single schedule so rapid patterns stay aligned. Stop old playback on restart and distinguish repeated taps on the same pad.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · pattern recall**

**Design and controls** — Design a four-pad musical console with large shape labels, distinct sounds and high-contrast illumination. Map pads to keys 1–4. Provide a slower untimed learning mode.

**Gameplay** — Play one seeded pad sequence, then unlock input. Repeat the same sequence with exactly one new item appended after each success. Include a dark gap between repeated flashes. Disable input during playback. Pause and replay the current pattern on resume without scoring twice.

**Results** — Score the number of complete sequences, with a win after 15. An incorrect press ends standard play and shows expected versus chosen pad. Store learning scores separately.

**Tests** — Test consecutive identical pads, early input, rapid double press, reset during playback, audio disabled and completing the fifteenth sequence.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.