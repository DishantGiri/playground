# Alien Dodge · Antigravity

Implement a focused upgrade to Alien Dodge in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Show incoming directions with short edge markers, bank the pilot into movement and leave brief fading trails. Keep projectile silhouettes clear. Verify near misses at both slow and fast frame rates.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · survival**

**Design and controls** — Put a tiny alien pilot inside a dark circular training chamber with bright incoming energy orbs and clear safe gaps. Show a hitbox dot, survival timer and dash cooldown. Use pointer, arrow keys or a virtual stick.

**Gameplay** — Create six hand-authored 15-second waves of radial, spiral and sweeping patterns. Telegraph threats and ensure each wave has a path through it. Dash lasts 180 ms with a 2.5-second cooldown. Move continuously and check swept collisions. Offer a slower practice mode.

**Results** — Survive all 90 seconds with three shields. A hit removes one shield and gives one second of grace. Give one point per second plus two for a unique near miss. No rewards during invulnerability. Cap simultaneous projectiles.

**Tests** — Test a dash ending during an overlap, projectile reuse, repeated near misses by one orb, restart during a wave, pause without cooldown drift and a win on the final tick.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.