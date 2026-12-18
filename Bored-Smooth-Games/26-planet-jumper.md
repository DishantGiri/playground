# Planet Jumper · Antigravity

Implement a focused upgrade to Planet Jumper in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Derive the dotted preview from the launch calculation. Rotate the astronaut toward travel and settle feet along the new planet surface. Check tangential launches at several display refresh rates.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · orbital timing**

**Design and controls** — Create tiny rotating planets, dotted launch preview, a toy astronaut, collectible stars and a star-map finish. Aim by waiting for the right launch angle. Tap or press Space to depart.

**Gameplay** — While attached, rotate with the planet. Launch along the displayed tangent with a small outward component. Use the same deterministic gravity model for preview and travel. Capture on the first valid planet crossing. Ignore the launch planet until clear of its surface. Offer ten solvable stages.

**Results** — Reward 100 per stage and 10 per star. Outside bounds or eight seconds in flight restarts that stage. Collect each star once per stage and commit it only at the finish.

**Tests** — Test tangent direction, launch-planet recapture, a grazing landing, simultaneous attraction, an unreachable target and retry after collecting a star.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.