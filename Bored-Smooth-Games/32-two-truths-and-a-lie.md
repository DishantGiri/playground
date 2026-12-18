# Two Truths and a Lie · Antigravity

Implement a focused upgrade to Two Truths and a Lie in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Use identical card entrance timing for all statements. Lock votes privately. Reveal the lie with a shared flip and place voter avatars underneath afterward. Long text must never expose the answer by styling.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**3–12 online**

**Design and controls** — Make a party room with a host, turn spotlight, three equally styled statement cards, private vote controls and a playful reveal chart.

**Gameplay** — Each active author submits three short distinct statements and privately identifies the lie. Offer light optional writing ideas and a skip option. Shuffle server-side. Show anonymous voting to everyone except the author for 25 seconds. Use safe plain text, cap length, avoid collecting sensitive information and discard statements after play.

**Results** — Voters get 100 for finding the lie. Authors get 50 per wrong vote. Abstentions give no points. Each player gets one author turn. Highest total wins, sharing ties. Skip an absent author without awarding that round.

**Tests** — Check randomized answer mapping, hidden lie ID, author self-votes, duplicate submissions, a tie, malicious markup and the final author disconnecting.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.