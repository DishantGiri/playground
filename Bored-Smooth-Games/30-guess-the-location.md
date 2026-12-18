# Guess the Location · Antigravity

Implement a focused upgrade to Guess the Location in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Keep map tiles stable while dragging. Drop a pin with one bounce, then draw the shortest geographic arc to the real answer after reveal. Handle the date line and show distance in readable units.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo or 2–8 online**

**Design and controls** — Design a full photo viewer and expandable world map with a draggable pin. Offer a searchable place list or keyboard-adjustable coordinates. Show the estimate, actual point and connecting line after reveal.

**Gameplay** — Use at least 15 verified, licensed photos with source credits and correct coordinates. Include Nepal and World packs when enough data exists. Use locally bundled map data with proper attribution or an existing configured map provider. Strip photo metadata and answer clues from public paths. Give every player the same five scenes and 45 seconds each. Lock a guess explicitly or use the last placed pin at expiry.

**Results** — Compute great-circle distance using the haversine formula and Earth radius 6371 km. Give round(5000 × exp(−distanceKm / scaleKm)) with scale 1500 for World or 100 for Nepal. No pin means zero. Sum five rounds. Break ties by lower total distance, counting a missing guess as 20016 km.

**Tests** — Test the same point, the date line, poles, zoom and pan, no guess, a failed photo and missing coordinates. Exclude unverified assets and report missing licensed content. Never request player location.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.