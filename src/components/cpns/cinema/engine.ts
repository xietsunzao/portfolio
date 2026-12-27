// The film's engine: one scrubbable clock over markup that is rendered once. Every frame is a function of time.
import { clamp, DRIFT, expo, mix, smooth, spring } from "../../cinema/motion"
import { mountPlayer, mountSubtitle } from "../../cinema/player"
import {
  CAPTIONS,
  CHAPTER_AT,
  CHAPTERS,
  CHECK,
  clockAt,
  CLICKS,
  CROSSED_AT,
  CUT,
  END,
  FLIGHTS,
  type LinkName,
  MARKS,
  MOVE_FOR,
  MOVES,
  PICKED_AT,
  Q47,
  QUESTIONS,
  RUSH,
  STEPS,
  SUBTESTS,
  SYNC,
  TOTAL,
  totalOf,
} from "./story"

interface Shot {
  readonly at: number
  /** The `data-view` to frame. */
  readonly on: string
  /** The one to frame on a phone, where the wide view would be too small to read. */
  readonly narrow?: string
  readonly pace?: number
}

const SHOTS: readonly Shot[] = [
  { at: 0, on: "exam", narrow: "pane" },
  { at: 1.6, on: "question", narrow: "pane", pace: 3.6 },
  { at: 7.6, on: "bar", narrow: "bar", pace: 6 },
  { at: 8.3, on: "server", narrow: "api", pace: 5 },
  { at: 10.2, on: "server", narrow: "database", pace: 5 },
  { at: 12.2, on: "exam", narrow: "bar", pace: 5 },
  { at: 14.8, on: "gap", pace: 5 },
  { at: 16.4, on: "exam", narrow: "pane", pace: 5 },
  { at: 18.2, on: "exam", narrow: "rail", pace: 5 },
  { at: 20.6, on: "exam", narrow: "bar", pace: 5 },
  { at: 21.8, on: "rail", narrow: "submit", pace: 5 },
  { at: 23.5, on: "server", narrow: "api", pace: 5 },
  { at: 25.1, on: "sheet", pace: 5 },
  { at: 31.2, on: "result", pace: 5 },
  { at: 35, on: "outcome", pace: 5 },
  { at: 40.8, on: "check", pace: 5 },
  { at: 46.7, on: "mentor", narrow: "bank", pace: 5 },
  { at: 48.4, on: "mentor", narrow: "stem", pace: 5 },
  { at: 52.4, on: "mentor", narrow: "bank", pace: 5 },
  { at: 56, on: "board", narrow: "answer", pace: 5 },
  { at: 60.6, on: "mentor", narrow: "answer", pace: 3 },
]
/** Room around a view, and the closest the camera gets. */
const ROOM = { wide: 28, narrow: 12 } as const
const CLOSEST = 1.5
/** What the camera shows around the place where the line to the server is cut. */
const GAP = { w: 420, h: 280 } as const
/** The camera stretches the drawn picture up to this far before it draws a sharp one. */
const SOFT_IN = 1.4
const SOFT_OUT = 0.4
const CAPTION_FOR = 6
/** Which end of a link is where: elements by `data-end`, and whether the line leaves sideways or down. */
const LINKS: Readonly<Record<LinkName, { readonly from: string; readonly to: string; readonly down?: true }>> = {
  send: { from: "bar", to: "api" },
  store: { from: "api", to: "database", down: true },
  score: { from: "server", to: "sheet" },
  result: { from: "sheet", to: "result" },
  lesson: { from: "check", to: "board", down: true },
}

interface Box {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
type Point = readonly [x: number, y: number]
/** A cubic curve: its ends and their handles. */
type Curve = readonly [Point, Point, Point, Point]

function along([a, b, c, d]: Curve, k: number): Point {
  const u = 1 - k
  const [ka, kb, kc, kd] = [u * u * u, 3 * u * u * k, 3 * u * k * k, k * k * k]
  return [ka * a[0] + kb * b[0] + kc * c[0] + kd * d[0], ka * a[1] + kb * b[1] + kc * c[1] + kd * d[1]]
}

const clockText = (seconds: number): string =>
  [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":")

/** Puts the film on the stage. `root` holds the frame and the controls. Returns a teardown. */
export function mountCpnsFilm(root: HTMLElement): () => void {
  const q = <T extends Element = HTMLElement>(sel: string): T => root.querySelector(sel) as T
  const qa = <T extends Element = HTMLElement>(sel: string): T[] => Array.from(root.querySelectorAll<T>(sel))

  const frame = q("[data-frame]")
  const cam = q("[data-cam]")
  const world = q("[data-world]")
  const chapter = q("[data-chapter]")
  const say = mountSubtitle(q("[data-sub]"))
  const views = new Map(qa("[data-view]").map((el) => [el.dataset.view ?? "", el]))
  const ends = new Map(qa("[data-end]").map((el) => [el.dataset.end ?? "", el]))
  const timed = qa("[data-in]").map((el) => ({
    el,
    from: Number(el.dataset.in),
    to: el.dataset.out === undefined ? Infinity : Number(el.dataset.out),
  }))
  const flights = qa("[data-flight]").map((el, k) => ({ el, flight: FLIGHTS[k] as (typeof FLIGHTS)[number] }))
  const lines = new Map(qa<SVGPathElement>("[data-line]").map((el) => [el.dataset.line as LinkName, el]))
  const clock = q("[data-clock]")
  const ring = q<SVGCircleElement>("[data-clock-ring]")
  const sync = q("[data-sync]")
  const number = q("[data-number]")
  const offline = q("[data-offline]")
  const waiting = q("[data-waiting]")
  const unsent = q("[data-unsent]")
  const sheet47 = q("[data-paper='47']")
  const sheet110 = q("[data-paper='110']")
  const tiles = qa("[data-tile]")
  const counts = qa("[data-answered]")
  const submit = q("[data-click='submit']")
  const pick = q("[data-click='pick']")
  const crossed = q("[data-crossed]")
  const pointer = q("[data-pointer]")
  const press = q("[data-press]")
  const targets = CLICKS.map((c) => q(`[data-click='${c.on}']`))
  const rows = SUBTESTS.map((subtest) => {
    const row = q(`[data-subtest='${subtest.code}']`)
    return {
      subtest,
      row,
      bars: Array.from(row.querySelectorAll<HTMLElement>("[data-bar]")),
      shown: row.querySelector("[data-total]") as HTMLElement,
      word: row.querySelector("[data-word]") as HTMLElement,
      fill: q(`[data-fill='${subtest.code}']`),
    }
  })
  const grand = q("[data-grand]")
  const model = q("[data-lesson='model']")
  const rules = q("[data-lesson='rules']")
  const checks = qa("[data-check]")
  const checking = q("[data-checking]")
  const steps = qa("[data-step]")
  const bars = qa("[data-step-bar]")
  const marks = qa("[data-mark]")
  const pills = qa("[data-pill]")
  const slots = qa("[data-slot]")
  const movers = qa("[data-mover]")
  const guide = q("[data-guide]")
  const final = q("[data-final]")
  const right = q("[data-right]")
  qa("[data-tick]").forEach((el, k) => el.style.setProperty("--at", String((CHAPTER_AT[k + 1] ?? 0) / END)))

  const boxOf = (el: HTMLElement): Box => {
    let x = 0
    let y = 0
    for (let n: HTMLElement | null = el; n && n !== world; n = n.offsetParent as HTMLElement | null) {
      x += n.offsetLeft
      y += n.offsetTop
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight }
  }

  // Everything is laid out once and only moves by transform, so positions are read again only when the layout changes.
  let laidOut = ""
  const boxes = new Map<HTMLElement, Box>()
  const box = (el: HTMLElement | undefined): Box => {
    if (!el) return { x: 0, y: 0, w: 1, h: 1 }
    const known = boxes.get(el)
    if (known) return known
    const read = boxOf(el)
    boxes.set(el, read)
    return read
  }
  const curves = new Map<LinkName, Curve>()
  let cutAt: Point = [0, 0]
  function layOut(): void {
    boxes.clear()
    for (const name of Object.keys(LINKS) as LinkName[]) {
      const { from, to, down } = LINKS[name]
      const a = box(ends.get(from))
      const b = box(ends.get(to))
      let curve: Curve
      if (down) {
        const up = b.y < a.y
        const p: Point = [a.x + a.w / 2, up ? a.y : a.y + a.h]
        const r: Point = [b.x + b.w / 2, up ? b.y + b.h : b.y]
        const mid = (p[1] + r[1]) / 2
        curve = [p, [p[0], mid], [r[0], mid], r]
      } else {
        const p: Point = [a.x + a.w, a.y + a.h / 2]
        const r: Point = [b.x, b.y + b.h / 2]
        const mid = (p[0] + r[0]) / 2
        curve = [p, [mid, p[1]], [mid, r[1]], r]
      }
      curves.set(name, curve)
      const [p, c1, c2, r] = curve
      lines.get(name)?.setAttribute("d", `M${p} C${c1} ${c2} ${r}`)
    }
    // The line starts inside the exam window, so the cut goes where it is in the open.
    const send = curves.get("send")
    const exam = box(views.get("exam"))
    const open = (exam.x + exam.w + box(ends.get("api")).x) / 2
    for (let k = 0; send && k <= 1; k += 0.01) {
      cutAt = along(send, k)
      if (cutAt[0] >= open) break
    }
    for (const el of [...targets, ...slots, ...marks, ...pills, ...steps, guide]) box(el)
    for (const el of views.values()) box(el)
  }

  const camera = { x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 1 }
  let drawnZ = 1
  let guideY = 0
  let guideV = 0
  let shotShown: Shot | undefined
  const written = new WeakMap<HTMLElement, string>()

  const text = (el: Element, value: string): void => {
    if (el.textContent !== value) el.textContent = value
  }
  const flag = (el: HTMLElement, key: string, value: string): void => {
    if (el.dataset[key] !== value) el.dataset[key] = value
  }
  const move = (el: HTMLElement, transform: string): void => {
    if (written.get(el) === transform) return
    written.set(el, transform)
    el.style.transform = transform
  }
  const show = (el: HTMLElement, opacity: number): void => {
    const value = opacity > 0.001 ? "" : "hidden"
    if (el.style.visibility !== value) el.style.visibility = value
    const seen = opacity.toFixed(3)
    if (el.style.opacity !== seen) el.style.opacity = seen
  }

  function render(t: number, dt: number): void {
    const w = frame.clientWidth
    const h = frame.clientHeight
    const layout = `${w} ${world.offsetWidth} ${world.offsetHeight}`
    if (layout !== laidOut) {
      laidOut = layout
      layOut()
    }
    // The stylesheet narrows the windows on a phone, so their text stays readable there.
    const narrow = box(views.get("exam")).w < 600

    for (const { el, from, to } of timed) {
      const shown = expo(clamp((t - from) / 0.4)) * (1 - clamp((t - to) / 0.2))
      show(el, shown)
      move(el, `translateY(${((1 - shown) * 6).toFixed(2)}px)`)
    }

    // Exam room.
    const left = clockAt(t)
    text(clock, clockText(left))
    ring.style.strokeDashoffset = String(1 - (left % 60) / 60)
    flag(root, "urgency", left <= 300 ? "critical" : left <= 900 ? "warn" : "normal")
    text(sync, SYNC.findLast(([at]) => t >= at)?.[1] ?? "")
    flag(crossed, "crossed", String(t >= CROSSED_AT))
    flag(pick, "picked", String(t >= PICKED_AT))
    const rush = clamp((t - RUSH[0]) / (RUSH[1] - RUSH[0]))
    const answered = t < PICKED_AT ? Q47.number - 1 : Math.round(mix(Q47.number, QUESTIONS, rush))
    const current = rush > 0 ? Math.min(QUESTIONS, answered + 1) : Q47.number
    text(number, String(current))
    tiles.forEach((el, k) => {
      flag(el, "answered", String(k < answered))
      flag(el, "current", String(k + 1 === current))
    })
    for (const el of counts) text(el, el.dataset.answered === "left" ? String(QUESTIONS - answered) : String(answered))
    flag(submit, "ready", String(answered === QUESTIONS))
    // The questions in between are not shown: the paper fades and comes back with the last one.
    show(sheet47, 1 - clamp((t - RUSH[0]) / 0.3))
    show(sheet110, clamp((t - RUSH[1] + 0.1) / 0.35))
    // What has not been sent yet is counted on the empty paper.
    show(waiting, clamp((t - RUSH[0] - 0.2) / 0.3) * (1 - clamp((t - RUSH[1] + 0.2) / 0.3)))
    text(unsent, String(answered - Q47.number))
    flag(root, "cut", String(t >= CUT[0] && t < CUT[1]))
    show(offline, clamp((t - CUT[0]) / 0.25) * (1 - clamp((t - CUT[1]) / 0.25)))
    move(offline, `translate(${cutAt[0].toFixed(1)}px, ${cutAt[1].toFixed(1)}px) translate(-50%, -50%)`)

    // Pointer.
    let seen = 0
    let ringAt = -1
    let px = 0
    let py = 0
    CLICKS.forEach((click, k) => {
      if (t < click.from) return
      const target = box(targets[k])
      const before = CLICKS[k - 1]
      const follows = before && click.from - before.press < 2
      const start = follows ? box(targets[k - 1]) : { ...target, x: target.x - 130, y: target.y + 150 }
      const on = smooth(clamp((t - click.from) / (click.press - 0.15 - click.from)))
      const at = (b: Box): Point => [b.x + Math.min(b.w / 2, 190), b.y + b.h / 2]
      const [x0, y0] = at(start)
      const [x1, y1] = at(target)
      px = mix(x0, x1, on)
      py = mix(y0, y1, on)
      const next = CLICKS[k + 1]
      const stays = next !== undefined && next.from - click.press < 2
      seen = (follows ? 1 : clamp((t - click.from) / 0.25)) * (stays ? 1 : 1 - clamp((t - click.press - 0.35) / 0.25))
      ringAt = (t - click.press) / 0.45
    })
    show(pointer, seen)
    move(pointer, `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) scale(${ringAt > -0.25 && ringAt < 0.35 ? 0.88 : 1})`)
    show(press, ringAt > 0 && ringAt < 1 ? 0.8 * (1 - ringAt) : 0)
    move(press, `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) scale(${mix(0.5, 1.6, expo(clamp(ringAt))).toFixed(3)})`)

    // Packets.
    for (const { el, flight } of flights) {
      const k = clamp((t - flight.from) / (flight.to - flight.from))
      const shown = clamp((t - flight.from) / 0.15) * (1 - clamp((t - flight.to) / 0.18))
      show(el, shown)
      const curve = curves.get(flight.on)
      if (shown <= 0 || !curve) continue
      const [x, y] = along(curve, flight.back ? 1 - smooth(k) : smooth(k))
      move(el, `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${mix(0.9, 1, expo(shown)).toFixed(3)})`)
    }

    // Scoring: every answer turns into a bar as tall as its points, and the totals count along.
    for (const { subtest, row, bars: cells, shown, word, fill } of rows) {
      const [from, to] = subtest.sweep
      const pace = (to - from) / cells.length
      let sum = 0
      cells.forEach((el, k) => {
        const points = Number(subtest.points[k])
        const e = expo(clamp((t - from - k * pace) / 0.35))
        if (t >= from + k * pace) sum += points
        move(el, `scaleY(${(Math.max(0.06, points / 5) * e).toFixed(3)})`)
      })
      text(shown, String(sum))
      const done = t >= to + 0.3
      const passed = totalOf(subtest) >= subtest.pass
      flag(row, "verdict", done ? (passed ? "pass" : "fail") : "open")
      text(word, done ? (passed ? "passed" : "missed") : "")
      move(fill, `scaleX(${((totalOf(subtest) / subtest.max) * expo(clamp((t - 32.1) / 0.9))).toFixed(4)})`)
    }
    text(grand, String(Math.round(TOTAL * expo(clamp((t - 32) / 0.9)))))

    // Check: the model's lesson is dropped, and the rule-based one comes in from below.
    const enter = expo(clamp((t - CHECK.in) / 0.5))
    const drop = smooth(clamp((t - CHECK.dropped) / 0.45))
    show(model, enter * (1 - drop))
    move(model, `translateY(${((1 - enter) * 24 - drop * 28).toFixed(1)}px)`)
    show(checking, enter * (1 - drop))
    const built = expo(clamp((t - CHECK.rules) / 0.5))
    show(rules, built)
    move(rules, `translateY(${((1 - built) * 28).toFixed(1)}px)`)
    checks.forEach((el, k) => flag(el, "state", t < CHECK.failed ? (k === 0 && t >= CHECK.failed - 0.8 ? "live" : "next") : k === 0 ? "failed" : "skipped"))

    // Mentor.
    const step = STEPS.filter((s) => t >= s.at).length - 1
    show(right, mix(0.35, 1, clamp((t - 47.8) / 0.4)))
    steps.forEach((el, k) => flag(el, "state", k === step ? "active" : k < step ? "done" : "next"))
    bars.forEach((el, k) => flag(el, "state", k === step ? "active" : k < step ? "done" : "next"))
    const marking = MARKS.filter((at) => t >= at).length - 1
    marks.forEach((el, k) => {
      flag(el, "on", String(k <= marking))
      flag(el, "spot", String(k === marking && t < STEPS[1].at))
    })
    pills.forEach((el, k) => {
      const e = expo(clamp((t - (MARKS[k] ?? 0) - 0.15) / 0.4))
      show(el, mix(0.25, 1, e))
      move(el, `scale(${mix(0.95, 1, e).toFixed(3)})`)
    })
    movers.forEach((el, k) => {
      const at = MOVES[k] ?? 0
      const go = clamp((t - at) / MOVE_FOR)
      show(el, go > 0 && go < 1 ? clamp(go / 0.12) : 0)
      flag(slots[k] as HTMLElement, "filled", String(go >= 1))
      if (go <= 0 || go >= 1) return
      const a = box(narrow ? pills[k] : marks[k])
      const b = box(slots[k])
      const e = smooth(go)
      const x = mix(a.x + a.w / 2, b.x + b.w / 2, e)
      const y = mix(a.y + a.h / 2, b.y + b.h / 2, e) - Math.sin(Math.PI * e) * (narrow ? 14 : 44)
      move(el, `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`)
    })
    flag(final, "verified", String(step === 3))
    const seat = box(guide)
    const active = steps[Math.max(0, step)]
    const goal = active ? Math.max(0, Math.min(box(ends.get("board")).h - seat.h - 90, box(active).y - box(steps[0]).y)) : 0
    ;[guideY, guideV] = spring(guideY, guideV, goal, 7, dt)
    move(guide, `translateY(${guideY.toFixed(1)}px)`)

    // Camera: spring toward the shot chosen last frame, then aim at this frame's.
    const shot = SHOTS.findLast((s) => t >= s.at) ?? SHOTS[0]
    const stiff = shotShown?.pace ?? DRIFT
    ;[camera.z, camera.vz] = spring(camera.z, camera.vz, camera.tz, stiff, dt)
    ;[camera.x, camera.vx] = spring(camera.x, camera.vx, camera.tx, stiff, dt)
    ;[camera.y, camera.vy] = spring(camera.y, camera.vy, camera.ty, stiff, dt)
    cam.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.z})`
    // The browser draws the scene again at each new scale, which a zoom cannot afford every frame. will-change makes
    // it stretch the picture it has. Leaving it off for one frame draws a sharp one: when the zoom has settled, has
    // gone too far from the last drawing, or the film is paused or scrubbed.
    const zoomed = camera.z / drawnZ
    const settled = Math.abs(camera.tz / camera.z - 1) < 0.004 && Math.abs(zoomed - 1) > 0.005
    const hold = dt > 0 && dt < 1 && !settled && zoomed < SOFT_IN && zoomed > SOFT_OUT
    if (!hold) drawnZ = camera.z
    cam.style.willChange = hold ? "transform" : ""
    shotShown = shot

    const on = (narrow ? shot?.narrow : undefined) ?? shot?.on ?? "exam"
    const view = on === "gap" ? { x: cutAt[0] - GAP.w / 2, y: cutAt[1] - GAP.h / 2, ...GAP } : box(views.get(on))
    const room = narrow ? ROOM.narrow : ROOM.wide
    const vw = view.w + room * 2
    const vh = view.h + room * 2
    // On a phone every view fills the width, and a tall one starts at its top.
    camera.tz = narrow ? w / vw : Math.min(CLOSEST, w / vw, h / vh)
    camera.tx = w / 2 - (view.x + view.w / 2) * camera.tz
    camera.ty = vh * camera.tz > h + 1 ? (room - view.y) * camera.tz : h / 2 - (view.y + view.h / 2) * camera.tz

    text(chapter, CHAPTERS[CHAPTER_AT.filter((m) => t >= m).length - 1] ?? "")
    say(CAPTIONS.findLast(([at]) => t >= at && t < at + CAPTION_FOR)?.[1] ?? "")
  }

  return mountPlayer({ frame, play: q("[data-play]"), range: q("[data-range]"), chapter }, END, render)
}
