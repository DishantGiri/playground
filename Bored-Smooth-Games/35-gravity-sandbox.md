# Gravity Sandbox · Antigravity

Implement a focused upgrade to Gravity Sandbox in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Draw bounded orbit trails, show a live velocity vector during drag and fade predicted paths when released. Bound close-range forces and particle counts. Confirm the simulation time scale stays stable under load.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · simulation**

**Design and controls** — Create a deep-space lab with a canvas, collapsible controls, planet palette, orbit trails and a compact live object count. Drag to spawn objects with a velocity guide, pinch to zoom and use sliders as alternatives.

**Gameplay** — Use softened gravitational attraction with a fixed-step leapfrog integrator. Implement pause, single step, time scale, presets, delete, clear with undo, merge collisions conserving mass and momentum, and an optional absorbing central object. Cap particles and trail history. Provide stable two-body and chaotic three-body presets.

**Results** — Free play has no artificial win or XP loop. Offer a separate mission to keep a satellite orbiting for 20 simulation seconds within stated radial bounds. Save validated setups locally and allow reset to a known preset.

**Tests** — Check overlapping centers, zero velocity, extreme masses, time scaling, momentum conservation, orbit drift within documented tolerance, pan versus spawn, pause with no elapsed simulation time and object limits.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.