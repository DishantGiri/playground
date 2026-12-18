# Archery Duel · Antigravity

Implement a focused upgrade to Archery Duel in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Show bow flex proportional to draw strength, release snap, a rotating arrow aligned with velocity and brief shaft vibration at impact. Use segment intersection for fast shots. Resize mid-aim without changing power.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2 online**

**Design and controls** — Create a side-view outdoor archery range with two colored lanes, a shared target, wind ribbon, angle and power indicators. Use pull-back aiming or keyboard adjustments. Aim exclusively at scoring targets.

**Gameplay** — Each player gets five shots at identical target and wind conditions per pair. Use bounded launch speed, gravity and fixed-step flight. Preview only the initial direction. Release once per turn. Resolve the first swept crossing of the target plane, ground contact or a miss. Auto-miss after 25 seconds.

**Results** — Score concentric bands from 10 at center to 1 at the edge. Outside gives zero. Highest total wins. Break ties by one paired closest-to-center shot, sharing an exact tie.

**Tests** — Test center hits, band boundaries, strong wind, backwards drags, timeout, high-speed tunneling and identical replay across viewport sizes.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.