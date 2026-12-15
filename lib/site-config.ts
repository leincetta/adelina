export const siteConfig = {
  name: "Adelina",
  tagline: "Small-batch gelato, Brooklyn",
  domain: "adelina.nyc",
  description:
    "Adelina is small-batch gelato by chef Leandro Incetta, made in Brooklyn. Book it for your next dinner, party, or private event.",
  chef: "Leandro Incetta",
  city: "Brooklyn, NY",
  email: "hello@adelinanyc.com",
  instagram: "https://www.instagram.com/adelina.nyc",
  instagramHandle: "@adelina.nyc",
  /**
   * The pint shop. Off until Stripe's live keys and the order emails are set
   * on Vercel: then the Shop link, "Get a pint", the pint banner, /shop and
   * checkout all come back by turning this on.
   */
  shopOpen: false,
} as const;
