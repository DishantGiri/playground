# Pool Battle · Antigravity

Implement a focused upgrade to Pool Battle in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Render cloth grain once. Show cue pullback, tip contact, rolling number marks, rail rebound and pocket drop in order. Base spin and sound on real motion. Stop tiny residual velocities and resolve simultaneous contacts consistently.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2 online**

**Design and controls** — Build a compact original six-pocket billiards table with numbered balls, cue, aim guide, power slider and clear turn banner. Provide keyboard fine aim. Explain that this is a short house-rules mode.

**Gameplay** — Use one cue ball and six object balls. Alternate an opening break between matches. Allow shots only at rest. Simulate spin-free ball collisions, rail rebounds, pocket capture and rolling resistance with substeps and a sleep threshold. A legal pot keeps the turn. A miss passes it. A scratch places the cue ball in the opponent's hand on a valid free spot.

**Results** — Each object ball earns one point. On a scratch, credit any object balls sunk on that shot to the opponent. After all six are sunk, highest total wins. At 3–3 play a single respotted deciding ball. A scratch on the deciding shot loses.

**Tests** — Test two balls in one pocket, simultaneous cue and object pots, overlapping placement, frozen balls by a rail and a shot attempted while moving.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.