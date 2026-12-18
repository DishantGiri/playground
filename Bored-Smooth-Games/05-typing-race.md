# Typing Race · Antigravity

Implement a focused upgrade to Typing Race in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Move each racer toward confirmed correct progress with a short suspension bounce. Render the local caret immediately, underline errors and keep the current line anchored. A correction must never move another racer or shift the input.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2–8 online**

**Design and controls** — Show a miniature original racing lane for each player. Under it, present a large passage with correct, current and incorrect characters clearly marked. Keep the mobile keyboard clear of the input.

**Gameplay** — Give everyone the same original 35–55 word passage and a synchronized start. Track the longest correct prefix. Require corrections before progressing. Support Backspace, composition events and smart quote normalization. Disable paste in competitive mode. Validate progress server-side and keep unverified races casual.

**Results** — First exact completion wins. Cap the race at 90 seconds, then rank unfinished players by correct prefix. Show WPM as correct characters divided by five divided by elapsed minutes. Show accuracy from correct committed keystrokes divided by attempts. Guard zero attempts.

**Tests** — Test a typo followed by correct text, deleting across a word, a pasted passage, accented input, early submission, timeout and two finishes at the same time.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.