/**
 * The reading the film follows, in seconds. Patients, beds, rooms and numbers are made up. The order of events, status
 * codes and reconnect waits follow the product's source.
 */

export const CHAPTERS = ["Bedside", "Webhook", "Store", "Live", "Alarm", "Reconnect", "Catch up", "Chart"] as const
export const CHAPTER_AT = [0, 7, 18, 25, 33.2, 40, 50, 64] as const
export const END = 76

export const ROOM = "ICU 2"
export const KEY = "7f3a"

/** The lines a packet can travel, drawn in the scene's own px. `alarm` runs the whole way and is not drawn. */
export const PATHS = {
  monitor: "M380,330 H500",
  queue: "M650,330 H790",
  webhook: "M1090,330 C1200,330 1200,155 1310,155",
  store: "M1570,190 V340",
  release: "M1570,430 V560",
  socket: "M1690,580 C1820,580 1820,290 1950,290",
  alarm:
    "M380,330 H1090 C1200,330 1200,155 1310,155 H1510 Q1570,155 1570,215 V520 Q1570,580 1630,580 H1690 C1820,580 1820,290 1950,290",
} as const
export type PathName = keyof typeof PATHS
export const DRAWN: readonly PathName[] = ["monitor", "queue", "webhook", "store", "release", "socket"]

export interface Flight {
  readonly on: PathName
  readonly from: number
  readonly to: number
  readonly text: string
  readonly tone: "reading" | "reply" | "alarm"
  /** Travels from the end of the line to its start. */
  readonly back?: true
  /** Gets no further than this share of the line. */
  readonly lostAt?: number
}

const READING = "HR 96"
export const ALARM_FLIGHT: Flight = { on: "alarm", from: 34.2, to: 37.6, text: "HR 131", tone: "alarm" }
export const FLIGHTS: readonly Flight[] = [
  { on: "monitor", from: 2.4, to: 3.6, text: READING, tone: "reading" },
  { on: "queue", from: 4.8, to: 6.2, text: READING, tone: "reading" },
  { on: "webhook", from: 8, to: 9.2, text: READING, tone: "reading" },
  { on: "webhook", from: 9.8, to: 10.6, text: "202", tone: "reply", back: true, lostAt: 0.5 },
  { on: "webhook", from: 12.8, to: 14, text: READING, tone: "reading" },
  { on: "webhook", from: 14.5, to: 15.7, text: "200", tone: "reply", back: true },
  { on: "store", from: 18.8, to: 19.8, text: READING, tone: "reading" },
  { on: "release", from: 22.8, to: 23.8, text: READING, tone: "reading" },
  { on: "socket", from: 25.9, to: 27.3, text: ROOM, tone: "reply", back: true },
  { on: "socket", from: 28, to: 29.4, text: READING, tone: "reading" },
  ALARM_FLIGHT,
  { on: "socket", from: 45.5, to: 46.4, text: ROOM, tone: "reply", back: true },
  { on: "socket", from: 46.7, to: 47.6, text: "HR 104", tone: "reading" },
  { on: "socket", from: 60.9, to: 62.1, text: "HR 98", tone: "reading" },
]

/** When the hub learns what became of each try. */
export const TRIES = { first: 8, silent: 11, second: 12.8, answered: 15.7 } as const
export const STORED_AT = 9.2
export const SAVED_AT = 21
/** The minute's row before and after the reading. */
export const MINUTE = {
  at: 19.8,
  before: { newest: 97, lowest: 97, highest: 97, readings: 1 },
  after: { newest: 96, lowest: 96, highest: 97, readings: 2 },
} as const
export const JOINED_AT = 27.3

/** The bed the film follows: its heart rate at the monitor, and on the dashboard once a frame has landed. */
type Keys = readonly (readonly [at: number, value: number])[]
export const AT_BED: Keys = [
  [0, 96],
  [33.4, 131],
  [44, 104],
  [58, 98],
]
export const ON_SCREEN: Keys = [
  [0, 93],
  [29.4, 96],
  [37.6, 131],
  [47.6, 104],
  [62.1, 98],
]
export const valueAt = (keys: Keys, t: number): number => keys.findLast(([at]) => t >= at)?.[1] ?? 0
export const ALARM_TEXT = "HR High"
/** The alarm shows on the monitor, then on the dashboard, until the frame that clears it lands. */
export const ALARM_BED = [33.4, 44] as const
export const ALARM_SCREEN = [37.6, 47.6] as const

/** The socket is down between these, and each wait ends in a new attempt. The last wait runs at double speed. */
export const DOWN = [40.4, 45.4] as const
export const WAITS = [
  { at: 40.4, wait: 1, until: 41.4 },
  { at: 41.6, wait: 2, until: 43.3 },
  { at: 43.5, wait: 4, until: 45.4 },
] as const

/** The box is cut off from the hub between these. It keeps a reading every 30 seconds for 20 minutes. */
export const CUT = [50.6, 55.2] as const
export const HOLD = [51, 54.4] as const
export const HELD = 40
/** The kept readings run down both lines as a train of dots, `DOT_GAP` px apart. */
export const DOT_GAP = 14
export const TRAINS = [
  { on: "queue", from: 55.5, to: 58 },
  { on: "webhook", from: 56.3, to: 58.9 },
] as const

/** Lowest and highest heart rate of each minute from 14:05 to 14:30. The box is cut off from 14:10 to 14:29. */
export const HISTORY: readonly (readonly [low: number, high: number])[] = [
  ...([[96, 97], [97, 100], [118, 131], [112, 126], [104, 109]] as const),
  ...([[103, 106], [104, 107], [102, 105], [101, 105], [102, 104], [100, 103], [101, 104]] as const),
  ...([[100, 102], [99, 102], [100, 103], [98, 101], [99, 102], [98, 100], [97, 100]] as const),
  ...([[98, 101], [99, 101], [97, 100], [98, 100], [97, 99], [98, 100]] as const),
  [97, 98],
]
/** The day on the ICU chart fills in hour by hour between these. */
export const SWEEP = [66.6, 70.8] as const
/** The sheet runs from 7 AM to 7 AM. */
export const CHART_HOURS = Array.from({ length: 24 }, (_, k) => {
  const hour = (k + 7) % 24
  return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`
})
export interface Series {
  readonly name: string
  readonly mark: "down" | "up" | "cross" | "bigCross" | "triangle" | "beat" | "square"
  readonly colour: string
  readonly range: readonly [low: number, high: number]
  /** One value per hour from 7 AM. The film stops at half past two. */
  readonly values: readonly number[]
}
const PER_MINUTE = [0, 250] as const
/** The marks and colours are the dashboard's own. This patient has no CVP or PAP line. */
export const CHART: readonly Series[] = [
  { name: "Systolic", mark: "down", colour: "#1A75BB", range: PER_MINUTE, values: [122, 119, 121, 117, 118, 116, 118, 118] },
  { name: "MAP", mark: "cross", colour: "#475467", range: PER_MINUTE, values: [90, 88, 89, 87, 88, 87, 89, 90] },
  { name: "CVP", mark: "triangle", colour: "#1A75BB", range: PER_MINUTE, values: [] },
  { name: "Diastolic", mark: "up", colour: "#1A75BB", range: PER_MINUTE, values: [74, 73, 73, 72, 73, 72, 74, 76] },
  { name: "HR", mark: "beat", colour: "#F04438", range: PER_MINUTE, values: [84, 82, 80, 81, 84, 82, 85, 95] },
  { name: "PAP", mark: "bigCross", colour: "#1A75BB", range: PER_MINUTE, values: [] },
  { name: "RR", mark: "square", colour: "#17B26A", range: PER_MINUTE, values: [17, 18, 18, 17, 18, 19, 18, 18] },
  { name: "Temp", mark: "cross", colour: "#F79009", range: [35, 40], values: [36.9, 37, 37.2, 37.3, 37.2, 37, 37.1, 37.1] },
]

/** The first minute the box could not send. */
export const GAP_AT = 5

export interface Bed {
  readonly name: string
  readonly patient: string
  readonly days: number
  /** No vitals: this bed's monitor is not connected. */
  readonly vitals?: {
    readonly bp: string
    readonly temp: string
    readonly hr: number
    readonly spo2: number
    readonly rr: number
    readonly fluidIn: number
    readonly fluidOut: number
  }
}
export const BEDS: readonly Bed[] = [
  {
    name: "Bed 4",
    patient: "Ratna | 58 | F",
    days: 3,
    vitals: { bp: "118/76", temp: "37.1", hr: 93, spo2: 97, rr: 18, fluidIn: 820, fluidOut: 640 },
  },
  {
    name: "Bed 5",
    patient: "Bagus | 64 | M",
    days: 6,
    vitals: { bp: "124/81", temp: "36.8", hr: 78, spo2: 98, rr: 16, fluidIn: 1040, fluidOut: 910 },
  },
  {
    name: "Bed 6",
    patient: "Tari | 41 | F",
    days: 4,
    vitals: { bp: "109/68", temp: "37.4", hr: 88, spo2: 96, rr: 20, fluidIn: 560, fluidOut: 380 },
  },
  { name: "Bed 7", patient: "Yoga | 70 | M", days: 2 },
]
const DRIFT = [0, 1, 1, -1, 0, 2, -1] as const
/** A neighbouring bed's heart rate wanders by a beat or two, and stands still while the socket is down. */
export function neighbour(base: number, bed: number, t: number): number {
  const seen = t >= DOWN[0] && t < ALARM_SCREEN[1] ? DOWN[0] : t
  return base + (DRIFT[Math.floor(seen / 1.7 + bed * 2) % DRIFT.length] ?? 0)
}

export const CAPTIONS: readonly (readonly [at: number, text: string])[] = [
  [0.3, "Every 30 seconds, a bedside monitor sends 13 values as HL7."],
  [4, "A small box at the bed reads them and queues them for the hub."],
  [7.5, "The hub posts the reading to the API, but the answer gets lost."],
  [12, "It tries again with the same key, so the reading is stored once."],
  [18.2, "Meanwhile, the first copy goes into the row for that minute."],
  [21.4, "Only after the save does the live frame go out."],
  [25.4, "The dashboard opens a WebSocket and asks for one room."],
  [28.8, "Only that room's frames come back, and Bed 4 changes."],
  [33.5, "An alarm does not wait for the next reading. It goes out at once."],
  [40.5, "The socket drops. The browser waits 1, 2, then 4 seconds."],
  [45.6, "Back online, it asks for its room again and the numbers move."],
  [50.3, "Later, the box loses the hub, but the monitor keeps sending."],
  [52.8, "The box keeps every reading: 40 of them in 20 minutes."],
  [55.2, "When the hub is back, the box sends all it kept."],
  [57.9, "Each one goes into the minute it was measured, and the gap closes."],
  [60.8, "Old readings stay in the history. Only fresh ones reach the dashboard."],
  [64.3, "The saved rows also fill the ICU chart, the patient's sheet for the day."],
  [67.8, "Each hour takes its first valid reading, from 7 AM to 7 AM."],
  [71.6, "This is the sheet nurses used to write by hand, once an hour."],
]
