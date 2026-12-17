// Lightweight Web Audio sound generator (0 external assets, instant zero-latency feedback)

const MUTE_KEY = "bored_sound_muted";
const HAPTICS_KEY = "bored_haptics_disabled";

class SoundFX {
  private volume = 100;
  private outputs = new WeakMap<AudioContext,GainNode>();
  private active = new Set<GainNode>();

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
    } catch {
      this.muted = false;
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    this.initFromStorage();
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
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
    if (this.muted) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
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
    if (this.muted) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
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
    if (this.muted) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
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
    if (this.muted) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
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
    if (this.muted) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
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
}

export const sound = new SoundFX();
