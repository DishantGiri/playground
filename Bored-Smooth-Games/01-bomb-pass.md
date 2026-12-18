# Bomb Pass · Antigravity

Implement a focused upgrade to Bomb Pass in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Give the orb a short curved flight between the actual avatar positions, with a catch squash and a tiny recoil. Update ownership immediately. A rapid second pass must interrupt the first flight cleanly. Drive fuse length from the deadline, with ticks only in the final seconds.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2–10 online**

**Design and controls** — Put a cartoon ticking orb in the active player's hands around a circular table. Show one large question, four chunky answer tiles and a readable fuse. Include visual urgency without flashing.

**Gameplay** — Start each elimination with a random active player, a fresh server deadline of 18–28 seconds and a shuffled question deck. Correct answers pass the orb clockwise. A wrong answer uses a fresh question and locks input for one second. Passing never resets the fuse. Only the holder may answer. Use harmless pop effects.

**Results** — At expiry eliminate the holder. If the deadline and answer coincide, expiry wins. Reset the fuse between eliminations. Last player left wins. Shuffle at least 40 vetted questions without repeating until necessary.

**Tests** — Test a last-millisecond pass, stale answers, consecutive wrong guesses, spectators attempting input, and a disconnected holder. The timer must continue.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.