// The film's engine: one scrubbable clock over markup that is rendered once. Every frame is a function of time.
import { clamp, expo, mix, smooth, spring } from "../../cinema/motion"
import { mountPlayer, mountSubtitle } from "../../cinema/player"
import {
  BOARD_AT,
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
  RANK,
  RATE,
  RESULT,
  RUSH,
  SELF,
  STEPS,
  SUBTESTS,
  sumOf,
  SYNC,
  TOTAL,
  totalOf,
  TRAP,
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
  { at: 0.25, on: "question", narrow: "pane" },
  { at: 4.1, on: "bar", narrow: "bar", pace: 9 },
  { at: 4.7, on: "server", narrow: "api" },
  { at: 5.95, on: "server", narrow: "database" },
  { at: 7.1, on: "exam", narrow: "bar" },
  { at: 9.2, on: "gap" },
  { at: 10.2, on: "exam", narrow: "pane" },
  { at: 11.4, on: "exam", narrow: "rail" },
  { at: 13.1, on: "rail", narrow: "submit" },
  { at: 14.1, on: "server", narrow: "api" },
  { at: 15.5, on: "sheet" },
  { at: 19.95, on: "result" },
  { at: 22.8, on: "outcome" },
  { at: 26.8, on: "check" },
  { at: 31.4, on: "mentor", narrow: "bank" },
  { at: 32.6, on: "mentor", narrow: "stem" },
  { at: 35.6, on: "mentor", narrow: "bank" },
  { at: 38.4, on: "board", narrow: "answer" },
  { at: 43.7, on: "ranking" },
]
/** How stiff the camera's spring is: a move has settled after about 0.7 s, so the text can be read. */
const PACE = 7
/** Room around a view, and the closest the camera gets. */
const ROOM = { wide: 28, narrow: 12 } as const
const CLOSEST = 1.5
/** What the camera shows around the place where the line to the server is cut. */
const GAP = { w: 420, h: 280 } as const
/** The camera stretches the drawn picture up to this far before it draws a sharp one. */
const SOFT_IN = 1.65
const SOFT_OUT = 0.4
const CAPTION_FOR = 6
/** Which end of a link is where: elements by `data-end`, and whether the line leaves sideways or down. */
const LINKS: Readonly<Record<LinkName, { readonly from: string; readonly to: string; readonly down?: true }>> = {
  send: { from: "bar", to: "api" },
  store: { from: "api", to: "database", down: true },
  score: { from: "server", to: "sheet" },
  result: { from: "sheet", to: "result" },
  lesson: { from: "check", to: "board", down: true },
  rank: { from: "board", to: "ranking" },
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

/** Off quickly, then a long landing: how a hand moves a pointer. */
const reach = (x: number): number => smooth(1 - Math.pow(1 - x, 1.7))
/** For something heavy that crosses the screen: slow at both ends, fast in between. */
const glide = (x: number): number => (x < 0.5 ? 8 * x ** 4 : 1 - (2 - 2 * x) ** 4 / 2)
/** How far a control is pushed in around its click, from 0 to 1. */
const dip = (x: number): number => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * Math.sqrt(x)))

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
  const strike = q("[data-strike]")
  const wash = q("[data-wash]")
  const letter = pick.querySelector("[data-letter]") as HTMLElement
  const traps = qa("[data-trap]")
  const sum = q("[data-sum]")
  const standings = qa("[data-standing]")
  const places = standings.map((el) => el.querySelector("[data-place]") as HTMLElement)
  const self = standings[RANK.before - 1] as HTMLElement
  const selfTiu = q("[data-self-tiu]")
  const selfTotal = q("[data-self-total]")
  const selfState = self.querySelector("[data-state]") as HTMLElement
  const selfPlace = q("[data-self-place]")
  const passLine = q("[data-pass-line]")
  const passRule = q("[data-pass-rule]")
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
    for (const el of [...targets, ...slots, ...marks, ...pills, ...steps, ...traps, ...standings, passLine, sum, guide]) box(el)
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
      const shown = expo(clamp((t - from) / 0.28)) * (1 - clamp((t - to) / 0.12))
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
    move(strike, `scaleX(${expo(clamp((t - CROSSED_AT) / 0.22)).toFixed(3)})`)
    move(wash, `scaleX(${expo(clamp((t - PICKED_AT) / 0.28)).toFixed(3)})`)
    move(letter, `scale(${mix(0.72, 1, t < PICKED_AT ? 1 : expo(clamp((t - PICKED_AT) / 0.26))).toFixed(3)})`)
    traps.forEach((el, k) => {
      show(el, 1 - clamp((t - TRAP.gone) / 0.2))
      move(el, `scaleX(${expo(clamp((t - (TRAP.marks[k] ?? 0)) / 0.25)).toFixed(3)})`)
    })
    // The wrong sum leaves the first percentage and lands at the end of option B's row.
    const go = reach(clamp((t - TRAP.sum) / 0.42))
    const b = box(pick)
    const a = box(traps[0])
    const s = box(sum)
    show(sum, clamp((t - TRAP.sum) / 0.1) * (1 - clamp((t - TRAP.gone) / 0.2)))
    move(sum, `translate(${mix(a.x, b.x + b.w - 42 - s.w, go).toFixed(1)}px, ${mix(a.y, b.y + (b.h - s.h) / 2, go).toFixed(1)}px)`)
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
      const start = follows ? box(targets[k - 1]) : { ...target, x: target.x - 90, y: target.y + 110 }
      const on = reach(clamp((t - click.from) / (click.press - 0.05 - click.from)))
      const at = (b: Box): Point => [b.x + Math.min(b.w / 2, narrow ? 112 : 190), b.y + b.h / 2]
      const [x0, y0] = at(start)
      const [x1, y1] = at(target)
      // A hand swings a little to the side on its way.
      const swing = Math.sin(Math.PI * on) * 0.08
      px = mix(x0, x1, on) + (y1 - y0) * swing
      py = mix(y0, y1, on) - (x1 - x0) * swing
      const next = CLICKS[k + 1]
      const stays = next !== undefined && next.from - click.press < 2
      seen = (follows ? 1 : clamp((t - click.from) / 0.15)) * (stays ? 1 : 1 - clamp((t - click.press - 0.35) / 0.25))
      ringAt = (t - click.press) / 0.32
    })
    targets.forEach((el, k) => {
      const push = dip((t - (CLICKS[k]?.press ?? 0) + 0.05) / 0.2)
      move(el, `scale(${(1 - push * (box(el).w > 300 ? 0.012 : 0.06)).toFixed(4)})`)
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
        const e = expo(clamp((t - from - k * pace) / 0.28))
        if (t >= from + k * pace) sum += points
        move(el, `scaleY(${(Math.max(0.06, points / 5) * e).toFixed(3)})`)
      })
      text(shown, String(sum))
      const done = t >= to + 0.1
      const passed = totalOf(subtest) >= subtest.pass
      flag(row, "verdict", done ? (passed ? "pass" : "fail") : "open")
      text(word, done ? (passed ? "passed" : "missed") : "")
      move(fill, `scaleX(${((totalOf(subtest) / subtest.max) * expo(clamp((t - RESULT.count - 0.1) / 0.7))).toFixed(4)})`)
    }
    text(grand, String(Math.round(TOTAL * expo(clamp((t - RESULT.count) / 0.7)))))

    // Check: the model's lesson is dropped, and the rule-based one comes in from below.
    const enter = expo(clamp((t - CHECK.in) / 0.35))
    const drop = expo(clamp((t - CHECK.dropped) / 0.25))
    show(model, enter * (1 - drop))
    move(model, `translateY(${((1 - enter) * 24 - drop * 28).toFixed(1)}px)`)
    show(checking, enter * (1 - drop))
    const built = expo(clamp((t - CHECK.rules) / 0.35))
    show(rules, built)
    move(rules, `translateY(${((1 - built) * 28).toFixed(1)}px)`)
    checks.forEach((el, k) => flag(el, "state", t < CHECK.failed ? (k === 0 && t >= CHECK.failed - 0.8 ? "live" : "next") : k === 0 ? "failed" : "skipped"))

    // Mentor.
    const step = STEPS.filter((s) => t >= s.at).length - 1
    show(right, mix(0.35, 1, clamp((t - BOARD_AT) / 0.25)))
    steps.forEach((el, k) => flag(el, "state", k === step ? "active" : k < step ? "done" : "next"))
    bars.forEach((el, k) => flag(el, "state", k === step ? "active" : k < step ? "done" : "next"))
    const marking = MARKS.filter((at) => t >= at).length - 1
    marks.forEach((el, k) => {
      flag(el, "on", String(k <= marking))
      flag(el, "spot", String(k === marking && t < STEPS[1].at))
    })
    pills.forEach((el, k) => {
      const e = expo(clamp((t - (MARKS[k] ?? 0) - 0.08) / 0.25))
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
      const e = reach(go)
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

    // Ranking: the film's row climbs to its new place, and each row it passes makes room as it goes by.
    const seat0 = box(self)
    const climb = glide(clamp((t - RANK.climb) / RANK.climbFor))
    const selfY = mix(seat0.y, box(standings[RANK.after - 1]).y, climb)
    const madeWay = (b: Box): number => (b.y < seat0.y ? clamp((b.y + b.h - selfY) / b.h) : 0)
    let place = RANK.before
    standings.forEach((el, k) => {
      const e = expo(clamp((t - RANK.in - k * 0.045) / 0.35))
      const b = box(el)
      const passed = el === self || k < RANK.after - 1 ? 0 : madeWay(b)
      if (passed >= 0.5) place--
      const y = el === self ? selfY - b.y : passed * seat0.h
      show(el, e)
      move(el, `translateY(${(y + (1 - e) * 12).toFixed(1)}px)`)
      if (el !== self) text(places[k] as HTMLElement, `#${k + 1 + (passed >= 0.5 ? 1 : 0)}`)
      flag(el, "compared", String(t >= RANK.compare && t < RANK.passed && (el === self || k === RANK.before - 3)))
    })
    text(places[RANK.before - 1] as HTMLElement, `#${place}`)
    text(selfPlace, `#${place}`)
    move(passLine, `translateY(${(madeWay(box(passLine)) * seat0.h).toFixed(1)}px)`)
    move(passRule, `scaleX(${glide(clamp((t - RANK.line) / 0.5)).toFixed(4)})`)
    const gained = expo(clamp((t - RANK.passed) / 0.4))
    text(selfTiu, String(Math.round(mix(SELF.before.scores[1], SELF.after.scores[1], gained))))
    text(selfTotal, String(Math.round(mix(sumOf(SELF.before), sumOf(SELF.after), gained))))
    const over = t >= RANK.passed + 0.2
    flag(selfTiu, "short", String(!over))
    flag(self, "passed", String(over))
    text(selfState, over ? "Memenuhi" : "Belum")

    // Camera: spring toward the shot chosen last frame, then aim at this frame's.
    const shot = SHOTS.findLast((s) => t >= s.at) ?? SHOTS[0]
    const stiff = shotShown?.pace ?? PACE
    ;[camera.z, camera.vz] = spring(camera.z, camera.vz, camera.tz, stiff, dt)
    ;[camera.x, camera.vx] = spring(camera.x, camera.vx, camera.tx, stiff, dt)
    ;[camera.y, camera.vy] = spring(camera.y, camera.vy, camera.ty, stiff, dt)
    cam.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.z})`
    // The browser draws the scene again at each new scale, which a zoom cannot afford every frame. will-change makes
    // it stretch the picture it has. Leaving it off for one frame draws a sharp one: when the zoom has settled, has
    // gone too far from the last drawing, or the film is paused or scrubbed.
    const zoomed = camera.z / drawnZ
    const settled = Math.abs(camera.tz / camera.z - 1) < 0.002 && Math.abs(zoomed - 1) > 0.005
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

  return mountPlayer({ frame, play: q("[data-play]"), range: q("[data-range]"), chapter }, END / RATE, (t, dt) => render(t * RATE, dt * RATE))
}
