# Magnetic Maze · Antigravity

Implement a focused upgrade to Magnetic Maze in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Draw the magnetic field as restrained arcs, indicate attraction direction and roll the marble texture with traveled distance. Limit extreme forces near a magnet and prevent wall tunneling.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · maze puzzle**

**Design and controls** — Design a brushed metal tabletop maze with a steel marble, magnetic nodes, glowing goal and dotted force indicators. Distinguish attraction and repulsion with symbols and color. Use pointer drag or keyboard to move the active magnet and a button to reverse polarity.

**Gameplay** — Create 12 handcrafted courses. Apply a bounded softened magnetic force toward or away from the magnet, plus rolling friction and wall collisions. Keep the marble within its radius of legal space and substep fast motion. Add checkpoints, gates and marked reset pits. Include a gentle tutorial stage.

**Results** — Hold the marble inside the goal at low speed for 500 ms to finish. Rank by elapsed time plus two seconds per reset. Save bests per course. Timer starts on first input and pauses with solo play.

**Tests** — Test zero separation, magnetic force at the cap, a thin-wall collision, a high-speed pass through the goal, polarity reversal, pit recovery and a documented solution for every course.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.