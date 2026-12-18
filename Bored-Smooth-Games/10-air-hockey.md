# Air Hockey · Antigravity

Implement a focused upgrade to Air Hockey in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Move the local mallet directly under input, clamp it to the legal area and interpolate remote movement. Use swept puck collisions, a tiny cushion flash and impact sounds scaled by relative speed. Check high-speed corner shots.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2 online**

**Design and controls** — Use a polished overhead table, contrasting mallets, dashed center line, two goals and scoreboard. Support drag, pointer movement, WASD or arrows. Mirror the view so each player controls the near side.

**Gameplay** — Server simulates a puck and two circular mallets at fixed steps. Cap mallet speed and constrain each to its half. Resolve wall, post and moving-mallet impacts with separation and bounded restitution. Keep input in canonical table coordinates. Count a goal only after the entire puck crosses the opening.

**Results** — First to seven wins. Freeze after each goal, reset positions and serve toward the conceding side. Reset a stalled puck after four seconds. Display one goal event per crossing.

**Tests** — Check edge hits, corner penetration, fast puck collision, cheating by teleport, mirrored drag coordinates, stalled puck reset and duplicate goals under latency.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.