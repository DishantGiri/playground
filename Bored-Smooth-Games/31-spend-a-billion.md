# Spend a Billion · Antigravity

Implement a focused upgrade to Spend a Billion in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Give purchases a tactile receipt slide. Animate the displayed balance toward the exact ledger total, cancel stale tweens on rapid buys and keep affordability checks tied to actual funds.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · sandbox**

**Design and controls** — Design a playful virtual store with an animated balance, product art, categories, quantity input, Buy, Sell, Max and a live receipt. Make the fictional currency obvious.

**Gameplay** — Begin with exactly 1,000,000,000 virtual dollars. Provide at least 24 original items at fixed integer prices, from snacks to islands, including a one-dollar option. Keep an integer ledger. Sell at the same price. Reject negatives, nonintegers, unsafe quantities, overspending and selling beyond stock. Confirm reset. Persist and validate the cart.

**Results** — When the balance hits zero show a spending breakdown, most purchased item and optional user-initiated receipt export. Let the player keep editing. No real transactions or monetary prizes.

**Tests** — Verify balance plus total owned value stays exactly one billion through all operations. Test Max at zero funds, invalid paste, rapid clicks, large quantities, reload and malformed saved data.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.