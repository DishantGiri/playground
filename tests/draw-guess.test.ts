import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DRAW_WORD_BANK,
  buildProgressiveHintMask,
  evaluateGuessAgainstWord,
  formatWordLengths,
  sampleWordChoices,
} from "../src/lib/games/drawGuessWords";
import {
  computeDrawerTurnBonus,
  computeGuesserPoints,
  createDrawGuessState,
  handleDrawGuessAction,
  sanitizeDrawGuessForViewer,
  tickDrawGuessState,
} from "../src/lib/games/drawGuessEngine";
import {
  createRoom,
  getRoom,
  handleRoomAction,
  joinRoom,
  setPlayerConnection,
} from "../src/lib/multiplayerStore";

describe("Draw & Guess Word Dictionary & Guessing", () => {
  it("contains rich categorized entries and prevents repeats until pool exhausted", () => {
    assert.ok(DRAW_WORD_BANK.length >= 120);
    const used = new Set<string>();
    const opts = { category: "animals" as const, difficulty: "mixed" as const };
    const seenThisCycle = new Set<string>();

    for (let i = 0; i < 6; i++) {
      const { choices } = sampleWordChoices(opts, used, () => 0.37, 3);
      assert.equal(choices.length, 3);
      for (const c of choices) {
        assert.equal(seenThisCycle.has(c.word), false);
        seenThisCycle.add(c.word);
        used.add(c.word.toLowerCase());
      }
    }
  });

  it("normalizes guesses, accepts aliases, and detects close spellings", () => {
    assert.equal(evaluateGuessAgainstWord("ICE CREAM!", "Ice Cream"), "exact");
    assert.equal(evaluateGuessAgainstWord("icecream", "Ice Cream"), "exact");
    assert.equal(evaluateGuessAgainstWord("trex", "T-Rex"), "exact");
    assert.equal(evaluateGuessAgainstWord("elephnt", "Elephant"), "close");
    assert.equal(evaluateGuessAgainstWord("dinosaur", "Elephant"), "wrong");
  });

  it("formats progressive hints preserving spaces and hyphens", () => {
    const mask = buildProgressiveHintMask("Ice-Cream", [0, 4]);
    assert.ok(mask.startsWith("I _ _ - C"));
    assert.equal(formatWordLengths("Ice Cream"), "3, 5");
  });
});

describe("Draw & Guess Engine — Security, Scoring, Turn Lifecycle & Commands", () => {
  it("protects secret word from guessers & enforces speed-weighted scoring + spoiler guard", () => {
    const t0 = 100_000;
    const players = [1, 2, 3, 4];
    const s = createDrawGuessState(
      players,
      { rounds: 3, drawTimeSeconds: 60, hintsCount: 2 },
      t0,
      42
    );
    assert.equal(s.phase, "countdown");

    // Advance past 3.2s countdown -> choosing
    tickDrawGuessState(s, t0 + 3300);
    assert.equal(s.phase, "choosing");

    const drawer = s.drawerSeat;
    const guesserA = players.find((p) => p !== drawer)!;
    const guesserB = players.find((p) => p !== drawer && p !== guesserA)!;

    const drawerChoiceView = sanitizeDrawGuessForViewer(s, drawer);
    const guesserChoiceView = sanitizeDrawGuessForViewer(s, guesserA);
    assert.equal(drawerChoiceView.wordChoices?.length, 3);
    assert.equal(guesserChoiceView.wordChoices, null);
    assert.equal(guesserChoiceView.secretWord, null);

    const chosenWord = drawerChoiceView.wordChoices![0];
    const pickRes = handleDrawGuessAction(
      s,
      drawer,
      "Host",
      "choose_word",
      { word: chosenWord },
      t0 + 4000
    );
    assert.equal(pickRes.ok, true);
    assert.equal(s.phase, "drawing");

    // Strictly hidden from guessers during drawing!
    assert.equal(sanitizeDrawGuessForViewer(s, drawer).secretWord, chosenWord);
    assert.equal(sanitizeDrawGuessForViewer(s, guesserA).secretWord, null);

    // Non-drawer drawing command must be rejected server-side
    const badDraw = handleDrawGuessAction(
      s,
      guesserA,
      "GuesserA",
      "draw_commands",
      {
        turnId: s.turnId,
        commands: [{ type: "stroke:start", opId: "x", seq: 1, point: { x: 0.2, y: 0.2 } }],
      },
      t0 + 4500
    );
    assert.equal(badDraw.ok, false);

    // Drawer drawing commands + undo/redo/clear work cleanly
    const goodDraw = handleDrawGuessAction(
      s,
      drawer,
      "Host",
      "draw_commands",
      {
        turnId: s.turnId,
        commands: [
          { type: "stroke:start", opId: "op1", seq: 1, tool: "brush", color: "#ff0000", size: 8, point: { x: 0.1, y: 0.1 } },
          { type: "stroke:points", opId: "op1", seq: 2, points: [{ x: 0.5, y: 0.5 }] },
          { type: "stroke:end", opId: "op1", seq: 3 },
        ],
      },
      t0 + 5000
    );
    assert.equal(goodDraw.ok, true);
    assert.equal(s.operations.length, 1);

    handleDrawGuessAction(
      s,
      drawer,
      "Host",
      "draw_commands",
      { turnId: s.turnId, commands: [{ type: "canvas:undo", seq: 4 }] },
      t0 + 5200
    );
    assert.equal(s.operations.length, 0);
    assert.equal(s.undoneOperations.length, 1);

    handleDrawGuessAction(
      s,
      drawer,
      "Host",
      "draw_commands",
      { turnId: s.turnId, commands: [{ type: "canvas:redo", seq: 5 }] },
      t0 + 5300
    );
    assert.equal(s.operations.length, 1);

    // Drawer cannot spoil own word in chat
    const spoilerAttempt = handleDrawGuessAction(
      s,
      drawer,
      "Host",
      "submit_guess_or_chat",
      { text: chosenWord },
      t0 + 6000
    );
    assert.equal(spoilerAttempt.ok, false);

    // GuesserA guesses with 30s remaining -> 100 + floor(400 * 30/60) = 300 pts
    const halfTime = t0 + 4000 + 30_000;
    assert.equal(computeGuesserPoints(30_000, 60_000), 300);
    assert.equal(computeDrawerTurnBonus(3, 3), 200);

    const g1 = handleDrawGuessAction(
      s,
      guesserA,
      "GuesserA",
      "submit_guess_or_chat",
      { text: chosenWord.toUpperCase() },
      halfTime
    );
    assert.equal(g1.ok, true);
    assert.equal(s.scores[guesserA], 300);

    // Solved guesser cannot spoil or re-score
    const g1Repeat = handleDrawGuessAction(
      s,
      guesserA,
      "GuesserA",
      "submit_guess_or_chat",
      { text: chosenWord },
      halfTime + 600
    );
    assert.equal(g1Repeat.ok, false);

    // Close typo gives private feedback without revealing secret
    const closeRes = handleDrawGuessAction(
      s,
      guesserB,
      "GuesserB",
      "submit_guess_or_chat",
      { text: chosenWord.slice(0, -1) },
      halfTime + 1200
    );
    if (chosenWord.length >= 4) {
      assert.equal(closeRes.privateFeedback?.kind, "close");
    }
  });
});

describe("Draw & Guess 16-Player Room Lifecycle, Host Migration & Spectator Join", () => {
  it("supports up to 16 players, spectators, host controls, and mid-game join", () => {
    const created = createRoom(
      "draw-and-guess",
      "Abishek",
      undefined,
      {
        lobbyMode: true,
        maxPlayers: 16,
        drawGuessConfig: { rounds: 2, drawTimeSeconds: 60 },
      },
      { clientId: "host-client-1" }
    );
    const code = created.room.code;
    assert.equal(created.room.maxPlayers, 16);

    const tokens: string[] = [created.playerToken];
    for (let i = 2; i <= 12; i++) {
      const joined = joinRoom(code, `Player${i}`, { clientId: `cli-${i}` });
      assert.equal(joined.success, true);
      assert.ok(joined.playerToken);
      tokens.push(joined.playerToken);
      const readyRes = handleRoomAction(code, joined.playerToken, "toggle_ready");
      assert.equal(readyRes.success, true);
    }

    const startRes = handleRoomAction(code, created.playerToken, "start_game");
    assert.equal(startRes.success, true);
    assert.ok(startRes.room?.drawGuess);
    assert.equal(startRes.room!.players.length, 12);

    // Mid-game spectator join allowed!
    const specJoin = joinRoom(code, "Observer", { clientId: "spec-cli", spectator: true });
    assert.equal(specJoin.success, true);
    assert.equal(specJoin.room?.drawGuess?.secretWord, null);

    // Host mute + transfer host work cleanly
    const muteRes = handleRoomAction(code, created.playerToken, "mute_player", {
      playerNumber: 2,
    });
    assert.equal(muteRes.success, true);
    const mutedReply = handleRoomAction(code, tokens[1], "submit_guess_or_chat", {
      text: "hello",
    });
    assert.equal(mutedReply.success, false);

    const transferRes = handleRoomAction(code, created.playerToken, "transfer_host", {
      playerNumber: 3,
    });
    assert.equal(transferRes.success, true);
    const updatedRoom = getRoom(code, tokens[2]).room!;
    assert.equal(updatedRoom.players.find((p) => p.playerNumber === 3)?.role, "host");

    // Clean leave of non-host leaves game active
    handleRoomAction(code, tokens[4], "leave_room");
    const afterLeave = getRoom(code, tokens[2]).room!;
    assert.equal(afterLeave.status, "playing");
    setPlayerConnection(code, tokens[2], true);
  });
});
