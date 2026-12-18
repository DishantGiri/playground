# Find the Imposter · Antigravity

Implement a focused upgrade to Find the Imposter in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Flip only the local role card and hide it on focus loss. Give every ballot the same envelope slide and reveal all votes together. A spectator inspecting the room payload must learn no hidden roles.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**3–12 online**

**Design and controls** — Build a secret-role party game. Use a private reveal card, circular avatar table, turn spotlight, clue log and anonymous voting sheet. Make the private card easy to hide.

**Gameplay** — Choose one imposter uniformly. Give everyone the same category and only regular players the same secret word. Give each player 20 seconds to submit one short clue, skipping timeouts. Apply the same secret-word filter for every author and silently replace a revealing clue with a neutral skip. After one circuit allow 30 seconds of discussion and 15 seconds for private votes. No self-votes. Lock each vote after submission.

**Results** — If the imposter gets the most votes, give them one private 15-second guess to steal the win. Otherwise the imposter wins. Run one runoff among tied leaders. Another tie or no votes favors the imposter. Reveal the roles at the end. Void a round that loses a necessary role after grace.

**Tests** — Verify that spectators and the imposter cannot inspect the secret, each author can submit at most once and receives no secret-dependent validation hints, and vote totals stay hidden until voting closes.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.