# Shower Thoughts · Antigravity

Implement a focused upgrade to Shower Thoughts in Bored?. Inspect `/play/shower-thoughts`, `ArcadeGameRenderer.tsx`, and `ShowerThoughts.tsx`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/shower-thoughts`.
- **Rules**: Browse, shuffle, favorite/bookmark, and reflect on mind-bending shower thoughts drawn from a curated non-repeating local bank.

## Motion and feel

1. **Thought card deck deal**: Smoothly lift and cross-fade cards on `Next Thought` (`Space`/`ArrowRight`) while keeping outer card height stable.
2. **Bookmark heart pop & copy confirmation**: Tactile micro-bounce when toggling favorites and instant checkmark feedback when copying a quote.

## Controls, sound and one-screen layout

- Fit category filter pills, quote card, save/copy actions, and Next button cleanly inside `100dvh` on mobile and desktop with localStorage favorites persistence.

## Edge cases and verification

- Test cycling through the entire shuffled deck without immediate repeats, empty favorites filter state, and clipboard failure graceful fallback.
