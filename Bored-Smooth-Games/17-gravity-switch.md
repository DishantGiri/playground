# Gravity Switch · Antigravity

Implement a focused upgrade to Gravity Switch in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Flip the runner with a short half rotation and compress the landing pose on ceiling or floor. Keep collision bounds independent of the sprite rotation. Buffer one legal input around contact.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · runner**

**Design and controls** — Use a neon tunnel with a small luminous runner and distinct ceiling and floor hazards. Show a subtle landing shadow. Tap, click or press Space to switch gravity.

**Gameplay** — The runner advances automatically. A press while attached reverses gravity and moves the runner to the opposite surface. Ignore held keys and extra switches during travel. Generate chunks with a validated path using actual flip time and a safety margin. Increase speed gradually.

**Results** — Award distance points plus 10 per collected shard. A hazard impact ends the run. Include a safe opening stretch and one-tap restart.

**Tests** — Test tight alternating hazards, a press at takeoff, high-speed collision, frame drops and path validation across 100 generated seeds.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.