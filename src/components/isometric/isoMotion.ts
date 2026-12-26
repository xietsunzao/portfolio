import { easeBackOut, easeInOutCubic, easeOutCubic, lerp } from "./isoPrimitives"

// How a diagram builds up: the blocks drop in one by one from the back, what stands on them follows, and a link is
// drawn once both of its ends are down. Everything is written as SVG attributes from the diagram's one frame loop: as
// CSS animations each part became a layer of its own, and the first frame of a build-up took up to 200 ms.

/** Between one block and the next, in ms. */
const STAGGER = 110
/** One block's drop, in ms. */
export const DROP = 680
/** A block counts as down for its links at this share of its drop. */
const DOWN = 0.8
const DRAW = 480
const RETRACT = 240

export const blockAt = (order: number): number => order * STAGGER
export const landsAt = (order: number): number => blockAt(order) + DROP * DOWN

/** When a block and everything in it starts to drop, in ms after the diagram is seen. */
export const isoAt = (ms: number): { "data-iso-at": number } => ({ "data-iso-at": ms })

type Draw = (el: Element, a: number) => void

const drop = (lift: number): Draw => (el, a) => {
  el.setAttribute("opacity", easeOutCubic(a).toFixed(3))
  el.setAttribute("transform", `translate(0 ${((easeBackOut(a) - 1) * lift).toFixed(2)})`)
}
const fade = (from: number): Draw => (el, a) => el.setAttribute("opacity", lerp(from, 1, a).toFixed(3))
const ring: Draw = (el, a) => {
  const [x, y] = [el.getAttribute("data-x"), el.getAttribute("data-y")]
  el.setAttribute("opacity", (0.85 * (a < 0.18 ? a / 0.18 : (1 - a) / 0.82)).toFixed(3))
  el.setAttribute("transform", `translate(${x} ${y}) scale(${(0.94 + 0.24 * easeOutCubic(a)).toFixed(3)})`)
}

/** What moves in a build-up: when it starts after its block does, for how long, and how. */
const STEPS: readonly { sel: string; after: number; dur: number; draw: Draw }[] = [
  { sel: ".iso-seq", after: 0, dur: DROP, draw: drop(84) },
  { sel: ".iso-part-1", after: 260, dur: DROP, draw: drop(44) },
  { sel: ".iso-part-2", after: 390, dur: DROP, draw: drop(44) },
  { sel: ".iso-shadow", after: 60, dur: 520, draw: fade(0) },
  { sel: ".iso-landing", after: 430, dur: 700, draw: ring },
  // Where a link will run, shown once most blocks are down.
  { sel: ".iso-track", after: 1000, dur: 600, draw: fade(0) },
  // The plus texture comes up to full strength last.
  { sel: ".iso-grain", after: 560, dur: 420, draw: fade(0.25) },
]

/** Prepares a diagram's build-up. The returned function draws it at a time in ms and says when it is over. */
export function buildUp(host: Element): (ms: number) => boolean {
  const moves = STEPS.flatMap(({ sel, after, dur, draw }) =>
    Array.from(host.querySelectorAll(sel), (el) => {
      const at = Number(el.closest("[data-iso-at]")?.getAttribute("data-iso-at") ?? 0)
      const part = sel === ".iso-grain" ? (el.closest(".iso-part-2") ? 390 : el.closest(".iso-part-1") ? 260 : 0) : 0
      return { el, draw, from: at + part + after, dur, last: -1 }
    }),
  )
  return (ms) => {
    let over = true
    for (const move of moves) {
      const a = Math.min(1, Math.max(0, (ms - move.from) / move.dur))
      if (a < 1) over = false
      if (a === move.last) continue
      move.last = a
      move.draw(move.el, a)
    }
    return over
  }
}

export interface Pipe {
  /** How much of the link is drawn, from 0 to 1. */
  current: number
  from: number
  to: 0 | 1
  startMs: number
  durMs: number
  /** Both ends are down from here on. */
  readyMs: number
  /** Diagram time when the link was fully drawn. Its packets count from here, so none starts half way. */
  openedAt: number | null
}

export const newPipes = (count: number): Pipe[] =>
  Array.from({ length: count }, () => ({ current: 0, from: 0, to: 0, startMs: 0, durMs: DRAW, readyMs: 0, openedAt: null }))

/** Sends each link to drawn or gone from wherever it is now. Links that leave go first. */
export function aimPipes(pipes: readonly Pipe[], wanted: readonly boolean[]): void {
  const now = performance.now()
  const leaving = pipes.some((pipe, i) => !wanted[i] && pipe.to === 1 && pipe.current > 0)
  let order = 0
  pipes.forEach((pipe, i) => {
    const to = wanted[i] ? 1 : 0
    if (pipe.to === to) return
    const wait = to ? (leaving ? RETRACT : 0) + order++ * 90 : 0
    Object.assign(pipe, {
      from: pipe.current,
      to,
      startMs: Math.max(now, to ? pipe.readyMs : 0) + wait,
      durMs: to ? DRAW : RETRACT,
    })
  })
}

export function stepPipe(pipe: Pipe, now: number, time: number, still: boolean): void {
  pipe.current = still ? pipe.to : lerp(pipe.from, pipe.to, easeInOutCubic((now - pipe.startMs) / pipe.durMs))
  if (pipe.current <= 0.02) pipe.openedAt = null
  else if (pipe.current >= 0.98) pipe.openedAt ??= time
}

/** How visible a link's packets are: they fade out as it is pulled back. */
export const packetAlpha = (pipe: Pipe): number =>
  pipe.openedAt === null ? 0 : Math.max(0, (pipe.current - 0.6) / 0.4)
