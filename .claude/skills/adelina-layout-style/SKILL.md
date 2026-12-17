---
name: adelina-layout-style
description: Adelina's visual layout style for any page of the site - an almost still, tightly packed masonry of photos in their own shapes mixed with bright gelato-colored circles whose cut-outs spill over the edge, straight type, nothing touching, ample space, adaptive menu labels. Use whenever building or changing a page, a new story, a new flavor, or any layout on the Adelina website, so every page looks like the same brand.
---

# Adelina layout style

Every page of the Adelina site follows these rules: the home, each story, each
flavor, and anything new. When you build a page, reuse the components named
here instead of drawing your own; when a rule and a request clash, ask Leandro.

## The layout: a loose masonry (Leandro, 2026-12-15)

- **Like a scrapbook, packed like a puzzle.** After its opening, every page
  is a masonry (`Pile` in `components/mood/Pile.tsx`): three columns on a wide
  screen, two on a tablet, one on a phone. Tiles fit together like Tetris
  pieces (Leandro's collage references, 2026-12-15): small gaps (3vw), only a
  slight stagger, photos and circles nearly as wide as their column, and no
  big holes of nothing. Columns are dealt by each tile's measured height, so
  they fill up together. Build tiles with
  `photoTile`, `cutoutTile`, `wordTile` and `partTile` (`PileTiles.tsx`);
  Stories and Flavors use `StoryScatter`, which is a `Pile` of cards
  (`round` on Flavors: every card a circle, photos too, sized by what it
  holds: biggest with the flavor's own image or cut-out, medium with a fruit,
  smallest with only its color).
- **Almost still: a teeny drift.** Nothing falls, bounces or pushes (physics
  and falling fruit were tried and dropped). But as you scroll, each column of
  a pile drifts a few pixels at its own speed (`DRIFT` in `Pile.tsx`, at most
  ~26px over a screen), and every bright circle and its cut-out drift apart a
  little (circle 6px, cut-out −12px, `nudge` in `Motion.tsx`), so the thing
  seems to hover just off its circle. Whole columns move, never single tiles,
  so the gaps never shrink. Phones' single column stays still; reduced motion
  stills everything. Keep it that small: felt more than seen.
- **No repeats near each other.** The same flavor shouldn't show twice in a
  row: the home ends on the Blackberry scoop, so the Blackberry close-up sits
  up with FOOD instead.
- **Stories is a modular grid** (`StoryIndex`): square cells, 6 across on
  desktop, 4 on tablets, 2 on phones, and one even gap wide enough for heavy
  photos to breathe (4vw, 20px on phones). Each card takes whole cells across
  and down, picked from its photo's shape (very wide photo, wide module; tall
  photo, tall module) and its weight (the newest is biggest, then a rhythm of
  small and medium). Photos are never cropped (Leandro turned that down):
  each sits whole in its module, bottom left, as big as fits; the leftover is
  cream. The module is picked so the photo fills at least 80% of it. Each card
  takes, from the modules that suit it, the one landing in the earliest free
  spot; a neighbor grows into a hole only if its photo still fills 80%;
  otherwise the cell stays cream as breathing room.
  Captions under each, at the menu's size (`text-small`, medium): title, date.
  Tried and turned down on the way: Sadti's sparse scatter, a tammeva bento
  with uneven column ends, Readymag's one-shape cells.
- **Big words break the grid.** On the home, the words (NOW, FOOD, PEOPLE,
  LEANDRO) are not tiles in the masonry: each is a row of its own, edge to
  edge, the word repeated as a chain (FOOD FOOD FOOD…) that slides sideways as
  you scroll, the next one the other way (`WordChain`; the scroll drives it,
  it never moves on its own, still for reduced motion). Under it the
  chapter's face: its best photo big (38vw, full width on phones) with the
  hook beside it at body size, swapping sides word to word, then a wide run
  of many small photos with lots of room (`Pile small`: 5 columns, 3 on
  tablets, 2 on phones; `WordBreak`). Few words, each carrying more: NOW holds
  joy and summer, FOOD is joy not candy. HOME is the line that opens the
  Villa Adelina story ("Home is Villa Adelina"), with Argentina in its first
  stop; that sideways ride slides two pixels per pixel scrolled, so it stays
  short. People photos go under PEOPLE.
- **Inner pages are calm, titled by a chain.** Stories, Flavors, Shop and
  Contact are contained grids (the more a visitor has to decide or act on a
  page, the more contained it is); only the home and each story page are
  loose masonry. Each opens with its name as a `WordChain` h1 (STORIES
  STORIES…), the intro under it at body size.
- **A flavor is a short journey.** Its page keeps the top (name, what it
  tastes like, nutrition, Plan your gelato), then its Story (where it comes
  from), then "How it's made": the steps from the "## Making" section of its
  recipe page in Notion, one photo or video each with its caption as the line,
  numbered, in an even row (3 / 2 / 1 across), read in order, not a masonry.
- **One giant logo, once.** The home opens with the Adelina logo, black, at
  70% of the screen's width over the old site's video (`FullWord` with no word, the
  logo itself is the header's). Scrolling, it shrinks into its place up top
  and turns red as it lands. Nothing else on the site is that big.

## Photos

- **Their own shape.** Photos keep their real aspect ratio: rectangles,
  never cropped into circles (`Ph` with `ratioOf(photo)`), except on the
  Flavors page, where every card is a circle.
- **As they are.** No filters, no frames, no Polaroid borders, no reveal or
  fade-in: fully visible at every point of the scroll.
- **Faces come first.** Wherever a crop happens, it never cuts a face.
  `scripts/faces.mjs` (run by every Notion sync) stores each photo's `focus`;
  pass it through.
- **Phones show photos too**, in the single column, between the words.

## Circles with cut-outs

- **Bright circles among the rectangles.** One cut-out on a bright gelato
  circle after every third photo (`cutoutTile`), in the boldest gelato colors
  (passion fruit, blackberry, lemon, fig, zabaione, pistachio).
- **Spilling over the edge.** The cut-out is never quite inside its circle:
  part of it breaks out past the edge (up and right, down and left, over the
  top), so the circles feel alive. The tile's padding leaves room for it, so
  it never reaches the next tile.
- **Heavy things settle, light things float** (Leandro, 2026-12-15). Think of
  the weight: something heavy rests on its circle's base, its own bottom
  edge just under it so the base is covered, but not hanging far below and a
  little smaller than the circle (84-90%); the circle sits behind and above it. Heavy
  means dark and solid (the sandwich, a bar of chocolate, a bowl of
  blackberries) or the gelato itself served in something (a bowl, a ramekin,
  a sandwich: any flavor's own cut-out). Light things (a banana, a lemon, a
  leaf, cherries) float, breaking out over the top or the sides.
  `scripts/cutout-weight.mjs` scores every cut-out into `lib/cutout-weight.json`
  (run it after a media sync); `isHeavy()` decides. Look at new cut-outs and
  ask yourself which way they'd fall.
- **Cards without a photo** (Stories, Flavors) are a circle of the flavor's
  gelato color with its own cut-out, or else its fruit, spilling out the same way.
- Cut-outs keep their real size in their name or Notion caption (`· 9cm`, the
  longest side, one shared `CM` in `lib/figma-photos.ts`).

## Words

- **Straight.** No tilted titles or words, anywhere: tilting went with the old
  all-circles look (Leandro, 2026-12-15).
- **Never touched.** Keep at least 12px between any two tiles; a cut-out
  breaking out of its circle stays inside its tile's padding. No image over text,
  except the home's huge logo over its video.
- **Type is black.** Red (`--color-cherry`) only for the logo (black only while it's huge on the home's first screen), the shop badge,
  form errors and the two places on the globe (Villa Adelina and Brooklyn). Three sizes only: display, body, small.
- **Menu and corner labels adapt.** They're black, and each turns light by
  itself while what's under it is dark (`lib/backdrop-tone.ts`, read by
  `Header`). Mark new floating labels with `data-adapt`.
- **The logo** is always visible, on every page, at one modest size (40px
  tall on phones, 48 on tablets, 56 on desktop), in line with the menu. It
  never hides or shrinks on scroll (only the home's giant opening logo shrinks
  into it). It goes home; on the home page it scrolls back to the top.

## Dark parts

- A part can go dark for a change of mood (the Villa Adelina origin): wrap it
  in `.night` and everything inside turns black with white type; the menu
  labels follow by themselves.

## Before you finish a page

1. Scroll it on desktop, a tablet (about 900 wide) and a phone (375 wide).
2. Run an overlap scan: no two tiles come within 12px of each other.
3. Check every photo with a person in it shows their face.
4. Check the menu labels can be read at every point of the scroll.
