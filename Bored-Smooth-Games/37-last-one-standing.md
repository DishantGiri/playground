# Last One Standing · Antigravity

Implement a focused upgrade to Last One Standing in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Telegraph failing hexes with cracks and a timed outline before the drop. Keep the authoritative safe boundary clear during the fall. Test two players leaving a collapsing tile simultaneously.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2–10 online**

**Design and controls** — Create a floating hex-tile island with chunky avatars, a visible safe landing shadow and tiles that crack, pulse and drop. Use WASD or virtual stick, jump and a short push.

**Gameplay** — The server changes each tile from stable to warning to absent on a seeded schedule. Give 1.5 seconds of warning initially, never less than 0.8 seconds. Keep a viable route through early waves. Allow jumping over a gap and a short push on a cooldown. Eliminate falling players and let them spectate. Distinguish this from the shrinking circular arena in King of the Platform.

**Results** — Last remaining player wins. Final wave at 90 seconds. If all remaining players fall in the same simulation step, share the win. Show survival time and placement. Resume from an authoritative tile snapshot.

**Tests** — Test a late packet on a collapsing tile, a jump off the last safe frame, simultaneous pushes, midair reconnection, a disconnected spectator and a reset restoring all tiles.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.