import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  MAX_CONCURRENT_VOICES,
  SOUNDBOARD_SOUNDS,
  clampVolume,
  computeEffectiveVolume,
  enforcePolyphonyCap,
  filterSoundsByCategory,
  findSoundByShortcut,
  formatAudioLoadError,
} from "../src/lib/games/soundboard";
import {
  type HowlLike,
  type HowlOptionsLike,
  SoundboardAudioEngine,
} from "../src/lib/games/soundboardEngine";

interface FakeHowlRecord {
  options: HowlOptionsLike;
  volumes: number[];
  loops: boolean[];
  playedIds: number[];
  stoppedIds: Array<number | undefined>;
  unloaded: boolean;
  currentState: "unloaded" | "loading" | "loaded";
}

function createFakeHowlHarness() {
  const records: FakeHowlRecord[] = [];
  let nextPlaybackId = 1;

  const factory = (options: HowlOptionsLike): HowlLike => {
    const rec: FakeHowlRecord = {
      options,
      volumes: [options.volume ?? 1],
      loops: [Boolean(options.loop)],
      playedIds: [],
      stoppedIds: [],
      unloaded: false,
      currentState: "loading",
    };
    records.push(rec);

    const api: HowlLike = {
      play() {
        const id = nextPlaybackId++;
        rec.playedIds.push(id);
        options.onplay?.(id);
        return id;
      },
      stop(id?: number) {
        rec.stoppedIds.push(id);
        if (typeof id === "number") {
          options.onstop?.(id);
        } else {
          for (const played of rec.playedIds) {
            options.onstop?.(played);
          }
        }
        return api;
      },
      volume(vol: number) {
        rec.volumes.push(vol);
        return api;
      },
      loop(loop: boolean) {
        rec.loops.push(loop);
        return api;
      },
      unload() {
        rec.unloaded = true;
        rec.currentState = "unloaded";
      },
      state() {
        return rec.currentState;
      },
    };

    return api;
  };

  return { factory, records };
}

describe("Soundboard Config & Pure Logic", () => {
  it("maps every configured sound pad to an existing WAV asset in public/sounds/ with unique shortcuts", () => {
    assert.equal(SOUNDBOARD_SOUNDS.length, 16);
    const ids = new Set<string>();
    const shortcuts = new Set<string>();

    for (const item of SOUNDBOARD_SOUNDS) {
      assert.ok(!ids.has(item.id), `Duplicate sound id: ${item.id}`);
      ids.add(item.id);

      const upper = item.shortcut.toUpperCase();
      assert.ok(!shortcuts.has(upper), `Duplicate shortcut: ${upper}`);
      shortcuts.add(upper);

      assert.ok(item.file.startsWith("/sounds/"), `Invalid path prefix: ${item.file}`);
      const fullPath = path.join(process.cwd(), "public", item.file.replace(/^\//, ""));
      assert.ok(fs.existsSync(fullPath), `Missing audio asset on disk: ${fullPath}`);
      assert.ok(fs.statSync(fullPath).size > 44, `Empty WAV file: ${fullPath}`);
    }
  });

  it("clamps volume, computes mute/master gain, filters categories, and matches shortcuts", () => {
    assert.equal(clampVolume(1.5), 1);
    assert.equal(clampVolume(-0.2), 0);
    assert.equal(computeEffectiveVolume(0.5, 0.8, false), 0.4);
    assert.equal(computeEffectiveVolume(0.5, 0.8, true), 0);

    const drumSounds = filterSoundsByCategory(SOUNDBOARD_SOUNDS, "drums");
    assert.equal(drumSounds.length, 4);
    assert.equal(filterSoundsByCategory(SOUNDBOARD_SOUNDS, "all", "airhorn").length, 1);

    assert.equal(findSoundByShortcut(SOUNDBOARD_SOUNDS, "q")?.id, "lofi-chord");
    assert.equal(findSoundByShortcut(SOUNDBOARD_SOUNDS, "1")?.id, "kick");
    assert.equal(findSoundByShortcut(SOUNDBOARD_SOUNDS, "Enter"), undefined);
  });

  it("evicts oldest non-looping voice first when enforcing polyphony cap", () => {
    const voices = [
      { soundId: "lofi-chord", playbackId: 1, startedAt: 100, looping: true },
      { soundId: "kick", playbackId: 2, startedAt: 110, looping: false },
      { soundId: "snare", playbackId: 3, startedAt: 120, looping: false },
    ];
    const { kept, evicted } = enforcePolyphonyCap(voices, 2);
    assert.equal(kept.length, 2);
    assert.equal(evicted.length, 1);
    assert.equal(evicted[0]?.soundId, "kick");
    assert.equal(kept[0]?.soundId, "lofi-chord");
  });
});

describe("SoundboardAudioEngine (Howler controller)", () => {
  it("loads sounds, plays concurrently within polyphony cap, and evicts oldest voice beyond limit", () => {
    const { factory, records } = createFakeHowlHarness();
    const subset = SOUNDBOARD_SOUNDS.slice(0, 4);
    const engine = new SoundboardAudioEngine(subset, {
      howlFactory: factory,
      maxVoices: 3,
      initialMasterVolume: 0.8,
      syncGlobalMute: () => {},
    });

    engine.init();
    assert.equal(records.length, 4);
    records.forEach((rec) => {
      rec.currentState = "loaded";
      rec.options.onload?.();
    });

    assert.equal(engine.getSnapshot().readyCount, 4);
    assert.equal(engine.playSound("kick"), true);
    assert.equal(engine.playSound("snare"), true);
    assert.equal(engine.playSound("hihat"), true);
    assert.equal(engine.getSnapshot().totalActiveVoices, 3);

    // 4th simultaneous voice exceeds maxVoices=3, so kick (playbackId=1) is stopped
    assert.equal(engine.playSound("clap"), true);
    const snap = engine.getSnapshot();
    assert.equal(snap.totalActiveVoices, 3);
    assert.equal(snap.playingCounts["kick"], 0);
    assert.equal(records[0]?.stoppedIds.includes(1), true);
    assert.ok(snap.lastNotice?.includes("Polyphony limit"));
  });

  it("updates master volume, per-sound volume, mute, loop, stopAll, and disposes cleanly", () => {
    const { factory, records } = createFakeHowlHarness();
    const muteHistory: boolean[] = [];
    const subset = SOUNDBOARD_SOUNDS.slice(0, 2);

    const engine = new SoundboardAudioEngine(subset, {
      howlFactory: factory,
      maxVoices: MAX_CONCURRENT_VOICES,
      initialMasterVolume: 1,
      syncGlobalMute: (m) => muteHistory.push(m),
    });

    engine.init();
    records.forEach((r) => r.options.onload?.());

    engine.setSoundVolume("kick", 0.5);
    engine.setMasterVolume(0.5);
    assert.equal(records[0]?.volumes.at(-1), 0.25);

    engine.toggleMute();
    assert.equal(muteHistory.at(-1), true);
    assert.equal(records[0]?.volumes.at(-1), 0);

    engine.toggleMute();
    assert.equal(muteHistory.at(-1), false);
    assert.equal(records[0]?.volumes.at(-1), 0.25);

    // Looping voice persists across onend and toggles off cleanly on repeat trigger
    engine.toggleLoop("kick");
    assert.equal(engine.playSound("kick"), true);
    const playedId = records[0]?.playedIds[0];
    assert.ok(playedId);
    records[0]?.options.onend?.(playedId);
    assert.equal(engine.getSnapshot().playingCounts["kick"], 1);

    // Second play while looping acts as clean toggle-stop rather than double-stacking loops
    assert.equal(engine.playSound("kick"), false);
    assert.equal(engine.getSnapshot().playingCounts["kick"], 0);

    // Trigger both, stopAll clears all, dispose unloads every Howl
    engine.toggleLoop("kick"); // disable loop
    engine.playSound("kick");
    engine.playSound("snare");
    assert.equal(engine.getSnapshot().totalActiveVoices, 2);
    engine.stopAll();
    assert.equal(engine.getSnapshot().totalActiveVoices, 0);

    engine.dispose();
    assert.equal(records.every((r) => r.unloaded), true);
  });

  it("handles missing or unsupported audio files gracefully without crashing and allows retry", () => {
    const { factory, records } = createFakeHowlHarness();
    const subset = SOUNDBOARD_SOUNDS.slice(0, 2);

    const engine = new SoundboardAudioEngine(subset, {
      howlFactory: factory,
      syncGlobalMute: () => {},
    });

    engine.init();
    records[0]?.options.onloaderror?.(0, "404 Not Found");
    records[1]?.options.onload?.();

    const errSnap = engine.getSnapshot();
    assert.equal(errSnap.loadStatuses["kick"], "error");
    assert.equal(errSnap.errorCount, 1);
    assert.equal(
      errSnap.errorMessages["kick"],
      formatAudioLoadError("808 Sub Kick", "/sounds/kick.wav", "404 Not Found")
    );
    assert.equal(engine.playSound("kick"), false);
    // Other healthy pad still plays normally
    assert.equal(engine.playSound("snare"), true);

    // Retry recreates Howl and recovers when loaded
    engine.retrySound("kick");
    const retriedRecord = records[2];
    retriedRecord?.options.onload?.();
    assert.equal(engine.getSnapshot().loadStatuses["kick"], "ready");
    assert.equal(engine.playSound("kick"), true);
  });
});
