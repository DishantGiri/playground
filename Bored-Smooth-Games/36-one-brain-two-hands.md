# One Brain, Two Hands · Antigravity

Implement a focused upgrade to One Brain, Two Hands in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Use one timebase for both lanes and independent pointer tracking. Animate each side on its own contact frame. Verify holding one side while tapping the other never cancels the first touch.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · dual controls**

**Design and controls** — Split the screen into two synchronized tracks, one cyan and one orange, each with its own character and matching controls. Support A/D and left/right arrows together, or independent touch zones with distinct pointer IDs.

**Gameplay** — Move each character between three lanes. Begin with one track, introduce the other after a brief tutorial, then alternate and combine hazards. Validate movement windows on both sides at the same time. Clear each pressed state on release, blur or pointer cancel.

**Results** — Survive 60 seconds to win. A collision on either side ends the run. Score whole survival seconds plus five for each pair of gems collected together. Offer a slower practice mode with separate records.

**Tests** — Test two simultaneous touches, lifting one finger, keyboard rollover, opposing inputs, two collisions on the same tick, safe initial lanes and restart after losing focus.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.