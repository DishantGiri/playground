# Blade Toss · Antigravity

Implement a focused upgrade to Blade Toss in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Attach each landed piece in wheel-local coordinates. Give the wheel a tiny visual kick without shifting its collision angle. Check the crossing between frames so fast rotation cannot miss a collision.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · timing**

**Design and controls** — Use a playful carnival wheel and soft toy throwing pieces against an empty backdrop. Keep the targets entirely abstract. Show the pieces remaining and direction changes clearly.

**Gameplay** — Launch one piece upward per tap or Space press. On contact store its angle relative to the rotating disc. Resolve collision with attached pieces using shortest wrapped angular separation and piece width. Include bonus fruit segments. Telegraph speed and direction changes.

**Results** — Land all pieces to clear a stage. Give 10 per landing, 20 per bonus fruit and 50 per stage. Hitting an occupied arc ends the run. Ensure every stage has enough legal slots.

**Tests** — Test 359° versus 1°, wheel reversal, piece in flight at restart, exact safe gaps, two taps before impact and a final successful throw.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.