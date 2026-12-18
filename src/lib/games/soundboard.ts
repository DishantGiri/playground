/**
 * Soundboard configuration and pure state/audio helper rules.
 *
 * Audio files live in `public/sounds/` and are referenced with `/sounds/...` URLs.
 * To add or customize pads, drop `.mp3`, `.wav`, or `.ogg` files into `public/sounds/`
 * and add entries to `SOUNDBOARD_SOUNDS` below.
 */

export type SoundCategory = "drums" | "synth" | "arcade" | "ambient";

export type SoundIconName =
  | "drum"
  | "disc"
  | "sparkles"
  | "zap"
  | "music"
  | "waves"
  | "radio"
  | "coins"
  | "rocket"
  | "megaphone"
  | "bell"
  | "smile"
  | "trophy"
  | "cloud-rain";

export type SoundAccent =
  | "rose"
  | "orange"
  | "amber"
  | "emerald"
  | "cyan"
  | "violet"
  | "fuchsia"
  | "sky";

export interface SoundPadConfig {
  id: string;
  name: string;
  description: string;
  category: SoundCategory;
  /** Path under `public/sounds/`, e.g. `/sounds/kick.wav` */
  file: string;
  /** Single-key keyboard shortcut displayed on the pad */
  shortcut: string;
  /** Default individual volume in [0, 1] */
  defaultVolume: number;
  /** Whether the pad is suited for seamless looping (loop toggle works on all pads) */
  loopable: boolean;
  iconName: SoundIconName;
  accent: SoundAccent;
}

export type SoundLoadStatus = "loading" | "ready" | "error";

export interface ActiveVoice {
  soundId: string;
  playbackId: number;
  startedAt: number;
  looping: boolean;
}

/** Maximum simultaneous voices allowed before the oldest voice is stopped to prevent audio overload. */
export const MAX_CONCURRENT_VOICES = 8;

export const SOUNDBOARD_CATEGORIES: Array<{
  id: "all" | SoundCategory;
  label: string;
}> = [
  { id: "all", label: "All Sounds" },
  { id: "drums", label: "Drums & Perc" },
  { id: "synth", label: "Lo-Fi & Synth" },
  { id: "arcade", label: "Arcade & FX" },
  { id: "ambient", label: "Chimes & Pads" },
];

export const SOUNDBOARD_SOUNDS: SoundPadConfig[] = [
  // Row 1: Drums & Percussion (1-4)
  {
    id: "kick",
    name: "808 Sub Kick",
    description: "Deep punchy low-end drum hit",
    category: "drums",
    file: "/sounds/kick.wav",
    shortcut: "1",
    defaultVolume: 0.9,
    loopable: false,
    iconName: "drum",
    accent: "rose",
  },
  {
    id: "snare",
    name: "Crisp Snare",
    description: "Snappy studio snare crack",
    category: "drums",
    file: "/sounds/snare.wav",
    shortcut: "2",
    defaultVolume: 0.85,
    loopable: false,
    iconName: "disc",
    accent: "orange",
  },
  {
    id: "hihat",
    name: "Closed Hi-Hat",
    description: "Tight metallic rhythm tick",
    category: "drums",
    file: "/sounds/hihat.wav",
    shortcut: "3",
    defaultVolume: 0.75,
    loopable: false,
    iconName: "sparkles",
    accent: "amber",
  },
  {
    id: "clap",
    name: "Club Handclap",
    description: "Layered crisp studio clap",
    category: "drums",
    file: "/sounds/clap.wav",
    shortcut: "4",
    defaultVolume: 0.8,
    loopable: false,
    iconName: "zap",
    accent: "emerald",
  },

  // Row 2: Lo-Fi & Synth (Q-W-E-R)
  {
    id: "lofi-chord",
    name: "Lo-Fi Chord",
    description: "Warm major-7th electric piano loop",
    category: "synth",
    file: "/sounds/lofi-chord.wav",
    shortcut: "Q",
    defaultVolume: 0.75,
    loopable: true,
    iconName: "music",
    accent: "violet",
  },
  {
    id: "bass-drop",
    name: "Bass Drop",
    description: "Heavy sub-bass downward glide",
    category: "synth",
    file: "/sounds/bass-drop.wav",
    shortcut: "W",
    defaultVolume: 0.85,
    loopable: false,
    iconName: "waves",
    accent: "fuchsia",
  },
  {
    id: "arp-blip",
    name: "Synth Arp",
    description: "Sparkling 4-note synth arpeggio",
    category: "synth",
    file: "/sounds/arp-blip.wav",
    shortcut: "E",
    defaultVolume: 0.75,
    loopable: true,
    iconName: "sparkles",
    accent: "cyan",
  },
  {
    id: "vinyl-beat",
    name: "Lo-Fi Drum Loop",
    description: "Chill 120 BPM dusty groove loop",
    category: "synth",
    file: "/sounds/vinyl-beat.wav",
    shortcut: "R",
    defaultVolume: 0.8,
    loopable: true,
    iconName: "radio",
    accent: "sky",
  },

  // Row 3: Arcade & FX (A-S-D-F)
  {
    id: "coin",
    name: "Arcade Coin",
    description: "Classic 8-bit point pickup chime",
    category: "arcade",
    file: "/sounds/coin.wav",
    shortcut: "A",
    defaultVolume: 0.75,
    loopable: false,
    iconName: "coins",
    accent: "amber",
  },
  {
    id: "powerup",
    name: "Power Up",
    description: "Retro rising bonus arpeggio",
    category: "arcade",
    file: "/sounds/powerup.wav",
    shortcut: "S",
    defaultVolume: 0.8,
    loopable: false,
    iconName: "rocket",
    accent: "emerald",
  },
  {
    id: "laser",
    name: "Laser Zap",
    description: "Sci-fi arcade blaster beam",
    category: "arcade",
    file: "/sounds/laser.wav",
    shortcut: "D",
    defaultVolume: 0.75,
    loopable: false,
    iconName: "zap",
    accent: "cyan",
  },
  {
    id: "airhorn",
    name: "Hype Airhorn",
    description: "Stadium celebratory horn blast",
    category: "arcade",
    file: "/sounds/airhorn.wav",
    shortcut: "F",
    defaultVolume: 0.7,
    loopable: false,
    iconName: "megaphone",
    accent: "rose",
  },

  // Row 4: Chimes & Ambient Pads (Z-X-C-V)
  {
    id: "bell",
    name: "Crystal Bell",
    description: "Pure harmonic chime resonance",
    category: "ambient",
    file: "/sounds/bell.wav",
    shortcut: "Z",
    defaultVolume: 0.75,
    loopable: false,
    iconName: "bell",
    accent: "sky",
  },
  {
    id: "rimshot",
    name: "Ba-Dum-Tss",
    description: "Classic comedy punchline rimshot",
    category: "ambient",
    file: "/sounds/rimshot.wav",
    shortcut: "X",
    defaultVolume: 0.85,
    loopable: false,
    iconName: "smile",
    accent: "orange",
  },
  {
    id: "level-up",
    name: "Level Up",
    description: "Bright victory fanfare chord",
    category: "ambient",
    file: "/sounds/level-up.wav",
    shortcut: "C",
    defaultVolume: 0.8,
    loopable: false,
    iconName: "trophy",
    accent: "violet",
  },
  {
    id: "rain-pad",
    name: "Ambient Shimmer",
    description: "Soft atmospheric synth & rain bed",
    category: "ambient",
    file: "/sounds/rain-pad.wav",
    shortcut: "V",
    defaultVolume: 0.75,
    loopable: true,
    iconName: "cloud-rain",
    accent: "emerald",
  },
];

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, Number(value.toFixed(3))));
}

export function computeEffectiveVolume(
  soundVolume: number,
  masterVolume: number,
  muted: boolean
): number {
  if (muted) return 0;
  return clampVolume(clampVolume(soundVolume) * clampVolume(masterVolume));
}

export function filterSoundsByCategory(
  sounds: SoundPadConfig[],
  category: "all" | SoundCategory,
  searchQuery = ""
): SoundPadConfig[] {
  const q = searchQuery.trim().toLowerCase();
  return sounds.filter((item) => {
    const matchesCategory = category === "all" || item.category === category;
    if (!matchesCategory) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.shortcut.toLowerCase() === q
    );
  });
}

export function findSoundByShortcut(
  sounds: SoundPadConfig[],
  key: string
): SoundPadConfig | undefined {
  const normalized = key.trim().toUpperCase();
  if (!normalized || normalized.length !== 1) return undefined;
  return sounds.find((item) => item.shortcut.toUpperCase() === normalized);
}

/**
 * Enforces the polyphony ceiling when adding a new voice.
 * Prefers evicting the oldest non-looping voice first, falling back to the oldest voice overall.
 */
export function enforcePolyphonyCap(
  voices: ActiveVoice[],
  maxVoices = MAX_CONCURRENT_VOICES
): { kept: ActiveVoice[]; evicted: ActiveVoice[] } {
  if (maxVoices <= 0) {
    return { kept: [], evicted: [...voices] };
  }
  if (voices.length <= maxVoices) {
    return { kept: [...voices], evicted: [] };
  }

  const working = [...voices];
  const evicted: ActiveVoice[] = [];

  while (working.length > maxVoices) {
    let evictIdx = working.findIndex((v) => !v.looping);
    if (evictIdx === -1) {
      evictIdx = 0;
    }
    const [removed] = working.splice(evictIdx, 1);
    if (removed) evicted.push(removed);
  }

  return { kept: working, evicted };
}

export function formatAudioLoadError(
  soundName: string,
  file: string,
  reason?: unknown
): string {
  const detail =
    typeof reason === "string" && reason.trim()
      ? ` (${reason.trim()})`
      : typeof reason === "number"
      ? ` (code ${reason})`
      : "";
  return `Could not load "${soundName}" from ${file}${detail}. Verify the audio file exists in public/sounds/ and uses a supported format (.mp3, .wav, .ogg).`;
}
