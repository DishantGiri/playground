import test from "node:test";
import assert from "node:assert/strict";
import {
  MEMORY_SEQ_WIN_TARGET,
  completeMemoryPlayback,
  createMemorySequenceState,
  pauseMemorySequence,
  pressMemoryPad,
  resumeMemorySequence,
  startMemorySequence,
} from "../src/lib/games/memorySequence";

test("Memory Sequence: Early input during playback is disabled and generation guards reset", () => {
  const st = startMemorySequence("standard", 123);
  assert.equal(st.phase, "playback");

  // Early press during playback is rejected
  const early = pressMemoryPad(st, st.sequence[0]);
  assert.equal(early.accepted, false);
  assert.equal(early.state.inputIndex, 0);

  // Reset/stale generation cannot unlock input
  const reset = startMemorySequence("standard", 999);
  const staleFinish = completeMemoryPlayback(reset, st.playbackGeneration);
  assert.equal(staleFinish.phase, "playback");

  // Matching generation unlocks input
  const unlocked = completeMemoryPlayback(reset, reset.playbackGeneration);
  assert.equal(unlocked.phase, "input");
});

test("Memory Sequence: Consecutive identical pads and rapid double press work accurately", () => {
  let state = startMemorySequence("standard", 42);
  state = completeMemoryPlayback(state, state.playbackGeneration);
  // Force sequence with consecutive identical pads [2, 2, 1]
  state = {
    ...state,
    sequence: [2, 2, 1],
    inputIndex: 0,
  };

  const p1 = pressMemoryPad(state, 2);
  assert.equal(p1.accepted, true);
  assert.equal(p1.correct, true);
  assert.equal(p1.state.inputIndex, 1);

  const p2 = pressMemoryPad(p1.state, 2);
  assert.equal(p2.accepted, true);
  assert.equal(p2.correct, true);
  assert.equal(p2.state.inputIndex, 2);

  // Rapid extra press of 2 when expected is 1 ends standard play and reports expected vs chosen
  const wrong = pressMemoryPad(p2.state, 2);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.state.phase, "finished");
  assert.equal(wrong.state.expectedPadOnFail, 1);
  assert.equal(wrong.state.chosenPadOnFail, 2);
});

test("Memory Sequence: Pause and replay on resume does not score twice", () => {
  let state = startMemorySequence("standard", 10);
  state = completeMemoryPlayback(state, state.playbackGeneration);
  const firstPad = state.sequence[0];
  state = pressMemoryPad(state, firstPad).state;
  assert.equal(state.completedSequences, 1);
  assert.equal(state.sequence.length, 2);

  state = completeMemoryPlayback(state, state.playbackGeneration);
  // Complete first item of sequence 2, then pause
  state = pressMemoryPad(state, state.sequence[0]).state;
  state = pauseMemorySequence(state);
  assert.equal(state.phase, "paused");

  // Resume replays sequence 2 from index 0
  state = resumeMemorySequence(state);
  assert.equal(state.phase, "playback");
  assert.equal(state.inputIndex, 0);
  assert.equal(state.completedSequences, 1);
});

test("Memory Sequence: Completing the 15th sequence wins standard play", () => {
  let state = startMemorySequence("standard", 55);
  for (let round = 1; round <= MEMORY_SEQ_WIN_TARGET; round++) {
    state = completeMemoryPlayback(state, state.playbackGeneration);
    for (const pad of state.sequence) {
      const res = pressMemoryPad(state, pad);
      state = res.state;
      assert.equal(res.correct, true);
    }
    assert.equal(state.completedSequences, round);
  }
  assert.equal(state.phase, "finished");
  assert.equal(state.won, true);
  assert.equal(createMemorySequenceState("learning", 55).mode, "learning");
});

test("reset cannot accept a callback from an earlier replay", () => {
  const replay = resumeMemorySequence(pauseMemorySequence(startMemorySequence()));
  const fresh = startMemorySequence();
  assert.equal(completeMemoryPlayback(fresh, replay.playbackGeneration), fresh);
});
