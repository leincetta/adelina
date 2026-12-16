export const siteConfig = {
  name: "Adelina",
  tagline: "Small-batch gelato, Brooklyn",
  domain: "adelina.nyc",
  description:
    "Adelina is small-batch gelato by chef Leandro Incetta, made in Brooklyn. Book it for your next dinner, party, or private event.",
  chef: "Leandro Incetta",
  city: "Brooklyn, NY",
  email: "hello@adelinanyc.com",
  /** Where customers' replies to order confirmations and welcome emails go. adelina.nyc has no inbox. */
  replyEmail: "adelinagelato@gmail.com",
  instagram: "https://www.instagram.com/adelina.nyc",
  instagramHandle: "@adelina.nyc",
  /**
   * The pint shop. On since Stripe live keys went on Vercel (Dec 15, 2026).
   * Turning it off hides the Shop link, "Get a pint", the pint banner, /shop and
   * checkout.
   */
  shopOpen: true,
} as const;
