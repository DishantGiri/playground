export type MemorySeqMode = "standard" | "learning";
export type MemorySeqPhase = "ready" | "playback" | "input" | "paused" | "finished";

export const MEMORY_SEQ_WIN_TARGET = 15;

export interface MemoryPadMeta {
  id: 0 | 1 | 2 | 3;
  keyLabel: "1" | "2" | "3" | "4";
  name: string;
  shape: "circle" | "triangle" | "square" | "diamond";
  freqHz: number;
  baseBg: string;
  activeBg: string;
  accent: string;
}

export const MEMORY_PADS: MemoryPadMeta[] = [
  {
    id: 0,
    keyLabel: "1",
    name: "Lime Circle",
    shape: "circle",
    freqHz: 261.63,
    baseBg: "#1A2412",
    activeBg: "#BEF43E",
    accent: "#BEF43E",
  },
  {
    id: 1,
    keyLabel: "2",
    name: "Cyan Triangle",
    shape: "triangle",
    freqHz: 329.63,
    baseBg: "#12212E",
    activeBg: "#38BDF8",
    accent: "#38BDF8",
  },
  {
    id: 2,
    keyLabel: "3",
    name: "Indigo Square",
    shape: "square",
    freqHz: 392.0,
    baseBg: "#1B1A33",
    activeBg: "#818CF8",
    accent: "#818CF8",
  },
  {
    id: 3,
    keyLabel: "4",
    name: "Amber Diamond",
    shape: "diamond",
    freqHz: 523.25,
    baseBg: "#292012",
    activeBg: "#FBBF24",
    accent: "#FBBF24",
  },
];

export interface MemorySequenceState {
  mode: MemorySeqMode;
  phase: MemorySeqPhase;
  sequence: (0 | 1 | 2 | 3)[];
  inputIndex: number;
  completedSequences: number;
  playbackIndex: number;
  litPad: 0 | 1 | 2 | 3 | null;
  playbackGeneration: number;
  expectedPadOnFail: 0 | 1 | 2 | 3 | null;
  chosenPadOnFail: 0 | 1 | 2 | 3 | null;
  won: boolean;
  rngState: number;
  lastScoredRound: number;
  feedbackText: string;
}

function nextPad(state: { rngState: number }): 0 | 1 | 2 | 3 {
  const s = (state.rngState + 0x6d2b79f5) >>> 0;
  state.rngState = s;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (((t ^ (t >>> 14)) >>> 0) % 4) as 0 | 1 | 2 | 3;
}

export function getCadenceMs(mode: MemorySeqMode): { flashMs: number; gapMs: number } {
  return mode === "learning"
    ? { flashMs: 640, gapMs: 260 }
    : { flashMs: 420, gapMs: 180 };
}

export function createMemorySequenceState(
  mode: MemorySeqMode = "standard",
  seed = 707
): MemorySequenceState {
  const rng = { rngState: (seed >>> 0) || 707 };
  const firstPad = nextPad(rng);
  return {
    mode,
    phase: "ready",
    sequence: [firstPad],
    inputIndex: 0,
    completedSequences: 0,
    playbackIndex: 0,
    litPad: null,
    playbackGeneration: 1,
    expectedPadOnFail: null,
    chosenPadOnFail: null,
    won: false,
    rngState: rng.rngState,
    lastScoredRound: 0,
    feedbackText: "Watch the sequence, then repeat it.",
  };
}

let globalPlaybackSeq = 2;

export function startMemorySequence(
  mode: MemorySeqMode = "standard",
  seed = 707
): MemorySequenceState {
  const st = createMemorySequenceState(mode, seed);
  return {
    ...st,
    phase: "playback",
    playbackIndex: 0,
    litPad: null,
    playbackGeneration: globalPlaybackSeq++,
    feedbackText: "Watch carefully…",
  };
}

export function completeMemoryPlayback(
  state: MemorySequenceState,
  generation: number
): MemorySequenceState {
  if (state.phase !== "playback" || state.playbackGeneration !== generation) {
    return state;
  }
  return {
    ...state,
    phase: "input",
    inputIndex: 0,
    litPad: null,
    feedbackText: "Your turn! Repeat the pattern.",
  };
}

export function pauseMemorySequence(state: MemorySequenceState): MemorySequenceState {
  if (state.phase !== "playback" && state.phase !== "input") return state;
  return {
    ...state,
    phase: "paused",
    litPad: null,
    playbackGeneration: state.playbackGeneration + 1,
    feedbackText: "Paused — current pattern will replay on resume.",
  };
}

export function resumeMemorySequence(state: MemorySequenceState): MemorySequenceState {
  if (state.phase !== "paused") return state;
  return {
    ...state,
    phase: "playback",
    inputIndex: 0,
    playbackIndex: 0,
    litPad: null,
    playbackGeneration: state.playbackGeneration + 1,
    feedbackText: "Replaying current pattern…",
  };
}

export function pressMemoryPad(
  state: MemorySequenceState,
  padId: 0 | 1 | 2 | 3
): {
  state: MemorySequenceState;
  accepted: boolean;
  correct: boolean;
  roundCompleted: boolean;
  gameWon: boolean;
} {
  // Strictly disable input outside active input phase
  if (state.phase !== "input") {
    return { state, accepted: false, correct: false, roundCompleted: false, gameWon: false };
  }

  const expected = state.sequence[state.inputIndex];
  if (padId !== expected) {
    if (state.mode === "learning") {
      return {
        state: {
          ...state,
          phase: "playback",
          inputIndex: 0,
          playbackIndex: 0,
          litPad: null,
          playbackGeneration: state.playbackGeneration + 1,
          expectedPadOnFail: expected,
          chosenPadOnFail: padId,
          feedbackText: `Expected ${MEMORY_PADS[expected].name} — replaying pattern.`,
        },
        accepted: true,
        correct: false,
        roundCompleted: false,
        gameWon: false,
      };
    }

    return {
      state: {
        ...state,
        phase: "finished",
        expectedPadOnFail: expected,
        chosenPadOnFail: padId,
        won: false,
        feedbackText: `Wrong pad! Expected ${MEMORY_PADS[expected].name}, chose ${MEMORY_PADS[padId].name}.`,
      },
      accepted: true,
      correct: false,
      roundCompleted: false,
      gameWon: false,
    };
  }

  const nextIdx = state.inputIndex + 1;
  if (nextIdx < state.sequence.length) {
    return {
      state: {
        ...state,
        inputIndex: nextIdx,
        expectedPadOnFail: null,
        chosenPadOnFail: null,
      },
      accepted: true,
      correct: true,
      roundCompleted: false,
      gameWon: false,
    };
  }

  // Full sequence matched! Guard against scoring the same round twice
  const roundNum = state.sequence.length;
  const completedSequences =
    state.lastScoredRound < roundNum ? state.completedSequences + 1 : state.completedSequences;

  if (state.mode === "standard" && completedSequences >= MEMORY_SEQ_WIN_TARGET) {
    return {
      state: {
        ...state,
        phase: "finished",
        completedSequences,
        lastScoredRound: roundNum,
        won: true,
        feedbackText: "Mastered all 15 sequences!",
      },
      accepted: true,
      correct: true,
      roundCompleted: true,
      gameWon: true,
    };
  }

  const rng = { rngState: state.rngState };
  const appended = nextPad(rng);
  return {
    state: {
      ...state,
      phase: "playback",
      sequence: [...state.sequence, appended],
      inputIndex: 0,
      playbackIndex: 0,
      completedSequences,
      lastScoredRound: roundNum,
      litPad: null,
      playbackGeneration: state.playbackGeneration + 1,
      expectedPadOnFail: null,
      chosenPadOnFail: null,
      rngState: rng.rngState,
      feedbackText: `Sequence ${completedSequences} complete! Watch next…`,
    },
    accepted: true,
    correct: true,
    roundCompleted: true,
    gameWon: false,
  };
}
