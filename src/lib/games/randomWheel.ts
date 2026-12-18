export interface WheelSlice {
  id: string;
  label: string;
  color: string;
}

export interface WheelPreset {
  id: string;
  name: string;
  slices: WheelSlice[];
}

export const WHEEL_COLORS = [
  "#BEF43E",
  "#818CF8",
  "#38BDF8",
  "#F97316",
  "#F43F5E",
  "#FBBF24",
  "#22C55E",
  "#A78BFA",
];

export const WHEEL_PRESETS: WheelPreset[] = [
  {
    id: "dilemmas",
    name: "Bizarre Dilemmas",
    slices: [
      { id: "d1", label: "Speak only in rhymes 10m", color: "#BEF43E" },
      { id: "d2", label: "Trade seats with opponent", color: "#818CF8" },
      { id: "d3", label: "Play next game left-handed", color: "#38BDF8" },
      { id: "d4", label: "Tell an honest weird fact", color: "#F97316" },
      { id: "d5", label: "Double stakes next round", color: "#F43F5E" },
      { id: "d6", label: "No blinking 25 seconds", color: "#FBBF24" },
      { id: "d7", label: "Pick friend's next challenge", color: "#22C55E" },
      { id: "d8", label: "Bonus +1 Free Spin", color: "#A78BFA" },
    ],
  },
  {
    id: "games",
    name: "What to Play Next?",
    slices: [
      { id: "g1", label: "Aim Trainer", color: "#BEF43E" },
      { id: "g2", label: "Sudoku Master", color: "#38BDF8" },
      { id: "g3", label: "Shadow Runner", color: "#A78BFA" },
      { id: "g4", label: "Stack Tower", color: "#F97316" },
      { id: "g5", label: "Memory Duel", color: "#F43F5E" },
      { id: "g6", label: "Alien Escape", color: "#22C55E" },
    ],
  },
  {
    id: "party",
    name: "Party Challenges",
    slices: [
      { id: "p1", label: "10-Second Trivia Blitz", color: "#818CF8" },
      { id: "p2", label: "Rapid Typing Sprint", color: "#38BDF8" },
      { id: "p3", label: "Best Impression Vote", color: "#FBBF24" },
      { id: "p4", label: "Two Truths, One Lie", color: "#BEF43E" },
      { id: "p5", label: "Draw Blindfolded 20s", color: "#F43F5E" },
      { id: "p6", label: "Winner Chooses Next Mode", color: "#22C55E" },
    ],
  },
];

/**
 * Given the wheel rotation angle in degrees (top pointer = 0 deg, clockwise spin),
 * compute which slice index is directly beneath the top pointer.
 */
export function resolveWheelWinner(angleDeg: number, slices: WheelSlice[]): number {
  if (slices.length === 0) return -1;
  const norm = ((angleDeg % 360) + 360) % 360;
  // Pointer is at top (-90 deg in SVG coords), wheel rotates clockwise by angleDeg,
  // so the slice angle beneath pointer is (360 - norm) % 360.
  const pointerRel = (360 - norm) % 360;
  const sliceSpan = 360 / slices.length;
  return Math.floor(pointerRel / sliceSpan) % slices.length;
}
