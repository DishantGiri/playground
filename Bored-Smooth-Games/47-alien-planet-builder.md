# Alien Planet Builder · Antigravity

Implement a focused upgrade to Alien Planet Builder in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Animate construction in small stages and show powered buildings with a slow window pulse. Cache terrain separately from moving elements. Apply production ticks once and preserve building selection while panning.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · sandbox strategy**

**Design and controls** — Create a tiny isometric alien colony with a build palette, zoom, pan, clear resource meters and animated inhabitants. Show occupied tiles, cost previews, valid placement and a reversible edit mode.

**Gameplay** — Start on a 10×10 grid with 100 credits. Include solar towers costing 20 and supplying four power, habitats costing 20 and using two power, gardens costing 10 and using one power, and free paths. Require connection by paths to a central base. Each powered habitat houses four residents and each powered garden feeds four. Every 20 seconds grant five credits per fed occupied habitat. Make production deterministic, pausable and capped. Offer full refunds on removal to prevent dead ends.

**Results** — Win the guided mission by supporting 16 residents with stable power and food for three consecutive production ticks. Then continue in free build. Show unmet requirements and preserve a versioned save. Keep this fictional economy separate from account XP.

**Tests** — Test disconnected structures, insufficient funds, refunds, overlapping placements, deterministic power priority, save and reload during a production tick, and a solvable path from the starting budget.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.