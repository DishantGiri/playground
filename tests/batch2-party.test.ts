import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createPartyState,
  handlePartyAction,
  leaveParty,
  sanitizePartyForViewer,
  tickPartyState,
} from "../src/lib/games/partyEngine";
import {
  EMOJI_MOVIE_PUZZLES,
  isValidDictionaryWord,
  matchesMovieGuess,
} from "../src/lib/games/party/banks";
import { haversineKm, LOCATION_TARGETS, scoreLocationDistance } from "../src/lib/games/locationQuiz";
import {
  createRoom,
  getRoom,
  handleRoomAction,
  joinRoom,
} from "../src/lib/multiplayerStore";

describe("Batch 2 Party & Location Engine", () => {
  it("Find the Imposter hides secret word from imposter and exposes it to civilians until reveal", () => {
    const now = 10_000;
    const state = createPartyState("find-the-imposter", [1, 2, 3], now, 42);
    assert.equal(state.round, 1);

    const views = [1, 2, 3].map((seat) => ({
      seat,
      view: sanitizePartyForViewer(state, seat),
    }));

    const imposters = views.filter((v) => v.view.myRole === "imposter");
    const civilians = views.filter((v) => v.view.myRole === "civilian");
    assert.equal(imposters.length, 1);
    assert.equal(civilians.length, 2);
    assert.equal(imposters[0].view.secretWord, null);
    assert.equal(imposters[0].view.revealedImposterSeat, null);
    for (const civ of civilians) {
      assert.ok(civ.view.secretWord && civ.view.secretWord.length > 0);
      assert.equal(civ.view.revealedImposterSeat, null);
    }

    // Submit clues
    for (const seat of [1, 2, 3]) {
      const r = handlePartyAction(state, seat, "clue", { text: `clue-${seat}` }, now + 1000);
      assert.equal(r.ok, true);
    }
    assert.equal(state.phase, "vote");

    // Both civilians vote for the imposter
    const impSeat = imposters[0].seat;
    for (const civ of civilians) {
      assert.equal(
        handlePartyAction(state, civ.seat, "vote", { targetSeat: impSeat }, now + 2000).ok,
        true
      );
    }
    assert.equal(
      handlePartyAction(state, impSeat, "vote", { targetSeat: civilians[0].seat }, now + 2000).ok,
      true
    );

    assert.equal(state.phase, "reveal");
    const revealed = sanitizePartyForViewer(state, impSeat);
    assert.equal(revealed.revealedImposterSeat, impSeat);
    assert.equal(state.scores[civilians[0].seat], 2);
  });

  it("Word Chain validates dictionary words, rejects duplicates/wrong letter, and finishes on disconnect/timeout", () => {
    const now = 20_000;
    const state = createPartyState("word-chain", [1, 2], now, 99);
    const req = state.requiredLetter!;
    assert.equal(isValidDictionaryWord("elephant"), true);
    assert.equal(isValidDictionaryWord("zzzzqxq"), false);

    // Reject wrong starting letter
    const wrongLetter = req === "z" ? "apple" : "zebra";
    const bad = handlePartyAction(state, state.currentTurn!, "play_word", { word: wrongLetter }, now + 500);
    assert.equal(bad.ok, false);

    // Find a valid dictionary word starting with requiredLetter
    const candidates = [
      "apple", "breeze", "castle", "dragon", "energy", "forest", "guitar",
      "harbor", "island", "jungle", "knight", "lantern", "mountain", "nebula",
      "ocean", "planet", "quartz", "rocket", "sunset", "thunder", "umbrella",
      "valley", "winter", "xylophone", "yellow", "zephyr",
    ];
    const match = candidates.find((w) => w.startsWith(req) && w !== state.lastWord)!;
    assert.ok(match);
    const okRes = handlePartyAction(state, state.currentTurn!, "play_word", { word: match }, now + 1000);
    assert.equal(okRes.ok, true);
    assert.equal(state.lastWord, match);

    // Reject duplicate word
    const dup = handlePartyAction(state, state.currentTurn!, "play_word", { word: match }, now + 1200);
    assert.equal(dup.ok, false);

    // Timeout eliminates current player
    assert.equal(tickPartyState(state, state.until + 10), true);
    assert.equal(state.phase, "done");
    assert.equal(state.winners.length, 1);
  });

  it("Typing Race tracks prefix accuracy and finishes when all players complete passage", () => {
    const now = 30_000;
    const state = createPartyState("typing-race", [1, 2], now, 7);
    const p = state.passage!;
    handlePartyAction(state, 1, "type_progress", { text: p.slice(0, 10) + "WRONG" }, now + 2000);
    assert.equal(state.progress![1], 10);

    handlePartyAction(state, 1, "type_progress", { text: p }, now + 5000);
    handlePartyAction(state, 2, "type_progress", { text: p }, now + 6000);
    assert.equal(state.phase, "done");
    assert.deepEqual(state.winners, [1]);
  });

  it("Two Truths & a Lie isolates lieIndex until reveal and scores fooling points", () => {
    const now = 40_000;
    const state = createPartyState("two-truths-and-a-lie", [1, 2, 3], now, 11);
    const spot = state.spotlightSeat!;
    const sub = handlePartyAction(
      state,
      spot,
      "submit_statements",
      { statements: ["I climbed Everest once", "I was born on Mars", "I speak three languages"], lieIndex: 1 },
      now + 500
    );
    assert.equal(sub.ok, true);
    assert.equal(state.phase, "vote");

    const hiddenView = sanitizePartyForViewer(state, spot === 1 ? 2 : 1);
    assert.equal(hiddenView.revealedLieIndex, null);

    const voters = [1, 2, 3].filter((s) => s !== spot);
    handlePartyAction(state, voters[0], "vote_lie", { index: 1 }, now + 1000);
    handlePartyAction(state, voters[1], "vote_lie", { index: 0 }, now + 1100);
    assert.equal(state.phase, "reveal");
    assert.equal(sanitizePartyForViewer(state, spot).revealedLieIndex, 1);
    assert.equal(state.scores[voters[0]], 2);
    assert.equal(state.scores[spot], 1);
  });

  it("Draw & Guess hides word from guessers while showing it to drawer and supports canvas strokes", () => {
    const now = 50_000;
    const state = createPartyState("draw-and-guess", [1, 2], now, 5);
    const drawer = state.drawerSeat!;
    const guesser = drawer === 1 ? 2 : 1;

    const drawerView = sanitizePartyForViewer(state, drawer);
    const guesserView = sanitizePartyForViewer(state, guesser);
    assert.ok(drawerView.secretWord);
    assert.equal(guesserView.secretWord, null);

    const strokeRes = handlePartyAction(
      state,
      drawer,
      "draw_stroke",
      { segment: { x0: 10, y0: 10, x1: 40, y1: 40, color: "#bef43e", size: 5 } },
      now + 200
    );
    assert.equal(strokeRes.ok, true);
    assert.equal(state.strokes?.length, 1);

    const guessOk = handlePartyAction(
      state,
      guesser,
      "guess_word",
      { guess: drawerView.secretWord },
      now + 1000
    );
    assert.equal(guessOk.ok, true);
    assert.equal(state.phase, "reveal");
    assert.equal(state.scores[guesser], 3);
    assert.equal(state.scores[drawer], 1);
  });

  it("Emoji Movie & Guess the Location banks, Haversine distance, and server multiplayer room lifecycle work end-to-end", () => {
    assert.ok(EMOJI_MOVIE_PUZZLES.length >= 20);
    const et = EMOJI_MOVIE_PUZZLES.find((p) => p.title === "E.T.")!;
    assert.equal(matchesMovieGuess("et", et), true);

    assert.equal(haversineKm(27.7172, 85.324, 27.7172, 85.324), 0);
    assert.equal(scoreLocationDistance(0), 5000);
    assert.ok(LOCATION_TARGETS.some((l) => l.name === "Kathmandu"));

    // Room lifecycle via multiplayerStore
    const c = createRoom("find-the-imposter", "Alice", undefined, { lobbyMode: true });
    assert.ok(c.room?.code);
    const j2 = joinRoom(c.room!.code, "Bob");
    const j3 = joinRoom(c.room!.code, "Cara");
    assert.equal(j2.success, true);
    assert.equal(j3.success, true);

    handleRoomAction(c.room!.code, j2.playerToken!, "toggle_ready");
    handleRoomAction(c.room!.code, j3.playerToken!, "toggle_ready");
    const started = handleRoomAction(c.room!.code, c.playerToken!, "start_game");
    assert.equal(started.success, true);

    const view1 = getRoom(c.room!.code, c.playerToken!).room!;
    const view2 = getRoom(c.room!.code, j2.playerToken!).room!;
    const view3 = getRoom(c.room!.code, j3.playerToken!).room!;
    const roles = [view1.party?.myRole, view2.party?.myRole, view3.party?.myRole];
    assert.equal(roles.filter((r) => r === "imposter").length, 1);
    assert.equal(roles.filter((r) => r === "civilian").length, 2);

    // Verify clean leave ends party match when below 2 players
    leaveParty(started.room!.party!, 3, Date.now());
    assert.equal(started.room!.party!.players.length, 2);
  });
});
