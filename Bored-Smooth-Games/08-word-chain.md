# Word Chain · Antigravity

Implement a focused upgrade to Word Chain in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Animate the final letter of the accepted word into the next starting slot. Reject invalid input with a brief underline and retain focus. Keep the last valid word visible when the keyboard opens.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2–10 online**

**Design and controls** — Show the last word with its final letter enlarged, a winding word trail, a turn timer and a single large input. Highlight whose turn comes next.

**Gameplay** — Use a bundled licensed English word list and a documented normalization rule. Choose a starting word with known continuations. Each player has 15 seconds to type an unused word of at least three letters starting with the prior final letter. Invalid words show a reason and do not reset time. Reject dead-end words with no valid unused continuation unless the round is exhausted.

**Results** — Each player starts with three lives. A timeout costs one life and passes the same required letter. Eliminate at zero. Last survivor wins. After five minutes rank by lives then accepted words, sharing ties. Reseed if no continuation remains.

**Tests** — Test case changes, duplicate words, invalid punctuation, dictionary loading errors, timeout races and an exhausted letter. No network dictionary dependency during turns.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.