# Alien Jetpack · Antigravity

Implement a focused upgrade to Alien Jetpack in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Tie exhaust length and helmet tilt to thrust. Use a short inertia trail and cached scrap layers. Clear thrust on pointer cancellation so the alien cannot keep flying after a lost touch.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · flight**

**Design and controls** — Show a side-scrolling orbital scrapyard and the green alien in a purple flight suit. Add a responsive jet plume, fuel gauge, floating batteries and distinct warning strips on gates.

**Gameplay** — Hold to thrust, release to descend. Use gravity, a terminal velocity and gradual fuel consumption. Restore fuel at battery pickups and safe landing pads. Generate passages from reachable flight trajectories and guarantee reachable fuel. Ignore the start gesture until the run is ready.

**Results** — Give one point per meter and 25 per battery. Colliding with debris or dropping below the scene ends the flight. Zero fuel disables thrust while allowing coasting to a pickup. Offer a short practice course.

**Tests** — Test held thrust through pause, fuel never becoming negative, multiple pickup overlaps, narrow passage generation and equivalent flight under different frame rates.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.