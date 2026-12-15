import type { Mark } from "@/components/mood/Marked";

/**
 * Stories that show the zine spread, and the stand-in notes drawn over each of
 * its five photos (small, portrait, big; small, big), written in MyHand.
 * Real handwriting laid over a photo in Figma replaces a photo's marks.
 * Only facts already in the story go here.
 */
export const ZINE_MARKS: Record<string, [Mark[], Mark[], Mark[], Mark[], Mark[]]> = {
  sala: [
    // Before
    [
      { x: 50, y: 8, text: "sunday, 2pm", size: 9, rotate: -2 },
      { x: 49, y: 24, w: 42, h: 9, shape: "underline" },
    ],
    // The host
    [
      { x: 10, y: 5, text: "juliana", size: 15, rotate: -3 },
      { x: 34, y: 20, w: 30, h: 26, shape: "arrow-down" },
    ],
    // The table
    [
      { x: 7, y: 6, text: "7 of 11\nnew faces", size: 8, rotate: -4 },
      { x: 22, y: 22, w: 22, h: 20, shape: "arrow-down" },
      { x: 40, y: 40, w: 36, h: 26, shape: "circle" },
    ],
    // The pints
    [
      { x: 56, y: 8, text: "2 + 2", size: 13, rotate: 2 },
      { x: 54, y: 34, w: 36, h: 12, shape: "double" },
    ],
    // Two scoops each
    [
      { x: 55, y: 6, text: "maracuya:\nno dairy!", size: 6.5, rotate: 3 },
      { x: 38, y: 21, w: 18, h: 30, shape: "arrow" },
      { x: 14, y: 50, w: 32, h: 22, shape: "circle" },
    ],
  ],
};
