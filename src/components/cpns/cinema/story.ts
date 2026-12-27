/**
 * One exam attempt, in seconds. The questions, answers and scores are made up. The scoring rules, pass marks, labels,
 * lesson and error message follow the product's source: the lesson is what its Go code builds for question 47.
 */

export const CHAPTERS = ["Question", "Save", "Offline", "Score", "Review", "Check", "Mentor"] as const
export const CHAPTER_AT = [0, 7.6, 14.8, 23.2, 35, 40.6, 48] as const
export const END = 63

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
    { text: "25%", clue: 1 },
    { text: ". Pembeli yang memakai kupon mendapat diskon " },
    { text: "20%", clue: 2 },
    { text: " lagi, dihitung dari harga " },
    { text: "setelah diskon pertama", keyword: true },
    { text: ". Berapa yang dibayar pembeli dengan kupon?" },
  ] as readonly { readonly text: string; readonly clue?: number; readonly keyword?: true }[],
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
    sweep: [26, 27.1],
  },
  {
    code: "TIU",
    label: "Reasoning",
    rule: "5 or 0",
    from: 31,
    pass: 80,
    max: 175,
    points: "05505005505050500505050505050050000",
    sweep: [27.3, 28.6],
  },
  {
    code: "TKP",
    label: "Work personality",
    rule: "1 to 5",
    from: 66,
    pass: 166,
    max: 225,
    points: "555345345444354445344535443454435444543454344",
    sweep: [28.8, 30.2],
  },
]
export const totalOf = ({ points }: Subtest): number => [...points].reduce((sum, p) => sum + Number(p), 0)
export const topOf = ({ points }: Subtest): number => [...points].filter((p) => p === "5").length
export const TOTAL = SUBTESTS.reduce((sum, s) => sum + totalOf(s), 0)
export const MAX_TOTAL = SUBTESTS.reduce((sum, s) => sum + s.max, 0)
export const QUESTIONS = SUBTESTS.reduce((sum, s) => sum + s.points.length, 0)

/** The clicks: when the pointer sets off and when it presses. */
export const CLICKS = [
  { on: "cross", from: 2.6, press: 3.9 },
  { on: "pick", from: 4.8, press: 6.5 },
  { on: "submit", from: 21.4, press: 23 },
] as const
export const CROSSED_AT = CLICKS[0].press
export const PICKED_AT = CLICKS[1].press

/** The row for question 47 is in the database, then the answer is back in the browser. */
export const STORED_AT = 11.2
export const SYNCED_AT = 13.2
/** No connection between these. Questions 48 to 110 are answered in fast motion meanwhile. */
export const CUT = [15.4, 21.2] as const
export const RUSH = [16.2, 20.4] as const
export const FLUSHED_AT = 24.4

/** What the status label in the answer bar says, from each moment on. */
export const SYNC: readonly (readonly [at: number, text: string])[] = [
  [0, "Tersinkron DB"],
  [PICKED_AT, "Menyinkronkan…"],
  [SYNCED_AT, "Tersinkron DB"],
  [RUSH[0] + 0.2, "Tersimpan lokal"],
  [31.6, "Dinilai server"],
]
/** Seconds left on the exam clock: it runs in real time, except while the film is in fast motion. */
export const CLOCK = { start: 41 * 60 + 26, rushed: 6 * 60 + 12 } as const
export function clockAt(t: number): number {
  if (t <= RUSH[0]) return CLOCK.start - Math.floor(t)
  if (t >= RUSH[1]) return CLOCK.rushed - Math.floor(Math.min(t, CLICKS[2].press) - RUSH[1])
  const k = (t - RUSH[0]) / (RUSH[1] - RUSH[0])
  return Math.round(CLOCK.start - RUSH[0] + (CLOCK.rushed - CLOCK.start + RUSH[0]) * k)
}

export type LinkName = "send" | "store" | "score" | "result" | "lesson"
export interface Flight {
  readonly on: LinkName
  readonly from: number
  readonly to: number
  readonly text: string
  readonly back?: true
  readonly tone?: "reply"
}
export const FLIGHTS: readonly Flight[] = [
  { on: "send", from: 7.9, to: 9.3, text: "47: B" },
  { on: "store", from: 10.2, to: 11, text: "47: B" },
  { on: "send", from: 11.8, to: 13.1, text: "Saved", back: true, tone: "reply" },
  { on: "send", from: 23.3, to: 24.4, text: "110 answers" },
  { on: "score", from: 24.9, to: 25.8, text: "110 answers" },
  { on: "result", from: 31, to: 32, text: `${TOTAL} points` },
  { on: "lesson", from: 46.6, to: 47.9, text: "Lesson" },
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
    at: 48.2,
    pill: "Tandai data kunci di soal",
    speech: "Kita tandai data kunci di soal: (1) Rp600.000, (2) 25%, (3) 20%. Perhatikan juga kata kunci “setelah diskon pertama”.",
    cue: "Tandai soal",
  },
  {
    at: 52.4,
    pill: "Susun pola rumus",
    speech: "Kata kunci “setelah diskon pertama” mengarahkan operasi (×). Kita pindahkan tiap angka bertanda ke slot rumusnya.",
    cue: "Susun rumus",
  },
  { at: 56, pill: "Bedah langkah inti", speech: "Diskon kedua dihitung dari sisa harga, bukan dari harga awal.", cue: "Trik cepat" },
  { at: 59.2, pill: "Jawaban tepat: C", speech: "Dengan demikian jawaban paling tepat adalah Opsi C (Rp360.000).", cue: "Opsi C" },
] as const
/** When each clue, then the keyword, is marked in the question. */
export const MARKS = [48.8, 49.6, 50.4, 51.2] as const
/** When each number sets off for its slot in the formula. */
export const MOVES = [53, 53.8, 54.6] as const
export const MOVE_FOR = 0.8

/** The model's lesson comes in, fails its first check and makes room for the rule-based one. */
export const CHECK = { in: 41.2, failed: 43, dropped: 44.6, rules: 45 } as const
/** The product stops at the first check that fails. */
export const CHECKS = [
  "Same answer as the official key?",
  "Between 2 and 6 steps?",
  "Every marked phrase in the question?",
  "Every formula slot tied to a mark?",
] as const
export const CHECK_ERROR = "kunci jawaban mentor (B) tidak cocok dengan kunci resmi (C)"

export const CAPTIONS: readonly (readonly [at: number, text: string])[] = [
  [0.3, "Question 47 of 110, with 41 minutes left on the clock."],
  [3.4, "One option is crossed out. Then the trap: 25% and 20% are not 45% off."],
  [7.8, "The answer goes to a Go API, which checks who is asking and the time left."],
  [11, "It becomes one row in SQLite, and the label says it is synced."],
  [15.2, "The connection drops. The next answers stay in the browser."],
  [21.3, "Back online, all 110 answers go up once more before the exam closes."],
  [25.6, "The server scores them: 5 or 0 for knowledge, 1 to 5 for personality."],
  [30.6, `${TOTAL} of ${MAX_TOTAL} is not enough. TIU needs 80 and got 75.`],
  [35.2, "Question 47 was worth those five points. B was the trap, C is right."],
  [41, "Before the mentor explains it, the server checks the model's lesson."],
  [44.4, "This one teaches B, so a lesson built from rules takes its place."],
  [48.4, "The mentor marks the numbers, and the phrase that sets the method."],
  [52.6, "Each number moves from the question into the formula."],
  [56.2, "600,000 × 0.75 × 0.80. The second discount applies to what is left."],
  [59.4, "360,000 rupiah, answer C."],
]
