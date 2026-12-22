/**
 * Drift's own drawing replay, ported from its studio (studio/src/lib/replay.ts and svg.ts). Outlines are traced
 * first, then colour goes on from back to front, and every agent draws its own shapes at the same time.
 */

export type Work = "sketching" | "colouring"

export interface Run {
  /** Ends the replay without finishing it, for when another drawing takes the board. */
  stop: boolean
  paused: boolean
}

export interface ReplayHooks {
  /** Reduced motion: no tracing, and the colour goes on almost at once. */
  readonly still: boolean
  /** The ink a hand traces outlines in. */
  ink(hand: number): string
  /** Points a hand at x, y in the drawing's viewBox. A higher ease glides faster. */
  aim(x: number, y: number, ease: number, hand: number): void
  /** A hand starts sketching or colouring, or null when it has nothing left to draw. */
  work(what: Work | null, hand: number): void
  /** How far the replay is, 0 to 1. Every shape counts twice, for its outline and its colour. */
  progress(done: number): void
}

interface Ghost {
  readonly el: SVGGeometryElement
  readonly len: number
}

interface Shape {
  readonly el: SVGGeometryElement
  readonly toRoot: DOMMatrix
  readonly hand: number
  ghosts: Ghost[]
}

const TOTAL_MS = 25_000
/** Drift's boards are this wide at 100 %, which sets the outline width and the smallest shape worth tracing. */
const BOARD_W = 480
const SHAPES = "path, rect, circle, ellipse, polygon, polyline, line"

const nextFrame = (): Promise<number> => new Promise((done) => requestAnimationFrame(done))

/** Waits ms of playing time, so a pause holds the replay where it is. */
async function wait(ms: number, run: Run): Promise<void> {
  let last = performance.now()
  let left = ms
  while (left > 0 && !run.stop) {
    const now = await nextFrame()
    if (!run.paused) left -= now - last
    last = now
  }
}

/** The painter that drew a shape, from the prefix Drift gives its ids, or 0 for the lead. */
function handOf(id: string): number {
  return Number(/^p([123])-/.exec(id)?.[1] ?? 0)
}

/** The shapes that paint, in paint order. */
function shapesOf(root: Element): SVGGeometryElement[] {
  return [...root.querySelectorAll<SVGGeometryElement>(SHAPES)].filter((el) => !el.closest("defs, clipPath, mask"))
}

export function parseDrawing(markup: string): SVGSVGElement {
  const doc = new DOMParser().parseFromString(markup, "image/svg+xml")
  const root = document.importNode(doc.documentElement, true)
  if (!(root instanceof SVGSVGElement)) throw new Error("the drawing did not parse")
  root.removeAttribute("width")
  root.removeAttribute("height")
  return root
}

/** From the shape's own coordinates to the drawing's viewBox. */
function toRoot(el: SVGGraphicsElement, root: SVGSVGElement): DOMMatrix {
  let m = new DOMMatrix()
  for (let n: Node | null = el; n && n !== root; n = n.parentNode) {
    if (!(n instanceof SVGGraphicsElement)) continue
    const t = n.transform.baseVal.consolidate()
    if (t) m = DOMMatrix.fromMatrix(t.matrix).multiply(m)
  }
  return m
}

/** One outline per subpath, since browsers restart the dash pattern at each one and would draw them all at once. */
function ghostsOf(el: SVGGeometryElement, width: number, ink: string): Ghost[] {
  const d = el.localName === "path" ? (el.getAttribute("d") ?? "") : ""
  const parts: (string | null)[] =
    d && !/[mlhvcsqta]/.test(d) ? d.split(/(?=M)/).filter((s) => s.trim() !== "") : [null]
  let at: Element = el
  return parts.map((part) => {
    const g = el.cloneNode(false) as SVGGeometryElement
    for (const name of ["id", "filter", "mask", "opacity", "fill-opacity", "style"]) g.removeAttribute(name)
    if (part) g.setAttribute("d", part)
    const look = {
      fill: "none",
      stroke: ink,
      "stroke-width": String(width),
      "stroke-opacity": "0.9",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }
    for (const [k, v] of Object.entries(look)) g.setAttribute(k, v)
    at.after(g)
    at = g
    const len = g.getTotalLength()
    g.setAttribute("stroke-dasharray", `${len} ${len}`)
    g.setAttribute("stroke-dashoffset", String(len))
    return { el: g, len }
  })
}

/** A point inside the fill, so a hand never colours from outside a thin or concave shape. */
function inside(el: SVGGeometryElement): DOMPoint {
  const bb = el.getBBox()
  for (let i = 0; i < 8; i++) {
    const p = new DOMPoint(
      bb.x + bb.width * (0.2 + Math.random() * 0.6),
      bb.y + bb.height * (0.2 + Math.random() * 0.6),
    )
    if (el.isPointInFill(p)) return p
  }
  return new DOMPoint(bb.x + bb.width / 2, bb.y + bb.height / 2)
}

/** Draws a parsed drawing that is already on the page. Resolves once every hand is done or the run is stopped. */
export async function replay(root: SVGSVGElement, run: Run, hooks: ReplayHooks): Promise<void> {
  const unit = root.viewBox.baseVal.width / BOARD_W
  const lanes = new Map<number, Shape[]>()
  const shapes = shapesOf(root)
  let steps = 0
  const step = (): void => hooks.progress(++steps / (shapes.length * (hooks.still ? 1 : 2)))
  for (const el of shapes) {
    el.style.opacity = "0"
    const hand = handOf(el.id)
    const shape: Shape = { el, toRoot: toRoot(el, root), hand, ghosts: [] }
    lanes.set(hand, [...(lanes.get(hand) ?? []), shape])
  }

  const trace = async (s: Shape, g: Ghost, ms: number): Promise<void> => {
    let t = 0
    let last = performance.now()
    while (t < 1 && !run.stop) {
      const now = await nextFrame()
      if (!run.paused) {
        t = Math.min(1, t + (now - last) / ms)
        g.el.setAttribute("stroke-dashoffset", String(g.len * (1 - t)))
        const p = s.toRoot.transformPoint(g.el.getPointAtLength(g.len * t))
        hooks.aim(p.x, p.y, 30, s.hand)
      }
      last = now
    }
  }

  // Outlines share the time by the square root of their length. Tiny shapes appear with the colour instead.
  const sketch = async (list: Shape[], budget: number): Promise<void> => {
    const items: { s: Shape; len: number }[] = []
    for (const s of list) {
      const bb = s.el.getBBox()
      if (Math.hypot(bb.width, bb.height) < unit * 4) {
        step()
        continue
      }
      s.ghosts = ghostsOf(s.el, unit * 1.25, hooks.ink(s.hand))
      const len = s.ghosts.reduce((sum, g) => sum + g.len, 0)
      if (len > 0) items.push({ s, len })
      else step()
    }
    const weight = items.reduce((sum, it) => sum + Math.sqrt(it.len), 0) || 1
    for (const { s, len } of items) {
      const ms = Math.min(650, Math.max(60, (budget * Math.sqrt(len)) / weight))
      for (const g of s.ghosts) if (g.len > 0) await trace(s, g, (ms * g.len) / len)
      if (run.stop) return
      step()
    }
  }

  const colour = async (list: Shape[], budget: number): Promise<void> => {
    let owed = 0
    for (const s of list) {
      if (run.stop) return
      if (!hooks.still) {
        const p = s.toRoot.transformPoint(inside(s.el))
        hooks.aim(p.x, p.y, 14, s.hand)
      }
      s.el.style.transition = "opacity 0.26s ease-out"
      s.el.style.removeProperty("opacity")
      setTimeout(() => s.ghosts.forEach((g) => g.el.remove()), 260)
      step()
      owed += budget / list.length
      if (owed >= 16) {
        await wait(owed, run)
        owed = 0
      }
    }
  }

  await Promise.all(
    [...lanes].map(async ([hand, list]) => {
      if (!hooks.still) {
        hooks.work("sketching", hand)
        await sketch(list, TOTAL_MS * 0.8)
      }
      if (run.stop) return
      hooks.work("colouring", hand)
      await colour(list, TOTAL_MS * (hooks.still ? 0.1 : 0.2))
      if (!run.stop) hooks.work(null, hand)
    }),
  )
}
