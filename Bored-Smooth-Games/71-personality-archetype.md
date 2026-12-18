# Personality Archetype · Antigravity

Implement a focused upgrade to Personality Archetype in Bored?. Inspect `/play/personality-archetype`, `ArcadeGameRenderer.tsx`, and `PersonalityArchetype.tsx`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/personality-archetype`.
- **Rules**: Complete the interactive personality questionnaire to reveal your computed gamer archetype, trait breakdown bars, and shareable summary card.

## Motion and feel

1. **Option selection & question advance**: Crisp choice highlight and smooth slide between prompts with accurate step indicator progress.
2. **Archetype card reveal & trait bars**: Animate trait percentage bars smoothly to final weighted values when the result card unlocks.

## Controls, sound and one-screen layout

- Fit step progress, question prompt, choice buttons, back-step control, and final archetype badge inside `100dvh`, computing all trait weights deterministically on the client.

## Edge cases and verification

- Test navigating backward to change an earlier answer updating trait scores accurately, rapid double-click guarding on the final question, and clean full reset on Retake.
