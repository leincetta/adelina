import type { LoreItem } from "@/components/lore/LoreObject";

/**
 * Which pieces of lore float around each story on the home page. Keyed by
 * story slug. Polaroids and scoops show a block of the story's color until
 * a photo is added (set `image`).
 */
export const STORY_LORE: Record<string, LoreItem[]> = {
  sala: [
    { kind: "berries", depth: "back", x: 78, y: 2, w: 12, rotate: 10 },
    { kind: "spoon", depth: "back", x: 4, y: 14, w: 7, rotate: -28 },
    { kind: "polaroid", depth: "mid", x: 18, y: 4, w: 42, rotate: 4, caption: "Juliana's table" },
    { kind: "scoop", depth: "front", x: 58, y: 48, w: 36, rotate: 6 },
    { kind: "maracuya", depth: "front", x: 6, y: 66, w: 24, rotate: -10 },
  ],
  "adelina-sandwich": [
    { kind: "spoon", depth: "back", x: 82, y: 6, w: 7, rotate: 24 },
    { kind: "polaroid", depth: "back", x: 66, y: 66, w: 24, rotate: -6, caption: "Tests in the kitchen" },
    { kind: "polaroid", depth: "mid", x: 6, y: 4, w: 44, rotate: -4, caption: "Friendsgiving, 5th floor" },
    { kind: "scoop", depth: "front", x: 10, y: 60, w: 32, rotate: -5 },
    { kind: "wrapped-sandwich", depth: "front", x: 46, y: 50, w: 34, rotate: -10 },
  ],
  "metro-cheese-club": [
    { kind: "spoon", depth: "back", x: 86, y: 4, w: 7, rotate: -26 },
    { kind: "cheese", depth: "back", x: 8, y: 10, w: 26, rotate: 8 },
    { kind: "scoop", depth: "mid", x: 36, y: 20, w: 42, rotate: 3 },
    { kind: "polaroid", depth: "front", x: 4, y: 52, w: 32, rotate: -6, caption: "Ridgewood, Aug 15" },
    { kind: "cheese", depth: "front", x: 68, y: 74, w: 22, rotate: -14 },
  ],
  "creative-cafe": [
    { kind: "cherry", depth: "back", x: 70, y: 2, w: 8, rotate: 10 },
    { kind: "spoon", depth: "back", x: 6, y: 66, w: 7, rotate: 30 },
    { kind: "polaroid", depth: "mid", x: 6, y: 6, w: 42, rotate: -5, caption: "Behind the stand" },
    { kind: "scoop", depth: "front", x: 46, y: 46, w: 36, rotate: 6 },
    { kind: "cherry", depth: "front", x: 40, y: 36, w: 11, rotate: -14 },
    { kind: "cherry", depth: "front", x: 84, y: 80, w: 7, rotate: 18 },
  ],
  "brooklyn-dop": [
    { kind: "lemon-slice", depth: "back", x: 80, y: 2, w: 14, rotate: -20 },
    { kind: "prosecco", depth: "mid", x: 10, y: 6, w: 14, rotate: -8 },
    { kind: "polaroid", depth: "mid", x: 44, y: 14, w: 38, rotate: 5, caption: "Brooklyn Pride" },
    { kind: "lemon", depth: "front", x: 4, y: 60, w: 28, rotate: -10 },
    { kind: "scoop", depth: "front", x: 58, y: 62, w: 26, rotate: -6 },
  ],
  "el-limonero": [
    { kind: "lemon-slice", depth: "back", x: 72, y: 6, w: 13, rotate: 10 },
    { kind: "polaroid", depth: "back", x: 68, y: 62, w: 24, rotate: 6, caption: "The lemon tree" },
    { kind: "polaroid", depth: "mid", x: 4, y: 4, w: 44, rotate: -3, caption: "Villa Adelina" },
    { kind: "lemon", depth: "front", x: 36, y: 50, w: 32, rotate: -12 },
    { kind: "lemon-slice", depth: "front", x: 4, y: 66, w: 24, rotate: 16 },
  ],
};

/** For a story without its own lore yet. */
export const DEFAULT_LORE: LoreItem[] = [
  { kind: "spoon", depth: "back", x: 80, y: 8, w: 7, rotate: -24 },
  { kind: "polaroid", depth: "mid", x: 10, y: 8, w: 42, rotate: -4, caption: "" },
  { kind: "scoop", depth: "front", x: 50, y: 48, w: 38, rotate: 5 },
];

export const HERO_LORE: LoreItem[] = [
  { kind: "spoon", depth: "back", x: 88, y: 0, w: 7, rotate: 30 },
  { kind: "berries", depth: "back", x: 4, y: 6, w: 11, rotate: -12 },
  { kind: "scoop", depth: "mid", x: 22, y: 8, w: 62, rotate: -4 },
  { kind: "polaroid", depth: "front", x: 4, y: 52, w: 36, rotate: -7, caption: "Friendsgiving, 5th floor" },
  { kind: "lemon", depth: "front", x: 66, y: 70, w: 26, rotate: 12 },
];
