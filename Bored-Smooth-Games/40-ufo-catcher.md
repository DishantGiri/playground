# UFO Catcher · Antigravity

Implement a focused upgrade to UFO Catcher in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Animate the saucer braking, beam widening and captured object rising into the hold. Use the actual beam footprint for capture. Sync the conveyor and pickup timeline after resize.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · precision**

**Design and controls** — Design a small flying saucer above a colorful moving conveyor. The alien operates a glowing tractor beam. Show a target silhouette, cargo slots, combo and a large beam control.

**Gameplay** — Move horizontally using drag or arrows. Hold the beam to lift the nearest unobstructed object inside the cone. Release above the matching cargo bin. Use three object types and clear shape labels. Allow only one held object. Return dropped items safely to play. Guarantee at least one target item per spawn cycle.

**Results** — In 60 seconds deliver as many matching objects as possible. Give 50 per delivery and 10 per consecutive match up to 50 extra. Wrong bin resets the combo. Score only completed deliveries.

**Tests** — Test two objects at identical distance, pointer cancel, dragging beyond bounds, wrong-bin recovery, no target on screen and an item still held when time expires.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.