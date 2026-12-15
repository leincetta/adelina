export type FlavorCategory = "classic" | "experimental";

export interface Flavor {
  _id: string;
  name: string;
  slug: string;
  category: FlavorCategory;
  shortDescription: string;
  longDescription: string;
  finishingTouch: string;
  heroImageUrl?: string;
  galleryImageUrls?: string[];
  isFeatured: boolean;
  isPlaceholder?: boolean;
}

export interface StorySettings {
  homepageTagline: string;
  homepageSubline?: string;
  heroImageUrl?: string;
  heroVideoUrl?: string;
  ctaHeading: string;
  storyHeading: string;
  storyIntro?: string;
  storyBody: string[];
  storyImageUrl?: string;
  chefName: string;
  welcomeEmailSubject: string;
  welcomeEmailBody: string;
  isPlaceholder?: boolean;
}

/** A live shop listing. Lives entirely in Notion — edited directly there, not in Sanity. */
export interface PintDrop {
  notionPageId: string;
  flavorName: string;
  quantityAvailable: number;
  price: number;
  pickupWindows: string[];
  deliveryAvailable: boolean;
}

/** A line in the shopping cart. Carries enough of its own data (image included) to render the cart panel without re-fetching. */
export interface CartItem {
  pintDropId: string;
  flavorName: string;
  price: number;
  quantity: number;
  quantityAvailable: number;
  pickupWindows: string[];
  deliveryAvailable: boolean;
  heroImageUrl?: string;
}

export type StoryDisplayFont = "mint-display" | "mint";
export type StoryMotif = "layers" | "citrus" | "cups" | "scoop" | "title";

/** Each story picks its own colors and headline type. Hex colors only. */
export interface StoryTheme {
  background: string;
  foreground: string;
  accent: string;
  /** Optional second color: the other flavor in the two-cups motif, or the cherry on the scoop motif. */
  secondary?: string;
  display: StoryDisplayFont;
  motif: StoryMotif;
}

export interface StoryChapter {
  label?: string;
  heading?: string;
  /** Paragraphs separated by blank lines. */
  body: string;
  imageUrl?: string;
  imageCaption?: string;
}

/** A flavor as it appeared in one story, with what was different that time. */
export interface StoryFlavorLink {
  flavor: Flavor;
  note?: string;
}

export interface Story {
  _id: string;
  title: string;
  slug: string;
  date: string;
  /** Shown instead of the date when a story spans a time, e.g. "Summers in Villa Adelina". */
  dateLabel?: string;
  place?: string;
  dek: string;
  people: { name: string; role?: string }[];
  heroImageUrl?: string;
  chapters: StoryChapter[];
  pullQuote?: string;
  /** The small detail that pricks you (Barthes' punctum). One line. Shown in the story and on the About tower. */
  punctum?: string;
  /** The same punctum in Spanish, shown next to the English on the home page. */
  punctumEs?: string;
  inside: { name: string; detail?: string }[];
  flavors: StoryFlavorLink[];
  tasteHeading?: string;
  tasteBody?: string;
  theme: StoryTheme;
  isPlaceholder?: boolean;
}
