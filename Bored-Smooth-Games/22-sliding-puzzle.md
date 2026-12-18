# Sliding Puzzle · Antigravity

Implement a focused upgrade to Sliding Puzzle in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Slide the legal tile directly into the blank over 120 ms. Keep board state atomic during rapid inputs. Briefly assemble the whole picture on completion and preserve the exact arrangement through rotation.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · puzzle**

**Design and controls** — Use an original alien landscape divided into numbered tiles. Provide a full-image preview, 3×3 and 4×4 modes, moves, time, shuffle and undo.

**Gameplay** — Generate solvable positions by applying many legal moves from the solved state. Avoid immediate reversals and a solved starting state. Only move a tile adjacent to the blank into the gap. Support taps, swipes and documented keyboard directions. Undo restores the last legal state and counts as an action.

**Results** — Start timing on the first move. Stop only when every tile and the blank match the goal. Rank by fewest actions then elapsed time for each size. Show the full illustration.

**Tests** — Test illegal diagonal moves, repeated shuffle, a one-move win, keyboard directions, undo at the initial state and 100 solvable seeds per size.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.