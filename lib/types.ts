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
