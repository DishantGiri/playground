# Hangman · Antigravity

Implement a focused upgrade to Hangman in Bored?. Inspect `/play/hangman`, `ArcadeGameRenderer.tsx`, `Hangman.tsx`, and `src/lib/wordGameDictionary.ts`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/hangman`.
- **Rules**: Deduce the hidden word letter-by-letter using the on-screen A–Z keyboard or physical keyboard before exhausting allowed wrong guesses, drawing from the local non-repeating dictionary.

## Motion and feel

1. **Slot letter flip & wrong-guess stroke**: Reveal matching letter slots with sequential stagger pop; trace each wrong guess onto the minimalist SVG gallows figure in one clean stroke.
2. **Keyboard key state & word reveal**: Shade/strike guessed keys immediately on tap and provide a smooth final reveal/hint toggle on round end.

## Controls, sound and one-screen layout

- Fit gallows figure, word slots, hint toggle, and full A–Z touch keypad inside `100dvh` with physical keyboard support (`A–Z`), local dictionary pooling, and clean audio/reduced-motion flags.

## Edge cases and verification

- Test repeated keypresses of an already-guessed letter, exhausting the entire curated word pool without consecutive repeats, and rapid Restart mid-round.
