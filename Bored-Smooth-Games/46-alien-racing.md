# Alien Racing · Antigravity

Implement a focused upgrade to Alien Racing in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Bank hovercraft through corners, vary engine pitch with speed and use a short drift trail. Predict local steering and reconcile with checkpoints. Verify a finish-line crossing cannot count an incomplete lap.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo time trial and 2–6 online**

**Design and controls** — Make a top-down neon hovercraft race across an original lunar circuit. Use distinct pilot icons, current place, lap counter, boost and mini-map. Provide keyboard and touch steering with optional auto-throttle.

**Gameplay** — Build two original circuits. Model acceleration, lateral drift, braking, speed caps, wall response and short boost strips. Server validates online movement, ordered checkpoints and forward-only finish crossings. Reset a stuck craft to its last valid checkpoint with a two-second penalty. Keep ghost time trials local.

**Results** — Finish three valid laps. Lowest elapsed time including penalties wins. After first finish give others 30 seconds. Rank unfinished racers by valid checkpoint progress. Show personal bests separately for track and control mode.

**Tests** — Test reversing across the finish, skipping checkpoints, cutting through walls, respawn near the finish, finish ties, boost stacking, lag and reconnecting without gaining distance.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.