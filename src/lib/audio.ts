// Lightweight Web Audio sound generator (0 external assets, instant zero-latency feedback)

const MUTE_KEY = "bored_sound_muted";
const HAPTICS_KEY = "bored_haptics_disabled";
const SFX_KEY = "bored.sfx.enabled";
const MUSIC_KEY = "bored.music.enabled";
const SFX_VOL_KEY = "bored.sfx.volume";
const CHAT_VOL_KEY = "bored.chat.volume";

class SoundFX {
  private volume = 100;
  private sfxVolume = 100;
  private chatVolume = 85;
  private sfxEnabled = true;
  private musicEnabled = true;
  private outputs = new WeakMap<AudioContext,GainNode>();
  private active = new Set<GainNode>();
  private activeOscillators = new Set<OscillatorNode>();
  private lastPlayedAt = new Map<string, number>();

  private canTrigger(tag: string, minGapMs = 34): boolean {
    if (!this.sfxEnabled || this.muted) return false;
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    const prev = this.lastPlayedAt.get(tag) ?? 0;
    if (now - prev < minGapMs) return false;
    this.lastPlayedAt.set(tag, now);
    return true;
  }

  private trackOsc(osc: OscillatorNode): void {
    this.activeOscillators.add(osc);
    osc.onended = () => {
      this.activeOscillators.delete(osc);
    };
  }

  public stopAll(): void {
    for (const osc of this.activeOscillators) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {}
    }
    this.activeOscillators.clear();
  }

  public isSfxEnabled(): boolean {
    this.initFromStorage();
    return this.sfxEnabled;
  }

  public setSfxEnabled(next: boolean): void {
    this.initFromStorage();
    this.sfxEnabled = next;
    try { localStorage.setItem(SFX_KEY, String(next)); } catch {}
    if (!next) this.stopAll();
  }

  public isMusicEnabled(): boolean {
    this.initFromStorage();
    return this.musicEnabled;
  }

  public setMusicEnabled(next: boolean): void {
    this.initFromStorage();
    this.musicEnabled = next;
    try { localStorage.setItem(MUSIC_KEY, String(next)); } catch {}
  }

  public getSfxVolume(): number {
    this.initFromStorage();
    return this.sfxVolume;
  }

  public setSfxVolume(val: number): void {
    this.initFromStorage();
    this.sfxVolume = Math.max(0, Math.min(100, val));
    try { localStorage.setItem(SFX_VOL_KEY, String(this.sfxVolume)); } catch {}
  }

  public getChatVolume(): number {
    this.initFromStorage();
    return this.chatVolume;
  }

  public setChatVolume(val: number): void {
    this.initFromStorage();
    this.chatVolume = Math.max(0, Math.min(100, val));
    try { localStorage.setItem(CHAT_VOL_KEY, String(this.chatVolume)); } catch {}
  }

  public getVolume() { this.initFromStorage();return this.volume; }
  public setVolume(value:number) {
    this.volume = Math.max(0,Math.min(100,value));
    try{localStorage.setItem("bored.volume",String(this.volume))}catch{}
    this.syncOutputs();
  }
  private syncOutputs() {
    for(const gain of this.active){
      if(gain.context.state==="closed")this.active.delete(gain);
      else gain.gain.value=this.muted?0:this.volume/100;
    }
  }
  public output(ctx:AudioContext){
    this.initFromStorage();
    let node=this.outputs.get(ctx);
    if(!node){
      node=ctx.createGain();node.connect(ctx.destination);
      this.outputs.set(ctx,node);this.active.add(node);this.syncOutputs();
    }
    return node;
  }
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private initialized: boolean = false;
  private listeners: Set<(muted: boolean) => void> = new Set();

  private initFromStorage() {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;
    try {
      const saved=Number(localStorage.getItem("bored.volume")??100);
      if(Number.isFinite(saved)&&saved>=0&&saved<=100)this.volume=saved;
      this.muted = localStorage.getItem(MUTE_KEY) === "true";
      this.sfxEnabled = localStorage.getItem(SFX_KEY) !== "false";
      this.musicEnabled = localStorage.getItem(MUSIC_KEY) !== "false";
      const sfxVol = Number(localStorage.getItem(SFX_VOL_KEY) ?? 100);
      if (Number.isFinite(sfxVol) && sfxVol >= 0 && sfxVol <= 100) this.sfxVolume = sfxVol;
      const chatVol = Number(localStorage.getItem(CHAT_VOL_KEY) ?? 85);
      if (Number.isFinite(chatVol) && chatVol >= 0 && chatVol <= 100) this.chatVolume = chatVol;
    } catch {
      this.muted = false;
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    this.initFromStorage();
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    this.initFromStorage();
    return this.muted;
  }

  public setMuted(next: boolean): boolean {
    this.initFromStorage();
    this.muted = next;
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(MUTE_KEY, String(next));
      } catch {}
    }
    this.syncOutputs();
    this.listeners.forEach((cb) => cb(this.muted));
    return this.muted;
  }

  public toggleMute(): boolean {
    this.initFromStorage();
    return this.setMuted(!this.muted);
  }

  public subscribe(listener: (muted: boolean) => void): () => void {
    this.initFromStorage();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public isHapticsEnabled(): boolean {
    if (typeof window === "undefined") return true;
    try {
      return localStorage.getItem(HAPTICS_KEY) !== "true";
    } catch {
      return true;
    }
  }

  public setHapticsEnabled(enabled: boolean): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(HAPTICS_KEY, String(!enabled));
    } catch {}
  }

  public triggerHaptic(pattern: number | number[] = 12) {
    if (!this.isHapticsEnabled()) return;
    if (typeof window !== "undefined" && "navigator" in window && "vibrate" in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {}
    }
  }

  public playClick() {
    this.initFromStorage();
    this.triggerHaptic(10);
    if (!this.canTrigger("click", 28)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      this.trackOsc(osc);
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = "sine";
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.04);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);

      osc.connect(gain);
      gain.connect(this.output(ctx));

      osc.start(now);
      osc.stop(now + 0.04);
    } catch {}
  }

  public playFlip() {
    this.initFromStorage();
    this.triggerHaptic(12);
    if (!this.canTrigger("flip", 36)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      this.trackOsc(osc);
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = "triangle";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.08);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

      osc.connect(gain);
      gain.connect(this.output(ctx));

      osc.start(now);
      osc.stop(now + 0.08);
    } catch {}
  }

  public playSuccess() {
    this.initFromStorage();
    this.triggerHaptic([18, 25, 22]);
    if (!this.canTrigger("success", 80)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        this.trackOsc(osc);
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.08);

        gain.gain.setValueAtTime(0.22, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.08 + 0.24);

        osc.connect(gain);
        gain.connect(this.output(ctx));

        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.24);
      });
    } catch {}
  }

  public playCorrect() {
    this.playSuccess();
  }

  public playWin() {
    this.initFromStorage();
    this.triggerHaptic([25, 40, 30, 40, 45]);
    if (!this.canTrigger("win", 120)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        this.trackOsc(osc);
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.09);

        gain.gain.setValueAtTime(0.24, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.09 + 0.34);

        osc.connect(gain);
        gain.connect(this.output(ctx));

        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.34);
      });
    } catch {}
  }

  public playError() {
    this.initFromStorage();
    this.triggerHaptic([30, 20, 20]);
    if (!this.canTrigger("error", 60)) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      this.trackOsc(osc);
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(120, now + 0.14);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);

      osc.connect(gain);
      gain.connect(this.output(ctx));

      osc.start(now);
      osc.stop(now + 0.14);
    } catch {}
  }

  public playIncorrect() {
    this.playError();
  }

  public playDrop() {
    this.initFromStorage();
    this.triggerHaptic(14);
    if (this.muted) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.connect(gain);
      gain.connect(this.output(ctx));
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {}
  }

  public playTurnChime() {
    this.initFromStorage();
    this.triggerHaptic(14);
    if (this.muted) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.connect(gain);
      gain.connect(this.output(ctx));
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {}
  }

  private playTone(
    tag: string,
    freqs: number[],
    stepSec: number,
    durSec: number,
    type: OscillatorType,
    peakGain: number,
    minGapMs = 90
  ) {
    this.initFromStorage();
    if (!this.canTrigger(tag, minGapMs)) return;
    const volScale = this.sfxVolume / 100;
    if (volScale <= 0) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        this.trackOsc(osc);
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, now + i * stepSec);
        gain.gain.setValueAtTime(Math.max(0.01, peakGain * volScale), now + i * stepSec);
        gain.gain.exponentialRampToValueAtTime(0.005, now + i * stepSec + durSec);
        osc.connect(gain);
        gain.connect(this.output(ctx));
        osc.start(now + i * stepSec);
        osc.stop(now + i * stepSec + durSec);
      });
    } catch {}
  }

  public playJoin() {
    this.playTone("join", [440, 587.33], 0.06, 0.14, "sine", 0.14, 180);
  }

  public playLeave() {
    this.playTone("leave", [440, 329.63], 0.06, 0.14, "sine", 0.12, 180);
  }

  public playMessage() {
    if (this.chatVolume <= 0) return;
    const scale = this.chatVolume / 100;
    this.playTone("chat", [660], 0, 0.07, "sine", 0.09 * scale, 160);
  }

  public playNearGuess() {
    this.triggerHaptic(12);
    this.playTone("near", [523.25, 587.33], 0.06, 0.12, "triangle", 0.15, 140);
  }

  public playTick(urgent = false) {
    this.playTone(
      urgent ? "tick-urgent" : "tick",
      [urgent ? 920 : 620],
      0,
      urgent ? 0.09 : 0.045,
      urgent ? "triangle" : "sine",
      urgent ? 0.14 : 0.06,
      750
    );
  }

  public playReaction() {
    this.playTone("reaction", [698.46, 880], 0.04, 0.09, "sine", 0.1, 220);
  }
}

export const sound = new SoundFX();
