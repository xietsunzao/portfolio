// The playback engine. It runs one scrubbable clock and writes transforms straight to the DOM each frame, as Drift
// Studio's canvas does, since a React render per frame for 250 shapes and four cursors would drop frames.
import {
  BENCH,
  BRIEFS,
  CAPS,
  CHAPTERS,
  FACES,
  GATES,
  HANDS,
  LINES,
  MARKS,
  NOD,
  REFERENCES,
  REGIONS,
  REPORTS,
  ROUND_2_CALL,
  WORDS,
  type Box,
  type Mood,
  type NodKind,
} from "./script"

export interface LayerMeta {
  readonly name: string
  readonly shapes: number
  /** Shapes in round 3 by id prefix, the count Drift logs: lead, then Painter 1 to 3. */
  readonly hands: readonly number[]
  /** Shapes by the agent whose call drew them. */
  readonly drawn: readonly number[]
}

export interface CinemaData {
  readonly defs: string
  readonly layers: readonly string[]
  readonly meta: readonly LayerMeta[]
  readonly calls: number
  /** Each painter's task in call indices: when the lead handed it over and when it returned. */
  readonly spans: Readonly<Record<string, readonly [number, number]>>
}

export interface CinemaParts {
  readonly frame: HTMLElement
  readonly cam: HTMLElement
  readonly rig: HTMLElement
  readonly plan: HTMLElement
  readonly planShapes: readonly SVGGeometryElement[]
  readonly planSvg: SVGSVGElement
  readonly refs: HTMLElement
  readonly layers: HTMLElement
  readonly defs: SVGSVGElement
  readonly planes: readonly HTMLElement[]
  readonly cursors: HTMLElement
  readonly cues: SVGSVGElement
  /** Chapter marks on the scrubber, the current chapter's name, the subtitle line and the full transcript. */
  readonly ticks: readonly HTMLElement[]
  readonly chapter: HTMLElement
  readonly sub: HTMLElement
  readonly log: HTMLElement
  /** The review boxes, drawn over the picture in artboard units, and the gate's check panel in screen space. */
  readonly marks: SVGSVGElement
  readonly gate: HTMLElement
  readonly play: HTMLButtonElement
  readonly range: HTMLInputElement
  readonly out: HTMLOutputElement
}

/** Class names from the component's CSS module, for the markup the engine writes itself. */
export interface CinemaClasses {
  readonly cursor: string
  readonly arrow: string
  readonly tag: string
  readonly face: string
  readonly who: string
  readonly word: string
  readonly swatch: string
  readonly ref: string
  readonly logWho: string
  readonly logTo: string
}

interface Pt {
  x: number
  y: number
}

interface Item {
  readonly ink: SVGElement
  readonly real: SVGElement | undefined
  readonly hand: number
  readonly call: number
  readonly layer: number
  readonly pts: readonly Pt[]
  readonly len: number
  readonly inside: Pt | null
  readonly paint: string
  begin: number
  dur: number
  colourAt: number
  each: number
}

interface Remark {
  readonly h: number
  readonly at: number
  readonly end: number
  readonly text: string
  readonly mood: Mood
  readonly to: number | null
}

interface Nod {
  readonly h: number
  readonly at: number
  readonly dur: number
  readonly y: number
  readonly tilt: number
  readonly peaks: number
}

interface Arc {
  readonly from: number
  readonly to: number
  readonly at: number
  readonly dur: number
  readonly kind: "summon" | "talk"
}

interface Shot {
  readonly at: number
  readonly end: number
  readonly who: readonly number[]
  readonly max: number
  /** The camera's spring stiffness on this shot. */
  readonly pace: number
  /** A whip: the camera rushes in at WHIP stiffness for WHIP_FOR, blurred by its speed. */
  readonly blur: boolean
  /** A fixed frame instead of a cast: centre x and y as fractions of the picture, and the zoom. Below zoom 1 the
   *  x and y place the picture's centre in the view instead, as a thumbnail. */
  readonly focus: readonly [number, number, number] | null
}

interface LogLine {
  /** The speaker: a hand, or -1 for the gate. */
  readonly h: number
  readonly at: number
  readonly text: string
  readonly to: number | null
  /** The shortened line the subtitle shows; lines without one stay in the transcript. */
  readonly cap: string | null
}

interface Agent {
  readonly i: number
  readonly cursor: HTMLElement
  readonly arrow: SVGSVGElement
  readonly word: HTMLElement
  readonly face: SVGPathElement
  readonly plane: HTMLElement
  readonly mark: HTMLElement
  x: number
  y: number
  layer: number
  shown: string
  summon: number
  report: number
  first: number
  to: number
  /** When a painter leaves the bench for good. */
  bye: number
  lastEnd: number
  px: number
  py: number
  vx: number
  vy: number
  gx: number
  gy: number
  tilt: number
  vgx: number
  vgy: number
  vtilt: number
  sx: number
  sy: number
  vis: boolean
  on: boolean
  bench: boolean
  remark: Remark | null
  mood: Mood
  paint: string
}

const SAMPLES = 24
const REF = 1.15
const REF_STEP = 0.85
const PLAN_AT = 3 * REF_STEP + REF + 0.1
const PLAN = 3.2
const CONCEPT = PLAN_AT + PLAN + 0.3
const TILT = 1.1
const PAINT_AT = CONCEPT + TILT
// Drift's replay pace, compressed: an outline takes time by the square root of its length, within these bounds (s).
const PER_ROOT = 0.0022
const TRACE_MIN = 0.06
const TRACE_MAX = 0.34
const COLOUR_SHARE = 0.25
const FADE = 0.26
const CALL_STEP = 0.12
const SUMMON = 1.1
const TALK = 1.0
const HEAR = 0.9
const BEAT = 0.8
const CALL_GAP = 1.2
const BRIEF = BENCH.length * BEAT + 1.0 + 3 * CALL_GAP + 0.8
// Camera stiffness: a drift between shots, a whip on a speaker change (settles in about 0.3 s).
const DRIFT = 3.4
const WHIP = 16
const WHIP_FOR = 0.35
// Motion blur grows with camera speed during a whip, in px of blur per px/s, up to BLUR_MAX.
const BLUR_PER = 1 / 900
const BLUR_MAX = 2
const SUB_HOLD = 4
// Review: each flagged part gets a shot of the box, then a cut to the bench where its painter sees it.
const MARK_AT = 2.0
const MARK_BOX = 1.1
const MARK_BENCH = 0.7
const MARK_STEP = MARK_BOX + MARK_BENCH
const REVIEW_END = MARK_AT + MARKS.length * MARK_STEP + 1.6
// Gate: the picture shrinks to the 360 px thumbnail the gate measures, the checks come in beside it, and the
// thumbnail opens straight into the region the lead looked at next.
const GATE = 2.6
const LOOK = 1.3
const GATE_PACE = 7
const THUMB: readonly [number, number, number] = [0.33, 0.5, 0.42]
const CHECKS = 8

const clamp = (x: number): number => Math.min(1, Math.max(0, x))
const expo = (x: number): number => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x))
const smooth = (x: number): number => x * x * (3 - 2 * x)
const mix = (a: number, b: number, k: number): number => a + (b - a) * k
const bez = (a: number, c: number, b: number, e: number): number => (1 - e) * (1 - e) * a + 2 * (1 - e) * e * c + e * e * b

/** One frame of a critically damped spring, solved exactly (Drift's viewport.ts): it eases from rest and settles
 *  without overshoot at any frame rate, and a long step, as from a scrub, lands on the goal. */
function spring(x: number, v: number, to: number, w: number, dt: number): [number, number] {
  const d = x - to
  const k = (v + w * d) * dt
  const e = Math.exp(-w * dt)
  return [to + (d + k) * e, (v - w * k) * e]
}

/** Drift's C2-continuous nod: zero velocity in and out; a double nod stays dipped between its beats. */
function nodCurve(u: number, peaks: number): number {
  if (u <= 0 || u >= 1) return 0
  const env = Math.sin(Math.PI * u ** 0.86)
  if (peaks <= 1) return env * env * env
  return env * (0.26 + 0.74 * (0.5 - 0.5 * Math.cos(Math.PI * 4 * u)))
}

const along = (pts: readonly Pt[], d: number): Pt => {
  const f = d * SAMPLES
  const i0 = Math.min(SAMPLES - 1, Math.floor(f))
  const u = f - i0
  const a = pts[i0] ?? { x: 0, y: 0 }
  const b = pts[i0 + 1] ?? a
  return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u) }
}

const GEOMETRY = "path,rect,ellipse,circle,polygon,polyline,line"

function sample(geo: SVGGeometryElement, toUser: DOMMatrix | null): Pt[] {
  const total = geo.getTotalLength()
  const ctm = geo.getScreenCTM()
  const m = toUser && ctm ? toUser.multiply(ctm) : null
  const pts: Pt[] = []
  for (let j = 0; j <= SAMPLES; j++) {
    const p = geo.getPointAtLength((total * j) / SAMPLES)
    pts.push(m ? p.matrixTransform(m) : { x: p.x, y: p.y })
  }
  return pts
}

const escape = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c)

/** Puts the run on the stage and plays it once when most of it is on screen. Returns a teardown. */
export function mountCinema(parts: CinemaParts, data: CinemaData, cls: CinemaClasses): () => void {
  const { frame, cam: camEl, rig, plan, planShapes, refs, layers: layerHost, cues, chapter: chapterEl, sub, log, play, range, out } =
    parts
  parts.defs.innerHTML = data.defs
  layerHost.innerHTML = data.layers.join("")
  refs.innerHTML = REFERENCES.map(
    (r, k) =>
      `<figure class="${cls.ref}" style="left:${3 + k * 11}%"><img src="${r.photo}" alt="" decoding="async"><figcaption><b>${escape(r.title)}</b>${escape(r.kind)}</figcaption></figure>`,
  ).join("")
  const refEls = Array.from(refs.children) as HTMLElement[]
  const layerEls = Array.from(layerHost.children) as HTMLElement[]

  parts.cursors.innerHTML = HANDS.map(
    (h, i) =>
      `<div class="${cls.cursor}" style="--hand:var(--h${i})"><svg class="${cls.arrow}" viewBox="0 0 16 20"><path d="M1.5 1.5v14.2l3.9-3.6 2.6 6.1 2.6-1.1-2.6-6h5.5z"/></svg><span class="${cls.tag}"><svg class="${cls.face}" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.7"/><path/></svg><span class="${cls.who}">${h.who}</span><span class="${cls.word}"></span><i class="${cls.swatch}"></i></span></div>`,
  ).join("")
  const agents: Agent[] = (Array.from(parts.cursors.children) as HTMLElement[]).map((cursor, i) => {
    const plane = parts.planes[i] as HTMLElement
    return {
      i,
      cursor,
      arrow: cursor.querySelector("svg") as SVGSVGElement,
      word: cursor.querySelector(`.${cls.word}`) as HTMLElement,
      face: cursor.querySelector(`.${cls.face} path`) as SVGPathElement,
      plane,
      mark: plane.firstElementChild as HTMLElement,
      x: 2400,
      y: 1100,
      layer: 0,
      shown: "",
      summon: Infinity,
      report: Infinity,
      first: Infinity,
      to: Infinity,
      bye: Infinity,
      lastEnd: 0,
      px: 0,
      py: 0,
      vx: 0,
      vy: 0,
      gx: 0,
      gy: 0,
      tilt: 0,
      vgx: 0,
      vgy: 0,
      vtilt: 0,
      sx: 0,
      sy: 0,
      vis: false,
      on: false,
      bench: false,
      remark: null,
      mood: "idle",
      paint: "",
    }
  })
  const lead = agents[0] as Agent

  // Every shape's ink and real twins, its hand, call, flat colour and points along its first outline, sampled once
  // while the stage is flat so the pen tip costs no getPointAtLength per frame.
  const items: Item[] = []
  const layers = layerEls.map((el, li) => {
    const ink = el.querySelector("[data-ink]") as SVGSVGElement
    const ctm = ink.getScreenCTM()
    const toUser = ctm ? ctm.inverse() : null
    const reals = Array.from((el.querySelector("[data-real]") as SVGSVGElement).children) as SVGElement[]
    ;(Array.from(ink.children) as SVGElement[]).forEach((node, k) => {
      const geo = (node.matches(GEOMETRY) ? node : node.querySelector(GEOMETRY)) as SVGGeometryElement | null
      const pts = geo ? sample(geo, toUser) : []
      let len = 0
      for (let j = 1; j < pts.length; j++) {
        const a = pts[j - 1] as Pt
        const b = pts[j] as Pt
        len += Math.hypot(b.x - a.x, b.y - a.y)
      }
      const real = reals[k]
      const painted = real ? (real.matches("[fill]") ? real : real.querySelector('[fill]:not([fill="none"])')) : null
      const fill = painted?.getAttribute("fill") ?? ""
      const inside = pts.length
        ? { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length }
        : null
      items.push({
        ink: node,
        real,
        hand: Number(node.dataset.h),
        call: Number(node.dataset.c),
        layer: li,
        pts,
        len,
        inside,
        paint: fill && fill !== "none" && !fill.startsWith("url(") ? fill : "",
        begin: Infinity,
        dur: 0,
        colourAt: Infinity,
        each: 0,
      })
    })
    return { el, first: Infinity }
  })
  const planPts = planShapes.map((el) => sample(el, null).map((p) => ({ x: p.x * 32, y: p.y * 32 })))

  // The schedule, as Drift's replay runs it: each agent has one lane and draws one shape at a time; lanes run side by
  // side and calls start in the run's order. The briefing holds every lane where the first painter call comes, and
  // the review where the lead takes over again after the last painter returns.
  const perCall = new Map<number, Item[]>()
  for (const it of items) perCall.set(it.call, [...(perCall.get(it.call) ?? []), it])
  const spans = Object.values(data.spans)
  const briefAt = Math.min(...spans.map((s) => s[0]))
  const reviewAt = Math.max(...spans.map((s) => s[1]))
  const lane = [PAINT_AT, PAINT_AT, PAINT_AT, PAINT_AT]
  let prev = PAINT_AT - CALL_STEP
  let B0 = -1
  let R0 = -1
  let G1 = -1
  for (const c of [...perCall.keys()].sort((a, b) => a - b)) {
    const list = perCall.get(c) ?? []
    const h = list[0]?.hand ?? 0
    if (B0 < 0 && c >= briefAt) {
      B0 = Math.max(prev, ...lane)
      prev = B0 + BRIEF
      lane.fill(prev)
    }
    if (R0 < 0 && c >= reviewAt) {
      R0 = Math.max(prev, ...lane)
      prev = R0 + REVIEW_END
      lane.fill(prev)
    }
    // Round 1 is saved and gated before the lead's round 2 additions start.
    if (G1 < 0 && c >= ROUND_2_CALL) {
      G1 = Math.max(prev, ...lane) + 0.2
      prev = G1 + GATE + 0.15 - CALL_STEP
      lane.fill(prev)
    }
    let at = Math.max(prev + CALL_STEP, lane[h] ?? 0)
    prev = at
    let traced = 0
    for (const it of list) {
      it.begin = at
      it.dur = Math.min(TRACE_MAX, Math.max(TRACE_MIN, Math.sqrt(it.len) * PER_ROOT))
      at += it.dur
      traced += it.dur
      const L = layers[it.layer]
      if (L) L.first = Math.min(L.first, it.begin)
    }
    const each = Math.max(0.04, (traced * COLOUR_SHARE) / list.length)
    for (const it of list) {
      it.colourAt = at
      it.each = each
      at += each
    }
    lane[h] = at
    ;(agents[h] as Agent).lastEnd = at
  }
  const PAINT_END = Math.max(...lane) + FADE
  // The parts come together, flat, for the review.
  const CLOSE_AT = R0
  const CLOSE = 1.5
  if (G1 < 0) G1 = PAINT_END + 0.2
  const gateAt: number[] = []
  GATES.forEach((g, k) => {
    const prevGate = gateAt[k - 1]
    const at = prevGate === undefined ? G1 : prevGate + GATE + (GATES[k - 1]?.looks.length ?? 0) * LOOK
    gateAt.push(k === 1 ? Math.max(at, PAINT_END + 0.2) : at)
  })
  const lastGate = gateAt[gateAt.length - 1] ?? G1
  const END = lastGate + GATE + 2.4
  const byHand = [0, 1, 2, 3].map((h) => items.filter((it) => it.hand === h))

  // Studio beats: tag remarks, nods, summon and talk arcs, camera shots and the log lines they quote.
  const remarks: Remark[] = []
  const nods: Nod[] = []
  const arcs: Arc[] = []
  const shots: Shot[] = []
  const lines: LogLine[] = []
  const say = (h: number, at: number, dur: number, text: string, mood: Mood, to: number | null = null): void => {
    remarks.push({ h, at, end: at + dur, text, mood, to })
  }
  const nod = (h: number, at: number, kind: NodKind): void => {
    nods.push({ h, at, ...NOD[kind] })
  }
  const shot = (at: number, end: number, who: readonly number[], max: number, whip = false): void => {
    shots.push({ at, end, who, max, pace: DRIFT, blur: whip, focus: null })
  }
  // A shot that frames a box of the artboard, filling most of the view.
  const frameBox = (at: number, end: number, [x0, y0, x1, y1]: Box, max: number, pace: number, blur: boolean): void => {
    const z = Math.min(max, 0.85 / ((x1 - x0) / 4800), 0.85 / ((y1 - y0) / 3200))
    shots.push({ at, end, who: [], max, pace, blur, focus: [(x0 + x1) / 9600, (y0 + y1) / 6400, z] })
  }
  const note = (h: number, at: number, key: keyof typeof LINES, to: number | null = null): void => {
    lines.push({ h, at, text: LINES[key], to, cap: CAPS[key] })
  }
  const quote = (h: number, at: number, text: string, to: number | null, cap: string | null): void => {
    lines.push({ h, at, text, to, cap })
  }

  REFERENCES.forEach((r, k) => say(0, k * REF_STEP, REF_STEP, `checking ${r.subject}`, "look"))
  note(0, 0, "subjects")
  note(0, PLAN_AT, "artboard")
  note(0, PAINT_AT, "palette")

  // The bench talks first, a whip to each speaker; then a whip to the lead, who zooms out and calls them to work.
  BENCH.forEach(([p, q, line, mood], k) => {
    const at = B0 + k * BEAT
    shot(at, at + BEAT, [p], 2.6, true)
    say(p, at + 0.05, BEAT - 0.08, line, mood, q)
    arcs.push({ from: p, to: q, at: at + 0.05, dur: 0.75, kind: "talk" })
    nod(q, at + 0.3, "bob")
  })
  const leadCut = B0 + BENCH.length * BEAT
  const callsAt = leadCut + 1.0
  shot(leadCut, leadCut + 1.0, [0], 2.4, true)
  say(0, leadCut + 0.05, 1.0, "splitting the work", "think")
  note(0, leadCut + 0.05, "split")
  ;[1, 2, 3].forEach((p) => {
    const brief = BRIEFS[p] as NonNullable<(typeof BRIEFS)[number]>
    const at = callsAt + (p - 1) * CALL_GAP
    const ag = agents[p] as Agent
    ag.summon = at
    say(0, at, 1.15, `P${p}, ${brief.ask}`, "got", p)
    nod(0, at, "nod")
    nod(p, at + 0.18, "yes")
    arcs.push({ from: 0, to: p, at, dur: SUMMON, kind: "summon" })
    quote(0, at, brief.quote, p, null)
    say(p, at + 0.5, 1.2, brief.move, "look")
  })

  ;[1, 2, 3].forEach((p) => {
    const ag = agents[p] as Agent
    const [remark, said, cap] = REPORTS[p] as readonly [string, string, string]
    const at = p === 3 ? R0 : ag.lastEnd + 0.15
    ag.report = at
    ag.first = Math.min(...(byHand[p] ?? []).map((it) => it.begin))
    ag.to = at + 1.8
    say(p, at, 1.7, remark, "done", 0)
    nod(p, at, "bob")
    nod(0, at + 0.3, "yes")
    arcs.push({ from: p, to: 0, at, dur: TALK, kind: "talk" })
    shot(at - 0.4, at + 1.8, [p, 0], 1.9)
    quote(p, at, said, 0, cap)
  })
  // Review: the lead boxes each painter's part it will redo, and a cut to the bench shows that painter seeing it.
  const markAt = MARKS.map((_, k) => R0 + MARK_AT + k * MARK_STEP)
  MARKS.forEach((m, k) => {
    const at = markAt[k] as number
    frameBox(at, at + MARK_BOX, m.box, 2.4, WHIP, true)
    say(0, at + 0.1, MARK_BOX + MARK_BENCH - 0.1, m.remark, "look")
    note(0, at + 0.1, m.line)
    shot(at + MARK_BOX, at + MARK_STEP, [m.p], 2.6, true)
    nod(m.p, at + MARK_BOX + 0.12, "bob")
  })
  const fixesAt = R0 + MARK_AT + MARKS.length * MARK_STEP
  shot(fixesAt, R0 + REVIEW_END, [0], 2.1, true)
  say(0, fixesAt + 0.05, 1.5, "handling the fixes myself", "adjust")
  nod(0, fixesAt + 0.05, "nod")
  note(0, fixesAt + 0.05, "fixes")

  // Gate: shrink to the thumbnail with the checks beside it, then open into each region the lead looked at.
  const looks: { at: number; box: Box }[] = []
  GATES.forEach((g, k) => {
    const at = gateAt[k] as number
    shots.push({ at, end: at + GATE, who: [], max: 1, pace: GATE_PACE, blur: false, focus: THUMB })
    quote(-1, at + 0.4, g.text, null, null)
    g.looks.forEach(([x, y, lw, lh], j) => {
      const box: Box = [x, y, x + lw, y + lh]
      const la = at + GATE + j * LOOK
      looks.push({ at: la, box })
      frameBox(la, la + LOOK, box, 2.6, GATE_PACE, false)
    })
  })
  note(0, G1, "save")
  note(0, G1 + GATE, "edges")
  note(0, (gateAt[1] ?? G1) + GATE, "dust")
  note(0, lastGate, "round")
  lines.sort((a, b) => a.at - b.at)
  lead.to = lastGate
  for (const ag of agents.slice(1)) ag.bye = G1

  // Three cue slots cover the most arcs that overlap.
  cues.innerHTML = '<g><path/><circle r="12"/></g>'.repeat(3)
  const cueEls = Array.from(cues.children) as SVGGElement[]

  const camera = { x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 1 }
  let t = 0
  let playing = false
  let last = 0
  let raf = 0
  let subShown: LogLine | null = null
  let lastShot: Shot | null = null
  const inkOf = (h: number): string =>
    h < 0 ? "--c:currentColor;--c-dark:currentColor" : `--c:var(--i${h});--c-dark:var(--h${h})`
  const nameOf = (h: number): string => (h < 0 ? "Gate" : (HANDS[h]?.who ?? ""))
  // Chapter starts after concept: base, briefing, painting, review, gate.
  const chapterAt = [CONCEPT, B0, B0 + BRIEF, R0, G1]
  chapterAt.forEach((m, k) => parts.ticks[k]?.style.setProperty("--at", String(m / END)))
  log.innerHTML = lines
    .map((e) => {
      const to = e.to !== null ? ` <span class="${cls.logTo}">to ${nameOf(e.to)}</span>` : ""
      return `<li style="${inkOf(e.h)}"><span class="${cls.logWho}">${nameOf(e.h)}${to}</span><q>${escape(e.text)}</q></li>`
    })
    .join("")

  // Review boxes in the flagged painter's ink, drawn in like the plan's boxes.
  parts.marks.innerHTML = MARKS.map(
    ({ p, box: [x0, y0, x1, y1] }) =>
      `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="48" pathLength="1" style="--c:var(--i${p});--c-dark:var(--h${p})"/>`,
  ).join("")
  const markEls = Array.from(parts.marks.children) as SVGRectElement[]
  // The gate's panel: six passing checks as ticks, then the two warnings with their numbers.
  const TICK = '<svg viewBox="0 0 12 12"><path d="M2.6 6.4l2.3 2.3 4.6-5"/></svg>'
  const BANG = '<svg viewBox="0 0 12 12"><path d="M6 3v3.6M6 9h0"/></svg>'
  parts.gate.innerHTML =
    `<p>Round <b data-round>1</b> of 3</p>` +
    `<p data-ok>${`<i data-j>${TICK}</i>`.repeat(CHECKS - 2)}<span data-j>6 checks pass</span></p>` +
    `<p data-warn data-j><i>${BANG}</i><span>flat colour <b data-flat></b>, floor 0.45</span></p>` +
    `<p data-warn data-j><i>${BANG}</i><span>4 line weights, guide says 3</span></p>`
  const gateRound = parts.gate.querySelector("[data-round]") as HTMLElement
  const gateFlat = parts.gate.querySelector("[data-flat]") as HTMLElement
  const pops = Array.from(parts.gate.querySelectorAll<HTMLElement>("[data-j]"))
  let gateShown = -1

  const remarkFor = (h: number): Remark | null => remarks.find((r) => r.h === h && t >= r.at && t < r.end) ?? null
  // What a hand's pen is doing now: tracing an outline, laying a colour, or nothing.
  const penOf = (h: number): { it: Item; tracing: boolean } | null => {
    for (const it of byHand[h] ?? []) {
      if (t >= it.begin && t < it.begin + it.dur) return { it, tracing: true }
      if (t >= it.colourAt && t < it.colourAt + it.each) return { it, tracing: false }
    }
    return null
  }

  function render(dt: number): void {
    const w = frame.clientWidth
    const h = frame.clientHeight
    const scale = w / 4800
    const gap = w * 0.085
    const open = smooth(clamp((t - CONCEPT) / TILT)) - smooth(clamp((t - CLOSE_AT) / CLOSE))
    const dolly = clamp((t - PAINT_AT) / (PAINT_END - PAINT_AT))
    rig.style.transform = `translateX(${-7 * open}%) rotateY(${(-44 - 12 * dolly) * open}deg) rotateX(${7 * open}deg) scale(${1 - 0.32 * open}) translateZ(${-(layers.length / 2) * gap * open}px)`

    // A reference card grows out of the lead's tag, the way a thumbnail opens into a page, and its photo resolves
    // from a blurred paper white while the lead looks; then it lifts and arcs onto the corner as the next one comes.
    const tagX = w * 0.57 + 60
    const tagY = h * 0.4 + w * 0.17 + 26
    refEls.forEach((card, k) => {
      const u = (t - k * REF_STEP) / REF
      if (u <= 0) {
        card.style.opacity = "0"
        return
      }
      const fly = expo(clamp(u / 0.42))
      const pin = clamp((u - 0.72) / 0.42)
      const pe = smooth(pin)
      const cw = w * 0.1
      const px = w * (0.03 + k * 0.11) + cw / 2
      const py = h * 0.04 + cw * 0.6
      const fx = w * 0.42
      const fy = h * 0.4
      const x = pin > 0 ? bez(fx, (fx + px) / 2, px, pe) : bez(tagX, tagX + (fx - tagX) * 0.2, fx, fly)
      const y = pin > 0 ? bez(fy, Math.min(fy, py) - h * 0.12, py, pe) : bez(tagY, fy, fy, fly)
      const z = pin > 0 ? mix(120, 0, pe) : mix(0, 120, fly)
      const rz = pin > 0 ? mix(-2, k % 2 ? 3 : -3, pe) : mix(0, -2, fly)
      const sc = pin > 0 ? mix(3, 1, pe) : mix(0.25, 3, fly)
      card.style.transform = `translate3d(${x - px}px, ${y - py}px, ${z}px) rotateZ(${rz}deg) scale(${sc})`
      card.style.opacity = String(clamp(u / 0.06) * (1 - clamp((t - CONCEPT) / TILT)))
      const dev = clamp((u - 0.18) / 0.4)
      const img = card.firstElementChild as HTMLElement | null
      if (img)
        img.style.filter = `grayscale(${1 - dev}) brightness(${mix(1.9, 1, dev)}) contrast(${mix(0.6, 1, dev)}) blur(${mix(2, 0, dev)}px)`
    })

    const planT = (t - PLAN_AT) / PLAN
    planShapes.forEach((el, k) => {
      const d = clamp(planT * planShapes.length - k)
      el.style.setProperty("--d", String(d))
      el.style.visibility = d > 0 ? "" : "hidden"
    })
    parts.planSvg.style.opacity = String(1 - clamp((t - CONCEPT) / (TILT * 0.8)))
    plan.style.transform = `translateZ(${-gap * open}px)`

    layers.forEach((L, k) => {
      const shown = clamp((t - L.first + 0.3) / 0.35)
      L.el.style.opacity = String(shown)
      L.el.style.transform = `translateZ(${k * gap * open + (1 - expo(shown)) * 60}px)`
    })
    for (const it of items) {
      const d = clamp((t - it.begin) / it.dur)
      const fill = clamp((t - it.colourAt) / FADE)
      it.ink.style.setProperty("--d", String(d))
      it.ink.style.visibility = d > 0 && fill < 1 ? "" : "hidden"
      it.ink.style.opacity = String(1 - fill)
      if (it.real) it.real.style.opacity = String(fill)
    }

    // The camera springs toward the shot chosen last frame: a slow drift, or a whip with motion blur.
    const cw = !lastShot ? DRIFT : lastShot.blur ? (t < lastShot.at + WHIP_FOR ? WHIP : DRIFT) : lastShot.pace
    ;[camera.z, camera.vz] = spring(camera.z, camera.vz, camera.tz, cw, dt)
    ;[camera.x, camera.vx] = spring(camera.x, camera.vx, camera.tx, cw, dt)
    ;[camera.y, camera.vy] = spring(camera.y, camera.vy, camera.ty, cw, dt)
    camEl.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.z})`
    const blur = cw === WHIP ? Math.min(BLUR_MAX, Math.hypot(camera.vx, camera.vy, camera.vz * w * 0.5) * BLUR_PER) : 0
    camEl.style.filter = blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : ""


    // Agent positions live in the unzoomed frame; the camera maps them to the screen.
    const f = frame.getBoundingClientRect()
    const placeOf = (ag: Agent, x: number, y: number, z: number): [number, number] => {
      ag.mark.style.transform = `translate(${x * scale}px, ${y * scale}px)`
      ag.plane.style.transform = `translateZ(${z}px)`
      const r = ag.mark.getBoundingClientRect()
      return [(r.left - f.left - camera.x) / camera.z, (r.top - f.top - camera.y) / camera.z]
    }
    const markNow = markAt.findIndex((a) => t >= a - 0.3 && t < a + MARK_STEP)
    const lookNow = looks.find((l) => t >= l.at && t < l.at + LOOK) ?? null
    for (const ag of agents) {
      const i = ag.i
      const remark = remarkFor(i)
      const gating = gateAt.some((a) => t >= a && t < a + GATE)
      const visible = t >= 0 && (i ? t < ag.bye : t < ag.to && !gating)
      ag.on = visible
      if (!visible) {
        ag.cursor.style.opacity = "0"
        ag.vis = false
        continue
      }
      const pen = penOf(i)
      let mood: Mood = "think"
      let z = ag.layer * gap * open + 2
      let bench = false
      let pre: [number, number] | null = null
      let paint = ""
      let w0 = 24
      if (pen) {
        const p = pen.tracing ? along(pen.it.pts, clamp((t - pen.it.begin) / pen.it.dur)) : pen.it.inside
        if (p) {
          ag.x = p.x
          ag.y = p.y
        }
        ag.layer = pen.it.layer
        z = ag.layer * gap * open + 2
        mood = pen.tracing ? "sketch" : "colour"
        if (!pen.tracing) paint = pen.it.paint
        // Drift aims the pen tip hard (ease 30) and a colour point softer (ease 14).
        w0 = pen.tracing ? 60 : 28
      }
      const region = REGIONS[i]
      if (i === 0) {
        const heard = [1, 2, 3].find((p) => {
          const a = agents[p] as Agent
          return t >= a.report - HEAR && t < a.report + 1.7
        })
        if (t < PLAN_AT) {
          pre = [w * 0.57, h * 0.4 + w * 0.17]
          mood = "look"
          w0 = 6
        } else if (t < CONCEPT) {
          const k = Math.min(planShapes.length - 1, Math.floor(clamp(planT) * planShapes.length))
          const p = along(planPts[k] ?? [], clamp(planT * planShapes.length - k))
          ag.x = p.x
          ag.y = p.y
          mood = planT < 1 ? "sketch" : "done"
          z = -gap * open
          w0 = 60
        } else if (t >= B0 - 0.5 && t < B0 + BRIEF) {
          pre = [w * 0.56, h * 0.66]
          mood = "think"
          w0 = 6
        } else if (markNow >= 0) {
          // The lead hovers at the corner of the part it is about to redo.
          const box = (MARKS[markNow] as (typeof MARKS)[number]).box
          ag.x = box[0] + 60
          ag.y = box[1] + 60
          mood = "look"
          z = 2
          w0 = 8
        } else if (heard !== undefined && !pen) {
          const a = agents[heard] as Agent
          pre = [a.px - 70, a.py - 48]
          mood = "look"
          w0 = 6
        } else if (lookNow && !pen) {
          const [x0, y0, x1, y1] = lookNow.box
          const u = (t - lookNow.at) / LOOK
          ag.x = mix(x0, x1, 0.4 + 0.2 * u)
          ag.y = mix(y0, y1, 0.4)
          mood = u < 0.5 ? "look" : "adjust"
          z = 2
          w0 = 6
        }
      } else if (t < ag.summon || t >= ag.to) {
        // On the bench before its call and after its report; it winces when the lead boxes its part.
        bench = true
        const flagged = MARKS.some((m, k) => m.p === i && t >= (markAt[k] ?? 0) + MARK_BOX && t < (markAt[k] ?? 0) + MARK_STEP + 0.4)
        mood = flagged ? "adjust" : remarkFor(0) ? "look" : "idle"
      } else if (t < ag.first && region) {
        // Called off the bench, a painter walks to the part its brief points at.
        ag.x = region[0]
        ag.y = region[1]
        mood = "look"
        w0 = 6
      } else if (t >= ag.report) mood = "done"
      if (remark) mood = remark.mood

      const [tx, ty] = bench ? [w - 34 - (3 - i) * 30, h - 30] : (pre ?? placeOf(ag, ag.x, ag.y, z))
      if (!ag.vis) Object.assign(ag, { px: tx, py: ty, vx: 0, vy: 0, vis: true })
      ;[ag.px, ag.vx] = spring(ag.px, ag.vx, tx, w0, dt)
      ;[ag.py, ag.vy] = spring(ag.py, ag.vy, ty, w0, dt)
      ag.bench = bench
      ag.remark = remark
      ag.mood = mood
      ag.paint = paint
    }

    // Speakers lean toward whom they address and listeners toward the speaker; nods ride on top (viewport.ts).
    const speaking = agents.filter((ag) => ag.on && ag.remark)
    for (const ag of agents) {
      if (!ag.on) continue
      let lx = 0
      let ly = 0
      let lt = 0
      const toward = (o: Agent, gx: number, gy: number, gt: number): void => {
        const dx = o.px - ag.px
        const dy = o.py - ag.py
        const d = Math.hypot(dx, dy) || 1
        lx = (dx / d) * gx
        ly = (dy / d) * gy
        lt = Math.sign(dx) * gt
      }
      const r = ag.remark
      if (r && r.to !== null) {
        const env = clamp(Math.min((t - r.at) / 0.26, (r.end - t) / 0.3))
        toward(agents[r.to] as Agent, 3.8 * env, 1.8 * env, 3.2 * env)
      } else {
        const sp = speaking.find((o) => o !== ag && (o.remark?.to === ag.i || (o.i === 0 && ag.bench)))
        if (sp) toward(sp, 2.4, 1.2, 3.4)
      }
      const n = nods.find((q) => q.h === ag.i && t >= q.at && t < q.at + q.dur)
      const shape = n ? nodCurve((t - n.at) / n.dur, n.peaks) : 0
      const wNod = n ? 24 : 9.5
      ;[ag.gx, ag.vgx] = spring(ag.gx, ag.vgx, lx, 9.5, dt)
      ;[ag.gy, ag.vgy] = spring(ag.gy, ag.vgy, ly + (n ? n.y * shape : 0), wNod, dt)
      ;[ag.tilt, ag.vtilt] = spring(ag.tilt, ag.vtilt, lt + (n ? n.tilt * shape : 0), wNod, dt)

      // Kept inside the view so a tag is never clipped by its edge; a cursor the camera left behind goes out of shot.
      const rx = ag.px * camera.z + camera.x
      const ry = ag.py * camera.z + camera.y
      const inShot = rx > -30 && rx < w + 10 && ry > -30 && ry < h + 10
      ag.sx = Math.min(w - 24, Math.max(4, rx))
      ag.sy = Math.min(h - 44, Math.max(4, ry))
      ag.cursor.style.transform = `translate(${ag.sx + ag.gx * 0.5}px, ${ag.sy}px)`
      ag.arrow.style.transform = `translate(${ag.gx * 0.5}px, ${ag.gy}px) rotate(${ag.tilt}deg)`
      ag.cursor.style.opacity = inShot ? "1" : "0"
      ag.cursor.dataset.bench = String(ag.bench)
      ag.cursor.dataset.talk = String(Boolean(ag.remark))
      ag.cursor.dataset.flip = String(ag.sx > w * 0.7)
      ag.cursor.dataset.paint = String(Boolean(ag.paint))
      if (ag.paint) ag.cursor.style.setProperty("--paint", ag.paint)
      const word = ag.remark ? ag.remark.text : WORDS[ag.mood]
      const key = `${ag.mood}|${word}`
      if (key !== ag.shown) {
        ag.shown = key
        ag.word.textContent = word
        ag.face.setAttribute("d", FACES[ag.mood])
      }
    }

    // The camera frames whoever is talking, tag included, and eases back out between turns.
    const now = shots.filter((q) => t >= q.at && t < q.end).pop() ?? null
    const cast = now ? now.who.map((k) => agents[k] as Agent).filter((ag) => ag.on) : []
    if (now?.focus) {
      const [fx, fy, zt] = now.focus
      camera.tz = zt
      if (zt < 1) {
        camera.tx = fx * w - 0.5 * w * zt
        camera.ty = fy * h - 0.5 * h * zt
      } else {
        camera.tx = Math.min(0, Math.max(w - w * zt, w / 2 - fx * w * zt))
        camera.ty = Math.min(0, Math.max(h - h * zt, h / 2 - fy * h * zt))
      }
    } else if (now && cast.length) {
      const x0 = Math.min(...cast.map((ag) => ag.px)) - 50
      const x1 = Math.max(...cast.map((ag) => ag.px)) + 190
      const y0 = Math.min(...cast.map((ag) => ag.py)) - 50
      const y1 = Math.max(...cast.map((ag) => ag.py)) + 70
      const zt = Math.max(1, Math.min(now.max, w / (x1 - x0), h / (y1 - y0)))
      camera.tz = zt
      camera.tx = Math.min(0, Math.max(w - w * zt, w / 2 - ((x0 + x1) / 2) * zt))
      camera.ty = Math.min(0, Math.max(h - h * zt, h / 2 - ((y0 + y1) / 2) * zt))
    } else Object.assign(camera, { tx: 0, ty: 0, tz: 1 })
    lastShot = now

    // Summon and talk cues follow the cursors, with Drift's arc envelope and landing ring.
    const live = arcs.filter((c) => t >= c.at && t < c.at + c.dur)
    cueEls.forEach((g, k) => {
      const c = live[k]
      const A = c ? agents[c.from] : undefined
      const B = c ? agents[c.to] : undefined
      if (!c || !A || !B || !A.on || !B.on) {
        g.style.display = "none"
        return
      }
      const p = (t - c.at) / c.dur
      const x1 = A.sx + 2 + A.gx * 0.5
      const y1 = A.sy + 2 + A.gy
      const x2 = B.sx + 2 + B.gx * 0.5
      const y2 = B.sy + 2 + B.gy
      const lift = Math.min(36, Math.max(14, Math.hypot(x2 - x1, y2 - y1) * 0.16))
      const path = g.firstElementChild as SVGPathElement
      const ring = g.lastElementChild as SVGCircleElement
      g.style.display = ""
      g.style.setProperty("--c", `var(--h${c.from})`)
      path.setAttribute("data-kind", c.kind)
      path.setAttribute("d", `M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 - lift} ${x2} ${y2}`)
      path.style.opacity = String(
        p < 0.22 ? (p / 0.22) * 0.78 : p < 0.8 ? mix(0.78, 0.42, (p - 0.22) / 0.58) : mix(0.42, 0, (p - 0.8) / 0.2),
      )
      path.style.strokeDashoffset = String(p < 0.8 ? mix(36, 0, expo(p / 0.8)) : mix(0, -12, (p - 0.8) / 0.2))
      const rp = clamp(p / 0.62)
      ring.style.display = c.kind === "summon" ? "" : "none"
      ring.setAttribute("cx", String(x2))
      ring.setAttribute("cy", String(y2))
      ring.setAttribute("r", String(12 * mix(0.45, 2.1, expo(rp))))
      ring.style.opacity = String(0.85 * (1 - rp))
    })

    const reviewOut = 1 - clamp((t - (R0 + REVIEW_END)) / 0.5)
    markEls.forEach((el, k) => {
      const a = markAt[k] ?? 0
      const d = expo(clamp((t - a - 0.12) / 0.5))
      el.style.setProperty("--d", String(d))
      el.style.visibility = d > 0 && reviewOut > 0 ? "" : "hidden"
      el.style.opacity = String(reviewOut)
    })

    // The gate panel comes in once the picture has shrunk; its checks pop in one after another.
    const round = gateAt.findIndex((a) => t >= a && t < a + GATE)
    const g = round >= 0 ? GATES[round] : undefined
    if (round !== gateShown) {
      gateShown = round
      if (g) {
        gateRound.textContent = String(round + 1)
        gateFlat.textContent = g.flat
      }
    }
    const ga = round >= 0 ? (gateAt[round] as number) : 0
    const panel = g ? clamp((t - ga - 0.35) / 0.3) * (1 - clamp((t - ga - GATE + 0.3) / 0.3)) : 0
    parts.gate.style.opacity = String(panel)
    parts.gate.style.transform = `translateX(${(1 - expo(clamp((t - ga - 0.35) / 0.4))) * 16}px)`
    pops.forEach((el, j) => {
      const u = g ? expo(clamp((t - ga - 0.55 - j * 0.09) / 0.3)) : 0
      el.style.opacity = String(u)
      el.style.transform = `scale(${mix(0.6, 1, u)})`
    })

    const name = CHAPTERS[chapterAt.filter((m) => t >= m).length] ?? ""
    if (chapterEl.textContent !== name) chapterEl.textContent = name
    // One subtitle at a time, the newest short line, held a few seconds; its words come in from a blur.
    const cue = lines.findLast((e) => e.cap !== null && e.at <= t && t < e.at + SUB_HOLD) ?? null
    if (cue !== subShown) {
      subShown = cue
      sub.innerHTML = cue
        ? `<span class="${cls.logWho}" style="${inkOf(cue.h)}">${nameOf(cue.h)}</span> ` +
          (cue.cap ?? "")
            .split(" ")
            .map((word, k) => `<span data-w style="--k:${k}">${escape(word)}</span>`)
            .join(" ")
        : ""
    }

    range.value = String(Math.round((t / END) * 1000))
    out.textContent = `${t.toFixed(1)}s`
  }

  const label = (): void => {
    play.textContent = playing ? "Pause" : t >= END ? "Replay" : "Play"
  }
  function tick(ms: number): void {
    if (!playing) return
    const dt = Math.min(0.1, (ms - last) / 1000)
    t = Math.min(END, t + dt)
    last = ms
    render(dt)
    if (t >= END) {
      setPlaying(false)
      return
    }
    raf = requestAnimationFrame(tick)
  }
  function setPlaying(on: boolean): void {
    if (on && t >= END) t = 0
    playing = on
    label()
    cancelAnimationFrame(raf)
    if (on) {
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
  }
  // A scrub or resize lands everything, twice so the camera reads this frame's cast.
  const land = (): void => {
    render(9)
    render(9)
  }
  const onPlay = (): void => setPlaying(!playing)
  const onScrub = (): void => {
    setPlaying(false)
    t = (Number(range.value) / 1000) * END
    land()
    label()
  }
  play.addEventListener("click", onPlay)
  range.addEventListener("input", onScrub)
  const resize = new ResizeObserver(land)
  resize.observe(frame)

  let seen: IntersectionObserver | null = null
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    t = END
    land()
    label()
  } else {
    land()
    // Plays once, the first time most of the frame is on screen; never loops.
    seen = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setPlaying(true)
          seen?.disconnect()
        }
      },
      { threshold: 0.5 },
    )
    seen.observe(frame)
  }

  return () => {
    cancelAnimationFrame(raf)
    seen?.disconnect()
    resize.disconnect()
    play.removeEventListener("click", onPlay)
    range.removeEventListener("input", onScrub)
    for (const el of [parts.defs, layerHost, refs, parts.cursors, cues, sub, log, parts.marks, parts.gate]) el.innerHTML = ""
  }
}
