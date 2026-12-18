# Physics Bowling · Antigravity

Implement a focused upgrade to Physics Bowling in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Use a rolling highlight to show spin. Transfer momentum into individual pin tips and secondary collisions. Fade rolling sound as speed falls. Count fallen pins only after settling or a bounded timeout.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · precision**

**Design and controls** — Show an original glossy lane with ten pins, a small aiming guide, spin indicator and a ten-frame score sheet. Support drag release and an accessible power slider.

**Gameplay** — Simulate ball roll, bounded spin, gutters and pin impacts. Resolve the throw once motion settles with a timeout fallback. Remove fallen pins for the second throw and rerack on a new frame. Count only pins knocked down on legal rolls. Implement conventional ten-pin scoring, pending strike and spare bonuses, and tenth-frame bonus rolls.

**Results** — A strike adds the next two rolls. A spare adds the next roll. Frame ten awards one extra roll for a spare or two for a strike, with proper reracking. Show the cumulative score only once bonuses resolve.

**Tests** — Check twelve strikes = 300, all five-spares plus five = 150, all gutters = 0 and twenty rolls of four = 80. No phantom eleventh frame.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.