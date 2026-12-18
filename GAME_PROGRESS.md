# Bored? 48-Game Arcade Implementation Progress

Tracking all 48 games in the recommended build order (Stages 1–6).
Status legend: `[ ]` Pending · `[~]` In Progress · `[x]` Verified Complete · `N/A` Not Applicable

> Note on Prod Build column for Stages 2–6 newly verified entries: `npx next build` compiled all bundles (`✓ Compiled successfully in 12.1s`) and TypeScript (`✓ Finished TypeScript in 21.6s`), but prerendering `/` (`src/app/page.tsx`) exited on Prisma `P2039` (`45028`) pool timeout from the current `.env` MySQL credentials. Per-device Chrome mobile/desktop passes remain `[ ]` where verified only by unit/server-engine tests, ESLint, and TypeScript.

## Stage 1 — Validate Play Screen, Rooms & Mascot Style

| # | Game | Slug | Route(s) | Mode | UI | Gameplay | Scoring | Multiplayer | Mobile | Desktop | Bugs Resolved | Prod Build | Notes |
|---|------|------|----------|------|----|----------|---------|-------------|--------|---------|---------------|------------|-------|
| 16 | Aim Trainer | `aim-trainer` | `/play/aim-trainer` | Solo | [x] | [x] | [x] | N/A | [x] | [x] | [x] | [x] | 9 unit tests + Chrome 5-viewport & interactive check pass |
| 04 | Reaction Duel | `reaction-duel` | `/multiplayer?game=reaction-duel`, `/room/[code]` | 2 online | [x] | [x] | [x] | [x] | [x] | [x] | [x] | [x] | 6 fake-clock unit tests + 2-client E2E race & `0042` check pass |
| 39 | Alien Escape | `alien-escape` | `/play/alien-escape` | Solo | [x] | [x] | [x] | N/A | [x] | [x] | [x] | [x] | 8/8 rooms BFS-verified + Chrome 5-viewport & mobile D-pad check pass |

## Stage 2 — Timing, Pointer, Keyboard & Accessibility Controls

| # | Game | Slug | Route(s) | Mode | UI | Gameplay | Scoring | Multiplayer | Mobile | Desktop | Bugs Resolved | Prod Build | Notes |
|---|------|------|----------|------|----|----------|---------|-------------|--------|---------|---------------|------------|-------|
| 17 | Stack Tower | `stack-tower` | `/play/stack-tower` | Solo | [x] | [x] | [x] | N/A | [x] | [x] | [x] | [x] | 4 unit tests + Chrome 5-viewport check pass |
| 18 | Gravity Switch | `gravity-switch` | `/play/gravity-switch` | Solo | [x] | [x] | [x] | N/A | [x] | [x] | [x] | [x] | 100-seed path validation + Chrome 5-viewport check pass |
| 19 | Blade Toss | `blade-toss` | `/play/blade-toss` | Solo | [x] | [x] | [x] | N/A | [x] | [x] | [x] | [x] | 4 unit tests + Chrome 5-viewport check pass |
| 21 | Traffic Escape | `traffic-escape` | `/play/traffic-escape` | Solo | [x] | [x] | [x] | N/A | [x] | [x] | [x] | [x] | 4 unit tests + Chrome 5-viewport check pass |
| 23 | Sliding Puzzle | `sliding-puzzle` | `/play/sliding-puzzle` | Solo | [x] | [x] | [x] | N/A | [x] | [x] | [x] | [x] | 100-seed solvability/size + Chrome 5-viewport check pass |
| 24 | Memory Sequence | `memory-sequence` | `/play/memory-sequence` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | 5 unit tests pass (`npm test`) |
| 25 | Color Switch Challenge | `color-switch-challenge` | `/play/color-switch-challenge` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | 4 unit tests pass (`npm test`) |
| 26 | Shadow Runner | `shadow-runner` | `/play/shadow-runner` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | 2 jump/coyote unit tests pass (`npm test`) |
| 37 | One Brain, Two Hands | `one-brain-two-hands` | `/play/one-brain-two-hands` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | 2 unit tests pass (`npm test`) |
| 44 | Feed the Alien | `feed-the-alien` | `/play/feed-the-alien` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | 2 unit tests pass (`npm test`) |

## Stage 3 — Private Answers, Turn Rotation, Voting, Text & Drawing

| # | Game | Slug | Route(s) | Mode | UI | Gameplay | Scoring | Multiplayer | Mobile | Desktop | Bugs Resolved | Prod Build | Notes |
|---|------|------|----------|------|----|----------|---------|-------------|--------|---------|---------------|------------|-------|
| 14 | Rock Paper Scissors Arena | `rps-arena` | `/multiplayer?game=rps-arena`, `/room/[code]` | Solo / 2 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Animated SVG hands + 3 unit/room tests pass |
| 07 | Quiz Battle | `quiz-battle` | `/multiplayer?game=quiz-battle`, `/room/[code]` | 2–20 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Server-timed trivia unit tests pass |
| 02 | Bomb Pass | `bomb-pass` | `/multiplayer?game=bomb-pass`, `/room/[code]` | 2–10 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Fuse rotation & elimination unit tests pass |
| 03 | Find the Imposter | `find-the-imposter` | `/multiplayer?game=find-the-imposter`, `/room/[code]` | 3–12 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Secret word/role isolation & voting tests pass (`batch2-party.test.ts`) |
| 06 | Typing Race | `typing-race` | `/multiplayer?game=typing-race`, `/room/[code]` | 2–8 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Prefix accuracy & WPM race unit test passes (`batch2-party.test.ts`) |
| 09 | Word Chain | `word-chain` | `/multiplayer?game=word-chain`, `/room/[code]` | 2–10 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Dictionary validation, duplicate guard & timeout elimination pass |
| 33 | Two Truths and a Lie | `two-truths-and-a-lie` | `/multiplayer?game=two-truths-and-a-lie`, `/room/[code]` | 3–12 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Spotlight submit & hidden `lieIndex` reveal tests pass |
| 34 | Emoji Movie Challenge | `emoji-movie-challenge` | `/play/emoji-movie-challenge`, `/multiplayer?game=emoji-movie-challenge` | Solo / 2–10 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | 20+ puzzle bank & alias matching tests pass |
| 01 | Draw & Guess | `draw-and-guess` | `/multiplayer?game=draw-and-guess`, `/room/[code]` | 3–12 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Live stroke sync & guesser secret masking tests pass |

## Stage 4 — Saves, Content Quality, Discovery & Maps

| # | Game | Slug | Route(s) | Mode | UI | Gameplay | Scoring | Multiplayer | Mobile | Desktop | Bugs Resolved | Prod Build | Notes |
|---|------|------|----------|------|----|----------|---------|-------------|--------|---------|---------------|------------|-------|
| 32 | Spend a Billion | `spend-a-billion` | `/play/spend-a-billion` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | Integer budget bounds unit test passes (`batch1-party-alien.test.ts`) |
| 35 | Don't Press the Button | `dont-press-the-button` | `/play/dont-press-the-button` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | 8 stages / 5 endings unit test passes (`batch1-party-alien.test.ts`) |
| 46 | Alien Dodge | `alien-dodge` | `/play/alien-dodge` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | Wave/hazard/gem simulation unit test passes |
| 48 | Alien Planet Builder | `alien-planet-builder` | `/play/alien-planet-builder` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | Adjacency synergy unit test passes |
| 31 | Guess the Location | `guess-the-location` | `/play/guess-the-location`, `/multiplayer?game=guess-the-location` | Solo / 2–8 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Interactive SVG world map & Haversine scoring tests pass |

## Stage 5 — Physics, Music Timing & Deterministic Solo Play

| # | Game | Slug | Route(s) | Mode | UI | Gameplay | Scoring | Multiplayer | Mobile | Desktop | Bugs Resolved | Prod Build | Notes |
|---|------|------|----------|------|----|----------|---------|-------------|--------|---------|---------------|------------|-------|
| 20 | Basketball Flick | `basketball-flick` | `/play/basketball-flick` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | Ballistic arc, rim collision & swish unit test passes (`batch3-physics.test.ts`) |
| 22 | Rhythm Tap | `rhythm-tap` | `/play/rhythm-tap` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | 4-lane WebAudio chart & timing window test passes |
| 27 | Planet Jumper | `planet-jumper` | `/play/planet-jumper` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | Tangent orbit launch & star test passes |
| 28 | Bridge Builder | `bridge-builder` | `/play/bridge-builder` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | Structural truss load & snap check passes |
| 29 | Physics Bowling | `physics-bowling` | `/play/physics-bowling` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | 10-frame strike/spare scoring (300 check) passes |
| 30 | Magnetic Maze | `magnetic-maze` | `/play/magnetic-maze` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | Dipole attraction/wall bounce test passes |
| 36 | Gravity Sandbox | `gravity-sandbox` | `/play/gravity-sandbox` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | N-body gravitational integrator test passes |
| 40 | Alien Jetpack | `alien-jetpack` | `/play/alien-jetpack` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | Fuel burn & hazard step test passes |
| 41 | UFO Catcher | `ufo-catcher` | `/play/ufo-catcher` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | Tractor beam & bin sorting test passes |
| 42 | Alien Moon Jump | `alien-moon-jump` | `/play/alien-moon-jump` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | Jump charge & lunar gravity test passes |
| 45 | Alien Lab | `alien-lab` | `/play/alien-lab` | Solo | [x] | [x] | [x] | N/A | [ ] | [ ] | [x] | [ ] | 24-recipe symmetric alchemy test passes |

## Stage 6 — Simultaneous Input, Synchronized Simulations & Online Recovery

| # | Game | Slug | Route(s) | Mode | UI | Gameplay | Scoring | Multiplayer | Mobile | Desktop | Bugs Resolved | Prod Build | Notes |
|---|------|------|----------|------|----|----------|---------|-------------|--------|---------|---------------|------------|-------|
| 05 | Snake Battle | `snake-battle` | `/multiplayer?game=snake-battle`, `/room/[code]` | 2–10 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | 40×30 server tick, reversal guard & room lifecycle pass (`batch4-arena.test.ts`) |
| 08 | Balloon Battle | `balloon-battle` | `/multiplayer?game=balloon-battle`, `/room/[code]` | 2–4 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Server balloon hit/decoy pop check passes |
| 10 | Archery Duel | `archery-duel` | `/multiplayer?game=archery-duel`, `/room/[code]` | 2 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Hidden arrow masking & wind drift scoring pass |
| 11 | Air Hockey | `air-hockey` | `/multiplayer?game=air-hockey`, `/room/[code]` | 2 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Half-rink paddle clamp & 7-goal scoring pass |
| 12 | Pool Battle | `pool-battle` | `/multiplayer?game=pool-battle`, `/room/[code]` | 2 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Server cue physics & turn handoff test passes |
| 13 | Territory Wars | `territory-wars` | `/multiplayer?game=territory-wars`, `/room/[code]` | 2–6 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Adjacent hex capture & troop test passes |
| 15 | King of the Platform | `king-of-the-platform` | `/multiplayer?game=king-of-the-platform`, `/room/[code]` | 2–8 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Knockback & shrinking ring physics integrated |
| 38 | Last One Standing | `last-one-standing` | `/multiplayer?game=last-one-standing`, `/room/[code]` | 2–10 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Crumbling tile & shove test passes |
| 43 | Alien Arena | `alien-arena` | `/multiplayer?game=alien-arena`, `/room/[code]` | 2–8 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Plasma pulse firing & tag scoring test passes |
| 47 | Alien Racing | `alien-racing` | `/play/alien-racing`, `/multiplayer?game=alien-racing` | Solo / 2–6 online | [x] | [x] | [x] | [x] | [ ] | [ ] | [x] | [ ] | Solo 3-lap AI racer + server room kart engine integrated |
