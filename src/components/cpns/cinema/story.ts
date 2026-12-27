/**
 * One exam attempt, in seconds. The questions, answers and scores are made up. The scoring rules, pass marks, labels,
 * lesson and error message follow the product's source: the lesson is what its Go code builds for question 47.
 */

export const CHAPTERS = ["Question", "Save", "Offline", "Score", "Review", "Check", "Mentor", "Ranking"] as const
export const CHAPTER_AT = [0, 4.4, 9.2, 14.2, 22.8, 26.8, 32.4, 43.8] as const
export const END = 53
/** How fast the film runs through the times in this file. Below 1 is slower. */
export const RATE = 0.85

export type OptionKey = "A" | "B" | "C" | "D" | "E"
interface Option {
  readonly key: OptionKey
  readonly text: string
  /** Only the personality questions weigh their options. */
  readonly points?: number
}

export const Q47 = {
  number: 47,
  topic: "Aritmetika Sosial",
  /** Cut at the phrases the mentor marks. */
  stem: [
    { text: "Sebuah ransel seharga " },
    { text: "Rp600.000", clue: 0 },
    { text: " dijual dengan diskon " },
    { text: "25%", clue: 1, trap: true },
    { text: ". Pembeli yang memakai kupon mendapat diskon " },
    { text: "20%", clue: 2, trap: true },
    { text: " lagi, dihitung dari harga " },
    { text: "setelah diskon pertama", keyword: true },
    { text: ". Berapa yang dibayar pembeli dengan kupon?" },
  ] as readonly { readonly text: string; readonly clue?: number; readonly keyword?: true; readonly trap?: true }[],
  options: [
    { key: "A", text: "Rp270.000" },
    { key: "B", text: "Rp330.000" },
    { key: "C", text: "Rp360.000" },
    { key: "D", text: "Rp450.000" },
    { key: "E", text: "Rp480.000" },
  ] as readonly Option[],
  picked: "B",
  answer: "C",
  crossedOut: "D",
} as const

export const Q110 = {
  number: 110,
  topic: "Pelayanan Publik",
  stem: "Lima menit sebelum loket tutup, seorang warga datang dengan berkas yang kurang satu lembar fotokopi. Apa yang Anda lakukan?",
  options: [
    { key: "A", text: "Meminta warga kembali besok dengan berkas lengkap", points: 2 },
    { key: "B", text: "Menerima berkas dan membantu memfotokopi lembar yang kurang", points: 5 },
    { key: "C", text: "Menerima berkas, lalu meminta fotokopinya disusulkan", points: 4 },
    { key: "D", text: "Meminta rekan yang piket untuk menanganinya", points: 3 },
    { key: "E", text: "Menutup loket karena jam layanan hampir habis", points: 1 },
  ] as readonly Option[],
  picked: "C",
} as const

export interface Subtest {
  readonly code: "TWK" | "TIU" | "TKP"
  readonly label: string
  readonly rule: string
  readonly from: number
  readonly pass: number
  readonly max: number
  /** What each answer earned, one digit per question. */
  readonly points: string
  /** When the film scores its first and last answer. */
  readonly sweep: readonly [from: number, to: number]
}
export const SUBTESTS: readonly Subtest[] = [
  {
    code: "TWK",
    label: "Civic knowledge",
    rule: "5 or 0",
    from: 1,
    pass: 65,
    max: 150,
    points: "555050550555050505055050505050",
    sweep: [16.2, 17],
  },
  {
    code: "TIU",
    label: "Reasoning",
    rule: "5 or 0",
    from: 31,
    pass: 80,
    max: 175,
    points: "05505005505050500505050505050050000",
    sweep: [17.1, 18],
  },
  {
    code: "TKP",
    label: "Work personality",
    rule: "1 to 5",
    from: 66,
    pass: 166,
    max: 225,
    points: "555345345444354445344535443454435444543454344",
    sweep: [18.1, 19],
  },
]
export const totalOf = ({ points }: Subtest): number => [...points].reduce((sum, p) => sum + Number(p), 0)
export const topOf = ({ points }: Subtest): number => [...points].filter((p) => p === "5").length
export const TOTAL = SUBTESTS.reduce((sum, s) => sum + totalOf(s), 0)
export const MAX_TOTAL = SUBTESTS.reduce((sum, s) => sum + s.max, 0)
export const QUESTIONS = SUBTESTS.reduce((sum, s) => sum + s.points.length, 0)

/** The clicks: when the pointer sets off and when it presses. */
export const CLICKS = [
  { on: "cross", from: 0.95, press: 1.5 },
  { on: "pick", from: 2.6, press: 3.15 },
  { on: "submit", from: 13.25, press: 13.8 },
] as const
/** The wrong sum behind the wrong answer: both percentages light up, then it lands next to option B. */
export const TRAP = { marks: [1.75, 1.92], sum: 2.12, gone: 3.7 } as const
export const CROSSED_AT = CLICKS[0].press
export const PICKED_AT = CLICKS[1].press

/** The row for question 47 is in the database, then the answer is back in the browser. */
export const STORED_AT = 6.5
export const SYNCED_AT = 7.75
/** No connection between these. Questions 48 to 110 are answered in fast motion meanwhile. */
export const CUT = [9.5, 13] as const
export const RUSH = [10.1, 12.7] as const
export const FLUSHED_AT = 14.6
/** What the API's window shows: question 47 with its two checks, then all answers and the end of the attempt. */
export const API = { patch: 5.15, owner: 5.4, time: 5.65, cleared: 14.1, all: 14.6, submit: 14.9, closed: 15.1 } as const
/** The answer that cost the pass is named in the scoring, then the result counts up. */
export const NAMED_AT = 19.35
export const RESULT = { count: 20.5, short: 21.2 } as const

/** What the status label in the answer bar says, from each moment on. */
export const SYNC: readonly (readonly [at: number, text: string])[] = [
  [0, "Tersinkron DB"],
  [PICKED_AT, "Menyinkronkan…"],
  [SYNCED_AT, "Tersinkron DB"],
  [RUSH[0] + 0.2, "Tersimpan lokal"],
  [20.4, "Dinilai server"],
]
/** Seconds left on the exam clock: one per second of the film, except while the film is in fast motion. */
export const CLOCK = { start: 41 * 60 + 26, rushed: 6 * 60 + 12 } as const
export function clockAt(t: number): number {
  if (t <= RUSH[0]) return CLOCK.start - Math.floor(t)
  if (t >= RUSH[1]) return CLOCK.rushed - Math.floor(Math.min(t, CLICKS[2].press) - RUSH[1])
  const k = (t - RUSH[0]) / (RUSH[1] - RUSH[0])
  return Math.round(CLOCK.start - RUSH[0] + (CLOCK.rushed - CLOCK.start + RUSH[0]) * k)
}

export type LinkName = "send" | "store" | "score" | "result" | "lesson" | "rank"
export interface Flight {
  readonly on: LinkName
  readonly from: number
  readonly to: number
  readonly text: string
  readonly back?: true
  readonly tone?: "reply"
}
export const FLIGHTS: readonly Flight[] = [
  { on: "send", from: 4.5, to: 5.2, text: "47: B" },
  { on: "store", from: 5.95, to: 6.45, text: "47: B" },
  { on: "send", from: 7, to: 7.7, text: "Saved", back: true, tone: "reply" },
  { on: "send", from: 13.95, to: 14.6, text: "110 answers" },
  { on: "score", from: 15.5, to: 16.1, text: "110 answers" },
  { on: "result", from: 19.9, to: 20.5, text: `${TOTAL} points` },
  { on: "lesson", from: 31.3, to: 32.1, text: "Lesson" },
  { on: "rank", from: 47.4, to: 48.1, text: "Next attempt", tone: "reply" },
]

/** The lesson, as the product's rule-based builder writes it for question 47. */
export const LESSON = {
  rule: "Harga Akhir = H₀ × (1 − d₁) × (1 − d₂)",
  clues: [
    { phrase: "Rp600.000", label: "Nominal pokok", role: "civic" },
    { phrase: "25%", label: "Persentase 2", role: "ok" },
    { phrase: "20%", label: "Persentase 3", role: "warn" },
  ],
  keyword: "setelah diskon pertama",
  operator: "×",
  result: "C · Rp360.000",
  explanation:
    "Setelah diskon 25%, harga menjadi 600.000 × 0,75 = 450.000. Kupon memotong 20% dari 450.000, jadi 450.000 × 0,80 = 360.000.",
} as const
/** The four steps: when each starts, what the narration says and where the mentor points. */
export const STEPS = [
  {
    at: 32.6,
    pill: "Tandai data kunci di soal",
    speech: "Kita tandai data kunci di soal: (1) Rp600.000, (2) 25%, (3) 20%. Perhatikan juga kata kunci “setelah diskon pertama”.",
    cue: "Tandai soal",
  },
  {
    at: 35.6,
    pill: "Susun pola rumus",
    speech: "Kata kunci “setelah diskon pertama” mengarahkan operasi (×). Kita pindahkan tiap angka bertanda ke slot rumusnya.",
    cue: "Susun rumus",
  },
  { at: 38.4, pill: "Bedah langkah inti", speech: "Diskon kedua dihitung dari sisa harga, bukan dari harga awal.", cue: "Trik cepat" },
  { at: 41, pill: "Jawaban tepat: C", speech: "Dengan demikian jawaban paling tepat adalah Opsi C (Rp360.000).", cue: "Opsi C" },
] as const
/** When each clue, then the keyword, is marked in the question. */
export const MARKS = [33.1, 33.5, 33.9, 34.4] as const
/** When each number sets off for its slot in the formula. */
export const MOVES = [36.1, 36.6, 37.1] as const
export const MOVE_FOR = 0.6
export const BOARD_AT = 32.2

/** The model's lesson comes in, fails its first check and makes room for the rule-based one. */
export const CHECK = { in: 27.1, failed: 28.3, dropped: 29.6, rules: 29.85 } as const
/** The product stops at the first check that fails. */
export const CHECKS = [
  "Same answer as the official key?",
  "Between 2 and 6 steps?",
  "Every marked phrase in the question?",
  "Every formula slot tied to a mark?",
] as const
export const CHECK_ERROR = "kunci jawaban mentor (B) tidak cocok dengan kunci resmi (C)"

export interface Standing {
  readonly name: string
  /** TWK, TIU, TKP. */
  readonly scores: readonly [number, number, number]
}
export const sumOf = ({ scores }: Standing): number => scores.reduce((sum, s) => sum + s, 0)
export const passes = ({ scores }: Standing): boolean => SUBTESTS.every(({ pass }, k) => (scores[k] ?? 0) >= pass)
/** The product's order: all three pass marks first, then the total. None of these sample totals tie. */
const ranked = (rows: readonly Standing[]): readonly Standing[] =>
  [...rows].sort((a, b) => Number(passes(b)) - Number(passes(a)) || sumOf(b) - sumOf(a))
/** The person in this film, and their next attempt, with one more reasoning question right. */
export const SELF = { before: { name: "Anda", scores: [90, 75, 184] }, after: { name: "Anda", scores: [90, 80, 184] } } as const
/** Invented people. */
const OTHERS: readonly Standing[] = [
  { name: "Rania", scores: [110, 120, 182] },
  { name: "Bagas", scores: [95, 105, 188] },
  { name: "Tiara", scores: [85, 90, 186] },
  { name: "Dimas", scores: [80, 85, 177] },
  { name: "Sekar", scores: [70, 85, 174] },
  { name: "Yoga", scores: [120, 75, 176] },
  { name: "Intan", scores: [60, 95, 163] },
]
export const LEDGER = ranked([...OTHERS, SELF.before])
const NEXT = ranked([...OTHERS, SELF.after])
const after = NEXT.indexOf(SELF.after) + 1
/** The rows come in, the line is drawn, two totals are compared, then the next attempt arrives and climbs. */
export const RANK = {
  in: 43.85,
  line: 44.5,
  compare: 45.2,
  passed: 48.1,
  climb: 48.7,
  climbFor: 1.1,
  before: LEDGER.indexOf(SELF.before) + 1,
  after,
  gap: sumOf(NEXT[after - 2] ?? SELF.after) - sumOf(SELF.after),
} as const
/** The lowest total that still ranks above the film's 349. */
export const LOWEST_PASS = Math.min(...OTHERS.filter(passes).map(sumOf))

export const CAPTIONS: readonly (readonly [at: number, text: string])[] = [
  [0.2, "Question 47 of 110. The trap: 25% off, then 20% off, is not 45% off."],
  [4.4, "The answer goes to a Go API, which checks who is asking and the time left."],
  [7, "It becomes one row in SQLite, and the label says it is synced."],
  [9.3, "The connection drops. The next answers stay in the browser."],
  [13, "Back online, all 110 answers go up once more before the exam closes."],
  [15.8, "The server scores them: 5 or 0 for knowledge, 1 to 5 for personality."],
  [19.4, `${TOTAL} of ${MAX_TOTAL} is not enough. TIU needs 80 and got 75.`],
  [22.9, "Question 47 was worth those five points. B was the trap, C is right."],
  [27, "Before the mentor explains it, the server checks the model's lesson."],
  [29.7, "This one teaches B, so a lesson built from rules takes its place."],
  [32.7, "The mentor marks the numbers, and the phrase that sets the method."],
  [35.7, "Each number moves from the question into the formula."],
  [38.5, "600,000 × 0.75 × 0.80. The second discount applies to what is left."],
  [41.1, "360,000 rupiah, answer C."],
  [43.9, `In the ranking, ${TOTAL} points sit below ${LOWEST_PASS}. Passing all three parts comes first.`],
  [47.5, `The next attempt gets that one right: ${sumOf(SELF.after)}, with all three parts passed.`],
  [50, "Seventh place becomes fourth. Only each person's best attempt counts."],
]
