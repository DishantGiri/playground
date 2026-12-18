# Alien Lab · Antigravity

Implement a focused upgrade to Alien Lab in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Animate ingredient drops, a short swirl and a color change tied to the actual recipe. Store discoveries before reveal animations. Prevent repeated mixing during a pending result.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · discovery puzzle**

**Design and controls** — Build a playful laboratory with a two-slot mixer, chunky ingredient jars and a discovery notebook. Use original fictional space ingredients such as moon moss, sun glass and comet jelly. Use drag-and-drop plus tap-to-select.

**Gameplay** — Start with four ingredients. Create an explicit unordered recipe graph of at least 20 discoverable results, including a few original tiny creatures. No real-world procedures. New discoveries become reusable ingredients. Invalid pairs return a helpful in-world hint. Allow selecting two of the same ingredient only for documented recipes.

**Results** — First discoveries add one notebook entry. Repeats replay a short effect without additional rewards. Complete the collection to unlock a final animation. Persist discovered IDs and allow a confirmed reset.

**Tests** — Prove reachability by computing the closure from the starting set. Test reversed pairs, conflicting recipes, duplicate rewards, a full inventory, save migration and rapid taps during mixing.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.