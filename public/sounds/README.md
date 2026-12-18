# Soundboard Audio Assets (`public/sounds/`)

All sound files used by the **Bored? Soundboard** live in this folder and are loaded via **Howler.js** (`new Howl({ src: [sound.file] })`).

## Adding or Replacing Sounds
1. Drop your `.mp3`, `.wav`, or `.ogg` file into `public/sounds/` (for example `public/sounds/my-sound.mp3`).
2. Add or edit an entry in [`src/lib/games/soundboard.ts`](../../src/lib/games/soundboard.ts) inside `SOUNDBOARD_SOUNDS`:
   ```ts
   {
     id: "my-sound",
     name: "My Sound",
     category: "arcade",
     file: "/sounds/my-sound.mp3",
     shortcut: "B",
     defaultVolume: 0.8,
     loopable: false,
     iconName: "sparkles",
     accent: "emerald",
   }
   ```
3. Missing or unsupported files are reported safely in the Soundboard UI without crashing playback for the rest of the board.
