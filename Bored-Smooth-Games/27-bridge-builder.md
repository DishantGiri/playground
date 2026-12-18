# Bridge Builder · Antigravity

Implement a focused upgrade to Bridge Builder in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Snap joints to valid anchors with a short click and show load using deformation and line patterns. Interpolate the vehicle across connected surfaces. Keep structural failure reproducible across frame rates.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · engineering puzzle**

**Design and controls** — Use an isometric river valley, editable anchor nodes, a budget meter and stress colors paired with line patterns. Provide Build, Undo, Test and Reset.

**Gameplay** — Create five levels with known affordable solutions. Snap beams to nodes. Reject zero length, duplicates, illegal spans and over-budget placement. Use fixed-step constraints with anchored supports, beam strength and a consistent moving test load. Return to the editable design after failure.

**Results** — Win when the vehicle crosses entirely onto the far bank. Rate a passing design by remaining budget. Save the best valid design per level and allow revisiting. No repeated reward for identical submissions.

**Tests** — Test a disconnected bridge, a collapse midway, a vehicle passing the exit without road contact, a valid low-cost design, exact budget spending and repeated tests of one design.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.