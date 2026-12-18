# Traffic Escape · Antigravity

Implement a focused upgrade to Traffic Escape in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Lean the car into lane changes, scroll dashed lines from world speed and give passing vehicles short whooshes. Match the visible lane transition to collision positions. Check quick opposite steering.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · lane dodging**

**Design and controls** — Build a top-down city highway with a colorful compact car, clear lanes, distance and collectible fuel tokens. Swipe horizontally or use arrow keys to change one lane.

**Gameplay** — Move smoothly between four lanes. Queue at most one lane change. Spawn traffic using a reachable-lane check that accounts for vehicle length, closing speed and lane-change time. Use swept collisions and gradually increase speed. Keep a predictable safe start.

**Results** — One point per ten meters and five per token. A crash ends the run. Show distance and best score. No collision during the restart countdown.

**Tests** — Test simultaneous swipes, hitting the road edge, midway collisions, slow frames and an attempted all-lanes blockade.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.