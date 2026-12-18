export type ButtonEndingId = "impatient" | "secret-wait" | "rebel" | "tactician" | "overclock";

export interface ButtonStage {
  prompt: string;
  buttonLabel: string;
  subtext: string;
  dodgeOnHover?: boolean;
  decoys?: string[];
  revealWaitSecretMs?: number;
}

export const BUTTON_STAGES: ButtonStage[] = [
  { prompt: "Do not press the red button.", buttonLabel: "DO NOT PRESS", subtext: "Seriously. Hands off." },
  { prompt: "I explicitly asked you not to press it.", buttonLabel: "Still Red", subtext: "Zero willpower detected." },
  { prompt: "Okay, that click set off the curiosity sensor.", buttonLabel: "Click Again?", subtext: "Please show restraint." },
  { prompt: "Wait — if you stop clicking right now, nothing breaks.", buttonLabel: "Press Anyway", subtext: "Or hold still for 6s..." , revealWaitSecretMs: 6000},
  { prompt: "Now you're testing my security perimeter.", buttonLabel: "Catch Me", subtext: "Target evasive protocol armed.", dodgeOnHover: true },
  { prompt: "Multiple decoy switches activated!", buttonLabel: "Real Button", subtext: "Pick carefully — wrong decoys reset combo.", decoys: ["Self Destruct", "Open Hatch", "Snack Dispenser"] },
  { prompt: "Reactor core approaching comedic overload.", buttonLabel: "STOP CLICKING", subtext: "Or don't press anything for 6s to stabilize.", revealWaitSecretMs: 6000 },
  { prompt: "System lock bypassed! Final override armed.", buttonLabel: "DETONATE CONFIDENCE", subtext: "Last chance before Total Overclock." },
];

export const BUTTON_ENDINGS: Record<ButtonEndingId, { title: string; summary: string; bonusScore: number }> = {
  impatient: {
    title: "Trigger Happy",
    summary: "Clicked straight into a decoy trap without reading instructions.",
    bonusScore: 40,
  },
  "secret-wait": {
    title: "Zen Master (Secret Ending)",
    summary: "Actually resisted pressing the button for 6 full seconds!",
    bonusScore: 150,
  },
  rebel: {
    title: "Certified Rebel",
    summary: "Pushed every single forbidden button all the way to stage 8.",
    bonusScore: 120,
  },
  tactician: {
    title: "Decoy Detective",
    summary: "Dodged every trap and captured the real moving override button.",
    bonusScore: 130,
  },
  overclock: {
    title: "Total Overclock",
    summary: "Finished the full sequence under 20 seconds!",
    bonusScore: 160,
  },
};
