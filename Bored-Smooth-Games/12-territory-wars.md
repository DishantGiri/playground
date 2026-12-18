# Territory Wars · Antigravity

Implement a focused upgrade to Territory Wars in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Highlight reachable hexes before confirmation. Animate movement along the approved route and redraw only changed borders. Show losses as a short count change. Preserve coordinate selection after zoom and pan.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2–6 online**

**Design and controls** — Draw a readable hex map with colored and patterned territories, borders, unit labels and a preview of the selected adjacent move. Add zoom and accessible tile navigation.

**Gameplay** — Generate a connected map with equal starting land, two units per owned tile and one per neutral tile. Each turn grant two reinforcements and one adjacent attack or transfer, leaving one unit behind. A larger attacking force captures with the difference. Otherwise subtract attackers from defenders, leaving at least one defender. Cap stacks at nine. Permit passing. End turns after 25 seconds.

**Results** — Eliminate players with no land. Win by owning over half the map at the end of a complete round or leading after 15 rounds. Break ties by total units then shared victory. Skip eliminated players.

**Tests** — Test symmetry, island prevention, enemy selection, nonadjacent moves, cap overflow, ties in combat and elimination during the last turn.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.