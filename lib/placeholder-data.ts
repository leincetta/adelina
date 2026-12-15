import type { Flavor, Story, StorySettings } from "./types";

/**
 * Local fallback content. Used whenever Sanity isn't configured yet, or a
 * query comes back empty, so the site never ships blank. Mirrors the
 * documents `scripts/seed.ts` pushes into a real Sanity dataset.
 */

export const placeholderFlavors: Flavor[] = [
  {
    _id: "placeholder-zabaione",
    name: "Sambayón",
    slug: "zabaione",
    category: "classic",
    shortDescription:
      "Egg yolk and Marsala, whipped until it's somewhere between custard and memory.",
    longDescription:
      "This is the one that started it. Egg yolks and sugar cooked slow over Marsala wine until they turn into something that isn't quite custard and isn't quite anything else — then folded cold into the base. It tastes the way a good toast feels: warm, a little boozy, meant to be shared. Every Argentine kitchen has a version of this. Ours just happens to be frozen.",
    finishingTouch: "Amarena cherry, always.",
    isFeatured: true,
    isPlaceholder: true,
  },
  {
    _id: "placeholder-chocolate",
    name: "Fondente",
    slug: "chocolate",
    category: "classic",
    shortDescription: "Dark chocolate, cocoa-forward, no apologies.",
    longDescription:
      "70% cocoa, melted and worked into the base until it sets dense and matte, more like a good bar of chocolate than a milkshake. No vanilla hiding behind it, no sugar rush up front — just chocolate doing the one thing it's supposed to do. We serve it a few degrees warmer than the rest of the case so it stays soft enough to fold onto a spoon.",
    finishingTouch: "Flaky sea salt.",
    isFeatured: true,
    isPlaceholder: true,
  },
  {
    _id: "placeholder-pistachio",
    name: "Pistachio",
    slug: "pistachio",
    category: "classic",
    shortDescription: "Slow-roasted pistachio, green the way it should actually be — not from food coloring.",
    longDescription:
      "Real pistachio gelato is never neon. Ours comes from pistachios we roast and grind ourselves, low and slow, until the oil starts to show through. It's earthy before it's sweet, a little savory at the edges, and it's the flavor that tells you whether a gelato shop actually knows what it's doing.",
    finishingTouch: "Toasted pistachio dust.",
    isFeatured: true,
    isPlaceholder: true,
  },
  {
    _id: "placeholder-fior-di-latte",
    name: "Fior di Latte",
    slug: "fior-di-latte",
    category: "classic",
    shortDescription: "Cream and milk, nothing to hide behind — the flavor everyone judges the rest by.",
    longDescription:
      "No mix-ins, no fruit, no chocolate — just cream, milk, and sugar, balanced until it tastes like the best version of itself. It's the flavor we use to test a new batch of base before anything else gets added to it. Simple isn't the same as easy.",
    finishingTouch: "A thread of good olive oil and flaky salt.",
    isFeatured: false,
    isPlaceholder: true,
  },
  {
    _id: "placeholder-fig-port",
    name: "Fig & Port",
    slug: "fig-and-port",
    category: "experimental",
    shortDescription: "Roasted figs, reduced tawny port, and enough time for both to slow down.",
    longDescription:
      "Figs roasted until they collapse, folded through a base steeped with tawny port reduced down to almost nothing but flavor. It's dark, a little grown-up, closer to what you'd want after dinner with the lights low than anything you'd hand a kid at a birthday party. This one's for the adults in the room.",
    finishingTouch: "Reduced port wine glaze.",
    isFeatured: true,
    isPlaceholder: true,
  },
  {
    _id: "placeholder-peanut-dulce",
    name: "Peanut Butter & Dulce de Leche",
    slug: "peanut-butter-dulce-de-leche",
    category: "experimental",
    shortDescription: "An American classic meets an Argentine one, and neither backs down.",
    longDescription:
      "Roasted peanut butter, swirled hard through housemade dulce de leche cooked down until it's dark and slightly burnt at the edges — the way my mother liked it best. It's the flavor that gets the most texts the next morning. Salty, sweet, a little nostalgic no matter which side of the equator you grew up on.",
    finishingTouch: "Torn peanut brittle.",
    isFeatured: true,
    isPlaceholder: true,
  },
  {
    _id: "placeholder-rum-banana",
    name: "Rum-Caramelized Banana",
    slug: "rum-caramelized-banana",
    category: "experimental",
    shortDescription: "Bananas caramelized hard in brown sugar and dark rum, right to the edge of burnt.",
    longDescription:
      "We caramelize the bananas in brown sugar and dark rum until the pan almost goes too far — that's the point where it tastes like something. Blended into the base while it's still warm, so you get soft ribbons of caramelized fruit instead of a uniform banana flavor. Tastes like the last night of a trip you didn't want to end.",
    finishingTouch: "Burnt rum caramel drizzle.",
    isFeatured: false,
    isPlaceholder: true,
  },
  {
    _id: "placeholder-lemon-sorbet",
    name: "Lemon Sorbet",
    slug: "lemon-sorbet",
    category: "classic",
    shortDescription: "Lemons, water and sugar. The flavor Adelina is named after.",
    longDescription:
      "Every summer in Villa Adelina we picked lemons from my grandfather's tree and turned them into sorbet. This is that sorbet. Fresh juice, squeezed the day it's made. Sharp first, then sweet. No dairy, no eggs, nothing to hide behind.",
    finishingTouch: "Fresh lemon zest.",
    isFeatured: false,
    isPlaceholder: true,
  },
  {
    _id: "placeholder-passion-fruit-sorbet",
    name: "Passion Fruit Sorbet",
    slug: "passion-fruit-sorbet",
    category: "classic",
    shortDescription: "Passion fruit, water and sugar. Bright, sour, and dairy-free.",
    longDescription:
      "Unsweetened passion fruit pulp, water and sugar. That's it. It comes out sharp and tropical, with a sweetness that lands a second later. No dairy, so everyone at the table can have some.",
    finishingTouch: "Served on its own.",
    isFeatured: false,
    isPlaceholder: true,
  },
  {
    _id: "placeholder-blackberry-gelato",
    name: "Blackberry Gelato",
    slug: "blackberry-gelato",
    category: "classic",
    shortDescription: "Blackberries cooked, blended and strained into a milk and cream base.",
    longDescription:
      "Blackberries warmed just long enough to open up, blended and strained of every seed. Then folded into a milk and cream base right before churning. Deep purple, a little tart, very smooth.",
    finishingTouch: "Served on its own.",
    isFeatured: false,
    isPlaceholder: true,
  },
  {
    _id: "placeholder-mascarpone-gelato",
    name: "Mascarpone Gelato",
    slug: "mascarpone-gelato",
    category: "classic",
    shortDescription: "Mascarpone whisked into a milk and cream base. A cheese, frozen.",
    longDescription:
      "The base is milk, cream and a little sugar, pasteurized slow. Then the mascarpone goes in cold, after the heat, so it keeps its taste. It comes out thick and soft, somewhere between cheesecake and fresh cream.",
    finishingTouch: "Served on its own.",
    isFeatured: false,
    isPlaceholder: true,
  },
];

export const placeholderStory: StorySettings = {
  homepageTagline: "Gelato is the excuse.",
  homepageSubline: "Small-batch, Brooklyn-made, meant to be shared.",
  ctaHeading: "Bring Adelina to your table.",
  storyHeading: "A flavor story from Buenos Aires to Brooklyn.",
  storyIntro:
    "Everyone has a flavor that takes them somewhere. This is where mine started, and where it landed.",
  storyBody: [
    "Leandro Incetta grew up in Buenos Aires between two kitchens: his mother's Spanish side and his father's Italian one, both loud, both certain they were right about everything, both usually cooking at the same time. Gelato wasn't dessert in that house — it was the thing that showed up at the end of every party, in your hand instead of on a plate, passed between people who'd already had a little too much wine to bother with spoons of their own.",
    "Twelve years ago he moved to the U.S. and kept cooking, eventually training under chef Morgan Morano and learning gelato the way it's actually made — slow, small-batch, obsessive about the base long before anyone thinks about flavor. What came out the other side wasn't a translation of an Argentine or Italian classic. It was something else: familiar enough to trigger a memory, unfamiliar enough to make new ones.",
    "Adelina is that project. Not a shop, not a menu — a batch of gelato made by hand in Brooklyn, built for the moments where good food and good company blur into the same thing. A spoon passed to the person next to you at a party. Something cold and a little indulgent, held like a drink, on a warm night with people you actually want to be around.",
    "Every flavor here has a story behind it, usually one that starts with someone's childhood and ends with a version of it that only makes sense as gelato. That's the whole idea.",
  ],
  chefName: "Leandro Incetta",
  welcomeEmailSubject: "You're in — welcome to the Pint Club",
  welcomeEmailBody:
    "You're in.\n\nHere's what that means:\n\nYou hear first. Every pint drop lands in this inbox a day before it opens in the shop. Small batches go fast, so that day matters.\n\nYou taste what's next. New flavors from my kitchen, before anyone else. Tell me which one should be the next drop.\n\nNo spam, just drops. Leave anytime.\n\n— Adelina",
  isPlaceholder: true,
};

/**
 * Placeholder stories link flavors by slug; queries.ts resolves them against
 * whatever flavors exist (Sanity or placeholder). Mirrors scripts/seed.mjs.
 */
export type PlaceholderStory = Omit<Story, "flavors"> & {
  flavors: { slug: string; note?: string }[];
};

export const placeholderStories: PlaceholderStory[] = [
  {
    _id: "placeholder-story-adelina-sandwich",
    title: "Ice Cream Sandwich, Five Flights Up",
    slug: "adelina-sandwich",
    date: "2026-11-26",
    place: "A fifth-floor studio in Brooklyn",
    dek: "A birthday visit, a few kitchen tests and a Friendsgiving up five flights of stairs. How an ice cream sandwich came out of a friendship.",
    people: [
      { name: "Pepita & Guido", role: "Co-dreamers. They did the marketing." },
      { name: "Luciana", role: "Kitchen tests" },
      { name: "Cata & Juan Miguel", role: "Hosts. Cata took the photos." },
    ],
    chapters: [
      {
        label: "August",
        heading: "A birthday visit",
        body: "On my birthday I went to see Pepita and Guido. I brought sambayón and chocolate for them to taste.\n\nWe sat in their kitchen and talked about making ice cream together. Not a business plan. Just the idea of making something with friends.\n\nA week later the idea had a shape. Ice cream sandwiches.",
      },
      {
        label: "October",
        heading: "Picking it back up",
        body: "Then life got busy. The idea waited in the freezer.\n\nAt the end of October we came back to it. Same kitchen. Same excitement. Now with a date to aim for.",
      },
      {
        label: "November 21",
        heading: "Tests in their kitchen",
        body: "We ran tests with Luciana in Pepita and Guido's kitchen. A sandwich asks different things from gelato than a cup does.\n\nIt has to hold between two cookies. It can't melt the second you pick it up. It has to bite clean.\n\nSo the peanut gelato got firmer and denser. The dulce de leche went in the middle, as a thin layer, so it wouldn't slide. The cookie stays soft even frozen, so everything gives at the same time when you bite.",
      },
      {
        label: "November 26",
        heading: "Friendsgiving, five floors up",
        body: "Friendsgiving was at Cata and Juan Miguel's studio. It rained. It was windy. The elevator was broken.\n\nWe carried the freezer up five flights of stairs. Friends helped. Pepita and Guido did the marketing. Every sandwich was wrapped like a block of butter.\n\nCata took the photos. That's how we remember it now.",
      },
    ],
    pullQuote: "It wasn't a launch. It was a dinner with friends where something new got passed around the table.",
    punctum: "The elevator was broken, so we carried the freezer up five floors.",
    punctumEs: "El ascensor estaba roto, así que subimos el freezer cinco pisos.",
    inside: [
      { name: "Peanut gelato", detail: "Natural peanut butter. Firmer than usual, so it holds between the cookies." },
      { name: "Dulce de leche", detail: "Repostero, in a 2 mm layer right in the middle." },
      { name: "Chocolate cookie", detail: "Soft and gluten-free. Baked short so it stays tender frozen." },
      { name: "The wrapper", detail: "Foil-lined paper, folded like a block of butter." },
    ],
    flavors: [
      {
        slug: "peanut-butter-dulce-de-leche",
        note: "The sandwich version. Denser and firmer, with the dulce de leche as a thin layer in the middle instead of a swirl.",
      },
    ],
    tasteHeading: "Want to taste what we shared?",
    tasteBody: "I make the Adelina Sandwich in small batches, for your table or your next gathering. Tell me when and how many, and I'll make a batch for you.",
    theme: {
      background: "#ffd92e",
      foreground: "#241b14",
      accent: "#ff7eb6",
      display: "mint-display",
      motif: "layers",
    },
    isPlaceholder: true,
  },
  {
    _id: "placeholder-story-el-limonero",
    title: "Lemon Sorbet from Grandpa’s Tree",
    slug: "el-limonero",
    date: "2025-04-01",
    dateLabel: "Summers in Villa Adelina",
    place: "Villa Adelina, Buenos Aires",
    dek: "My grandfather's lemon tree, the summers we turned it into sorbet, and why this whole thing carries the name of his town.",
    people: [
      { name: "Marcial \u201cMarci\u201d Vicente", role: "My grandfather. Tuy, 1925 \u2013 Villa Adelina, 2022. Keeper of the quinta." },
      { name: "Mamá", role: "She told me what happened to the tree." },
    ],
    chapters: [
      {
        label: "Tuy, 1925 \u2192 Villa Adelina",
        heading: "The quinta",
        body: "My grandfather Marci was born in Tuy, Spain, in 1925. He made his life in Villa Adelina, the town in Buenos Aires where I was born and raised.\n\nHe built a home there. For himself, for his family, and for me. Behind the house was his quinta. Vegetables he grew. Fruit trees he planted over the years. And a lemon tree.",
      },
      {
        label: "Every summer",
        heading: "Sorbet summers",
        body: "The lemon tree stood in the back like a guard. Twisted and generous. Every summer its branches bent low with bright yellow fruit.\n\nWe picked the lemons together. The skins were rough. The smell was sharp and clean. His hand, calloused and warm, guided mine.\n\nThen the kitchen filled with the hum of the ice cream machine. Sour juice turned into something frozen and sweet. It tasted like sun and laughter.",
      },
      {
        label: "November 2022",
        heading: "The tree remembered",
        body: "In his last days, his mind was clouded. But he kept talking about the quinta. About needing to go back. He tried to get out of bed to return to his garden.\n\nAfter he was gone, my mom told me about the tree. Its glossy leaves turned dusty. Its branches drooped. It withered slowly, as if it missed him too.",
      },
      {
        label: "Now, Brooklyn",
        heading: "One batch at a time",
        body: "I live far from that yard now. But every summer I make sorbet. Sometimes berries. Sometimes peaches. Mostly lemon.\n\nWhen I zest the peel, the smell fills my kitchen. For a moment I'm a kid again, standing next to him.\n\nThat's why Adelina carries the name of his town. A flavor can hold a person. This one holds my grandfather, our home and those summers.",
      },
    ],
    pullQuote: "Te veo, te sueño, y te extraño.",
    punctum: "His hand, calloused and warm, guiding mine to the lemons.",
    punctumEs: "Su mano, áspera y tibia, guiando la mía hacia los limones.",
    inside: [
      { name: "Lemons", detail: "Fresh juice, squeezed the day it's made." },
      { name: "Water & sugar", detail: "Plus a little dextrose and a pinch of stabilizer, so it scoops smooth." },
      { name: "Nothing else", detail: "No dairy. No eggs. Just the lemon." },
    ],
    flavors: [
      {
        slug: "lemon-sorbet",
        note: "The original. Same idea as the summers in the quinta, now churned on a Musso Pola in Brooklyn.",
      },
    ],
    tasteHeading: "Want a taste of those summers?",
    tasteBody: "I make lemon sorbet in small batches. Ask for one for your table. And if there's a tree, a person or a flavor you miss, tell me about it. That could be the next story.",
    theme: {
      background: "#ff8a1f",
      foreground: "#241b14",
      accent: "#ffd92e",
      display: "mint",
      motif: "citrus",
    },
    isPlaceholder: true,
  },
  {
    _id: "placeholder-story-sala",
    title: "Passion Fruit and Blackberry for a Table of Strangers",
    slug: "sala",
    date: "2026-12-13",
    place: "Juliana's home, Brooklyn",
    dek: "Eleven people at one table, most of them strangers. Juliana's way of bringing people together, and the two flavors I'm bringing.",
    people: [
      { name: "Juliana", role: "Host. She started Sala to bring new people to the same table." },
    ],
    chapters: [
      {
        label: "Late November",
        heading: "A message after Friendsgiving",
        body: "Some friends of Juliana's tried the sandwiches at Friendsgiving. A few days later she wrote to me on Instagram.\n\nShe wanted to know who was behind the ice cream. We set up a video coffee.",
      },
      {
        label: "December 7",
        heading: "What Sala is",
        body: "Sala started about a month and a half ago. Juliana opens her home to around ten people. There's no activity. No program. Just food, conversation and people who don't know each other yet.\n\nThe first ten people who answer her email get a seat. That way it's not only her friends. This Sunday, seven of the eleven have never been to her place.\n\nShe invited me to the Christmas potluck. As a guest, not as a vendor. And she asked if I'd bring ice cream.",
      },
      {
        label: "This week",
        heading: "Two flavors, two cups",
        body: "Two flavors, so everyone has something. A passion fruit sorbet with no dairy, for anyone who can't have it. And a blackberry gelato, the berries cooked and strained of every seed.\n\nJuliana also told me about helado de paila, the ice cream from Ecuador that's stirred by hand in a big pan set over ice. And about taxo, a fruit I'd never heard of. You can't find it in New York.",
      },
      {
        label: "Sunday, 2pm",
        heading: "To be continued",
        body: "This chapter happens on Sunday. Eleven people. Two pints of each flavor. About two scoops each.\n\nWhen the afternoon winds down, I'll ask Juliana to tell her helado de paila story on camera. It will live here too.",
      },
    ],
    punctum: "Seven of the eleven had never been to her place.",
    punctumEs: "Siete de los once nunca habían estado en su casa.",
    inside: [
      { name: "Passion fruit sorbet", detail: "Unsweetened passion fruit pulp, water and sugar. No dairy." },
      { name: "Blackberry gelato", detail: "Blackberries cooked, blended and strained, folded into milk and cream." },
      { name: "Two pints each", detail: "About two scoops for every guest. One flavor per cup." },
    ],
    flavors: [
      { slug: "passion-fruit-sorbet", note: "First batch. Made dairy-free so everyone at the table can have some." },
      { slug: "blackberry-gelato", note: "First batch. Seeds strained out so it stays smooth." },
    ],
    tasteHeading: "Want these at your table?",
    tasteBody: "Both flavors come in small batches. Ask for a pint, or bring Adelina to your own gathering.",
    theme: {
      background: "#6b2fd6",
      foreground: "#fff4e2",
      accent: "#ff8a1f",
      secondary: "#ff7eb6",
      display: "mint-display",
      motif: "cups",
    },
    isPlaceholder: true,
  },
  {
    _id: "placeholder-story-brooklyn-dop",
    title: "Lemon and Prosecco, a Toast to Pride",
    slug: "brooklyn-dop",
    date: "2026-06-13",
    place: "Brooklyn DOP, Park Slope",
    dek: "A pizzeria that wanted flavors that feel Italian. A lemon sorbet, their prosecco on tap and a pinch of Tajín. Sold out at Brooklyn Pride.",
    people: [
      { name: "Tommy", role: "Owner of Brooklyn DOP. He opened his kitchen to Adelina." },
    ],
    chapters: [
      {
        label: "Spring",
        heading: "An open kitchen",
        body: "Tommy owns Brooklyn DOP, a pizzeria in Park Slope. He gave me the chance to bring my gelato into his kitchen.\n\nHis idea was simple. Flavors that feel truly Italian.",
      },
      {
        label: "The idea",
        heading: "A cocktail, as a scoop",
        body: "I proposed a sgroppino. It's a classic Italian lemon cocktail. Lemon sorbet and prosecco, blended until smooth, light and bubbly.\n\nSomewhere between a drink and a dessert. Good after a heavy meal. Good to sip slowly.\n\nThe prosecco came from their tap.",
      },
      {
        label: "My twist",
        heading: "Tajín on top",
        body: "Then I added something of mine. Tajín on top. I found it on my trips to Mexico.\n\nSour, sweet and dry, all at once. It makes everything click.\n\nIn the kitchen we just called it Lemonchamp.",
      },
      {
        label: "Brooklyn Pride",
        heading: "Gone in three hours",
        body: "We tested it at the Brooklyn Pride Parade. It sold out in under three hours.\n\nThe soul of Italy, a little of Mexico, and an Argentine making it. On the streets of Brooklyn.",
      },
    ],
    pullQuote: "Somewhere between a cocktail and a dessert.",
    punctum: "A pinch of Tajín on a cup of lemon and prosecco.",
    punctumEs: "Una pizca de Tajín sobre un vaso de limón y prosecco.",
    inside: [
      { name: "Lemon sorbet", detail: "The same recipe as the lemon tree. Fresh juice, squeezed the day it's made." },
      { name: "Prosecco", detail: "From Brooklyn DOP's tap, blended in right before serving." },
      { name: "Tajín", detail: "Chili, lime and salt, sprinkled on top." },
    ],
    flavors: [
      {
        slug: "lemon-sorbet",
        note: "Blended with prosecco and served in a cup with Tajín on top. Same sorbet, a different night.",
      },
    ],
    tasteHeading: "Want a sgroppino at your table?",
    tasteBody: "I make the lemon sorbet in small batches. Bring the prosecco, and I'll bring the rest.",
    theme: {
      background: "#ff5c5c",
      foreground: "#241b14",
      accent: "#ffd92e",
      display: "mint-display",
      motif: "citrus",
    },
    isPlaceholder: true,
  },
  {
    _id: "placeholder-story-creative-cafe",
    title: "Sambayón, Passed Around the Creative Cafe",
    slug: "creative-cafe",
    date: "2026-07-24",
    place: "Creative Cafe, Brooklyn",
    dek: "A dinner at my place, a project called the Creative Cafe, and the afternoon I learned what I like most about gelato: the people eating it.",
    people: [
      { name: "Charlotte & Abigail", role: "They started the Creative Cafe." },
    ],
    chapters: [
      {
        label: "July 2",
        heading: "A long dinner",
        body: "I met Charlotte and Abigail over dinner at my place. Sushi, wine and gelato.\n\nWe talked for hours. About their project, the Creative Cafe. About Adelina.\n\nIt felt like the beginning of something.",
      },
      {
        label: "July",
        heading: "The checklist",
        body: "They invited me to bring gelato to one of their events. I made a list and checked every line.\n\nStickers. Napkins. Spoons. Cups. Scoops. A cooler. Amarenas, and a little spoon just for them.\n\nThe flavor was sambayón. Egg yolks, sugar and Marsala, cooked slow. The one that started it all.",
      },
      {
        label: "July 24",
        heading: "Behind the stand",
        body: "A friend helped me set up the stand and serve. It was fun. Everything went well.\n\nPeople came for a scoop and stayed to talk. They told me about their own flavors. The ones from home. The ones they miss.",
      },
      {
        label: "That night",
        heading: "What I learned",
        body: "I got home tired and clear.\n\nI like the social part of gelato. I don't want to only make pints and hand them over. I want to be there when people eat them.\n\nThat's how I learn. By connecting. This is where Adelina's stories started.",
      },
    ],
    pullQuote: "I like it when people tell me their stories. That's how I learn.",
    punctum: "A little spoon, just for the amarenas.",
    punctumEs: "Una cucharita, solo para las amarenas.",
    inside: [
      { name: "Sambayón", detail: "Egg yolks, sugar and Marsala, cooked slow and folded into the base." },
      { name: "Amarenas", detail: "Dark Italian cherries in syrup, one on every cup." },
      { name: "A stand", detail: "Cups, spoons, napkins, stickers and a cooler. Everything on the list." },
    ],
    flavors: [
      {
        slug: "zabaione",
        note: "Served by the cup at the Creative Cafe, with an amarena on top.",
      },
    ],
    tasteHeading: "Want a stand at your event?",
    tasteBody: "I bring the gelato, the cups and the cherries. You bring the people. Tell me about your event.",
    theme: {
      background: "#ff7eb6",
      foreground: "#241b14",
      accent: "#ffd92e",
      secondary: "#ff5c5c",
      display: "mint-display",
      motif: "scoop",
    },
    isPlaceholder: true,
  },
  {
    _id: "placeholder-story-metro-cheese-club",
    title: "Mascarpone Joins the Cheese Club",
    slug: "metro-cheese-club",
    date: "2026-08-15",
    place: "NY Metro Cheese Club, Ridgewood",
    dek: "A night of cheese lovers in Ridgewood. So I brought a cheese, frozen: mascarpone gelato, churned that morning.",
    people: [],
    chapters: [
      {
        label: "August 15, morning",
        heading: "Churning mascarpone",
        body: "The NY Metro Cheese Club was meeting that night in Ridgewood. A room full of people who love cheese.\n\nSo I brought a cheese. As gelato.\n\nI spent the morning churning mascarpone gelato.",
      },
      {
        label: "The recipe",
        heading: "After the heat",
        body: "The base is milk, cream and sugar, pasteurized slow.\n\nThe mascarpone goes in after, when the base has cooled down. Whisked in until there are no lumps. That way it keeps its fresh, milky taste.\n\nIt comes out thick and soft. Somewhere between cheesecake and fresh cream.",
      },
      {
        label: "That night",
        heading: "A room of cheese people",
        body: "I showed up with the gelato and a scoop. People tasted, asked, came back.\n\nI met new people that night. Some of them follow Adelina now.",
      },
      {
        label: "Next time",
        heading: "What I'd bring",
        body: "Every event teaches me something.\n\nA QR code, so people can find Adelina later. My own table. And a portable freezer, because dry ice packs are a pain.\n\nWe live and we learn.",
      },
    ],
    pullQuote: "It's a cheese club. So I brought a cheese.",
    punctum: "A scoop of mascarpone in a room full of cheese.",
    punctumEs: "Una bocha de mascarpone en un salón lleno de quesos.",
    inside: [
      { name: "Mascarpone", detail: "About one part in ten of the mix, whisked in after pasteurizing." },
      { name: "Milk & cream", detail: "Whole milk and heavy cream, for a rich, soft base." },
      { name: "A little patience", detail: "The mix rests overnight in the fridge before churning." },
    ],
    flavors: [
      {
        slug: "mascarpone-gelato",
        note: "First batch outside my kitchen. Churned the same morning.",
      },
    ],
    tasteHeading: "Want this one at your table?",
    tasteBody: "Mascarpone gelato comes in small batches. Ask for a pint, or for a stand at your next gathering.",
    theme: {
      background: "#7cc8ff",
      foreground: "#241b14",
      accent: "#fff4e2",
      display: "mint",
      motif: "scoop",
    },
    isPlaceholder: true,
  },
];
