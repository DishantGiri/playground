# Would You Rather · Antigravity

Implement a focused upgrade to Would You Rather in Bored?. Inspect `/play/would-you-rather`, `ArcadeGameRenderer.tsx`, and `WouldYouRather.tsx`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/would-you-rather`.
- **Rules**: Choose between two contrasting dilemma cards, inspect percentage split or community/session distribution once chosen, and step cleanly through curated dilemmas without repeats.

## Motion and feel

1. **Dual-card choice expansion**: Selected option lifts smoothly with a lime border glow while the split percentage bar animates horizontally inside both cards.
2. **Deck swap slide**: Advancing slides out the answered dilemma and deals the next pair cleanly with fixed card heights so buttons never jump.

## Controls, sound and one-screen layout

- Support touch cards plus keys `1`/`2` and `Space` inside a compact `100dvh` stacked mobile / split desktop layout, running purely client-side with local deck shuffling.

## Edge cases and verification

- Test double-clicking a choice before percentage animation settles, exhausting the full dilemma deck without repeats, and clean state after navigating away and back.
