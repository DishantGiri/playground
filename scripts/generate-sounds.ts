import fs from "node:fs";
import path from "node:path";

const SAMPLE_RATE = 44100;
const OUT_DIR = path.join(process.cwd(), "public", "sounds");

function writeWav(filename: string, samples: Float32Array): void {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(path.join(OUT_DIR, filename), buffer);
}

function makeBuffer(seconds: number, fn: (t: number, i: number) => number): Float32Array {
  const length = Math.floor(SAMPLE_RATE * seconds);
  const buf = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    buf[i] = fn(i / SAMPLE_RATE, i);
  }
  // Smooth micro fade-in/out to prevent clicks
  const fadeSamples = Math.min(Math.floor(SAMPLE_RATE * 0.008), Math.floor(length / 8));
  for (let i = 0; i < fadeSamples; i++) {
    const ramp = i / fadeSamples;
    buf[i] *= ramp;
    buf[length - 1 - i] *= ramp;
  }
  return buf;
}

// Deterministic pseudo-noise for crisp snares/claps/hi-hats
function noiseAt(index: number): number {
  const x = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // 1. Punchy 808 Kick
  let phase = 0;
  writeWav(
    "kick.wav",
    makeBuffer(0.45, (t) => {
      const freq = 42 + 125 * Math.exp(-t * 28);
      phase += (2 * Math.PI * freq) / SAMPLE_RATE;
      const env = Math.exp(-t * 8.5);
      return Math.tanh(Math.sin(phase) * 1.4) * env * 0.85;
    })
  );

  // 2. Crisp Snare
  let snarePhase = 0;
  writeWav(
    "snare.wav",
    makeBuffer(0.28, (t, i) => {
      const freq = 135 + 90 * Math.exp(-t * 35);
      snarePhase += (2 * Math.PI * freq) / SAMPLE_RATE;
      const body = Math.sin(snarePhase) * Math.exp(-t * 18) * 0.55;
      const snap = noiseAt(i) * Math.exp(-t * 14) * 0.55;
      return (body + snap) * 0.85;
    })
  );

  // 3. Closed Hi-Hat
  writeWav(
    "hihat.wav",
    makeBuffer(0.11, (t, i) => {
      const metallic =
        Math.sin(2 * Math.PI * 3120 * t) * 0.25 +
        Math.sin(2 * Math.PI * 4680 * t) * 0.25 +
        noiseAt(i) * 0.55;
      return metallic * Math.exp(-t * 42) * 0.7;
    })
  );

  // 4. Club Handclap (multi-burst)
  writeWav(
    "clap.wav",
    makeBuffer(0.32, (t, i) => {
      const bursts =
        (t < 0.014 ? 0.9 : 0) +
        (t >= 0.016 && t < 0.03 ? 0.85 : 0) +
        (t >= 0.032 ? Math.exp(-(t - 0.032) * 14) : 0);
      return noiseAt(i * 3 + 17) * bursts * 0.65;
    })
  );

  // 5. Lo-Fi Major 7th Chord (loopable 2.0s)
  writeWav(
    "lofi-chord.wav",
    makeBuffer(2.0, (t) => {
      const freqs = [261.63, 329.63, 392.0, 493.88]; // Cmaj7
      const wobble = 1 + 0.0025 * Math.sin(2 * Math.PI * 1.5 * t);
      let sum = 0;
      for (const f of freqs) {
        sum += Math.sin(2 * Math.PI * f * wobble * t) * 0.22;
        sum += Math.sin(2 * Math.PI * f * 2 * wobble * t) * 0.05;
      }
      const breath = 0.72 + 0.28 * Math.sin(Math.PI * (t / 2.0));
      return sum * breath * 0.8;
    })
  );

  // 6. Bass Drop
  let bassPhase = 0;
  writeWav(
    "bass-drop.wav",
    makeBuffer(0.85, (t) => {
      const freq = 38 + 52 * Math.exp(-t * 5);
      bassPhase += (2 * Math.PI * freq) / SAMPLE_RATE;
      const env = Math.exp(-t * 2.4);
      return Math.tanh((Math.sin(bassPhase) + 0.3 * Math.sin(bassPhase * 2)) * 1.3) * env * 0.85;
    })
  );

  // 7. Synth Arp Blip
  writeWav(
    "arp-blip.wav",
    makeBuffer(0.64, (t) => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const idx = Math.min(3, Math.floor(t / 0.16));
      const localT = t - idx * 0.16;
      const f = notes[idx];
      const env = Math.exp(-localT * 10);
      return (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t)) * env * 0.65;
    })
  );

  // 8. Lo-Fi Beat Loop (2.0s @ 120 BPM = 1 bar)
  let loopKickPhase = 0;
  writeWav(
    "vinyl-beat.wav",
    makeBuffer(2.0, (t, i) => {
      const beatT = t % 0.5;
      const beatNum = Math.floor(t / 0.5);
      let out = 0;
      // Kick on 0 and 2
      if (beatNum === 0 || beatNum === 2) {
        const kf = 45 + 95 * Math.exp(-beatT * 28);
        loopKickPhase += (2 * Math.PI * kf) / SAMPLE_RATE;
        out += Math.sin(loopKickPhase) * Math.exp(-beatT * 10) * 0.55;
      } else {
        loopKickPhase = 0;
      }
      // Snare on 1 and 3
      if (beatNum === 1 || beatNum === 3) {
        out += noiseAt(i) * Math.exp(-beatT * 18) * 0.38;
      }
      // Soft hi-hat eighth notes
      const eighthT = t % 0.25;
      out += noiseAt(i + 99) * Math.exp(-eighthT * 45) * 0.16;
      // Subtle vinyl pad bed
      out += (Math.sin(2 * Math.PI * 220 * t) + Math.sin(2 * Math.PI * 277.18 * t)) * 0.08;
      return Math.tanh(out) * 0.85;
    })
  );

  // 9. Arcade Coin
  writeWav(
    "coin.wav",
    makeBuffer(0.38, (t) => {
      const freq = t < 0.09 ? 987.77 : 1318.51;
      const env = t < 0.09 ? 0.8 : Math.exp(-(t - 0.09) * 9);
      const sq = Math.sin(2 * Math.PI * freq * t) >= 0 ? 0.5 : -0.5;
      return sq * env * 0.7;
    })
  );

  // 10. Power-Up
  writeWav(
    "powerup.wav",
    makeBuffer(0.55, (t) => {
      const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66];
      const idx = Math.min(notes.length - 1, Math.floor((t / 0.55) * notes.length));
      const f = notes[idx];
      const tri = (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * f * t));
      return tri * Math.exp(-t * 1.5) * 0.75;
    })
  );

  // 11. Laser Zap
  let laserPhase = 0;
  writeWav(
    "laser.wav",
    makeBuffer(0.32, (t) => {
      const freq = 180 + 1350 * Math.exp(-t * 14);
      laserPhase += (2 * Math.PI * freq) / SAMPLE_RATE;
      return Math.tanh(Math.sin(laserPhase) * 1.8) * Math.exp(-t * 8) * 0.75;
    })
  );

  // 12. Hype Airhorn
  writeWav(
    "airhorn.wav",
    makeBuffer(0.65, (t) => {
      const freqs = [349.23, 440, 523.25];
      let sum = 0;
      for (const f of freqs) {
        const saw = 2 * ((f * t) % 1) - 1;
        sum += saw * 0.25;
      }
      const gate = t < 0.14 ? 0.9 : t < 0.18 ? 0.1 : 1.0;
      return Math.tanh(sum * 1.3) * gate * Math.exp(-Math.max(0, t - 0.35) * 5) * 0.75;
    })
  );

  // 13. Crystal Bell
  writeWav(
    "bell.wav",
    makeBuffer(1.1, (t) => {
      const fund = Math.sin(2 * Math.PI * 880 * t) * Math.exp(-t * 2.8);
      const over1 = Math.sin(2 * Math.PI * 1760 * t) * Math.exp(-t * 4.5) * 0.4;
      const over2 = Math.sin(2 * Math.PI * 2637 * t) * Math.exp(-t * 6.5) * 0.2;
      return (fund + over1 + over2) * 0.65;
    })
  );

  // 14. Comedy Rimshot (Ba-Dum-Tss)
  writeWav(
    "rimshot.wav",
    makeBuffer(0.75, (t, i) => {
      let out = 0;
      if (t < 0.12) {
        out += Math.sin(2 * Math.PI * 280 * t) * Math.exp(-t * 26) * 0.6;
        out += noiseAt(i) * Math.exp(-t * 30) * 0.35;
      } else if (t >= 0.14 && t < 0.3) {
        const lt = t - 0.14;
        out += Math.sin(2 * Math.PI * 210 * lt) * Math.exp(-lt * 22) * 0.65;
        out += noiseAt(i) * Math.exp(-lt * 28) * 0.3;
      } else if (t >= 0.32) {
        const lt = t - 0.32;
        out += noiseAt(i) * Math.exp(-lt * 9) * 0.55;
      }
      return out * 0.85;
    })
  );

  // 15. Level Up Fanfare
  writeWav(
    "level-up.wav",
    makeBuffer(0.8, (t) => {
      const steps = [523.25, 659.25, 783.99, 1046.5];
      const idx = Math.min(3, Math.floor(t / 0.15));
      const f = steps[idx];
      const env = idx === 3 ? Math.exp(-(t - 0.45) * 3.5) : 0.85;
      return (
        (Math.sin(2 * Math.PI * f * t) * 0.6 +
          Math.sin(2 * Math.PI * f * 1.5 * t) * 0.15) *
        env *
        0.75
      );
    })
  );

  // 16. Ambient Shimmer Pad (loopable 2.4s)
  writeWav(
    "rain-pad.wav",
    makeBuffer(2.4, (t, i) => {
      const drone =
        Math.sin(2 * Math.PI * 196.0 * t) * 0.22 +
        Math.sin(2 * Math.PI * 293.66 * t) * 0.18 +
        Math.sin(2 * Math.PI * 392.0 * t) * 0.14;
      const rain = noiseAt(i) * 0.08;
      const swell = 0.65 + 0.35 * Math.sin(Math.PI * (t / 2.4));
      return (drone * swell + rain) * 0.85;
    })
  );

  console.log(`Generated ${fs.readdirSync(OUT_DIR).filter((f) => f.endsWith(".wav")).length} WAV sounds in ${OUT_DIR}`);
}

main();
