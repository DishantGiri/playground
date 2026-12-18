# Quiz Battle · Antigravity

Implement a focused upgrade to Quiz Battle in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Lock the chosen tile instantly with a small press. Reveal correct marks and any answer distribution only after the question closes. Roll earned points into each avatar once and skip the animation if the next question starts.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2–20 online**

**Design and controls** — Create a game-show screen with bold question typography, four distinct labeled answer cards, a shared timer and standings between rounds. Support keys 1–4.

**Gameplay** — Serve ten questions from a curated bank of at least 40 with stable option IDs. Give 15 seconds each. Accept one answer per player and reveal only after all eligible players answer or time expires. Display a short verified explanation for each answer. Keep the answer key server-side.

**Results** — A correct answer earns 500 plus 20 per whole second left. Wrong or unanswered earns zero. Rank by total then correct count. Share exact ties. Keep results and question order stable on reconnect.

**Tests** — Verify shuffled display order, repeated answer requests, no answer exposure, a participant leaving mid-question, time bonus at boundaries and identical totals across clients.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.