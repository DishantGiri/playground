# King of the Platform · Antigravity

Implement a focused upgrade to King of the Platform in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Use anticipation on dash, directional recoil on contact and a shadow beneath airborne players. The floor edge must match the elimination boundary. Correct remote positions without snapping players back after a confirmed fall.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2–8 online**

**Design and controls** — Make a bright floating circular arena with little original toy creatures, directional shadows, warning rim and individually shaped markers. Use movement plus a dash button on touch or keyboard.

**Gameplay** — Server simulates acceleration, friction and physical pushback with capped impulses. Give dash a 2.5-second cooldown. Start everyone equally spaced. After 10 seconds shrink the safe radius gradually to 35% over 50 seconds. Warn before each change. Eliminate any center beyond the boundary for 300 ms.

**Results** — Last standing wins. If several remain after 75 seconds, closest to center wins. If all fall on one step, share the final placement. Allow eliminated users to watch.

**Tests** — Test a spawn near the rim, simultaneous dashes, cooldown spam, temporary boundary recovery, shrinking under a stationary player and packet loss.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.