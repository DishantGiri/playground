# General Knowledge Quiz · Antigravity

Implement a focused upgrade to General Knowledge Quiz in Bored?. Inspect `/play/general-knowledge-quiz`, `/quiz/general-knowledge-quiz`, and `GeneralKnowledgeQuiz.tsx`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/general-knowledge-quiz` and `/quiz/general-knowledge-quiz`.
- **Rules**: Answer multi-choice general knowledge questions within time/streak flow, awarding points by correctness and streak speed.

## Motion and feel

1. **Answer selection snap & correctness reveal**: Lock selected option with a crisp press scale, highlight true answer in lime `#BEF43E` / wrong pick in coral `#F87171` before advancing.
2. **Question card slide & progress bar**: Transition smoothly between prompts while animating the streak meter and final accuracy card.

## Controls, sound and one-screen layout

- Support click/tap and keys `1–4` inside a single `100dvh` container, running local casual play smoothly and caching fetched packs with procedural/curated fallback.

## Edge cases and verification

- Test double-clicking answer buttons during reveal transition, network fallback to offline question deck, and mid-quiz restart resetting streak cleanly.
