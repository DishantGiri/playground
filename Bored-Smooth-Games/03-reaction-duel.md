# Reaction Duel · Antigravity

Implement a focused upgrade to Reaction Duel in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Draw the GO state in a single frame with a high contrast symbol and a short click. Measure input on pointerdown or initial keydown. Keep the cue instant and reserve spring motion for after the press. Compare keyboard and touch feedback.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2 online**

**Design and controls** — Give each player one enormous pad, two avatars, round pips and a clear WAIT or TAP symbol. Support Space and pointer-down. Use an optional tone synchronized with the visual cue.

**Gameplay** — Both players ready up. After a server-controlled variable delay of 1.5–4 seconds, broadcast GO. Accept only the first new input per player. Ignore key repeat and held input. A false start forfeits the round. Close after two seconds. Use server receipt order, mark results as casual and show latency when material.

**Results** — First to three round wins. Valid taps within 35 ms by server receive time replay the round. One valid tap beats no tap. Two timeouts replay. End idle sessions after three empty rounds.

**Tests** — Use a fake clock to test false starts, simultaneous taps, ties, missed signals, tab changes and repeated Space keydown.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.