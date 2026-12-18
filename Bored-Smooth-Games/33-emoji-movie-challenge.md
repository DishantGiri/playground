# Emoji Movie Challenge · Antigravity

Implement a focused upgrade to Emoji Movie Challenge in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Stagger clue tiles briefly, then keep them still while typing. Show an accessible text equivalent and a short reveal strip on success. Never expose the movie title in pre-reveal alt text.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo or 2–10 online**

**Design and controls** — Show large accessible emoji clues with equivalent descriptive text, a guess box, optional hint, timer and reveal. Use original clues, plain title answers and no movie stills or characters.

**Gameplay** — Author and verify at least 30 clue sets. Include accepted aliases, release year and one short hint per title. Choose eight unique clues per match. Give 30 seconds per clue. Normalize punctuation, case and spacing. Reject empty text and unsafe partial matching. Hide answers until all solve or time ends. Keep guesses private.

**Results** — Correct earns 100 plus remaining whole seconds. Taking a hint subtracts 30 for that player. Unsolved gets zero. Sum totals and share ties. Show the title and clue explanation on reveal.

**Tests** — Test punctuation aliases, articles, incorrect near matches, a private hint, accidental repeat guesses, no emoji font and a correct answer arriving at expiry.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.