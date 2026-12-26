/**
 * The reading the film follows, in seconds. Patients, beds, rooms and numbers are made up. The order of events, status
 * codes and reconnect waits follow the product's source.
 */

export const CHAPTERS = ["Bedside", "Webhook", "Store", "Live", "Alarm", "Reconnect", "Catch up", "Chart"] as const
export const CHAPTER_AT = [0, 6, 14.8, 20.6, 27.2, 33, 41, 48.8] as const
export const END = 57

export const ROOM = "ICU 2"
export const KEY = "7f3a"

/** The lines a packet can travel, drawn in the scene's own px. `alarm` runs the whole way and is not drawn, and
 *  neither is `hour`, from the first minute in the history to its place on the chart. */
export const PATHS = {
  monitor: "M380,330 H500",
  queue: "M650,330 H790",
  webhook: "M1090,330 C1200,330 1200,155 1310,155",
  store: "M1570,190 V340",
  release: "M1570,430 V560",
  socket: "M1690,580 C1820,580 1820,290 1950,290",
  alarm:
    "M380,330 H1090 C1200,330 1200,155 1310,155 H1510 Q1570,155 1570,215 V520 Q1570,580 1630,580 H1690 C1820,580 1820,290 1950,290",
  hour: "M875,626 C875,720 1328,640 1328,1057",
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
export const ALARM_FLIGHT: Flight = { on: "alarm", from: 28.1, to: 31.1, text: "HR 131", tone: "alarm" }
export const HOUR_FLIGHT: Flight = { on: "hour", from: 50.2, to: 52.5, text: "HR 95", tone: "reading" }
export const FLIGHTS: readonly Flight[] = [
  { on: "monitor", from: 2, to: 3.1, text: READING, tone: "reading" },
  { on: "queue", from: 4.1, to: 5.3, text: READING, tone: "reading" },
  { on: "webhook", from: 6.8, to: 7.9, text: READING, tone: "reading" },
  { on: "webhook", from: 8.4, to: 9.1, text: "202", tone: "reply", back: true, lostAt: 0.5 },
  { on: "webhook", from: 10.7, to: 11.8, text: READING, tone: "reading" },
  { on: "webhook", from: 12.2, to: 13.3, text: "200", tone: "reply", back: true },
  { on: "store", from: 15.5, to: 16.4, text: READING, tone: "reading" },
  { on: "release", from: 18.8, to: 19.7, text: READING, tone: "reading" },
  { on: "socket", from: 21.3, to: 22.5, text: ROOM, tone: "reply", back: true },
  { on: "socket", from: 23.1, to: 24.3, text: READING, tone: "reading" },
  ALARM_FLIGHT,
  { on: "socket", from: 37.5, to: 38.4, text: ROOM, tone: "reply", back: true },
  { on: "socket", from: 38.6, to: 39.5, text: "HR 104", tone: "reading" },
  HOUR_FLIGHT,
]

/** When the hub learns what became of each try. */
export const TRIES = { first: 6.8, silent: 9.4, second: 10.7, answered: 13.3 } as const
export const STORED_AT = 7.9
export const SAVED_AT = 17.4
/** The minute's row before and after the reading. */
export const MINUTE = {
  at: 16.4,
  before: { newest: 97, lowest: 97, highest: 97, readings: 1 },
  after: { newest: 96, lowest: 96, highest: 97, readings: 2 },
} as const
export const JOINED_AT = 22.5

/** The bed the film follows: its heart rate at the monitor, and on the dashboard once a frame has landed. */
type Keys = readonly (readonly [at: number, value: number])[]
export const AT_BED: Keys = [
  [0, 96],
  [27.4, 131],
  [36, 104],
]
export const ON_SCREEN: Keys = [
  [0, 93],
  [24.3, 96],
  [31.1, 131],
  [39.5, 104],
]
export const valueAt = (keys: Keys, t: number): number => keys.findLast(([at]) => t >= at)?.[1] ?? 0
export const ALARM_TEXT = "HR High"
/** The alarm shows on the monitor, then on the dashboard, until the frame that clears it lands. */
export const ALARM_BED = [27.4, 36] as const
export const ALARM_SCREEN = [31.1, 39.5] as const

/** The socket is down between these, and each wait ends in a new attempt. */
export const DOWN = [33.9, 37.4] as const
export const WAITS = [
  { at: 33.9, wait: 1, until: 34.9 },
  { at: 35.1, wait: 2, until: 37.1 },
] as const

/** The box is cut off from the hub between these. It keeps a reading every 30 seconds for 20 minutes. */
export const CUT = [41.6, 45.2] as const
export const HOLD = [41.9, 44.7] as const
export const HELD = 40
/** The kept readings run down both lines as a train of dots, `DOT_GAP` px apart. */
export const DOT_GAP = 14
export const TRAINS = [
  { on: "queue", from: 45.4, to: 47.6 },
  { on: "webhook", from: 46.1, to: 48.4 },
] as const

/** Lowest and highest heart rate of each minute from 14:00 to 14:30. The box is cut off from 14:10 to 14:29. */
export const HISTORY: readonly (readonly [low: number, high: number])[] = [
  ...([[95, 96], [94, 96], [94, 95], [95, 96], [94, 95]] as const),
  ...([[96, 97], [97, 100], [118, 131], [112, 126], [104, 109]] as const),
  ...([[103, 106], [104, 107], [102, 105], [101, 105], [102, 104], [100, 103], [101, 104]] as const),
  ...([[100, 102], [99, 102], [100, 103], [98, 101], [99, 102], [98, 100], [97, 100]] as const),
  ...([[98, 101], [99, 101], [97, 100], [98, 100], [97, 99], [98, 100]] as const),
  [97, 98],
]
/** The chart draws its morning while the packet comes down, and gets the 2 PM column when it lands. */
export const MORNING = [49.9, 52.3] as const
export const LANDED = [52.4, 52.9] as const
/** The part of the day the film shows. The sheet itself runs from 7 AM to 7 AM. */
export const CHART_HOURS = Array.from({ length: 11 }, (_, k) => `${(k + 6) % 12 + 1} ${k < 5 ? "AM" : "PM"}`)
export interface Series {
  readonly name: string
  readonly mark: "down" | "up" | "cross" | "bigCross" | "triangle" | "beat" | "square"
  readonly colour: string
  readonly range: readonly [low: number, high: number]
  /** The first valid value of each hour from 7 AM. */
  readonly values: readonly number[]
}
const LEFT_SCALE = [0, 250] as const
/** The marks, colours and scales are the dashboard's own. This patient has no CVP or PAP line. */
export const CHART: readonly Series[] = [
  { name: "Systolic", mark: "down", colour: "#1A75BB", range: LEFT_SCALE, values: [122, 121, 122, 117, 118, 116, 118, 118] },
  { name: "MAP", mark: "cross", colour: "#475467", range: LEFT_SCALE, values: [92, 91, 93, 90, 90, 89, 91, 90] },
  { name: "CVP", mark: "triangle", colour: "#1A75BB", range: LEFT_SCALE, values: [] },
  { name: "Diastolic", mark: "up", colour: "#1A75BB", range: LEFT_SCALE, values: [77, 76, 78, 76, 76, 75, 77, 76] },
  { name: "HR", mark: "beat", colour: "#F04438", range: LEFT_SCALE, values: [66, 64, 62, 63, 65, 63, 67, 95] },
  { name: "PAP", mark: "bigCross", colour: "#1A75BB", range: LEFT_SCALE, values: [] },
  { name: "RR", mark: "square", colour: "#17B26A", range: LEFT_SCALE, values: [15, 18, 18, 18, 18, 18, 18, 18] },
  { name: "Temp", mark: "cross", colour: "#F79009", range: [35, 40], values: [36.9, 37.3, 37.2, 37.1, 37.1, 37, 37, 37.1] },
]

/** The first minute the box could not send. */
export const GAP_AT = 10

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
  [3.4, "A small box at the bed reads them and queues them for the hub."],
  [6.4, "The hub posts the reading to the API, but the answer gets lost."],
  [10, "It tries again with the same key, so the reading is stored once."],
  [15, "Meanwhile, the first copy goes into the row for that minute."],
  [17.8, "Only after the save does the live frame go out."],
  [20.9, "The dashboard opens a WebSocket and asks for one room."],
  [23.8, "Only that room's frames come back, and Bed 4 changes."],
  [27.5, "An alarm does not wait for the next reading. It goes out at once."],
  [33.3, "The socket drops. The browser waits 1 second, then 2."],
  [37.4, "Back online, it asks for its room again and the numbers move."],
  [41.4, "Later, the box loses the hub. It keeps 40 readings in 20 minutes."],
  [45.3, "When the hub is back, each one goes into the minute it was measured."],
  [49, "For the ICU chart, each hour takes its first valid reading."],
  [53, "The 14:00 minute becomes the 2 PM column."],
]
