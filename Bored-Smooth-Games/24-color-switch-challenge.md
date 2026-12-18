# Color Switch Challenge · Antigravity

Implement a focused upgrade to Color Switch Challenge in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Use a subtle matching icon trail and a short pulse when the player changes state. Judge the exact crossing angle, including the seam between two segments. Keep symbols readable without color.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · color and shape matching**

**Design and controls** — Use a central rotating gate with four colored segments, each also marked with a distinct symbol. Show the player's orb, next symbol and speed. Offer a shape-first mode.

**Gameplay** — Tap or press Space to send the orb toward the ring. Compute gate angle when the orb reaches the rim. Only a matching segment lets it through. Keep one launch in flight, randomize the next target between fair opportunities and announce rotation reversals.

**Results** — Give 10 per successful crossing and an extra five near the segment center. Allow three misses per run. Show the matched symbol and the actual gate on a miss.

**Tests** — Test the 0° wrap, segment-edge ownership, changing direction between rounds, accidental double launches and play with color removed.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.