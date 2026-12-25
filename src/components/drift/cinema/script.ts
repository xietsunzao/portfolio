// What the playback says and shows, all taken from design 2 of batch 313's job log, its brief and Drift Studio's
// own source. Numbers are the run's; tag remarks shorten the run's lines and the log quotes them.

export type Mood = "idle" | "got" | "read" | "think" | "sketch" | "colour" | "look" | "adjust" | "done"
export type NodKind = "yes" | "nod" | "bob"

export interface Hand {
  readonly who: string
  readonly role: string
}

export const HANDS: readonly Hand[] = [
  { who: "Drift", role: "lead, Claude Opus 5.6" },
  { who: "Painter 1", role: "the boot sign detail" },
  { who: "Painter 2", role: "the pickup truck" },
  { who: "Painter 3", role: "the desert floor" },
]

const dots = (y: number, a = 5.7, b = 10.3): string => `M${a} ${y}h0M${b} ${y}h0`

/** Drift's miens (studio/src/canvas/miens.ts): brows, line eyes, dot eyes and mouth as one path each. */
export const FACES: Readonly<Record<Mood, string>> = {
  idle: dots(7.1) + "M5.8 10.2q2.2 1.6 4.4 0",
  got: "M4.3 4.4l2.4-.5M9.3 3.9l2.4.5" + dots(6.9) + "M5.3 9.8q2.7 2.4 5.4 0",
  read: dots(8.1, 5.4, 10.0) + "M6.6 11.2h2.8",
  think: "M4.4 4.3l2.3.4M9.3 4.7l2.3-.4" + dots(6.5, 6.2, 10.6) + "M6.6 10.9h2.8",
  sketch: "M4.6 5.2l2.1.4M11.4 5.2l-2.1.4M4.6 7.3h2.3M9.1 7.3h2.3M6.4 10.5q1.6.8 3.2 0",
  colour: "M4.5 7.5q1.2-1.6 2.4 0M9.1 7.5q1.2-1.6 2.4 0M5.2 9.7q2.8 2.9 5.6 0",
  look:
    "M4.1 6.9a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M8.7 6.9a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0" +
    dots(6.9) +
    "M7.5 11.1h1",
  adjust: "M4.5 4.7l2.3-.7M9.3 5.0l2.2.2" + dots(7.1) + "M6.1 10.7l3.8-.7",
  done: "M4.6 6.9q1.1 1.2 2.2 0M9.2 6.9q1.1 1.2 2.2 0M5.5 9.9q2.5 2.2 5 0",
}

/** The words a cursor tag adds after the name, as Drift's tags do. */
export const WORDS: Readonly<Record<Mood, string>> = {
  got: "setting up",
  read: "reading",
  think: "thinking",
  sketch: "sketching",
  colour: "colouring",
  look: "looking",
  adjust: "adjusting",
  done: "",
  idle: "",
}

/** Drift's nod presets (hands.svelte.ts), in seconds and px. */
export const NOD: Readonly<Record<NodKind, { dur: number; y: number; tilt: number; peaks: number }>> = {
  yes: { dur: 0.82, y: 6.8, tilt: 7.5, peaks: 2 },
  nod: { dur: 0.58, y: 5.8, tilt: 6.2, peaks: 1 },
  bob: { dur: 0.48, y: 4.2, tilt: 4.5, peaks: 1 },
}

export interface Reference {
  readonly subject: string
  readonly title: string
  readonly kind: string
  readonly photo: string
  readonly page: string
  readonly credit: string
}

const WIKI = "https://upload.wikimedia.org/wikipedia/commons/thumb/"

/** What Drift's reference tool fetched: each English Wikipedia article's title, short description and 500 px lead
 *  photo (src/server/reference.rs), found again with the same search. */
export const REFERENCES: readonly Reference[] = [
  {
    subject: "cowboy boot",
    title: "Cowboy boot",
    kind: "High-heeled leather riding boot",
    photo: `${WIKI}f/f1/Cowboy_boots_cropped.png/500px-Cowboy_boots_cropped.png`,
    page: "https://commons.wikimedia.org/wiki/File:Cowboy_boots_cropped.png",
    credit: "Tony Lama, public domain",
  },
  {
    subject: "saguaro",
    title: "Saguaro",
    kind: "Species of cactus in the Sonoran Desert",
    photo: `${WIKI}c/cd/Carnegiea_gigantea_in_Saguaro_National_Park_near_Tucson%2C_Arizona_during_November_%2858%29.jpg/500px-Carnegiea_gigantea_in_Saguaro_National_Park_near_Tucson%2C_Arizona_during_November_%2858%29.jpg`,
    page: "https://commons.wikimedia.org/wiki/File:Carnegiea_gigantea_in_Saguaro_National_Park_near_Tucson,_Arizona_during_November_(58).jpg",
    credit: "WClarke, CC BY-SA 3.0",
  },
  {
    subject: "Neon Museum",
    title: "Neon Museum",
    kind: "Art museum in Las Vegas, Nevada",
    photo: `${WIKI}f/f1/TheNeonMuseumLasVegas1_%28cropped%29.png/500px-TheNeonMuseumLasVegas1_%28cropped%29.png`,
    page: "https://commons.wikimedia.org/wiki/File:TheNeonMuseumLasVegas1_(cropped).png",
    credit: "The Neon Museum, CC BY-SA 2.5",
  },
  {
    subject: "Chevrolet Advance Design",
    title: "Chevrolet Advance Design",
    kind: "Motor vehicle",
    photo: `${WIKI}e/e2/1953_Chevrolet_6100_duallie_in_blue%2C_front_right.jpg/500px-1953_Chevrolet_6100_duallie_in_blue%2C_front_right.jpg`,
    page: "https://commons.wikimedia.org/wiki/File:1953_Chevrolet_6100_duallie_in_blue,_front_right.jpg",
    credit: "Mr.choppers, CC BY-SA 3.0",
  },
]

/** Where each brief points its painter first, in artboard units (4800 by 3200). */
export const REGIONS: readonly (readonly [number, number] | null)[] = [null, [1050, 1500], [3310, 2620], [1600, 2850]]

/** Bench talk among the painters before the lead calls them: Drift Studio's own bench banter (banter.ts).
 *  Each beat is speaker, listener, line and mood. */
export const BENCH: readonly (readonly [number, number, string, Mood])[] = [
  [1, 2, "watching lead strokes", "look"],
  [2, 1, "keeping edges clean", "got"],
  [3, 2, "holding warm tones", "think"],
  [1, 3, "ready for handoff", "got"],
]

export interface Brief {
  readonly ask: string
  readonly quote: string
  readonly move: string
}

/** Each painter's call: the tag remark, the brief's first sentence and the painter's first move on it. */
export const BRIEFS: readonly (Brief | null)[] = [
  null,
  {
    ask: "take the boot sign detail",
    quote: "Detail the hero of the scene: the colossal retired cowboy boot neon sign at left.",
    move: "looking at the boot",
  },
  {
    ask: "take the pickup truck",
    quote:
      "Draw the dusty cream vintage pickup truck parked in the foreground of a desert yard of giant retired neon signs.",
    move: "checking pickup truck",
  },
  {
    ask: "take the desert floor",
    quote: "Draw the desert floor that ties together a yard of giant retired neon signs at sunrise.",
    move: "checking big sagebrush",
  },
]

/** Each painter's report back: the tag remark, the line quoted from its final message and its subtitle. */
export const REPORTS: readonly (readonly [string, string, string] | null)[] = [
  null,
  [
    "done, 41 shapes",
    'It is roughly symmetric, but it fills only about x 440-810 and reads smaller and more modest than the "bold" motif you asked for.',
    "It reads smaller than the bold motif you asked for.",
  ],
  [
    "done, 44 shapes",
    "It reads as a real truck rather than a toy, but the bonnet is a little low.",
    "It reads as a real truck rather than a toy.",
  ],
  ["done, 88 shapes", "I checked it at 900 px and made no fixes after that look.", "I checked it at 900 px."],
]

export const CHAPTERS = ["Concept", "Base", "Briefing", "Painting", "Review", "Gate"] as const

/** A box in artboard units: x0, y0, x1, y1. */
export type Box = readonly [number, number, number, number]

export interface Mark {
  /** The painter whose part the lead flags. */
  readonly p: number
  readonly box: Box
  readonly remark: string
  readonly line: keyof typeof LINES
}

/** What the lead found in the painters' parts after its first look, in the order it noted them. It fixed all three
 *  itself; no painter was called back. */
export const MARKS: readonly Mark[] = [
  { p: 1, box: [470, 560, 790, 1560], remark: "inlay needs replacing", line: "inlay" },
  { p: 2, box: [2650, 2250, 4050, 3000], remark: "cab looks toy-like", line: "toy" },
  { p: 3, box: [980, 2560, 2080, 3010], remark: "sagebrush needs mounds", line: "sage" },
]

export interface Gate {
  readonly flat: string
  readonly weights: string
  /** The gate's own line from the log, for the transcript. */
  readonly text: string
  /** Where the lead looked after this round was saved: look() regions as x, y, width, height. */
  readonly looks: readonly (readonly [number, number, number, number])[]
}

/** The three saved rounds. Each passed edges, colours, hues, anchors, specks and similarity, and warned on flat colour
 *  and line weights. */
export const GATES: readonly Gate[] = [
  {
    flat: "0.40",
    weights: "56 px x8, 40 px x5, 16 px x45, 8 px x40",
    text: "Round 1 of 3 saved. Gate WARN: flat colour 0.40 in the top 16 colours (best sellers 0.6, guess floor 0.45); 4 line weights (56 px x8, 40 px x5, 16 px x45, 8 px x40), darkest L* 12.",
    looks: [
      [3300, 1500, 1500, 1500],
      [0, 1700, 2500, 1500],
      [1800, 550, 1700, 1750],
    ],
  },
  {
    flat: "0.40",
    weights: "56 px x3, 40 px x5, 16 px x45, 8 px x40",
    text: "Round 2 of 3 saved. Gate WARN: flat colour 0.40 in the top 16 colours (best sellers 0.6, guess floor 0.45); 4 line weights (56 px x3, 40 px x5, 16 px x45, 8 px x40), darkest L* 12.",
    looks: [
      [2600, 2250, 1450, 750],
      [250, 300, 1200, 1500],
    ],
  },
  {
    flat: "0.39",
    weights: "56 px x3, 40 px x5, 16 px x45, 8 px x39",
    text: "Round 3 of 3 saved. Gate WARN: flat colour 0.39 in the top 16 colours (best sellers 0.6, guess floor 0.45); 4 line weights (56 px x3, 40 px x5, 16 px x45, 8 px x39), darkest L* 12.",
    looks: [],
  },
]

/** The first call after round 1 was saved: the two sand mounds the lead added in round 2. */
export const ROUND_2_CALL = 37

export const LINES = {
  subjects: "I'll check the real subjects first.",
  artboard: "Laying out the artboard at 4800 by 3200, with the ground strip along the bottom.",
  palette: "A butter-to-apricot sky, a few layered tones for the buttes, and warm sand shades for the ground.",
  split:
    "Splitting the work: one part for the boot, one for the truck, and one for the sand setting, while I take the cup, the cactus, and the struts.",
  inlay: "The boot inlay has an unfortunate shape and needs replacing.",
  toy: "On the truck, the cab is too tall and narrow and looks toy-like, and the bonnet sits low.",
  sage: "The sagebrush clumps should become low mounds reaching the ground.",
  fixes: "I'm going to handle the fixes myself.",
  save: "Next I'll save this first round and then polish the strut-cactus feet, the arrow colour, and the dune-cup shadow.",
  edges: "I'm considering tinted edge colours to replace the near-black outlines.",
  dust: "The dust color reads as transparent, so I'll switch it to a sand shade.",
  round:
    "Design 2, the retired neon sign yard, is finished and saved as round 3 of 3, but the gate still gives two warnings. Nothing failed, and round 3 is the one to upload.",
} as const

/** The subtitle for each lead line: the same words, cut to what can be read in a couple of seconds. */
export const CAPS: Readonly<Record<keyof typeof LINES, string>> = {
  subjects: "I'll check the real subjects first.",
  artboard: "Laying out the artboard at 4800 by 3200.",
  palette: "A butter-to-apricot sky and warm sand shades for the ground.",
  split: "One part for the boot, one for the truck, one for the sand.",
  inlay: "The boot inlay has an unfortunate shape.",
  toy: "The cab is too tall and narrow and looks toy-like.",
  sage: "The sagebrush should be low mounds that reach the ground.",
  fixes: "I'm going to handle the fixes myself.",
  save: "I'll save this first round, then polish the struts and the shadow.",
  edges: "Trying tinted edges in place of the near-black outlines.",
  dust: "The dust reads as transparent, so it becomes a sand shade.",
  round: "Two warnings, nothing failed. Round 3 is the one to upload.",
}
