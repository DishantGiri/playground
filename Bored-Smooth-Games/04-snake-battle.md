# Snake Battle · Antigravity

Implement a focused upgrade to Snake Battle in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Interpolate each segment along the previous grid path with rounded corners. Queue legal turns between simulation ticks. Never blend across the entire board on a wrap. Show the precise impact cell on elimination.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2–10 online**

**Design and controls** — Create a dark tile arena with distinct patterned snakes, readable heads, glowing food and a small remaining-player counter. Use arrow keys, WASD and swipes.

**Gameplay** — Simulate a 40×30 grid at 8 steps per second. Spawn separated three-cell snakes with clear paths. Queue at most two legal turns and consume one per step. Forbid instant reversal. Compute every next head before resolving collisions. Walls, occupied bodies, head swaps and same-cell head collisions eliminate affected snakes together. Vacated tails are safe unless growing. Keep food on free cells.

**Results** — One point per food. Last survivor wins. If all crash together or 120 seconds expire, rank the final contenders by food eaten and share ties. Eliminated players spectate until results.

**Tests** — Test overlapping moves, simultaneous last deaths, reversal via queued keys, a nearly full board, eating near a tail and reconnecting while spectating.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.