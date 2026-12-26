// The film's engine: one scrubbable clock over markup that is rendered once. Every frame is a function of time.
import { clamp, DRIFT, expo, mix, smooth, spring, WHIP, WHIP_FOR, whipBlur } from "../../cinema/motion"
import { mountPlayer, mountSubtitle } from "../../cinema/player"
import {
  ALARM_BED,
  ALARM_FLIGHT,
  ALARM_SCREEN,
  AT_BED,
  BEDS,
  CAPTIONS,
  CHAPTER_AT,
  CHAPTERS,
  DOWN,
  END,
  type Flight,
  FLIGHTS,
  MINUTE,
  neighbour,
  ON_SCREEN,
  valueAt,
  WAITS,
} from "./story"

/** The scene's own size in px. The camera scales it into the frame. */
export const WORLD = { w: 2930, h: 720 } as const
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

const MONITOR: View = [10, 170, 400, 340]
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
  { at: 2.2, on: [140, 60, 820, 540], narrow: [280, 150, 390, 360], pace: 4 },
  { at: 4.6, on: [470, 60, 820, 540], narrow: [630, 150, 390, 360], pace: 4 },
  { at: 7, on: WEBHOOK, narrow: HUB_NARROW, pace: 5 },
  { at: 8, on: WEBHOOK, narrow: "packet", pace: 8 },
  { at: 9.2, on: WEBHOOK, narrow: INBOX_NARROW, pace: 6 },
  { at: 9.9, on: WEBHOOK, narrow: "packet", pace: 8 },
  { at: 11.1, on: WEBHOOK, narrow: HUB_NARROW, pace: 6 },
  { at: 12.8, on: WEBHOOK, narrow: "packet", pace: 8 },
  { at: 14, on: WEBHOOK, narrow: INBOX_NARROW, pace: 6 },
  { at: 14.6, on: WEBHOOK, narrow: "packet", pace: 8 },
  { at: 15.7, on: WEBHOOK, narrow: HUB_NARROW, pace: 6 },
  { at: 18, on: [1190, 30, 620, 460], narrow: [1290, 62, 420, 424], pace: 5 },
  { at: 22.4, on: [1190, 260, 620, 410], narrow: [1300, 270, 400, 400], pace: 5 },
  { at: 25, on: SOCKET, narrow: SOCKET_NARROW, pace: 5 },
  { at: 29, on: BED, narrow: BED_NARROW, pace: 5 },
  { at: 31.2, on: DASHBOARD, narrow: BED_NARROW },
  { at: 33.2, on: MONITOR, narrow: MONITOR, whip: true },
  { at: 34.2, on: "packet", narrow: "packet", pace: 14 },
  { at: 37.2, on: BED, narrow: BED_NARROW, pace: 7 },
  { at: 39, on: SOCKET, narrow: SOCKET_NARROW, pace: 5 },
  { at: 47.1, on: BED, narrow: BED_NARROW, pace: 6 },
  { at: 48.4, on: DASHBOARD, narrow: BED_NARROW },
]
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
      view = [packetAt.x - vw / 2, Math.max(0, Math.min(WORLD.h - vh, packetAt.y - vh / 2)), vw, vh]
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
