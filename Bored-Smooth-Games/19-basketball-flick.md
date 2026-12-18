# Basketball Flick · Antigravity

Implement a focused upgrade to Basketball Flick in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Use the release vector for the arc and spin. Show ball depth with a moving floor shadow. Simulate rim rebounds, net stretch and backboard taps. Award a basket once on a downward crossing through the hoop.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · physics**

**Design and controls** — Present an original twilight half court, a hoop with visible rim and net, a basketball, score and shot counter. Drag to flick or set direction and power with arrow keys.

**Gameplay** — Use recent pointer samples to calculate a bounded release velocity in world units. Draw a short preview arc. Model gravity, backboard, rim circles and floor. Count only a downward crossing of the scoring plane between rim edges after the center was above the hoop. Reset after a score, settled miss or timeout.

**Results** — Give two points per basket and one bonus for a clean shot without backboard or rim contact. Ten shots per run. Show makes, clean shots and total.

**Tests** — Verify upward crossings never score, one ball cannot score twice, pointer cancellation does not waste a shot and the same shot works on desktop and mobile.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.