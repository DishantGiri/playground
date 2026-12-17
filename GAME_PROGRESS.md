# Bored? 48-Game Arcade Implementation Progress

Tracking all 48 games in the recommended build order (Stages 1–6).
Status legend: `[ ]` Pending · `[~]` In Progress · `[x]` Verified Complete · `N/A` Not Applicable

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
| 24 | Memory Sequence | `memory-sequence` | `/play/memory-sequence` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 25 | Color Switch Challenge | `color-switch-challenge` | `/play/color-switch-challenge` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 26 | Shadow Runner | `shadow-runner` | `/play/shadow-runner` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 37 | One Brain, Two Hands | `one-brain-two-hands` | `/play/one-brain-two-hands` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 44 | Feed the Alien | `feed-the-alien` | `/play/feed-the-alien` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |

## Stage 3 — Private Answers, Turn Rotation, Voting, Text & Drawing

| # | Game | Slug | Route(s) | Mode | UI | Gameplay | Scoring | Multiplayer | Mobile | Desktop | Bugs Resolved | Prod Build | Notes |
|---|------|------|----------|------|----|----------|---------|-------------|--------|---------|---------------|------------|-------|
| 14 | Rock Paper Scissors Arena | `rps-arena` | `/multiplayer?game=rps-arena`, `/room/[code]` | 2 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 07 | Quiz Battle | `quiz-battle` | `/multiplayer?game=quiz-battle`, `/room/[code]` | 2–20 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 02 | Bomb Pass | `bomb-pass` | `/multiplayer?game=bomb-pass`, `/room/[code]` | 2–10 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 03 | Find the Imposter | `find-the-imposter` | `/multiplayer?game=find-the-imposter`, `/room/[code]` | 3–12 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 06 | Typing Race | `typing-race` | `/multiplayer?game=typing-race`, `/room/[code]` | 2–8 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 09 | Word Chain | `word-chain` | `/multiplayer?game=word-chain`, `/room/[code]` | 2–10 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 33 | Two Truths and a Lie | `two-truths-and-a-lie` | `/multiplayer?game=two-truths-and-a-lie`, `/room/[code]` | 3–12 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 34 | Emoji Movie Challenge | `emoji-movie-challenge` | `/play/emoji-movie-challenge`, `/multiplayer?game=emoji-movie-challenge` | Solo / 2–10 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 01 | Draw & Guess | `draw-and-guess` | `/multiplayer?game=draw-and-guess`, `/room/[code]` | 3–12 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |

## Stage 4 — Saves, Content Quality, Discovery & Maps

| # | Game | Slug | Route(s) | Mode | UI | Gameplay | Scoring | Multiplayer | Mobile | Desktop | Bugs Resolved | Prod Build | Notes |
|---|------|------|----------|------|----|----------|---------|-------------|--------|---------|---------------|------------|-------|
| 32 | Spend a Billion | `spend-a-billion` | `/play/spend-a-billion` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 35 | Don't Press the Button | `dont-press-the-button` | `/play/dont-press-the-button` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 46 | Alien Dodge | `alien-dodge` | `/play/alien-dodge` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 48 | Alien Planet Builder | `alien-planet-builder` | `/play/alien-planet-builder` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 31 | Guess the Location | `guess-the-location` | `/play/guess-the-location`, `/multiplayer?game=guess-the-location` | Solo / 2–8 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |

## Stage 5 — Physics, Music Timing & Deterministic Solo Play

| # | Game | Slug | Route(s) | Mode | UI | Gameplay | Scoring | Multiplayer | Mobile | Desktop | Bugs Resolved | Prod Build | Notes |
|---|------|------|----------|------|----|----------|---------|-------------|--------|---------|---------------|------------|-------|
| 20 | Basketball Flick | `basketball-flick` | `/play/basketball-flick` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 22 | Rhythm Tap | `rhythm-tap` | `/play/rhythm-tap` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 27 | Planet Jumper | `planet-jumper` | `/play/planet-jumper` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 28 | Bridge Builder | `bridge-builder` | `/play/bridge-builder` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 29 | Physics Bowling | `physics-bowling` | `/play/physics-bowling` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 30 | Magnetic Maze | `magnetic-maze` | `/play/magnetic-maze` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 36 | Gravity Sandbox | `gravity-sandbox` | `/play/gravity-sandbox` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 40 | Alien Jetpack | `alien-jetpack` | `/play/alien-jetpack` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 41 | UFO Catcher | `ufo-catcher` | `/play/ufo-catcher` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 42 | Alien Moon Jump | `alien-moon-jump` | `/play/alien-moon-jump` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |
| 45 | Alien Lab | `alien-lab` | `/play/alien-lab` | Solo | [ ] | [ ] | [ ] | N/A | [ ] | [ ] | [ ] | [ ] | Pending |

## Stage 6 — Simultaneous Input, Synchronized Simulations & Online Recovery

| # | Game | Slug | Route(s) | Mode | UI | Gameplay | Scoring | Multiplayer | Mobile | Desktop | Bugs Resolved | Prod Build | Notes |
|---|------|------|----------|------|----|----------|---------|-------------|--------|---------|---------------|------------|-------|
| 05 | Snake Battle | `snake-battle` | `/multiplayer?game=snake-battle`, `/room/[code]` | 2–10 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 08 | Balloon Battle | `balloon-battle` | `/multiplayer?game=balloon-battle`, `/room/[code]` | 2–4 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 10 | Archery Duel | `archery-duel` | `/multiplayer?game=archery-duel`, `/room/[code]` | 2 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 11 | Air Hockey | `air-hockey` | `/multiplayer?game=air-hockey`, `/room/[code]` | 2 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 12 | Pool Battle | `pool-battle` | `/multiplayer?game=pool-battle`, `/room/[code]` | 2 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 13 | Territory Wars | `territory-wars` | `/multiplayer?game=territory-wars`, `/room/[code]` | 2–6 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 15 | King of the Platform | `king-of-the-platform` | `/multiplayer?game=king-of-the-platform`, `/room/[code]` | 2–8 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 38 | Last One Standing | `last-one-standing` | `/multiplayer?game=last-one-standing`, `/room/[code]` | 2–10 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 43 | Alien Arena | `alien-arena` | `/multiplayer?game=alien-arena`, `/room/[code]` | 2–8 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
| 47 | Alien Racing | `alien-racing` | `/play/alien-racing`, `/multiplayer?game=alien-racing` | Solo / 2–6 online | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | Pending |
