export const ACTIVITY_IMAGES: Record<string, string> = {
  "connect-4": "/images/thumbs/connect-4.webp",
  "reaction-test": "/images/thumbs/reaction-test.webp",
  "click-frenzy": "/images/thumbs/click-frenzy.webp",
  "would-you-rather": "/images/thumbs/would-you-rather.webp",
  "shower-thoughts": "/images/thumbs/shower-thoughts.webp",
  "impossible-quiz": "/images/thumbs/impossible-quiz.webp",
  "personality-archetype": "/images/thumbs/personality-archetype.webp",
  "general-knowledge-blitz": "/images/thumbs/general-knowledge-blitz.webp",
  "typing-test": "/images/thumbs/typing-test.webp",
  "memory-game": "/images/thumbs/memory-game.webp",
  "dad-jokes": "/images/thumbs/dad-jokes.webp",
  "guess-the-country": "/images/thumbs/guess-the-country.webp",
  "soundboard": "/images/thumbs/soundboard.webp",
  "nostalgia-quiz": "/images/thumbs/nostalgia-quiz.webp",
  "number-guess": "/images/thumbs/number-guess.webp",
  "pixel-art": "/images/thumbs/pixel-art.webp",
  "random-wheel": "/images/thumbs/random-wheel.webp",
  "dots-and-boxes": "/images/thumbs/dots-and-boxes.webp",
  "nine-mens-morris": "/images/thumbs/nine-mens-morris.webp",
  "whack-a-mole": "/images/thumbs/whack-a-mole.webp",
  "sudoku": "/images/thumbs/sudoku.webp",
  "daily-word-guess": "/images/thumbs/daily-word-guess.webp",
  "hangman": "/images/thumbs/hangman.webp",
  "general-knowledge-quiz": "/images/thumbs/general-knowledge-quiz.webp",
  "flag-country-quiz": "/images/thumbs/flag-country-quiz.webp",
  "science-quiz": "/images/thumbs/science-quiz.webp",
  "true-or-false": "/images/thumbs/true-or-false.webp",
  "tic-tac-toe": "/images/thumbs/tic-tac-toe.webp",
  "memory-duel": "/images/thumbs/memory-game.webp",
  "quiz-battle": "/images/thumbs/quiz-battle.svg",
  "bomb-pass": "/images/thumbs/bomb-pass.svg",
  "rps-arena": "/images/thumbs/rps-arena.svg",
  "reaction-duel": "/images/thumbs/reaction-test.webp",
  "aim-trainer": "/images/thumbs/aim-trainer.svg",
  "alien-escape": "/images/thumbs/alien-escape.svg",
  "stack-tower": "/images/thumbs/stack-tower.svg",
  "gravity-switch": "/images/thumbs/gravity-switch.svg",
  "blade-toss": "/images/thumbs/blade-toss.svg",
  "traffic-escape": "/images/thumbs/traffic-escape.svg",
  "sliding-puzzle": "/images/thumbs/sliding-puzzle.svg",
  "memory-sequence": "/images/thumbs/memory-sequence.svg",
  "color-switch-challenge": "/images/thumbs/color-switch-challenge.svg",
};

export function getActivityImage(activity: { slug: string; thumbnail?: string | null }): string {
  if (ACTIVITY_IMAGES[activity.slug]) {
    return ACTIVITY_IMAGES[activity.slug];
  }
  if (activity.thumbnail && (activity.thumbnail.startsWith("/") || activity.thumbnail.startsWith("http"))) {
    return activity.thumbnail;
  }
  return "/images/thumbs/general-knowledge-quiz.webp";
}
