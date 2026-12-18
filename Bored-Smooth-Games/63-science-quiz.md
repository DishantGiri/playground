# Science Quiz · Antigravity

Implement a focused upgrade to Science Quiz in Bored?. Inspect `/play/science-quiz`, `/quiz/science-quiz`, and `ScienceQuiz.tsx`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/science-quiz` and `/quiz/science-quiz`.
- **Rules**: Solve physics, biology, chemistry, and astronomy trivia rounds with explanatory fact blurbs shown after locking an answer.

## Motion and feel

1. **Choice lock & explanation drawer**: Press-lock the selected option, illuminate the verified answer, and smoothly expand the one-line science fact note without shifting question controls offscreen.
2. **Category pill & progress bar**: Advance question counter bar cleanly using transform/width interpolation tied to answered questions.

## Controls, sound and one-screen layout

- Fit question prompt, 4 chunky options, fact feedback, and Next/auto-advance inside `100dvh` with keyboard `1–4` / `Enter` support and local pack caching.

## Edge cases and verification

- Test rapid keyboard `1–4` spam during explanation reveal, API offline fallback to curated science bank, and clean timer cleanup on unmount.
