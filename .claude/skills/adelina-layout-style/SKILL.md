---
name: adelina-layout-style
description: Adelina's visual layout style for any page of the site - circular photos in varied sizes that never cut a face, tilted titles, falling fruit, a clear lane for words, adaptive menu labels. Use whenever building or changing a page, a new story, a new flavor, or any layout on the Adelina website, so every page looks like the same brand.
---

# Adelina layout style

Every page of the Adelina site follows these rules: the home, each story, each
flavor, and anything new. When you build a page, reuse the components named
here instead of drawing your own; when a rule and a request clash, ask Leandro.

## Photos

- **Circles.** Photos that fall in a rain are cut into circles (`Ph` with
  `round`, which `Rain` already does). The Villa Adelina timeline is the one
  exception: old family photos keep their true shape.
- **Faces come first.** A crop never cuts a face. `scripts/faces.mjs` (run by
  every Notion sync) finds the faces with Apple's Vision and stores each
  photo's `focus`; `Ph` centers the circle on it. A photo with faces never
  runs off the edge of the screen, and fruit falls *behind* photos, never over
  a face. If you add a new way of cropping, pass `focus` through.
- **Varied, big sizes, for impact.** Circles come in clearly different sizes
  (four steps, up to as big as the room beside the words allows). Photos
  without faces may run off the screen's edge.
- **Always shown whole.** No reveal, wipe or fade-in on photos: they're fully
  visible at every point of the scroll.
- **As they are.** No filters, no frames, no Polaroid borders.
- **Even pace.** Spread photos evenly down a page, about two per screen of
  scrolling (`dealByWeight` in `lib/figma-photos.ts`). A part that's about
  someone or something specific gets its own Notion heading (like *Me* and
  *People* on the Homepage) and only those photos.

- **Phones show photos too.** On a phone the words take the whole width, so
  photos can't sit beside them: they come after the words, as big circles
  stacked left and right down the screen (`PhonePhotos` in `Rain.tsx`, which
  every `Rain` with a lane adds by itself), held still and close to the
  words, with no empty screens between. Never just hide them on phones.

## Words

- **Never under a photo.** Paragraphs and titles sit in a clear lane down the
  middle (`lane={[27, 73]}` on `Rain`); photos and fruit drift on both sides.
  Check with an overlap scan before calling a layout done.
- **Tilted titles.** Titles lean 3-4.5 degrees, alternating left and right
  (`Part`'s `tilt`, the story cards in `StoryScatter`, the giant words in
  `GelatoIs`). Paragraphs stay straight, to read.
- **Giant single words** for statements: one word as wide as the screen, then
  a short plain paragraph under it, nothing small in between.
- **Type is black.** Red (`--color-cherry`) only for the logo, the shop badge
  and form errors. Three sizes only: display, body, small.
- **Menu and corner labels adapt.** They're black, and each turns light by
  itself while what's under it is dark (`lib/backdrop-tone.ts`, read by
  `Header`). Mark new floating labels with `data-adapt`.
- **The logo** goes home; on the home page it scrolls back to the top.

## Fruit

- Fruit cut-outs fall through every rain: the story's or flavor's own fruit
  (its deck), never a candy color. Homepage rains ask for more
  (`extraFruit`); fruit stays on the sides. **Phones have no falling fruit.**
- **One real scale for every object.** Each cut-out has its real size in its
  name (`· 11cm`, the longest side) and is drawn with one shared centimeter
  (`CM` in `lib/figma-photos.ts`): a banana is always bigger than a lemon, a
  lemon than a cup of gelato, a cup than a blackberry. Never resize one object
  on its own to fit a space: move it, let it run off the screen's edge, or
  leave it out.

## Dark parts

- A part can go dark for a change of mood (the Villa Adelina origin): wrap it
  in `.night` and everything inside turns black with white type; the menu
  labels follow by themselves.

## Before you finish a page

1. Scroll it on desktop and on a phone (375 wide).
2. Run an overlap scan: no photo or fruit touches any paragraph or title.
3. Check every circle with a person in it shows their face.
4. Check the menu labels can be read at every point of the scroll.
