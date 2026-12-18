# Don't Press the Button · Antigravity

Implement a focused upgrade to Don't Press the Button in Bored?. Inspect its registry entry, route, renderer and input handlers. Use Draw & Guess as the responsiveness benchmark and leave it intact. Work only on this game. If missing, report it instead of building a duplicate.

## Motion and feel

Depress the button face into a fixed base. Coordinate a spring reset, tiny mechanical click and escalating original mascot reactions. Keep the actual hit region fixed as the artwork moves.

Earlier design brief for context. Preserve current rules, timing, scoring and player limits wherever they differ.

**Solo · interactive comedy**

**Design and controls** — Put a large tactile red button on a small original console. Let the surrounding scene respond with funny captions, tiny objects, expressive eyes and playful lighting. Offer a keyboard equivalent to every gesture.

**Gameplay** — Build 20 authored escalating reactions and at least five secrets triggered by sequences such as waiting, long-pressing or pressing in rhythm. Include a safe, bounded physics confetti moment and a tiny escape puzzle. Keep every interaction inside the game. No fake system alerts, forced navigation, fullscreen traps or unexpected downloads.

**Results** — Track discovered reactions and a local ending gallery. At the finale let players revisit missed secrets or restart. Never require hundreds of clicks. Give accessible alternative routes for precision gestures.

**Tests** — Check early reset, long press followed by click, key repeat, touch cancel, reduced motion, scene cleanup, resuming a saved gallery and all endings being reachable.

## Controls and performance

Fit active play, score and controls in one viewport with 100dvh, safe insets and responsive sizing. Keep the Bored? charcoal and lime theme. Provide touch and keyboard controls where applicable, reduced motion and short muted-by-choice sounds timed to actions. Never delay a legal input for decoration.

Run rendering and ordinary solo logic locally. For multiplayer show existing avatars, names, points and turn status. Keep validation, scores, deadlines and secrets on the server. Respond locally to input, reconcile confirmed events once and restore state on reconnect. Isolate chat and scoreboard updates from play.

Profile before editing. Use elapsed time for motion, fixed steps for physics where appropriate and event-driven updates for idle boards. Avoid React updates per frame. Cancel timers, listeners, audio and rendering on restart or exit. Reduce effects before sacrificing input response.

## Verify

Exercise the game-specific edge cases above, restart twice, rotate a phone and navigate away and back. Check 360×640, 1366×768 and CPU throttling. For online play use separate sessions and simulate delay. Compare frame times and input response before and after under identical conditions. Aim for 60 fps on capable hardware and stable 30 on constrained devices during motion. Report changed files, measurements and unverified cases. Implement the changes in this pass.