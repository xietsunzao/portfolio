// The film's engine: one scrubbable clock over markup that is rendered once. Every frame is a function of time.
import { clamp, DRIFT, expo, mix, smooth, spring, WHIP, WHIP_FOR, whipBlur } from "../../cinema/motion"
import { mountPlayer, mountSubtitle } from "../../cinema/player"
import { clock, hourX, LAST, valueY } from "./IcuChart"
import {
  ALARM_BED,
  ALARM_FLIGHT,
  ALARM_SCREEN,
  AT_BED,
  BEDS,
  CAPTIONS,
  CHAPTER_AT,
  CHAPTERS,
  CHART,
  CUT,
  DOT_GAP,
  DOWN,
  END,
  type Flight,
  FLIGHTS,
  GAP_AT,
  HELD,
  HOLD,
  HOUR_FLIGHT,
  LANDED,
  MINUTE,
  MORNING,
  neighbour,
  ON_SCREEN,
  TRAINS,
  valueAt,
  WAITS,
} from "./story"

/** The scene's own size in px. The camera scales it into the frame. */
export const WORLD = { w: 2930, h: 1220 } as const
/** The main strip ends here. The chart hangs below it. */
const STRIP_H = 720
/** One heartbeat of the monitor's trace, in px. */
export const BEAT = 96

type View = readonly [x: number, y: number, w: number, h: number]
interface Shot {
  readonly at: number
  /** A fixed view, or the packet on its way. */
  readonly on: View | "packet"
  /** The view on a phone, where the wide one would be too small to read. */
  readonly narrow: View | "packet"
  readonly pace?: number
  readonly whip?: true
}

const MONITOR: View = [10, 180, 400, 400]
const DASHBOARD: View = [1935, 25, 990, 670]
const BED: View = [1950, 90, 500, 330]
const BED_NARROW: View = [1955, 90, 490, 330]
const WEBHOOK: View = [770, 20, 940, 620]
const HUB_NARROW: View = [745, 135, 390, 390]
const INBOX_NARROW: View = [1290, 20, 420, 420]
const SOCKET: View = [1416, 45, 1020, 640]
/** The gap between the gateway and the dashboard, clear of the text on both sides. */
const SOCKET_NARROW: View = [1668, 270, 332, 332]

const SHOTS: readonly Shot[] = [
  { at: 0, on: MONITOR, narrow: MONITOR },
  { at: 1.8, on: [140, 60, 820, 540], narrow: [280, 150, 390, 360], pace: 4 },
  { at: 3.9, on: [470, 60, 820, 540], narrow: [630, 150, 390, 360], pace: 4 },
  { at: 6, on: WEBHOOK, narrow: HUB_NARROW, pace: 5 },
  { at: 6.8, on: WEBHOOK, narrow: "packet", pace: 8 },
  { at: 7.9, on: WEBHOOK, narrow: INBOX_NARROW, pace: 6 },
  { at: 8.4, on: WEBHOOK, narrow: "packet", pace: 8 },
  { at: 9.5, on: WEBHOOK, narrow: HUB_NARROW, pace: 6 },
  { at: 10.7, on: WEBHOOK, narrow: "packet", pace: 8 },
  { at: 11.8, on: WEBHOOK, narrow: INBOX_NARROW, pace: 6 },
  { at: 12.2, on: WEBHOOK, narrow: "packet", pace: 8 },
  { at: 13.3, on: WEBHOOK, narrow: HUB_NARROW, pace: 6 },
  { at: 14.8, on: [1190, 30, 620, 460], narrow: [1290, 62, 420, 424], pace: 5 },
  { at: 18.4, on: [1190, 260, 620, 410], narrow: [1300, 270, 400, 400], pace: 5 },
  { at: 20.6, on: SOCKET, narrow: SOCKET_NARROW, pace: 5 },
  { at: 24, on: BED, narrow: BED_NARROW, pace: 5 },
  { at: 25.5, on: DASHBOARD, narrow: BED_NARROW },
  { at: 27.2, on: MONITOR, narrow: MONITOR, whip: true },
  { at: 28.1, on: "packet", narrow: "packet", pace: 18 },
  { at: 30.8, on: BED, narrow: BED_NARROW, pace: 7 },
  { at: 32.8, on: SOCKET, narrow: SOCKET_NARROW, pace: 5 },
  { at: 39, on: BED, narrow: BED_NARROW, pace: 6 },
  { at: 41, on: [420, 90, 700, 466], narrow: [420, 225, 370, 370], whip: true },
  { at: 45.2, on: [430, 110, 870, 590], narrow: [620, 180, 370, 370], pace: 5 },
  { at: 46.9, on: [810, 22, 930, 678], narrow: [850, 380, 440, 440], pace: 5 },
  { at: 48.8, on: [740, 470, 770, 513], narrow: [850, 478, 440, 440], pace: 5 },
  { at: 49.6, on: [700, 600, 870, 580], narrow: [850, 600, 540, 540], pace: 5 },
  { at: 51.8, on: [960, 812, 580, 387], narrow: [1075, 814, 385, 385], pace: 5 },
  { at: 53, on: [744, 708, 760, 508], narrow: [871, 716, 492, 492], pace: 3 },
]
/** The series with a line, which are the ones in the readout. */
const MEASURED = CHART.filter(({ values }) => values.length > 0)
/** How far a line passes its value before it settles, in px. */
const SWING = 16
/** How much of the scene shows around a packet the camera follows. */
const FOLLOW = { wide: 760, narrow: 380 } as const
const CAPTION_FOR = 6

/** Puts the film on the stage. `root` holds the frame and the controls. Returns a teardown. */
export function mountDalfinFilm(root: HTMLElement): () => void {
  const q = <T extends Element = HTMLElement>(sel: string): T => root.querySelector(sel) as T
  const qa = <T extends Element = HTMLElement>(sel: string): T[] => Array.from(root.querySelectorAll<T>(sel))

  const frame = q("[data-frame]")
  const cam = q("[data-cam]")
  const chapter = q("[data-chapter]")
  const trace = q("[data-trace]")
  const socket = q("[data-socket]")
  const atBed = q("[data-hr-bed]")
  const minute = qa("[data-minute]")
  const say = mountSubtitle(q("[data-sub]"))
  const timed = qa("[data-in]").map((el) => ({
    el,
    from: Number(el.dataset.in),
    to: el.dataset.out === undefined ? Infinity : Number(el.dataset.out),
  }))
  const flights = qa("[data-flight]").map((el, k) => {
    const flight = FLIGHTS[k] as Flight
    const path = q<SVGPathElement>(`[data-path="${flight.on}"]`)
    return { el, flight, path, length: path.getTotalLength() }
  })
  const beds = qa("[data-bed]").map((el) => ({ el, hr: Array.from(el.querySelectorAll("[data-hr]")) }))
  const held = q("[data-held]")
  const heldCells = qa("[data-held-cell]")
  const minutes = qa("[data-history]")
  const bars = minutes[0]?.parentElement
  const crosshair = q<SVGPathElement>("[data-crosshair]")
  const readout = q("[data-readout]")
  const readings = Array.from(readout.querySelectorAll("b"))
  const readTime = readout.querySelector("i")
  const ring = q<SVGCircleElement>("[data-ring]")
  const lines = qa<SVGGElement>("[data-series]")
  const series = CHART.map((chart, s) => ({
    chart,
    curve: lines[s]?.querySelector("polyline"),
    marks: Array.from(lines[s]?.querySelectorAll<SVGGElement>("[data-mark]") ?? []),
    /** The heart rate lands with its packet, and the others follow it. */
    after: chart.mark === "beat" ? 0 : 0.15 + s * 0.05,
  }))
  const trains = TRAINS.map((train) => {
    const el = q<SVGPathElement>(`[data-train="${train.on}"]`)
    return { el, train, length: el.getTotalLength() }
  })
  /** How far a train's first dot has run, in px, and how many dots have passed a point on its way. */
  const TAIL = (HELD - 1) * DOT_GAP
  const passed = (run: number, point: number): number => (run <= point ? 0 : Math.min(HELD, Math.floor((run - point) / DOT_GAP) + 1))
  qa("[data-tick]").forEach((el, k) => el.style.setProperty("--at", String((CHAPTER_AT[k + 1] ?? 0) / END)))

  const camera = { x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 1 }
  const packetAt = { x: 380, y: 330 }
  let shotShown: Shot | undefined

  const text = (el: Element, value: string): void => {
    if (el.textContent !== value) el.textContent = value
  }
  const within = (t: number, [from, to]: readonly [number, number]): boolean => t >= from && t < to

  function render(t: number, dt: number): void {
    const w = frame.clientWidth
    const h = frame.clientHeight

    for (const { el, from, to } of timed) {
      const shown = expo(clamp((t - from) / 0.4)) * (1 - clamp((t - to) / 0.2))
      el.style.visibility = shown > 0 ? "" : "hidden"
      el.style.opacity = String(shown)
      el.style.transform = `translateY(${(1 - shown) * 6}px)`
    }

    // Monitor: the trace runs at the heart rate, so its phase is the number of beats so far.
    const beats = AT_BED.reduce((n, [at, bpm], k) => {
      const until = Math.min(t, AT_BED[k + 1]?.[0] ?? END)
      return n + (Math.max(0, until - at) * bpm) / 60
    }, 0)
    trace.style.transform = `translateX(${-(beats % 1) * BEAT}px)`
    root.dataset.alarmBed = String(within(t, ALARM_BED))
    text(atBed, String(valueAt(AT_BED, t)))

    // Packets.
    for (const { el, flight, path, length } of flights) {
      const k = clamp((t - flight.from) / (flight.to - flight.from))
      const reach = flight.lostAt ?? 1
      const e = (flight === ALARM_FLIGHT ? k : smooth(k)) * reach
      const p = path.getPointAtLength(length * (flight.back ? 1 - e : e))
      if (t >= flight.from) Object.assign(packetAt, { x: p.x, y: p.y })
      // A lost packet stays where it stopped for a moment.
      const gone = clamp((t - flight.to - (flight.lostAt ? 0.7 : 0)) / 0.18)
      const seen = clamp((t - flight.from) / 0.15) * (1 - gone)
      el.dataset.lost = String(flight.lostAt !== undefined && t >= flight.to)
      el.style.visibility = seen > 0 ? "" : "hidden"
      el.style.opacity = String(seen)
      el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(${mix(0.7, 1, expo(seen))})`
    }

    // The outage: the box fills up, then the dots carry it into the history, two readings to a minute.
    root.dataset.cut = String(within(t, CUT))
    let left = 0
    let landed = 0
    for (const { el, train, length } of trains) {
      const run = (TAIL + length) * clamp((t - train.from) / (train.to - train.from))
      el.style.strokeDashoffset = String(TAIL - run)
      el.style.visibility = run > 0 && run < TAIL + length ? "" : "hidden"
      if (train.on === "queue") left = passed(run, 0)
      else landed = run === TAIL + length ? HELD : passed(run, length)
    }
    const kept = Math.floor(HELD * clamp((t - HOLD[0]) / (HOLD[1] - HOLD[0]))) - left
    text(held, String(kept))
    heldCells.forEach((el, k) => {
      el.dataset.full = String(k < kept)
    })
    minutes.forEach((el, k) => {
      const reading = Math.min(HELD, (k - GAP_AT + 1) * 2)
      el.dataset.full = String(landed >= reading)
    })

    // The first minute of the hour is picked out, travels to the chart and becomes the hour's point.
    if (minutes[0]) minutes[0].dataset.picked = String(t >= HOUR_FLIGHT.from - 1)
    bars?.style.setProperty("--dim", String(clamp((t - HOUR_FLIGHT.from + 1) / 0.3)))
    const step = (MORNING[1] - MORNING[0]) / 6
    for (const { curve, marks, chart, after } of series) {
      let x = hourX(0)
      let y = valueY(chart.values[0] ?? 0, chart.range)
      const points: string[] = []
      chart.values.forEach((value, k) => {
        const age = t - (k < LAST ? MORNING[0] + Math.max(0, k - 1) * step : LANDED[0] + after)
        const mark = marks[k]
        if (mark) mark.style.visibility = age > 0 ? "" : "hidden"
        if (age <= 0) return
        // The line grows out of the hour before, overshoots its value and settles, up one hour and down the next.
        const grown = k < LAST ? clamp(age / step) : smooth(clamp(age / (LANDED[1] - LANDED[0])))
        const swing = k === LAST && chart.mark === "beat" ? 0 : (age / 0.18) * Math.exp(1 - age / 0.18) * (k % 2 ? -SWING : SWING)
        x = mix(x, hourX(k), grown)
        y = mix(y, valueY(value, chart.range), grown) + swing
        points.push(`${x.toFixed(1)},${y.toFixed(1)}`)
        mark?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${expo(clamp(age / 0.5)).toFixed(3)})`)
      })
      curve?.setAttribute("points", points.join(" "))
    }
    // The dashboard's crosshair runs with the lines, and its readout counts the hours.
    const hour =
      6 * clamp((t - MORNING[0]) / (MORNING[1] - MORNING[0])) + smooth(clamp((t - LANDED[0]) / (LANDED[1] - LANDED[0])))
    const pointed = clamp((t - MORNING[0]) / 0.25)
    crosshair.setAttribute("transform", `translate(${hourX(hour).toFixed(1)} 0)`)
    crosshair.style.opacity = String(pointed)
    readout.style.opacity = String(pointed)
    // It moves over to the left before the packet comes in on the right.
    readout.style.transform = `translateX(${(hourX(hour) + mix(8, -154, smooth(clamp((hour - 2.6) / 1.4)))).toFixed(1)}px)`
    readings.forEach((el, k) => text(el, String(MEASURED[k]?.values[Math.floor(hour)] ?? "")))
    if (readTime) text(readTime, clock(Math.floor(hour)))
    const wave = clamp((t - LANDED[1] + 0.15) / 0.9)
    ring.setAttribute("r", String(mix(6, 34, expo(wave))))
    ring.style.opacity = wave > 0 ? String(1 - wave) : "0"

    // The minute's row.
    const row = t >= MINUTE.at ? MINUTE.after : MINUTE.before
    for (const el of minute) text(el, String(row[el.dataset.minute as keyof typeof row]))

    // Dashboard.
    beds.forEach(({ el, hr }, k) => {
      const base = BEDS[k]?.vitals?.hr ?? 0
      const value = k === 0 ? valueAt(ON_SCREEN, t) : neighbour(base, k, t)
      for (const cell of hr) text(cell, String(value))
      if (k > 0) return
      const landed = ON_SCREEN.findLast(([at]) => at > 0 && t >= at)?.[0]
      el.style.setProperty("--fresh", String(landed === undefined ? 0 : 1 - smooth(clamp((t - landed) / 1.6))))
      const alarm = within(t, ALARM_SCREEN)
      el.dataset.alarm = String(alarm)
      // The product's card breathes on a 0.8 s cycle.
      el.style.setProperty("--breath", alarm ? String(0.5 + 0.5 * Math.cos(((t - ALARM_SCREEN[0]) / 0.8) * 2 * Math.PI)) : "0")
    })

    // Socket.
    const down = within(t, DOWN)
    root.dataset.down = String(down)
    const wait = WAITS.findLast((x) => t >= x.at)
    if (down && wait) {
      const left = Math.max(1, Math.ceil(wait.wait * (1 - clamp((t - wait.at) / (wait.until - wait.at)))))
      text(socket, t >= wait.until ? "Trying" : `Next try in ${left} s`)
    }

    // Camera: spring toward the shot chosen last frame, then aim at this frame's.
    const shot = SHOTS.findLast((s) => t >= s.at) ?? SHOTS[0]
    const whip = shotShown?.whip && t < shotShown.at + WHIP_FOR
    const stiff = whip ? WHIP : (shotShown?.pace ?? DRIFT)
    ;[camera.z, camera.vz] = spring(camera.z, camera.vz, camera.tz, stiff, dt)
    ;[camera.x, camera.vx] = spring(camera.x, camera.vx, camera.tx, stiff, dt)
    ;[camera.y, camera.vy] = spring(camera.y, camera.vy, camera.ty, stiff, dt)
    cam.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.z})`
    cam.style.filter = whip ? whipBlur(Math.hypot(camera.vx, camera.vy, camera.vz * w * 0.5)) : ""
    shotShown = shot
    const narrow = w < 560
    const on = (narrow ? shot?.narrow : shot?.on) ?? MONITOR
    let view: View
    if (on === "packet") {
      const vw = narrow ? FOLLOW.narrow : FOLLOW.wide
      const vh = (vw * h) / w
      view = [packetAt.x - vw / 2, Math.max(0, Math.min(STRIP_H - vh, packetAt.y - vh / 2)), vw, vh]
    } else view = on
    const [vx, vy, vw, vh] = view
    camera.tz = Math.min(w / vw, h / vh)
    camera.tx = w / 2 - (vx + vw / 2) * camera.tz
    camera.ty = h / 2 - (vy + vh / 2) * camera.tz

    text(chapter, CHAPTERS[CHAPTER_AT.filter((m) => t >= m).length - 1] ?? "")
    say(CAPTIONS.findLast(([at]) => t >= at && t < at + CAPTION_FOR)?.[1] ?? "")
  }

  return mountPlayer({ frame, play: q("[data-play]"), range: q("[data-range]"), chapter }, END, render)
}
