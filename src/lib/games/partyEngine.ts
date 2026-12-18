import { randomStream } from "./run";
import {
  DRAW_WORDS,
  EMOJI_MOVIE_PUZZLES,
  IMPOSTER_TOPICS,
  isValidDictionaryWord,
  matchesMovieGuess,
  SAMPLE_TWO_TRUTHS,
  TYPING_PASSAGES,
} from "./party/banks";
import { haversineKm, LOCATION_TARGETS, scoreLocationDistance } from "./locationQuiz";

export type PartyGameType =
  | "find-the-imposter"
  | "typing-race"
  | "word-chain"
  | "two-truths-and-a-lie"
  | "emoji-movie-challenge"
  | "draw-and-guess"
  | "guess-the-location";

export interface StrokeSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  size: number;
}

export interface PartyState {
  game: PartyGameType;
  id: string;
  round: number;
  maxRounds: number;
  phase: "active" | "vote" | "reveal" | "done";
  until: number;
  players: number[];
  scores: Record<number, number>;
  alive: number[];
  winners: number[];
  notice: string;

  // Game-specific public & sanitized fields
  category?: string;
  wordHint?: string;
  /** Visible ONLY to civilians in find-the-imposter or drawer in draw-and-guess (null when hidden) */
  secretWord?: string | null;
  /** Visible ONLY to recipient in find-the-imposter */
  myRole?: "civilian" | "imposter" | null;
  revealedImposterSeat?: number | null;
  clues?: Record<number, string>;
  votes?: Record<number, number>;

  // Typing Race
  passage?: string;
  progress?: Record<number, number>;
  wpm?: Record<number, number>;
  finishOrder?: number[];

  // Word Chain
  currentTurn?: number;
  lastWord?: string;
  requiredLetter?: string;
  usedWords?: string[];

  // Two Truths and a Lie
  spotlightSeat?: number;
  statements?: [string, string, string] | null;
  revealedLieIndex?: number | null;

  // Emoji Movie Challenge
  emojis?: string;
  movieHint?: string;
  revealedAnswer?: string | null;
  solvedSeats?: number[];

  // Draw & Guess
  drawerSeat?: number;
  strokes?: StrokeSegment[];

  // Guess the Location
  locationClues?: [string, string, string];
  locationGuesses?: Record<number, { lat: number; lon: number; km: number; pts: number }>;
  revealedTarget?: { name: string; country: string; lat: number; lon: number } | null;
}

interface PartySecret {
  rng: () => number;
  imposterSeat?: number;
  imposterWord?: string;
  lieIndex?: number;
  movieIndex?: number;
  drawWord?: string;
  locationIndex?: number;
  votes: Record<number, number>;
  solved: Set<number>;
}

const partySecrets = new WeakMap<PartyState, PartySecret>();

function pickFrom<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export function createPartyState(
  game: PartyGameType,
  players: number[],
  now: number,
  seed: number
): PartyState {
  const scores = Object.fromEntries(players.map((p) => [p, 0]));
  const rng = randomStream(seed);
  const state: PartyState = {
    game,
    id: crypto.randomUUID(),
    round: 0,
    maxRounds:
      game === "typing-race"
        ? 1
        : game === "word-chain"
          ? 24
          : game === "emoji-movie-challenge"
            ? 8
            : game === "guess-the-location"
              ? 5
              : Math.min(6, Math.max(3, players.length)),
    phase: "active",
    until: now + 30_000,
    players: [...players],
    scores,
    alive: [...players],
    winners: [],
    notice: "",
  };

  partySecrets.set(state, { rng, votes: {}, solved: new Set() });
  advancePartyRound(state, now);
  return state;
}

export function sanitizePartyForViewer(
  state: PartyState,
  viewerSeat?: number
): PartyState {
  const sec = partySecrets.get(state);
  const clone: PartyState = {
    ...state,
    players: [...state.players],
    scores: { ...state.scores },
    alive: [...state.alive],
    winners: [...state.winners],
    clues: state.clues ? { ...state.clues } : undefined,
    votes:
      state.phase === "reveal" || state.phase === "done"
        ? { ...(sec?.votes ?? {}) }
        : undefined,
    progress: state.progress ? { ...state.progress } : undefined,
    wpm: state.wpm ? { ...state.wpm } : undefined,
    finishOrder: state.finishOrder ? [...state.finishOrder] : undefined,
    usedWords: state.usedWords ? [...state.usedWords] : undefined,
    solvedSeats: state.solvedSeats ? [...state.solvedSeats] : undefined,
    strokes: state.strokes ? [...state.strokes] : undefined,
    locationGuesses:
      state.phase === "reveal" || state.phase === "done"
        ? state.locationGuesses
          ? { ...state.locationGuesses }
          : undefined
        : undefined,
  };

  if (state.game === "find-the-imposter" && sec) {
    const isReveal = state.phase === "reveal" || state.phase === "done";
    if (isReveal) {
      clone.secretWord = sec.imposterWord ?? null;
      clone.revealedImposterSeat = sec.imposterSeat ?? null;
      clone.myRole =
        viewerSeat === undefined
          ? null
          : viewerSeat === sec.imposterSeat
            ? "imposter"
            : "civilian";
    } else if (viewerSeat !== undefined) {
      const isImp = viewerSeat === sec.imposterSeat;
      clone.myRole = isImp ? "imposter" : "civilian";
      clone.secretWord = isImp ? null : (sec.imposterWord ?? null);
      clone.revealedImposterSeat = null;
    } else {
      clone.myRole = null;
      clone.secretWord = null;
      clone.revealedImposterSeat = null;
    }
  }

  if (state.game === "two-truths-and-a-lie" && sec) {
    const isReveal = state.phase === "reveal" || state.phase === "done";
    clone.revealedLieIndex = isReveal ? (sec.lieIndex ?? null) : null;
  }

  if (state.game === "draw-and-guess" && sec) {
    const isReveal = state.phase === "reveal" || state.phase === "done";
    const isDrawer = viewerSeat !== undefined && viewerSeat === state.drawerSeat;
    clone.secretWord = isReveal || isDrawer ? (sec.drawWord ?? null) : null;
  }

  if (state.game === "emoji-movie-challenge" && sec) {
    const isReveal = state.phase === "reveal" || state.phase === "done";
    clone.revealedAnswer = isReveal
      ? EMOJI_MOVIE_PUZZLES[sec.movieIndex ?? 0]?.title ?? null
      : null;
  }

  if (state.game === "guess-the-location" && sec) {
    const isReveal = state.phase === "reveal" || state.phase === "done";
    const tgt = LOCATION_TARGETS[sec.locationIndex ?? 0];
    clone.revealedTarget = isReveal && tgt
      ? { name: tgt.name, country: tgt.country, lat: tgt.lat, lon: tgt.lon }
      : null;
  }

  return clone;
}

function computeWinners(s: PartyState): number[] {
  if (s.game === "word-chain" && s.alive.length === 1) {
    return [...s.alive];
  }
  const best = Math.max(...s.players.map((p) => s.scores[p] ?? 0));
  return s.players.filter((p) => (s.scores[p] ?? 0) === best);
}

function advancePartyRound(s: PartyState, now: number) {
  const sec = partySecrets.get(s)!;
  if (s.round >= s.maxRounds) {
    s.phase = "done";
    s.winners = computeWinners(s);
    return;
  }

  s.round++;
  s.phase = "active";
  sec.votes = {};
  sec.solved.clear();
  s.solvedSeats = [];

  if (s.game === "find-the-imposter") {
    const topic = pickFrom(IMPOSTER_TOPICS, sec.rng);
    sec.imposterSeat = pickFrom(s.players, sec.rng);
    sec.imposterWord = topic.word;
    s.category = topic.category;
    s.clues = {};
    s.votes = {};
    s.until = now + 26_000;
    s.notice = "Submit a subtle clue that proves you know the word!";
  } else if (s.game === "typing-race") {
    s.passage = pickFrom(TYPING_PASSAGES, sec.rng);
    s.progress = Object.fromEntries(s.players.map((p) => [p, 0]));
    s.wpm = Object.fromEntries(s.players.map((p) => [p, 0]));
    s.finishOrder = [];
    s.until = now + 60_000;
    s.notice = "Type the passage word-for-word as fast as you can!";
  } else if (s.game === "word-chain") {
    const startWords = ["apple", "planet", "rocket", "orbit", "galaxy", "bridge"];
    const starter = pickFrom(startWords, sec.rng);
    s.lastWord = starter;
    s.requiredLetter = starter.slice(-1);
    s.usedWords = [starter];
    s.currentTurn = s.alive[0];
    s.until = now + 14_000;
    s.notice = `Start a word with '${s.requiredLetter.toUpperCase()}'!`;
  } else if (s.game === "two-truths-and-a-lie") {
    const spotIdx = (s.round - 1) % s.players.length;
    s.spotlightSeat = s.players[spotIdx];
    s.statements = null;
    sec.lieIndex = undefined;
    s.until = now + 35_000;
    s.notice = `Waiting for Seat #${s.spotlightSeat} to submit 2 truths and 1 lie...`;
  } else if (s.game === "emoji-movie-challenge") {
    const idx = Math.floor(sec.rng() * EMOJI_MOVIE_PUZZLES.length);
    sec.movieIndex = idx;
    const puz = EMOJI_MOVIE_PUZZLES[idx];
    s.emojis = puz.emojis;
    s.movieHint = `${puz.year} · ${puz.hint}`;
    s.wordHint = puz.title.replace(/[A-Za-z0-9]/g, "_");
    s.until = now + 22_000;
    s.notice = "Type the movie title before your rivals!";
  } else if (s.game === "draw-and-guess") {
    const drawerIdx = (s.round - 1) % s.players.length;
    s.drawerSeat = s.players[drawerIdx];
    const word = pickFrom(DRAW_WORDS, sec.rng);
    sec.drawWord = word;
    s.wordHint = word.replace(/[A-Za-z]/g, "_ ");
    s.strokes = [];
    s.until = now + 40_000;
    s.notice = `Seat #${s.drawerSeat} is drawing! Type your guesses below.`;
  } else if (s.game === "guess-the-location") {
    const idx = Math.floor(sec.rng() * LOCATION_TARGETS.length);
    sec.locationIndex = idx;
    const tgt = LOCATION_TARGETS[idx];
    s.locationClues = tgt.clues;
    s.locationGuesses = {};
    s.until = now + 25_000;
    s.notice = "Drop your pin on the world map closest to the clues!";
  }
}

function finalizeReveal(s: PartyState, now: number) {
  const sec = partySecrets.get(s)!;
  s.phase = "reveal";
  s.until = now + 4200;

  if (s.game === "find-the-imposter" && sec.imposterSeat !== undefined) {
    const counts = new Map<number, number>();
    for (const target of Object.values(sec.votes)) {
      counts.set(target, (counts.get(target) ?? 0) + 1);
    }
    let topSeat = -1;
    let topVotes = -1;
    for (const [seatNum, cnt] of counts) {
      if (cnt > topVotes) {
        topVotes = cnt;
        topSeat = seatNum;
      }
    }
    const caught = topSeat === sec.imposterSeat;
    if (caught) {
      for (const [voter, target] of Object.entries(sec.votes)) {
        if (target === sec.imposterSeat) s.scores[Number(voter)] += 2;
      }
      s.notice = `Imposter Seat #${sec.imposterSeat} was caught!`;
    } else {
      s.scores[sec.imposterSeat] += 3;
      s.notice = `Imposter Seat #${sec.imposterSeat} fooled the room (+3 pts)!`;
    }
  } else if (s.game === "two-truths-and-a-lie" && sec.lieIndex !== undefined) {
    let fooled = 0;
    for (const [voterStr, choice] of Object.entries(sec.votes)) {
      const voter = Number(voterStr);
      if (choice === sec.lieIndex) {
        s.scores[voter] += 2;
      } else {
        fooled++;
      }
    }
    if (s.spotlightSeat !== undefined) {
      s.scores[s.spotlightSeat] += fooled;
    }
    s.notice = `Statement #${sec.lieIndex + 1} was the lie!`;
  } else if (s.game === "guess-the-location" && sec.locationIndex !== undefined) {
    const tgt = LOCATION_TARGETS[sec.locationIndex];
    s.notice = `Target location: ${tgt.name}, ${tgt.country}!`;
  } else if (s.game === "emoji-movie-challenge" && sec.movieIndex !== undefined) {
    s.notice = `Answer: ${EMOJI_MOVIE_PUZZLES[sec.movieIndex].title}`;
  } else if (s.game === "draw-and-guess" && sec.drawWord) {
    s.notice = `Word was: ${sec.drawWord}`;
  }
}

export function tickPartyState(s: PartyState, now: number): boolean {
  if (s.phase === "done" || now < s.until) return false;

  if (s.phase === "reveal") {
    advancePartyRound(s, now);
    return true;
  }

  if (s.game === "find-the-imposter" && s.phase === "active") {
    s.phase = "vote";
    s.until = now + 20_000;
    s.notice = "Vote for the suspected imposter!";
    return true;
  }

  if (s.game === "word-chain") {
    if (s.currentTurn !== undefined) {
      s.alive = s.alive.filter((p) => p !== s.currentTurn);
      s.notice = `Seat #${s.currentTurn} ran out of time!`;
      if (s.alive.length <= 1) {
        s.phase = "done";
        s.winners = computeWinners(s);
        return true;
      }
      s.currentTurn = s.alive[0];
      s.until = now + 14_000;
    }
    return true;
  }

  if (s.game === "typing-race") {
    s.phase = "done";
    s.winners = computeWinners(s);
    return true;
  }

  if (s.game === "two-truths-and-a-lie" && s.phase === "active") {
    // Spotlight didn't submit in time -> auto-populate a fallback round or skip to next
    const sec = partySecrets.get(s)!;
    const sample = pickFrom(SAMPLE_TWO_TRUTHS, sec.rng);
    s.statements = sample.statements;
    sec.lieIndex = sample.lieIndex;
    s.phase = "vote";
    s.until = now + 20_000;
    s.notice = "Quick round loaded — vote which statement is the lie!";
    return true;
  }

  finalizeReveal(s, now);
  return true;
}

export function leaveParty(s: PartyState, seat: number, now: number) {
  if (s.phase === "done") return;
  s.players = s.players.filter((p) => p !== seat);
  s.alive = s.alive.filter((p) => p !== seat);
  if (s.players.length < 2 || (s.game === "word-chain" && s.alive.length <= 1)) {
    s.phase = "done";
    s.winners = s.players.length > 0 ? computeWinners(s) : [];
    s.notice = `Seat #${seat} left the match.`;
    return;
  }
  const sec = partySecrets.get(s);
  if (s.game === "word-chain" && s.currentTurn === seat) {
    s.currentTurn = s.alive[0];
    s.until = now + 14_000;
  } else if (
    (s.game === "find-the-imposter" && sec?.imposterSeat === seat) ||
    (s.game === "two-truths-and-a-lie" && s.spotlightSeat === seat) ||
    (s.game === "draw-and-guess" && s.drawerSeat === seat)
  ) {
    advancePartyRound(s, now);
  }
}

export function handlePartyAction(
  s: PartyState,
  seat: number,
  action: string,
  payload: Record<string, unknown> | undefined,
  now: number
): { ok: boolean; error?: string } {
  if (s.phase === "done") return { ok: false, error: "Match already finished." };
  const sec = partySecrets.get(s)!;

  // FIND THE IMPOSTER
  if (s.game === "find-the-imposter") {
    if (action === "clue" && s.phase === "active") {
      const text = String(payload?.text ?? "").trim().slice(0, 32);
      if (!text) return { ok: false, error: "Enter a clue." };
      s.clues = s.clues ?? {};
      s.clues[seat] = text;
      if (s.players.every((p) => Boolean(s.clues?.[p]))) {
        s.phase = "vote";
        s.until = now + 20_000;
        s.notice = "All clues submitted! Vote out the imposter.";
      }
      return { ok: true };
    }
    if (action === "vote" && s.phase === "vote") {
      const target = Number(payload?.targetSeat);
      if (!s.players.includes(target)) return { ok: false, error: "Invalid vote." };
      sec.votes[seat] = target;
      if (s.players.every((p) => sec.votes[p] !== undefined)) {
        finalizeReveal(s, now);
      }
      return { ok: true };
    }
  }

  // TYPING RACE
  if (s.game === "typing-race" && action === "type_progress" && s.passage) {
    const typed = String(payload?.text ?? "");
    // Server authoritative prefix validation
    let validLen = 0;
    while (validLen < typed.length && validLen < s.passage.length && typed[validLen] === s.passage[validLen]) {
      validLen++;
    }
    const pct = Math.round((validLen / s.passage.length) * 100);
    s.progress = s.progress ?? {};
    s.progress[seat] = pct;
    const elapsedMin = Math.max(0.05, (60_000 - Math.max(0, s.until - now)) / 60_000);
    s.wpm = s.wpm ?? {};
    s.wpm[seat] = Math.round(validLen / 5 / elapsedMin);
    s.scores[seat] = Math.max(s.scores[seat] ?? 0, pct);

    if (validLen === s.passage.length && !(s.finishOrder ?? []).includes(seat)) {
      s.finishOrder = [...(s.finishOrder ?? []), seat];
      s.scores[seat] = 100 + Math.max(0, 50 - (s.finishOrder.length - 1) * 15);
      if (s.finishOrder.length >= s.players.length) {
        s.phase = "done";
        s.winners = computeWinners(s);
      }
    }
    return { ok: true };
  }

  // WORD CHAIN
  if (s.game === "word-chain" && action === "play_word") {
    if (s.currentTurn !== seat) return { ok: false, error: "Not your turn." };
    const candidate = String(payload?.word ?? "").trim().toLowerCase();
    if (!candidate.startsWith(s.requiredLetter ?? "")) {
      return { ok: false, error: `Word must start with '${(s.requiredLetter ?? "").toUpperCase()}'.` };
    }
    if ((s.usedWords ?? []).includes(candidate)) {
      return { ok: false, error: `"${candidate}" was already used.` };
    }
    if (!isValidDictionaryWord(candidate)) {
      return { ok: false, error: `"${candidate}" is not in the English dictionary.` };
    }

    s.usedWords = [...(s.usedWords ?? []), candidate];
    s.lastWord = candidate;
    s.requiredLetter = candidate.slice(-1);
    s.scores[seat] = (s.scores[seat] ?? 0) + candidate.length;

    const curIdx = s.alive.indexOf(seat);
    s.currentTurn = s.alive[(curIdx + 1) % s.alive.length];
    s.until = now + 14_000;
    s.notice = `Seat #${seat} played "${candidate}". Next starts with '${s.requiredLetter.toUpperCase()}'.`;
    if (s.usedWords.length >= 25) {
      s.phase = "done";
      s.winners = computeWinners(s);
    }
    return { ok: true };
  }

  // TWO TRUTHS AND A LIE
  if (s.game === "two-truths-and-a-lie") {
    if (action === "submit_statements" && s.phase === "active") {
      if (s.spotlightSeat !== seat) return { ok: false, error: "Only spotlight player submits." };
      const stmts = Array.isArray(payload?.statements)
        ? payload!.statements.map((x) => String(x).trim().slice(0, 90))
        : [];
      const lieIdx = Number(payload?.lieIndex);
      if (stmts.length !== 3 || stmts.some((x) => x.length < 3) || ![0, 1, 2].includes(lieIdx)) {
        return { ok: false, error: "Enter 3 statements and mark 1 lie." };
      }
      s.statements = [stmts[0], stmts[1], stmts[2]];
      sec.lieIndex = lieIdx;
      s.phase = "vote";
      s.until = now + 20_000;
      s.notice = "Vote on which statement is the LIE!";
      return { ok: true };
    }
    if (action === "vote_lie" && s.phase === "vote") {
      if (seat === s.spotlightSeat) return { ok: false, error: "Author cannot vote." };
      const choice = Number(payload?.index);
      if (![0, 1, 2].includes(choice)) return { ok: false, error: "Invalid choice." };
      sec.votes[seat] = choice;
      const votersNeeded = s.players.filter((p) => p !== s.spotlightSeat);
      if (votersNeeded.every((p) => sec.votes[p] !== undefined)) {
        finalizeReveal(s, now);
      }
      return { ok: true };
    }
  }

  // EMOJI MOVIE CHALLENGE
  if (s.game === "emoji-movie-challenge" && action === "guess_movie" && s.phase === "active") {
    if (sec.solved.has(seat)) return { ok: true };
    const puz = EMOJI_MOVIE_PUZZLES[sec.movieIndex ?? 0];
    if (!puz || !matchesMovieGuess(String(payload?.guess ?? ""), puz)) {
      return { ok: false, error: "Not quite! Try another title." };
    }
    sec.solved.add(seat);
    s.solvedSeats = Array.from(sec.solved);
    s.scores[seat] = (s.scores[seat] ?? 0) + (sec.solved.size === 1 ? 3 : 2);
    if (sec.solved.size >= s.players.length) {
      finalizeReveal(s, now);
    }
    return { ok: true };
  }

  // DRAW & GUESS
  if (s.game === "draw-and-guess" && s.phase === "active") {
    if (action === "draw_stroke") {
      if (seat !== s.drawerSeat) return { ok: false, error: "Only the drawer can draw." };
      const seg = payload?.segment as StrokeSegment | undefined;
      if (!seg || typeof seg.x0 !== "number" || typeof seg.y0 !== "number") {
        return { ok: false, error: "Invalid stroke." };
      }
      s.strokes = [...(s.strokes ?? []).slice(-450), seg];
      return { ok: true };
    }
    if (action === "clear_canvas") {
      if (seat !== s.drawerSeat) return { ok: false, error: "Only the drawer can clear." };
      s.strokes = [];
      return { ok: true };
    }
    if (action === "guess_word") {
      if (seat === s.drawerSeat) return { ok: false, error: "Drawer cannot guess." };
      if (sec.solved.has(seat)) return { ok: true };
      const guess = String(payload?.guess ?? "").trim().toLowerCase();
      if (!sec.drawWord || guess !== sec.drawWord.toLowerCase()) {
        return { ok: false, error: "Keep guessing!" };
      }
      sec.solved.add(seat);
      s.solvedSeats = Array.from(sec.solved);
      s.scores[seat] = (s.scores[seat] ?? 0) + (sec.solved.size === 1 ? 3 : 2);
      if (s.drawerSeat !== undefined) s.scores[s.drawerSeat] = (s.scores[s.drawerSeat] ?? 0) + 1;
      const guessersNeeded = s.players.filter((p) => p !== s.drawerSeat);
      if (guessersNeeded.every((p) => sec.solved.has(p))) {
        finalizeReveal(s, now);
      }
      return { ok: true };
    }
  }

  // GUESS THE LOCATION
  if (s.game === "guess-the-location" && action === "pin_location" && s.phase === "active") {
    const lat = Number(payload?.lat);
    const lon = Number(payload?.lon);
    if (Number.isNaN(lat) || Number.isNaN(lon)) return { ok: false, error: "Invalid coordinates." };
    const tgt = LOCATION_TARGETS[sec.locationIndex ?? 0];
    const km = haversineKm(lat, lon, tgt.lat, tgt.lon);
    const pts = scoreLocationDistance(km);
    s.locationGuesses = s.locationGuesses ?? {};
    s.locationGuesses[seat] = { lat, lon, km, pts };
    s.scores[seat] = (s.scores[seat] ?? 0) + pts;
    if (s.players.every((p) => Boolean(s.locationGuesses?.[p]))) {
      finalizeReveal(s, now);
    }
    return { ok: true };
  }

  return { ok: false, error: "Action not accepted in current phase." };
}
