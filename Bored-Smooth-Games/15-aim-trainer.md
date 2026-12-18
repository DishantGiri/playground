# Aim Trainer · Antigravity

Implement a focused upgrade to Aim Trainer in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Keep live targets at their exact hit radius. Animate only a disappearing outline after a hit. Mark misses where the pointer landed. Prevent a double tap scoring the next target before it appears.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · pointer or touch**

**Design and controls** — Use a quiet dark arena with high-contrast concentric targets, a countdown, hit count, accuracy and a visual click pulse. Offer an untimed practice mode.

**Gameplay** — After a three-second countdown show one target at a time for a 30-second run. Spawn fully inside the usable area, away from the HUD and last location. Use a 48–80 px hit diameter. Replace each target on the first hit or after 1.25 seconds. Record missed taps separately from expired targets.

**Results** — Give 100 per hit plus 25 for a hit within 450 ms. Show accuracy as hits divided by taps, median reaction time and expired targets. Show an em dash when no sample exists. Keep separate bests by input type.

**Tests** — Test double taps, a pointer exactly on the rim, no input, final-frame hits, display scaling and pause on blur.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.