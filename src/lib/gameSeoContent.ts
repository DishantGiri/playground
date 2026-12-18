import { getPrimaryCategorySlugForItem, getGamesByCategory, getUnifiedCatalog, type CategorySlug } from "./categoryCatalog";
import { getArcadeGameSpec } from "./gameRegistry";
import { MULTIPLAYER_GAMES } from "./multiplayerGames";

export interface GameFaqItem {
  question: string;
  answer: string;
}

export interface GameSeoGuide {
  slug: string;
  seoTitle: string;
  metaDescription: string;
  h1: string;
  heroHeading: string;
  subtitle: string;
  intro: string;
  objective: string;
  rules: string[];
  controls: string;
  modesSummary: string;
  winCondition: string;
  tips: string[];
  faqs: GameFaqItem[];
  primaryCategory: CategorySlug;
  onlineGameId: string | null;
  relatedSlugs: string[];
}

interface CustomGameGuideSeed {
  seoTitle: string;
  metaDescription: string;
  h1: string;
  heroHeading: string;
  subtitle: string;
  intro: string;
  objective: string;
  rules: string[];
  controls: string;
  modesSummary: string;
  winCondition: string;
  tips: string[];
  faqs: GameFaqItem[];
}

const CUSTOM_GUIDES: Record<string, CustomGameGuideSeed> = {
  "dots-and-boxes": {
    seoTitle: "Dots and Boxes — Play Dots and Boxes Online with Friends",
    metaDescription:
      "Play Dots and Boxes online for free. Connect dots to claim squares, chain bonus turns against AI, or challenge friends in a live 1v1 multiplayer room.",
    h1: "Dots and Boxes — Play Online Free or with Friends",
    heroHeading: "Claim Every Side",
    subtitle: "Connect the dots, complete the boxes, and outscore your opponent.",
    intro:
      "Dots and Boxes is a turn-based paper-and-pencil territory game adapted for instant browser play against tactical AI or a live online rival.",
    objective: "Close more grid squares than your opponent by drawing the fourth edge around each box.",
    rules: [
      "Players alternate claiming one horizontal or vertical edge between adjacent dots.",
      "Drawing the fourth side around any 1x1 cell immediately claims that square for your color and grants an extra turn.",
      "The match ends once every valid edge on the board is drawn.",
    ],
    controls: "Click or tap any dashed edge between two dots to claim it on desktop or mobile.",
    modesSummary:
      "Play solo against the built-in heuristic AI with selectable grid sizes, or open an online 1v1 multiplayer room with a 4-digit code.",
    winCondition: "The player holding more claimed boxes when the board fills wins the match.",
    tips: [
      "Avoid drawing the third edge around a square early, because it hands your opponent a free chain of boxes.",
      "When forced to give up a chain, use the double-cross strategy near the end so you keep control of the next longer chain.",
    ],
    faqs: [
      {
        question: "Do I get another turn when I close a square in Dots and Boxes?",
        answer: "Yes. Claiming a square awards +1 point and lets you keep drawing edges until a move closes no new box.",
      },
      {
        question: "Can I play Dots and Boxes online with a friend?",
        answer: "Yes. Use Invite Friends / Create Room in the Multiplayer Arena to share a 4-digit room code or invite link.",
      },
    ],
  },
  "nine-mens-morris": {
    seoTitle: "Nine Men's Morris — Play Nine Men's Morris Online Free",
    metaDescription:
      "Play Nine Men's Morris online in your browser. Place nine pieces, align three-in-a-row mills, capture rival tokens, and battle AI or friends.",
    h1: "Nine Men's Morris — Classic Strategy Board Game Online",
    heroHeading: "Think Ahead. Trap Them In.",
    subtitle: "Place your pieces, form mills, and control the board.",
    intro:
      "Nine Men's Morris is an ancient three-phase abstract strategy board game played on a 24-intersection concentric square board.",
    objective:
      "Reduce your opponent to two pieces or block every legal move so they can no longer shift on the board.",
    rules: [
      "Phase 1 (Place): Alternate placing all 9 pieces onto empty intersections.",
      "Phase 2 (Move): Slide any of your pieces along a line to an adjacent empty intersection.",
      "Phase 3 (Fly): Once reduced to 3 pieces, you may jump to any open intersection (when flying is enabled).",
      "Forming 3 pieces in a horizontal or vertical line (a mill) lets you remove one unprotected opponent piece.",
    ],
    controls: "Click or tap intersections to place, select, move pieces, and capture enemy tokens.",
    modesSummary: "Supports local solo/AI matches and live 2-player online rooms with configurable flying rules.",
    winCondition: "Win immediately when your opponent drops below 3 pieces or has zero valid moves remaining.",
    tips: [
      "Prioritize central cross intersections early since each connects to four lines.",
      "Set up an alternating double-mill (seesaw) so you can open and close a mill on consecutive turns.",
    ],
    faqs: [
      {
        question: "Can I capture a piece that is inside an opponent's mill?",
        answer: "Not unless every remaining opponent piece on the board is already part of a mill.",
      },
      {
        question: "When does flying unlock?",
        answer: "Flying unlocks in Phase 3 when a player has exactly 3 pieces left and all 9 starting pieces have been placed.",
      },
    ],
  },
  "connect-4": {
    seoTitle: "Connect 4 — Play Connect 4 Online with Friends",
    metaDescription:
      "Play Connect 4 online free on Bored?. Drop discs into the 7x6 vertical grid against AI or challenge a friend in real-time 2 player mode.",
    h1: "Connect 4 — Play Online Free & 2 Player Mode",
    heroHeading: "Four In A Row. One Winner.",
    subtitle: "Drop your pieces, block your rival, and connect four.",
    intro:
      "Connect 4 combines simple gravity disc drops with deep tactical forks across a 7-column by 6-row vertical board.",
    objective: "Connect four discs of your color horizontally, vertically, or diagonally before your opponent does.",
    rules: [
      "Players take turns dropping one colored disc from the top of any non-full column.",
      "Discs fall to the lowest unoccupied slot in that column.",
      "If all 42 slots fill with no four-in-a-row line, the game ends in a draw.",
    ],
    controls: "Click, tap, or pick any column to drop your next disc.",
    modesSummary: "Play solo against AI or create a private or public 2-player room in Multiplayer.",
    winCondition: "First player to align four adjacent discs in any straight line wins the round.",
    tips: [
      "Control the middle column early—almost every horizontal and diagonal win runs through column 4.",
      "Look for vertical seven-traps where creating two threats one row apart forces a win.",
    ],
    faqs: [
      {
        question: "Does the first player always win on this Connect 4 board?",
        answer: "Playing the center column gives a strong opening, though blocking odd/even row threats keeps games competitive.",
      },
      {
        question: "Can I invite a friend for a 1v1 Connect 4 rematch?",
        answer: "Yes. Online rooms support instant rematches and automatically alternate who drops first next round.",
      },
    ],
  },
  "whack-a-mole": {
    seoTitle: "Whack-a-Mole — Play Whack-a-Mole Arcade Game Online Free",
    metaDescription:
      "Play Whack-a-Mole online free in your browser. Chain combo hits, smash golden moles for extra points, and avoid bomb traps before the timer runs out.",
    h1: "Whack-a-Mole — Fast Browser Reflex Game",
    heroHeading: "Quick Hands, Big Score",
    subtitle: "Hit the moles before they disappear.",
    intro:
      "Whack-a-Mole is a timed reflex arcade challenge across nine holes with combo multipliers, bonus golden targets, and bomb hazards.",
    objective: "Score as many points as possible within the round timer by hitting active moles while dodging bombs.",
    rules: [
      "Moles pop up briefly from random holes across the 3x3 grid.",
      "Consecutive hits raise your combo multiplier; misses or bomb hits reset momentum.",
      "Golden moles award bonus points, while bombs deduct points.",
    ],
    controls: "Click or tap holes as moles pop up using mouse, trackpad, or touch.",
    modesSummary: "Solo timed arcade mode saving your high score and XP progress.",
    winCondition: "Complete the countdown round cleanly to bank your final score and XP reward.",
    tips: [
      "Keep your cursor or thumb centered over the middle hole to shorten reach across all corners.",
      "Pause half a beat before tapping dark bomb sprites so your combo multiplier stays intact.",
    ],
    faqs: [
      {
        question: "How does the Whack-a-Mole multiplier work?",
        answer: "Unbroken hit streaks increase your combo multiplier up to 4x per hit.",
      },
    ],
  },
  "reaction-test": {
    seoTitle: "Reaction Time Test — Free Online Reflex Speed Game",
    metaDescription:
      "Test your human reaction speed in milliseconds. Wait for the green signal, click fast, track false starts, or race a friend in Reaction Duel.",
    h1: "Reaction Time Test — Play Reflex Speed Game Online",
    heroHeading: "How Fast Are You?",
    subtitle: "Wait for the signal, then react as quickly as you can.",
    intro:
      "Measure your visual reaction speed in milliseconds across solo rounds or challenge another player to beat your tap timing live.",
    objective: "Wait for the ready screen to switch to green GO, then trigger your input in the lowest millisecond time possible.",
    rules: [
      "Do not tap while the screen is red/waiting—tapping early triggers a false start.",
      "As soon as the visual signal flips to green, respond immediately to record your millisecond reaction time.",
    ],
    controls: "Click, tap anywhere on the arena pad, or press Spacebar / Enter.",
    modesSummary: "Play solo reaction trials on this page, or challenge opponents head-to-head in Reaction Duel on Multiplayer.",
    winCondition: "Record a clean reaction without false-starting; lower millisecond times earn higher speed scores.",
    tips: [
      "Rest your finger lightly over the mouse button or Spacebar instead of hovering far away.",
      "Focus on the color shift in your central vision rather than anticipating the timer.",
    ],
    faqs: [
      {
        question: "What happens if I click before the green signal?",
        answer: "Early clicks register as a false start and require resetting the attempt.",
      },
      {
        question: "Is there a two-player reaction mode?",
        answer: "Yes—Reaction Duel in the Multiplayer section syncs both players on the same GO timestamp.",
      },
    ],
  },
  "click-frenzy": {
    seoTitle: "10-Second Click Frenzy — Free CPS & Click Speed Test",
    metaDescription:
      "Play the 10-Second Click Frenzy online. Measure clicks per second (CPS), chase personal speed records, and test mouse or mobile tap burst speed.",
    h1: "Click Frenzy — 10-Second Click Speed Challenge",
    heroHeading: "Click Your Way To The Top",
    subtitle: "Make every second count in this rapid-fire challenge.",
    intro:
      "The 10-Second Click Frenzy is a pure burst-speed test tracking total hits and live clicks-per-second in a clean arcade counter.",
    objective: "Register as many valid clicks or taps as possible inside a single 10-second sprint.",
    rules: [
      "The 10-second countdown starts on your very first click on the target button.",
      "Every tap or click before 0.0s increments both your total count and CPS meter.",
    ],
    controls: "Click repeatedly with your mouse/trackpad or tap rapidly on touchscreens.",
    modesSummary: "Solo 10-second arcade challenge with instant restart between runs.",
    winCondition: "Finish all 10 seconds to lock your total click count, average CPS, and completion XP.",
    tips: [
      "Keep strokes short and consistent—over-swinging your finger slows down sustained 10-second bursts.",
      "On mobile, alternating index and middle finger taps in rhythm often boosts sustained CPS.",
    ],
    faqs: [
      {
        question: "When does the 10-second timer start?",
        answer: "It begins automatically on your first valid click so you have time to get ready before starting.",
      },
    ],
  },
  "typing-test": {
    seoTitle: "Typing Test — Free Online Typing Speed & WPM Test Game",
    metaDescription:
      "Take a free online typing speed test on Bored?. Measure live Words Per Minute (WPM), keystroke accuracy, and race your own personal best.",
    h1: "Typing Test — Free Online WPM Speed Challenge",
    heroHeading: "Ready. Set. Type.",
    subtitle: "Race the clock and see how fast your fingers can fly.",
    intro:
      "Test real-time words per minute (WPM) and character accuracy across timed prompts with instant mistake highlighting.",
    objective: "Type the displayed passages accurately within the countdown to maximize net WPM.",
    rules: [
      "The timer starts when you enter the first character into the active prompt.",
      "Correct characters turn green; mistyped keys are flagged for immediate correction so accuracy stays high.",
    ],
    controls: "Use a physical or on-screen keyboard; press keys matching the highlighted passage.",
    modesSummary: "Solo typing speed sprint here, plus live head-to-head Typing Race rooms inside Multiplayer.",
    winCondition: "Complete the timed run to view final WPM, accuracy percentage, and earned XP.",
    tips: [
      "Prioritize clean accuracy first—backspacing mistakes costs far more speed than slowing down by 5%.",
      "Keep your eyes one word ahead of your fingers so transitions between words stay fluid.",
    ],
    faqs: [
      {
        question: "Can I race my typing speed against friends?",
        answer: "Yes. Check Typing Race in Multiplayer to compete live on the same passage.",
      },
    ],
  },
  "sudoku": {
    seoTitle: "Sudoku — Play Sudoku Online | Free Sudoku Puzzle",
    metaDescription:
      "Play free online Sudoku puzzles on Bored?. Solve uniquely generated 9x9 grids across four difficulty levels with pencil notes and conflict checks.",
    h1: "Sudoku — Play Free 9x9 Logic Puzzle Online",
    heroHeading: "Fill The Grid. Find The Pattern.",
    subtitle: "Use logic to complete every row, column, and box.",
    intro:
      "Play freshly generated 9x9 Sudoku puzzles featuring unique solutions, pencil candidate notes, and live row/column/box conflict highlighting.",
    objective: "Fill every empty cell with digits 1 through 9 without repeating any number in a row, column, or 3x3 subgrid.",
    rules: [
      "Given starter numbers cannot be overwritten.",
      "Each row, each column, and each 3x3 box must contain digits 1–9 exactly once.",
      "Use Pencil Mode to jot candidate digits inside open cells before committing final numbers.",
    ],
    controls: "Click or tap any cell, then select digits 1–9 on screen or press keyboard number keys.",
    modesSummary: "Solo puzzle mode supporting Easy, Medium, Hard, and Expert tiers.",
    winCondition: "Fill all 81 cells with zero conflicts to solve the puzzle and earn completion XP.",
    tips: [
      "Scan cross-hatching intersections where a digit already appears in two neighboring 3x3 boxes.",
      "Toggle Pencil Mode once straightforward singles run out so hidden pairs stand out immediately.",
    ],
    faqs: [
      {
        question: "Does every Sudoku puzzle here have a single solution?",
        answer: "Yes. Each generated board uses backtracking validation so clues lead cleanly to a unique 9x9 solution.",
      },
    ],
  },
  "daily-word-guess": {
    seoTitle: "Daily Word Guess — Free 5-Letter Word Puzzle Game Online",
    metaDescription:
      "Play Daily Word Guess online free. Deduce the hidden 5-letter word within 6 attempts using green and yellow letter clues and track streaks.",
    h1: "Daily Word Guess — Free 5-Letter Word Game",
    heroHeading: "Can You Find Today's Word?",
    subtitle: "Guess the hidden word in as few tries as possible.",
    intro:
      "Crack a secret five-letter English word in up to six tries using classic color-coded tile feedback for exact and misplaced letters.",
    objective: "Discover the hidden 5-letter target word in six guesses or fewer.",
    rules: [
      "Every guess must be a valid 5-letter word.",
      "Green tiles mean the letter is in the right spot; yellow tiles mean it appears in another slot; dark tiles mean it is absent.",
      "Repeated letters are evaluated accurately based on exact remaining occurrences.",
    ],
    controls: "Type on your physical keyboard (Enter to submit, Backspace to erase) or tap the on-screen keyboard.",
    modesSummary: "Solo daily and practice word deduction rounds with shareable tile summaries.",
    winCondition: "Guess all five letters in the exact positions within 6 rows to win.",
    tips: [
      "Start with a 5-distinct-letter word rich in common vowels and consonants (like SLATE, CRANE, or STARE).",
      "Eliminate unpicked common letters on row 2 before locking in a risky rhyme pattern.",
    ],
    faqs: [
      {
        question: "How are duplicate letters colored if I guess a double letter?",
        answer: "Exact green matches are assigned first, and yellow highlights only remaining unmatched occurrences.",
      },
    ],
  },
  "hangman": {
    seoTitle: "Hangman — Play Hangman Word Game Online Free",
    metaDescription:
      "Play classic Hangman online free. Pick letters wisely across themed word categories to uncover the secret phrase before six wrong guesses.",
    h1: "Hangman — Free Online Word Guessing Game",
    heroHeading: "Guess The Word Before Time Runs Out",
    subtitle: "Pick your letters carefully and solve the mystery.",
    intro:
      "Classic letter-by-letter deduction across themed categories where every incorrect consonant or vowel draws another stage of the gallows.",
    objective: "Reveal every letter of the secret word before making 6 wrong letter guesses.",
    rules: [
      "Select one letter at a time from the A–Z keyboard.",
      "Correct letters reveal all matching blanks; wrong letters advance the 6-step gallows drawing.",
      "Already-guessed letters cannot be penalized twice.",
    ],
    controls: "Click or tap A–Z letter buttons, or press letter keys on your keyboard.",
    modesSummary: "Solo vocabulary puzzle with category variety and instant new-word rounds.",
    winCondition: "Complete the hidden word before reaching 6 mistakes.",
    tips: [
      "Check common vowels (E, A, O, I) early to break the word into recognizable syllables.",
      "Follow vowels with high-frequency consonants such as R, S, T, L, and N.",
    ],
    faqs: [
      {
        question: "How many wrong guesses are allowed in Hangman?",
        answer: "You can make up to 5 incorrect guesses; the 6th miss completes the gallows and ends the round.",
      },
    ],
  },
  "memory-game": {
    seoTitle: "Memory Match — Play Free Card Memory Game Online",
    metaDescription:
      "Play free online Memory Card Match on Bored?. Flip tiles, match pairs in minimal moves, or challenge a friend head-to-head in Memory Card Duel.",
    h1: "Memory Game — Play Card Matching Online Free",
    heroHeading: "Flip. Match. Remember.",
    subtitle: "Find every matching pair using your memory.",
    intro:
      "Classic concentration card-flipping challenge where sharp visual recall keeps your move count low across solo or multiplayer boards.",
    objective: "Flip cards two at a time and clear every matching pair from the board in as few moves as possible.",
    rules: [
      "Reveal two face-down cards per turn.",
      "Matching illustrations stay face-up; mismatched pairs flip back after a brief pause.",
    ],
    controls: "Click or tap face-down cards to flip them over.",
    modesSummary: "Play solo memory runs here, or compete turn-by-turn in Memory Card Duel inside Multiplayer.",
    winCondition: "Match all card pairs on the board to record your final move efficiency and earn XP.",
    tips: [
      "Focus on memorizing unpicked positions by row and column rather than rushing random taps.",
      "Whenever you flip a known card first, uncover an unexplored tile second to discover new pairs faster.",
    ],
    faqs: [
      {
        question: "Can I play Memory Card Match against a friend?",
        answer: "Yes. Open Memory Card Duel in Multiplayer to take turns claiming pairs and earning bonus turns on matches.",
      },
    ],
  },
  "number-guess": {
    seoTitle: "Number Guess — Play Hot or Cold Deduction Game Online",
    metaDescription:
      "Play Number Guess online free. Use higher, lower, and hot/cold proximity hints to crack the hidden 1–100 number solo or in a 1v1 duel.",
    h1: "Number Guess — Play Logic Deduction Online",
    heroHeading: "Can You Crack The Number?",
    subtitle: "Follow the clues and find the secret number.",
    intro:
      "A quick binary-search logic puzzle where each guess narrows the range from 1 to 100 using warm, hot, high, and low hints.",
    objective: "Find the randomly generated target number between 1 and 100 in minimal guesses.",
    rules: [
      "Submit any whole number between 1 and 100.",
      "Follow immediate higher/lower and temperature distance hints until you hit the exact number.",
    ],
    controls: "Enter digits via keyboard or number pad and press Submit / Enter.",
    modesSummary: "Play solo deduction attempts or challenge a friend turn-by-turn in Number Guess Duel.",
    winCondition: "Match the secret number before exhausting your attempts.",
    tips: [
      "Start at 50 and cut the remaining valid range in half with each step (binary search).",
      "Pay attention to repeated hot cues when closing within 5 digits of the target.",
    ],
    faqs: [
      {
        question: "What range is used in Number Guess?",
        answer: "All secret targets fall between 1 and 100 inclusive.",
      },
    ],
  },
  "general-knowledge-quiz": {
    seoTitle: "General Knowledge Quiz — Play Free Trivia Arena Online",
    metaDescription:
      "Play the free General Knowledge Quiz online on Bored?. Answer timed trivia across history, science, geography, and pop culture with instant explanations.",
    h1: "General Knowledge Quiz — Play Online Trivia",
    heroHeading: "Put Your Knowledge To The Test",
    subtitle: "Take on questions from around the world.",
    intro:
      "Challenge yourself with multi-topic trivia powered dynamically across science, geography, history, literature, and entertainment.",
    objective: "Answer timed multiple-choice trivia questions accurately to maximize your score.",
    rules: [
      "Select one answer per question before the per-question timer runs out.",
      "Correct streaks and fast replies boost your round score.",
    ],
    controls: "Click or tap any answer option button to lock in your choice.",
    modesSummary: "Solo trivia mode with difficulty options; multiplayer trivia fans can also play Quiz Battle.",
    winCondition: "Finish all questions in the round to review accuracy breakdowns and earn XP.",
    tips: [
      "Eliminate clearly impossible dates or regions first before choosing under timer pressure.",
      "Read the prompt stem twice—negatives like 'not' or 'except' flip the answer.",
    ],
    faqs: [
      {
        question: "Can I see why an answer was right or wrong?",
        answer: "Yes. Immediate feedback highlights the correct option after each submission.",
      },
    ],
  },
  "flag-country-quiz": {
    seoTitle: "Flag & Country Quiz — Guess World Flags & Capitals Online",
    metaDescription:
      "Play the free Flag & Country Quiz online. Identify national flags, capitals, and world geography across interactive browser trivia rounds.",
    h1: "Flag & Country Quiz — World Flags Trivia Game",
    heroHeading: "Know The Flag. Name The Country.",
    subtitle: "Study each flag and make your best guess.",
    intro:
      "A visual geography quiz testing how quickly you recognize national banners, colors, emblems, and world capitals.",
    objective: "Match each displayed flag or capital prompt to the correct sovereign country.",
    rules: [
      "Examine the flag or geography clue carefully before the timer ends.",
      "Pick the matching nation from the multiple-choice options.",
    ],
    controls: "Click or tap the matching country card on desktop or mobile.",
    modesSummary: "Solo timed geography quiz with live accuracy tracking.",
    winCondition: "Complete the full flag set cleanly to earn high accuracy XP.",
    tips: [
      "Distinguish Nordic crosses, tricolor stripe orientations, and star placements carefully.",
      "Watch for subtle differences between similar tricolor flags like Chad vs. Romania or Ireland vs. Ivory Coast.",
    ],
    faqs: [
      {
        question: "Where do the countries and flags come from?",
        answer: "Questions pull dynamically from live structured country data across world regions.",
      },
    ],
  },
  "science-quiz": {
    seoTitle: "Science Quiz — Play Science & Nature Trivia Online Free",
    metaDescription:
      "Play the free Science & Nature Quiz online. Test physics, astronomy, chemistry, and biology trivia in your browser with detailed answers.",
    h1: "Science Quiz — Physics, Space & Nature Trivia",
    heroHeading: "Explore The Wonders Of Science",
    subtitle: "Challenge yourself with questions about the natural world.",
    intro:
      "Dive into physics, space exploration, chemistry elements, and earth biology through timed multiple-choice rounds.",
    objective: "Answer each science prompt accurately before the countdown timer finishes.",
    rules: [
      "Each round presents timed scientific questions across natural sciences.",
      "Review immediate explanations and track your accuracy at the end of the quiz.",
    ],
    controls: "Click or tap your selected option on any device.",
    modesSummary: "Solo timed trivia quiz with XP rewards.",
    winCondition: "Complete the quiz set to record accuracy and earn completion points.",
    tips: [
      "Look at units in physics and chemistry questions—units alone often rule out distractors.",
      "Use periodic table families and planet order mnemonics on astronomy prompts.",
    ],
    faqs: [
      {
        question: "Which subjects appear in the Science Quiz?",
        answer: "Questions cover physics, astronomy, chemistry, biology, and Earth science.",
      },
    ],
  },
  "guess-the-country": {
    seoTitle: "Guess the Country — Guess the Country Game | Geography Quiz",
    metaDescription:
      "Play the free Guess the Country geography game online. Identify nations from territory clues, capitals, and borders right in your browser.",
    h1: "Guess the Country — Free Geography Quiz Game",
    heroHeading: "Find The Country On The Map",
    subtitle: "Use geography and clues to identify the mystery nation.",
    intro:
      "A cartographic detective quiz where world nation borders, regions, and capital hints lead you to the mystery country.",
    objective: "Identify as many countries correctly as possible using map, border, or capital hints.",
    rules: [
      "Study the territory silhouette or geographic clue for each nation.",
      "Type or pick the matching country name before moving to the next round.",
    ],
    controls: "Type country names (accents/common aliases supported) or select choices via click/tap.",
    modesSummary: "Solo geography puzzle with accent-tolerant answer validation.",
    winCondition: "Complete all questions in the session to lock in your geography score and XP.",
    tips: [
      "Check coastline shapes, island clusters, and neighboring border counts to narrow continents fast.",
      "Common country aliases and unaccented spellings are accepted cleanly.",
    ],
    faqs: [
      {
        question: "Do I need accents or strict capitalization when typing a country?",
        answer: "No. Country answer normalization handles lowercase, extra whitespace, accents, and common short names.",
      },
    ],
  },
  "true-or-false": {
    seoTitle: "True or False — Play Fact Blitz Quiz Game Online Free",
    metaDescription:
      "Play the free True or False Fact Blitz quiz online. Separate real scientific and historical facts from myths before the clock hits zero.",
    h1: "True or False — Rapid-Fire Fact Trivia Game",
    heroHeading: "Fact Or Fiction?",
    subtitle: "Decide whether each surprising statement is true or false.",
    intro:
      "A fast-paced fact-checking quiz that pits real world records and scientific trivia against believable myths.",
    objective: "Judge each statement as True or False within the fast countdown timer to build streak bonuses.",
    rules: [
      "Read the statement and choose either True or False before time expires.",
      "Consecutive right answers build your streak bonus.",
    ],
    controls: "Click or tap the True or False button.",
    modesSummary: "Solo rapid-fire quiz with streak bonus scoring.",
    winCondition: "Finish the set with the highest possible accuracy and streak multiplier.",
    tips: [
      "Be skeptical of extreme absolutes like 'always', 'never', or 'only'—they frequently mark false statements.",
    ],
    faqs: [
      {
        question: "How long do I have per True or False question?",
        answer: "Each statement runs on a brisk 10-second timer to reward fast recall.",
      },
    ],
  },
  "pixel-art": {
    seoTitle: "Pixel Art Studio — Draw Free Pixel Art Online in Browser",
    metaDescription:
      "Create pixel art free in your browser with Bored? Pixel Art Studio. Paint grids, switch palettes, erase, fill, and design retro sprites cleanly.",
    h1: "Pixel Art — Free Browser Sprite & Grid Painter",
    heroHeading: "Make Something Pixel-perfect",
    subtitle: "Create colorful art one tiny square at a time.",
    intro:
      "A clean, distraction-free pixel canvas for sketching retro characters, icons, and colorful 8-bit scenes right inside your browser.",
    objective: "Paint custom pixel sprites and patterns across the interactive canvas grid.",
    rules: [
      "Pick colors from the palette and click or drag to fill individual pixel cells.",
      "Use eraser, fill, or clear tools freely with zero timer pressure.",
    ],
    controls: "Click or drag across the pixel grid with a mouse or finger; select tools and swatches from the palette.",
    modesSummary: "Relaxed solo creative mode—no timer or losing state.",
    winCondition: "Experiment freely and export or save your completed creative break.",
    tips: [
      "Block in your main silhouette in a single dark outline or midtone first before adding highlights.",
      "Keep palette colors to 4–6 harmonious shades for crisp retro contrast.",
    ],
    faqs: [
      {
        question: "Can I draw on Pixel Art Studio from a phone?",
        answer: "Yes. Touch-tap and drag painting works directly on mobile browsers.",
      },
    ],
  },
  "soundboard": {
    seoTitle: "Soundboard — Play the Soundboard Game Online",
    metaDescription:
      "Play the Lo-Fi Synth & Soundboard online free on Bored?. Trigger interactive pads, layer rhythmic loops, and mix playful browser beats.",
    h1: "Soundboard — Free Online Lo-Fi Synth & Sound Mixer",
    heroHeading: "Tap Into The Sound",
    subtitle: "Mix, play, and explore your favorite sounds.",
    intro:
      "Turn your browser into an instant pocket soundboard and synth pad mixer with crisp Web Audio responses.",
    objective: "Trigger pads and layer beats, chimes, and synth effects to create custom mixes.",
    rules: [
      "Tap or click any sound pad to trigger instant Web Audio synthesis.",
      "Combine rhythmic hits cleanly using audio controls in the header.",
    ],
    controls: "Click, tap sound pads, or trigger samples via keyboard shortcuts where assigned.",
    modesSummary: "Open-ended solo creative sound toy.",
    winCondition: "Create custom soundscapes and jams anytime you want a creative reset.",
    tips: [
      "Make sure your device sound and the top-right Sound toggle are unmuted before mixing.",
    ],
    faqs: [
      {
        question: "Does the soundboard need plugins or audio downloads?",
        answer: "No. All sounds synthesize cleanly using standard browser Web Audio.",
      },
    ],
  },
  "would-you-rather": {
    seoTitle: "Would You Rather? — Play Impossible Choices Online Free",
    metaDescription:
      "Play Would You Rather online free on Bored?. Choose between funny, absurd, and tough dilemmas and compare how often each option gets picked.",
    h1: "Would You Rather? — Free Dilemma Choice Game",
    heroHeading: "Two Choices. No Easy Answers.",
    subtitle: "Pick a side and see what you would choose.",
    intro:
      "Step through entertaining scenarios where two wild possibilities compete and you have to commit to one side.",
    objective: "Choose either Option A or Option B across a fresh deck of playful dilemmas.",
    rules: [
      "Read both scenarios carefully and select the one you would rather live with.",
      "Advance smoothly to the next dilemma deck whenever you want.",
    ],
    controls: "Click or tap either choice card.",
    modesSummary: "Solo dilemma browser experience—great solo or played aloud beside friends.",
    winCondition: "Explore as many scenarios as you enjoy with no wrong answers.",
    tips: [
      "Play aloud with friends nearby and debate each twist before locking in your pick.",
    ],
    faqs: [
      {
        question: "Are there right or wrong answers in Would You Rather?",
        answer: "No—every dilemma is purely for fun discussion and earning casual completion XP.",
      },
    ],
  },
  "shower-thoughts": {
    seoTitle: "Shower Thoughts — Mind-Bending Facts & Random Reads",
    metaDescription:
      "Read fresh Shower Thoughts and mindblown observations free on Bored?. Cycle through weird facts and clever everyday questions in one click.",
    h1: "Shower Thoughts — Quirky Ideas & Surprising Facts",
    heroHeading: "Think About That For A Second",
    subtitle: "Explore strange thoughts and ideas that stick with you.",
    intro:
      "A bite-size feed of strange observations, ironic realizations, and conversation-starting trivia whenever you need a 30-second break.",
    objective: "Cycle through curated shower thoughts and mind-bending prompts.",
    rules: [
      "Read the current prompt and click Next to deal a fresh thought.",
    ],
    controls: "Click or tap Next / Shuffle buttons.",
    modesSummary: "Casual solo reading break.",
    winCondition: "Explore prompts at your own pace and earn casual XP.",
    tips: ["Bookmark or share your favorite prompts with friends during group calls."],
    faqs: [
      {
        question: "How long does a Shower Thoughts session take?",
        answer: "Under a minute—read one card or cycle through dozens.",
      },
    ],
  },
  "dad-jokes": {
    seoTitle: "Dad Jokes — Play the Dad Joke Game | Funny Dad Jokes",
    metaDescription:
      "Play the Dad Joke & Pun Generator online free on Bored?. Deal fresh groaner jokes, reveal punchlines, and test your resistance to puns.",
    h1: "Dad Jokes — Free Funny Pun & Joke Generator",
    heroHeading: "Prepare For The Pun-ishment",
    subtitle: "Get a fresh batch of jokes that are delightfully groan-worthy.",
    intro:
      "Deal crisp two-line setups and punchlines straight in your browser whenever you need an instant laugh break.",
    objective: "Reveal setups, deliver punchlines, and browse endless clean puns.",
    rules: [
      "Read the setup card, reveal the punchline, and draw another joke cleanly.",
    ],
    controls: "Click or tap Reveal Punchline and Next Joke buttons.",
    modesSummary: "Casual solo comedy feed.",
    winCondition: "Enjoy as many puns as you want with zero pressure.",
    tips: ["Keep a clean favorite ready for breaking the ice before a multiplayer lobby starts."],
    faqs: [
      {
        question: "Are the Dad Jokes family-friendly?",
        answer: "Yes. Jokes are clean, lighthearted wordplay and puns suitable for quick breaks.",
      },
    ],
  },
  "personality-archetype": {
    seoTitle: "Personality Archetype Quiz — Discover Your Gamer Soul Type",
    metaDescription:
      "Take the Personality Archetype quiz on Bored?. Answer quick scenario questions to reveal your playful gaming archetype right in your browser.",
    h1: "Personality Archetype — Free Fun Quiz Online",
    heroHeading: "Discover Your Bored Soul",
    subtitle: "Answer a few questions and reveal your playful personality type.",
    intro:
      "A lighthearted personality test that maps how you tackle boredom, puzzles, and downtime into a playful archetype card.",
    objective: "Answer each scenario honestly to unlock your custom personality breakdown.",
    rules: [
      "Select the response that best reflects your instincts across each prompt.",
    ],
    controls: "Click or tap your preferred answer option for each question.",
    modesSummary: "Casual solo quiz with instant archetype reveal.",
    winCondition: "Complete every question to reveal your archetype profile and traits.",
    tips: ["Pick your gut reaction instead of overthinking for the most accurate archetype match."],
    faqs: [
      {
        question: "Can I retake the Personality Archetype quiz?",
        answer: "Yes. Restart anytime to see how different answers shift your archetype.",
      },
    ],
  },
  "random-wheel": {
    seoTitle: "Random Wheel — Free Spin the Wheel Decision Maker Online",
    metaDescription:
      "Spin the Bored? Random Wheel online free. Pick random games, break ties, settle dares, and resolve tough decisions in one click.",
    h1: "Random Wheel — Spin the Decision Wheel Online",
    heroHeading: "Give The Wheel The Final Say",
    subtitle: "Spin for a surprise challenge, choice, or outcome.",
    intro:
      "Can't decide what to play or who goes first? Spin an animated decision wheel directly in your browser.",
    objective: "Spin the segmented wheel and let randomness pick your next dilemma or option.",
    rules: [
      "Customize or use the preset segments and trigger the spin.",
      "Wait for the pointer to settle on the winning slice.",
    ],
    controls: "Click or tap the Spin button.",
    modesSummary: "Solo and group decision spinner.",
    winCondition: "Use the landed slice to kick off your next challenge or break a tie.",
    tips: ["Spin twice when settling best-of-three challenges with friends."],
    faqs: [
      {
        question: "Is the Random Wheel truly randomized?",
        answer: "Yes. Each spin uses randomized angular momentum and deceleration.",
      },
    ],
  },
  "general-knowledge-blitz": {
    seoTitle: "General Knowledge Blitz — Fast Online Trivia Challenge",
    metaDescription:
      "Play General Knowledge Blitz online free on Bored?. Beat the fast 12-second question timer across curated world trivia questions.",
    h1: "General Knowledge Blitz — Timed Online Trivia Quiz",
    heroHeading: "The Knowledge Clock Is Ticking",
    subtitle: "Answer fast and see how much you really know.",
    intro:
      "A brisk, high-tempo trivia sprint featuring 12-second question timers and instant answer scoring.",
    objective: "Select accurate answers rapidly across 8 dynamic questions.",
    rules: ["Answer each prompt within 12 seconds before the clock expires."],
    controls: "Click or tap answer options quickly.",
    modesSummary: "Solo timed trivia quiz.",
    winCondition: "Reach the end of the 8-question sprint with high accuracy and time bonuses.",
    tips: ["Trust your first instinct on familiar pop-culture or geography cues to bank time points."],
    faqs: [
      {
        question: "How is General Knowledge Blitz different from General Knowledge Arena?",
        answer: "Blitz tightens the per-question timer to 12 seconds for faster speed scoring.",
      },
    ],
  },
  "impossible-quiz": {
    seoTitle: "The Impossible Logic Quiz — Tricky Brain Teaser Trivia",
    metaDescription:
      "Play The Impossible Logic Quiz online free. Tackle hard trivia, math traps, sequences, and wordplay puzzles in your browser.",
    h1: "Impossible Quiz — Free Hard Logic & Trick Quiz",
    heroHeading: "Expect The Unexpected",
    subtitle: "Think carefully. The obvious answer may fool you.",
    intro:
      "Built for players who breeze through ordinary trivia—mixing tough facts, sequence logic, and clever misdirection.",
    objective: "Spot the trick behind each prompt and solve all 8 hard questions cleanly.",
    rules: ["Read carefully before picking; deceptive distractors hide subtle logic twists."],
    controls: "Click or tap one option per question.",
    modesSummary: "Solo hard-mode puzzle & trivia quiz.",
    winCondition: "Solve the entire 8-question run with as few misses as possible.",
    tips: ["Check wording for literal puns, pattern shifts, or hidden math before tapping fast."],
    faqs: [
      {
        question: "Are questions in The Impossible Quiz randomized?",
        answer: "Yes. Rounds pull fresh hard trivia mixed with procedural logic puzzles.",
      },
    ],
  },
  "nostalgia-quiz": {
    seoTitle: "Nostalgia Quiz — 90s, 2000s & Retro Culture Trivia Online",
    metaDescription:
      "Play the Retro & Nostalgia Quiz online free on Bored?. Test your memory of classic games, retro music, and iconic decades.",
    h1: "Nostalgia Quiz — Play Retro Culture Trivia Online",
    heroHeading: "How Well Do You Remember?",
    subtitle: "Take a trip back through the games, shows, and moments you loved.",
    intro:
      "Revisit classic eras of music, retro video games, and pop-culture history in an upbeat 8-question trivia set.",
    objective: "Recall classic hits, consoles, and milestones across multiple-choice prompts.",
    rules: ["Choose the right retro answer within 15 seconds per question."],
    controls: "Click or tap your selected option card.",
    modesSummary: "Solo trivia challenge.",
    winCondition: "Score maximum points across the full 8-question throwback round.",
    tips: ["Anchor release years by major console generations to eliminate wrong decades quickly."],
    faqs: [
      {
        question: "What topics are in the Nostalgia Quiz?",
        answer: "Classic video games, retro music, and standout history highlights.",
      },
    ],
  },
  "science-wonders": {
    seoTitle: "Science Wonders Quiz — Science, Tech & Math Trivia Online",
    metaDescription:
      "Play Science Wonders trivia online free. Explore physics, computer science, chemistry, and math questions fetched fresh every round.",
    h1: "Science Wonders — Play STEM Trivia Online",
    heroHeading: "Big Questions. Brilliant Discoveries.",
    subtitle: "Test what you know about the universe and everything in it.",
    intro:
      "Explore natural science, computing milestones, and clever math facts in an accessible timed trivia challenge.",
    objective: "Answer 8 STEM-focused questions accurately before each timer runs down.",
    rules: ["Select one answer from four options within 15 seconds per question."],
    controls: "Click or tap option cards.",
    modesSummary: "Solo STEM trivia quiz.",
    winCondition: "Complete all 8 questions to see your final accuracy and XP.",
    tips: ["Check binary/computing powers and SI units carefully when evaluating tech prompts."],
    faqs: [
      {
        question: "Do questions change if I replay Science Wonders?",
        answer: "Yes. Fresh questions are drawn dynamically on new sessions.",
      },
    ],
  },
  "movie-buff": {
    seoTitle: "Movie Buff Quiz — Free Online Cinema & Film Trivia",
    metaDescription:
      "Play the Movie Buff trivia quiz online free on Bored?. Test your knowledge of film classics, directors, and box office hits in your browser.",
    h1: "Movie Buff — Play Online Cinema Trivia Game",
    heroHeading: "Lights, Camera, Quiz Time",
    subtitle: "Prove your movie knowledge, one question at a time.",
    intro:
      "Put your filmography memory in the spotlight across cult classics, iconic quotes, directors, and Oscar-winning hits.",
    objective: "Identify the right movie, director, or cast detail across 8 cinema trivia prompts.",
    rules: ["Answer each question within 15 seconds using multiple-choice selection."],
    controls: "Click or tap an answer card.",
    modesSummary: "Solo movie trivia round.",
    winCondition: "Finish all 8 questions with top accuracy to unlock full XP.",
    tips: ["Use director trademarks and release eras to narrow closely named sequels."],
    faqs: [
      {
        question: "Are both classic and modern movies included?",
        answer: "Yes—cinema questions span decades of popular film history.",
      },
    ],
  },
  "bizarre-true-false": {
    seoTitle: "Bizarre True or False — Weird Facts Trivia Quiz Online",
    metaDescription:
      "Play Bizarre True or False online free. Judge unbelievable animal, science, and world facts inside 12 seconds per statement.",
    h1: "Bizarre True or False — Strange Facts Quiz Online",
    heroHeading: "Strange, But Is It True?",
    subtitle: "Sort the unbelievable facts from the made-up ones.",
    intro:
      "Nature, science, and history are packed with bizarre truths—can you separate unbelievable real facts from clever fakes?",
    objective: "Decide True or False rapidly across 8 unusual statements.",
    rules: ["Pick True or False before the 12-second timer runs out."],
    controls: "Click or tap True or False.",
    modesSummary: "Solo medium/hard true-or-false quiz.",
    winCondition: "Stack accurate verdicts across all 8 bizarre claims.",
    tips: ["Odd nature adaptations—like octopuses having three hearts—are often genuinely true."],
    faqs: [
      {
        question: "How fast is the Bizarre True or False quiz?",
        answer: "Around 2 minutes total with 12 seconds per statement.",
      },
    ],
  },
  "gaming-legends": {
    seoTitle: "Gaming Legends Quiz — Video Game History Trivia Online",
    metaDescription:
      "Play the free Gaming Legends trivia quiz online on Bored?. Test your knowledge of arcade classics, consoles, mascots, and game lore.",
    h1: "Gaming Legends — Play Video Game Trivia Online",
    heroHeading: "Are You A Gaming Legend?",
    subtitle: "Take on questions from across gaming history.",
    intro:
      "Celebrate arcade cabinets, beloved franchises, boss lore, and classic consoles across 8 fast-moving trivia questions.",
    objective: "Answer video game trivia questions accurately before the 15-second timer hits zero.",
    rules: ["Select the correct gaming option within 15 seconds per prompt."],
    controls: "Click or tap options cleanly on desktop or mobile.",
    modesSummary: "Solo gaming trivia session.",
    winCondition: "Score maximum points across all 8 gaming questions.",
    tips: ["Double-check original Japanese vs. international release titles on retro console prompts."],
    faqs: [
      {
        question: "Does Gaming Legends cover both retro and modern games?",
        answer: "Yes. Questions draw from classic arcade eras, home consoles, and modern hits.",
      },
    ],
  },
};

function deriveUniqueTips(slug: string, category: string, modes: string[]): string[] {
  const tips: string[] = [];
  if (slug.includes("alien")) {
    tips.push("Keep movements compact near screen edges so sudden hazard spawns never trap your alien.");
  }
  if (category === "CREATIVE") {
    tips.push("Take your time—creative sandboxes let you reset, tweak, and replay without losing score streaks.");
  } else {
    tips.push("Focus on clean accuracy and consistent rhythm first; rushing early causes avoidable resets.");
  }
  if (modes.includes("online")) {
    tips.push("Practice solo first to learn pacing, then switch to Multiplayer to challenge a friend with a 4-digit room code.");
  } else {
    tips.push("Use Restart from the top game bar anytime if you want a clean personal-best run.");
  }
  return tips;
}

export function getGameSeoGuide(slug: string): GameSeoGuide | null {
  const catalog = getUnifiedCatalog();
  const item = catalog.find((c) => c.slug === slug);
  const spec = getArcadeGameSpec(slug);
  const mpEntry = MULTIPLAYER_GAMES.find((m) => m.id === slug || m.soloSlug === slug);

  if (!item && !spec) return null;

  const title = spec?.title || item?.title || slug;
  const primaryCategory = getPrimaryCategorySlugForItem(slug, item?.category);
  const related = getGamesByCategory(primaryCategory)
    .filter((g) => g.slug !== slug && g.playUrl.startsWith("/"))
    .slice(0, 4)
    .map((g) => g.slug);

  const custom = CUSTOM_GUIDES[slug];
  if (custom) {
    const modes = spec?.supportedModes || (mpEntry ? ["solo", "online"] : ["solo"]);
    const fallbackRules = [
      ...custom.rules,
      `Play using ${custom.controls}`,
      custom.winCondition,
    ].slice(0, Math.max(custom.rules.length, 3));
    const derivedTips = deriveUniqueTips(slug, item?.category || "GAME", modes);
    const mergedTips =
      custom.tips.length >= 2
        ? custom.tips
        : Array.from(new Set([...custom.tips, ...derivedTips])).slice(0, 2);
    const extraFaqs: GameFaqItem[] = [
      {
        question: `Do I need to download anything to play ${title}?`,
        answer: `No. ${title} runs directly inside desktop and mobile web browsers with zero installation.`,
      },
      {
        question: `Is ${title} free to play on Bored??`,
        answer: `Yes, ${title} is free to play as many rounds as you like in your browser.`,
      },
    ];
    const mergedFaqs =
      custom.faqs.length >= 2
        ? custom.faqs
        : [...custom.faqs, ...extraFaqs].slice(0, 2);

    return {
      slug,
      ...custom,
      rules: fallbackRules,
      tips: mergedTips,
      faqs: mergedFaqs,
      primaryCategory,
      onlineGameId: mpEntry?.id || null,
      relatedSlugs: related,
    };
  }

  const controls = spec?.controls || item?.controls || "Mouse click, touch tap, or supported keyboard controls";
  const modes = spec?.supportedModes || (mpEntry ? ["solo", "online"] : ["solo"]);
  const objective = spec?.objective || item?.description || `Complete ${title} directly in your browser.`;
  const estimatedTime = spec?.estimatedTime || item?.estimatedTime || "2–3 min";

  const modesSummary =
    modes.includes("solo") && modes.includes("online")
      ? `Play ${title} solo right here in your browser, or switch to Online Multiplayer to create a room with a 4-digit code or quick matchmaking.`
      : modes.includes("online")
      ? `Multiplayer browser game supporting 4-digit room codes, shareable invite links, and live player synchronization.`
      : `Instant solo browser mode—play right away with zero downloads, responsive resizing, and optional XP tracking when signed in.`;

  const winCondition =
    spec?.resultType === "time"
      ? "Complete the course or puzzle in the lowest possible time to set a new personal record."
      : spec?.resultType === "wins"
      ? "Outscore or defeat your opponent under the match rules before the round concludes."
      : spec?.resultType === "sandbox"
      ? "Explore every interaction, combination, or budget target at your own pace."
      : "Finish the round cleanly to bank your high score, earn XP, and count toward daily progress.";

  const intentSuffix = mpEntry ? "with Friends & Solo" : "Online Free";

  return {
    slug,
    seoTitle: `${title} — Play ${title} ${mpEntry ? "Online with Friends" : "Online Free"}`,
    metaDescription: `Play ${title} free in your browser on Bored?. ${objective} Average session: ${estimatedTime}. No download required.`,
    h1: `${title} — Play ${intentSuffix}`,
    heroHeading: title,
    subtitle: objective,
    intro: `${title} runs directly in your desktop or mobile browser with ${controls.toLowerCase()} and an average round time of ${estimatedTime}.`,
    objective,
    rules: [
      objective,
      `Play using ${controls}.`,
      winCondition,
    ],
    controls,
    modesSummary,
    winCondition,
    tips: deriveUniqueTips(slug, item?.category || "GAME", modes),
    faqs: [
      {
        question: `Is ${title} free to play in a browser?`,
        answer: `Yes. You can launch ${title} directly on Bored? without installing apps or downloads.`,
      },
      {
        question: `What controls does ${title} use?`,
        answer: `${title} supports: ${controls}.`,
      },
      ...(mpEntry
        ? [
            {
              question: `Can I play ${title} with friends online?`,
              answer: `Yes. Use the Invite Friends / Multiplayer link to open a room with a 4-digit code or direct invite URL.`,
            },
          ]
        : []),
    ],
    primaryCategory,
    onlineGameId: mpEntry?.id || null,
    relatedSlugs: related,
  };
}
