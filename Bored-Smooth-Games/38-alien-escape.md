# Alien Escape · Antigravity

Implement a focused upgrade to Alien Escape in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Connect interactions to visible mechanisms. Turn the lock, retract the door and illuminate the next clue. Keep inventory selection immediate and prevent repeated animation events consuming a key twice.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · escape puzzle**

**Design and controls** — Put the lime mascot in a damaged violet spaceship. Use an original top-down room, readable door markings, key inventory, alarm timer and optional hints. Move by keyboard, D-pad or tapping reachable tiles.

**Gameplay** — Build eight authored rooms introducing power switches, keycards, timing gates and movable blocks. Give each room a safe starting position, a unique puzzle and an accessible escape pod. Validate a solution through the actual state transitions. Support undo for block pushes, quick room reset and a relaxed untimed mode.

**Results** — Clear a room by reaching its powered exit. Standard mode gives 90 seconds per room. Award one star for completion, one for no hints and one for finishing with at least 30 seconds left. Save best stars per room. Restart only the current room on timeout.

**Tests** — Verify all eight solutions, a key behind a locked door, undo after a push, a block trapped in a corner, timeout at the exit and replay without duplicate stars.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.