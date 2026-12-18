# Alien Moon Jump · Antigravity

Implement a focused upgrade to Alien Moon Jump in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Compress boots on contact and stretch slightly at takeoff. Track upward progress with a soft camera dead zone. Check downward platform crossings during low frame rates and avoid camera-induced double jumps.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · vertical platformer**

**Design and controls** — Create an upward-scrolling lunar climb. Place the lime alien in a bubble helmet above moon rocks and moving platforms. Show altitude, a small gravity indicator and jump-charge meter.

**Gameplay** — Hold to charge a jump, steer sideways and release to launch. Land only while descending across a platform top. Every altitude zone changes gravity with a visible warning. Generate platforms within the current jump envelope and carry the character correctly on moving platforms. This is a vertical ascent game distinct from orbital Planet Jumper.

**Results** — Score maximum altitude plus 20 per unique moon crystal. Falling below the lower camera edge ends the run. Use maximum height so bouncing on one platform cannot farm points.

**Tests** — Check low and high gravity, landing from below, falling through thin platforms, changing gravity midflight, moving platforms and a stationary character near a scrolling edge.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.