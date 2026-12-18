import { Howl, Howler } from "howler";
import {
  type ActiveVoice,
  type SoundLoadStatus,
  type SoundPadConfig,
  MAX_CONCURRENT_VOICES,
  clampVolume,
  computeEffectiveVolume,
  enforcePolyphonyCap,
  formatAudioLoadError,
} from "./soundboard";

export interface HowlLike {
  play(spriteOrId?: string | number): number;
  stop(id?: number): this;
  volume(vol: number, id?: number): this | number;
  loop(loop: boolean, id?: number): this | boolean;
  unload(): void;
  state(): "unloaded" | "loading" | "loaded";
}

export interface HowlOptionsLike {
  src: string[];
  volume?: number;
  loop?: boolean;
  preload?: boolean;
  onload?: () => void;
  onloaderror?: (id: number, error: unknown) => void;
  onplay?: (id: number) => void;
  onend?: (id: number) => void;
  onstop?: (id: number) => void;
  onplayerror?: (id: number, error: unknown) => void;
}

export type HowlFactory = (options: HowlOptionsLike) => HowlLike;

export interface SoundboardSnapshot {
  loadStatuses: Record<string, SoundLoadStatus>;
  errorMessages: Record<string, string>;
  playingCounts: Record<string, number>;
  loopingIds: Record<string, boolean>;
  volumes: Record<string, number>;
  masterVolume: number;
  muted: boolean;
  totalActiveVoices: number;
  readyCount: number;
  errorCount: number;
  totalCount: number;
  lastPlayedId: string | null;
  lastNotice: string | null;
}

function defaultHowlFactory(options: HowlOptionsLike): HowlLike {
  return new Howl({
    src: options.src,
    volume: options.volume,
    loop: options.loop,
    preload: options.preload ?? true,
    onload: options.onload,
    onloaderror: options.onloaderror,
    onplay: options.onplay,
    onend: options.onend,
    onstop: options.onstop,
    onplayerror: options.onplayerror,
  });
}

export class SoundboardAudioEngine {
  private readonly sounds: SoundPadConfig[];
  private readonly soundMap = new Map<string, SoundPadConfig>();
  private readonly howlFactory: HowlFactory;
  private readonly maxVoices: number;
  private readonly syncGlobalMute: (muted: boolean) => void;

  private howls = new Map<string, HowlLike>();
  private loadStatuses: Record<string, SoundLoadStatus> = {};
  private errorMessages: Record<string, string> = {};
  private volumes: Record<string, number> = {};
  private loopingIds: Record<string, boolean> = {};
  private activeVoices: ActiveVoice[] = [];
  private masterVolume = 0.85;
  private muted = false;
  private lastPlayedId: string | null = null;
  private lastNotice: string | null = null;
  private disposed = false;
  private listeners = new Set<(snapshot: SoundboardSnapshot) => void>();

  constructor(
    sounds: SoundPadConfig[],
    options: {
      howlFactory?: HowlFactory;
      maxVoices?: number;
      initialMasterVolume?: number;
      initialMuted?: boolean;
      syncGlobalMute?: (muted: boolean) => void;
    } = {}
  ) {
    this.sounds = sounds;
    this.howlFactory = options.howlFactory ?? defaultHowlFactory;
    this.maxVoices = options.maxVoices ?? MAX_CONCURRENT_VOICES;
    this.masterVolume = clampVolume(options.initialMasterVolume ?? 0.85);
    this.muted = Boolean(options.initialMuted);
    this.syncGlobalMute =
      options.syncGlobalMute ??
      ((nextMuted: boolean) => {
        try {
          Howler.mute(nextMuted);
        } catch {
          // Safe in non-DOM test environments
        }
      });

    for (const item of sounds) {
      this.soundMap.set(item.id, item);
      this.loadStatuses[item.id] = "loading";
      this.volumes[item.id] = clampVolume(item.defaultVolume);
      this.loopingIds[item.id] = false;
    }
  }

  public init(): void {
    if (this.disposed) return;
    this.syncGlobalMute(this.muted);
    for (const item of this.sounds) {
      this.createHowlForSound(item);
    }
    this.emit();
  }

  private createHowlForSound(item: SoundPadConfig): HowlLike {
    const existing = this.howls.get(item.id);
    if (existing) {
      try {
        existing.stop();
        existing.unload();
      } catch {
        // ignore cleanup error
      }
      this.howls.delete(item.id);
    }

    this.loadStatuses[item.id] = "loading";
    delete this.errorMessages[item.id];

    const effectiveVol = computeEffectiveVolume(
      this.volumes[item.id] ?? item.defaultVolume,
      this.masterVolume,
      this.muted
    );

    const instance = this.howlFactory({
      src: [item.file],
      volume: effectiveVol,
      loop: Boolean(this.loopingIds[item.id]),
      preload: true,
      onload: () => {
        if (this.disposed) return;
        this.loadStatuses[item.id] = "ready";
        delete this.errorMessages[item.id];
        this.emit();
      },
      onloaderror: (_id, err) => {
        if (this.disposed) return;
        this.loadStatuses[item.id] = "error";
        const msg = formatAudioLoadError(item.name, item.file, err);
        this.errorMessages[item.id] = msg;
        this.lastNotice = msg;
        this.removeVoicesForSound(item.id);
        this.emit();
      },
      onend: (playbackId) => {
        if (this.disposed) return;
        // Looping voices keep running until stopped explicitly
        if (this.loopingIds[item.id]) return;
        this.removeVoice(item.id, playbackId);
        this.emit();
      },
      onstop: (playbackId) => {
        if (this.disposed) return;
        this.removeVoice(item.id, playbackId);
        this.emit();
      },
      onplayerror: (playbackId, err) => {
        if (this.disposed) return;
        this.removeVoice(item.id, playbackId);
        const msg = `Playback blocked or unsupported for "${item.name}" (${String(err ?? "audio error")}). Tap again to unlock audio.`;
        this.errorMessages[item.id] = msg;
        this.lastNotice = msg;
        this.emit();
      },
    });

    if (instance.state() === "loaded") {
      this.loadStatuses[item.id] = "ready";
    }

    this.howls.set(item.id, instance);
    return instance;
  }

  private removeVoice(soundId: string, playbackId: number): void {
    this.activeVoices = this.activeVoices.filter(
      (v) => !(v.soundId === soundId && v.playbackId === playbackId)
    );
  }

  private removeVoicesForSound(soundId: string): void {
    this.activeVoices = this.activeVoices.filter((v) => v.soundId !== soundId);
  }

  public playSound(soundId: string): boolean {
    if (this.disposed) return false;
    const item = this.soundMap.get(soundId);
    if (!item) return false;

    if (this.loadStatuses[soundId] === "error") {
      this.lastNotice =
        this.errorMessages[soundId] ??
        formatAudioLoadError(item.name, item.file, "unavailable");
      this.emit();
      return false;
    }

    let howl = this.howls.get(soundId);
    if (!howl) {
      howl = this.createHowlForSound(item);
    }

    const isLooping = Boolean(this.loopingIds[soundId]);
    // Avoid stacking duplicate looping voices of the same pad on accidental double-tap
    if (isLooping && this.activeVoices.some((v) => v.soundId === soundId)) {
      this.stopSound(soundId);
      return false;
    }

    const effectiveVol = computeEffectiveVolume(
      this.volumes[soundId] ?? item.defaultVolume,
      this.masterVolume,
      this.muted
    );

    howl.volume(effectiveVol);
    howl.loop(isLooping);

    const playbackId = howl.play();
    this.lastPlayedId = soundId;
    this.lastNotice = null;

    const nextVoices: ActiveVoice[] = [
      ...this.activeVoices,
      {
        soundId,
        playbackId,
        startedAt: Date.now(),
        looping: isLooping,
      },
    ];

    const { kept, evicted } = enforcePolyphonyCap(nextVoices, this.maxVoices);
    this.activeVoices = kept;

    for (const oldVoice of evicted) {
      const oldHowl = this.howls.get(oldVoice.soundId);
      try {
        oldHowl?.stop(oldVoice.playbackId);
      } catch {
        // ignore stop errors on evicted voice
      }
      this.lastNotice = `Polyphony limit (${this.maxVoices} active sounds) reached — stopped oldest voice to prevent overload.`;
    }

    this.emit();
    return true;
  }

  public stopSound(soundId: string): void {
    const howl = this.howls.get(soundId);
    if (howl) {
      try {
        howl.stop();
      } catch {
        // ignore
      }
    }
    this.removeVoicesForSound(soundId);
    this.emit();
  }

  public stopAll(): void {
    for (const howl of this.howls.values()) {
      try {
        howl.stop();
      } catch {
        // ignore
      }
    }
    this.activeVoices = [];
    this.lastNotice = null;
    this.emit();
  }

  public retrySound(soundId: string): void {
    const item = this.soundMap.get(soundId);
    if (!item || this.disposed) return;
    this.createHowlForSound(item);
    this.emit();
  }

  public setSoundVolume(soundId: string, volume: number): void {
    const nextVol = clampVolume(volume);
    this.volumes[soundId] = nextVol;
    const howl = this.howls.get(soundId);
    if (howl) {
      howl.volume(computeEffectiveVolume(nextVol, this.masterVolume, this.muted));
    }
    this.emit();
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = clampVolume(volume);
    for (const item of this.sounds) {
      const howl = this.howls.get(item.id);
      if (howl) {
        howl.volume(
          computeEffectiveVolume(
            this.volumes[item.id] ?? item.defaultVolume,
            this.masterVolume,
            this.muted
          )
        );
      }
    }
    this.emit();
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    this.syncGlobalMute(nextMuted);
    for (const item of this.sounds) {
      const howl = this.howls.get(item.id);
      if (howl) {
        howl.volume(
          computeEffectiveVolume(
            this.volumes[item.id] ?? item.defaultVolume,
            this.masterVolume,
            this.muted
          )
        );
      }
    }
    this.emit();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public toggleLoop(soundId: string): boolean {
    const next = !this.loopingIds[soundId];
    this.loopingIds[soundId] = next;

    const howl = this.howls.get(soundId);
    if (howl) {
      howl.loop(next);
    }

    this.activeVoices = this.activeVoices.map((v) =>
      v.soundId === soundId ? { ...v, looping: next } : v
    );

    this.emit();
    return next;
  }

  public clearNotice(): void {
    this.lastNotice = null;
    this.emit();
  }

  public getSnapshot(): SoundboardSnapshot {
    const playingCounts: Record<string, number> = {};
    let readyCount = 0;
    let errorCount = 0;

    for (const item of this.sounds) {
      playingCounts[item.id] = 0;
      const status = this.loadStatuses[item.id];
      if (status === "ready") readyCount += 1;
      else if (status === "error") errorCount += 1;
    }

    for (const voice of this.activeVoices) {
      playingCounts[voice.soundId] = (playingCounts[voice.soundId] ?? 0) + 1;
    }

    return {
      loadStatuses: { ...this.loadStatuses },
      errorMessages: { ...this.errorMessages },
      playingCounts,
      loopingIds: { ...this.loopingIds },
      volumes: { ...this.volumes },
      masterVolume: this.masterVolume,
      muted: this.muted,
      totalActiveVoices: this.activeVoices.length,
      readyCount,
      errorCount,
      totalCount: this.sounds.length,
      lastPlayedId: this.lastPlayedId,
      lastNotice: this.lastNotice,
    };
  }

  public subscribe(listener: (snapshot: SoundboardSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const howl of this.howls.values()) {
      try {
        howl.stop();
        howl.unload();
      } catch {
        // ignore cleanup errors
      }
    }
    this.howls.clear();
    this.activeVoices = [];
    this.listeners.clear();
  }
}
