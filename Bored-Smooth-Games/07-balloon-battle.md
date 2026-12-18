# Balloon Battle · Antigravity

Implement a focused upgrade to Balloon Battle in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Use slow lateral drift and a soft highlight that follows the balloon. Resolve taps against visible geometry. Burst into a few recycled shapes on a confirmed pop. Two players tapping one balloon must produce a single award.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2–4 online**

**Design and controls** — Use a bright festival-sky arena with drifting glossy balloons, small scores and a clear reticle. Tap balloons directly or move a reticle with the keyboard and press Space.

**Gameplay** — For 45 seconds spawn balloons on a shared normalized playfield. Each ID follows a known path with a birth and expiry time. Keep hit areas usable and trajectories inside bounds. Validate hits against server positions with a bounded latency window. The first valid hit claims the balloon atomically.

**Results** — Normal balloons give 10 points, gold gives 30 and clearly striped decoys subtract 10, flooring at zero. Highest total wins, ties share the win. Display tiny point bursts away from other targets.

**Tests** — Test two clients hitting one ID, an expired target, different display sizes, a decoy at zero points and a late hit after the buzzer.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.