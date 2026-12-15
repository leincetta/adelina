import localFont from "next/font/local";

/**
 * MyHand: Leandro's own handwriting, made into a font. It stands in for real
 * handwritten notes (phone photos in the Figma "Handwriting" section) until
 * there is one for a spot, and writes the notes over photos.
 */
export const myHand = localFont({
  src: "../app/fonts/MyHand-Regular.woff2",
  variable: "--font-hand",
  weight: "400",
  display: "swap",
});
