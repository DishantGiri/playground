# Alien Arena · Antigravity

Implement a focused upgrade to Alien Arena in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Show directional thruster puffs, short shield flashes and clear player identifiers. Keep local steering responsive and reconcile authoritative hits. Screen effects must never conceal incoming hazards.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**2–8 online**

**Design and controls** — Make a top-down neon asteroid arena with original alien variants marked by color and symbols. Give each avatar a shield ring, charge display and team-free score badge. Support twin-stick touch or movement keys and pointer aim.

**Gameplay** — Run a two-minute server-authoritative energy-tag match. Fire harmless pulses at a bounded rate. Each player has three shield points. A depleted shield gives the last valid attacker one tag, then respawn safely after two seconds with brief visible protection that ends on firing. Spawn temporary speed boosts away from players.

**Results** — First to ten tags wins, otherwise highest tags at timeout. Break ties by fewer times tagged, then shared victory. Track score by stable player ID. Remove stale projectiles on respawn and rematch.

**Tests** — Test clipping through obstacles, repeated hits by one pulse, protected spawns, two simultaneous final tags, held fire, latency correction and a reconnect mid-respawn.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.