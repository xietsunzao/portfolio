/**
 * One real Drift run, batch 304 design 3 (2026-12-22), read from its job log.
 * Each layer holds the finished shapes of one or more add_shapes calls, in call order.
 */
export type Hand = "lead" | "p1" | "p2" | "p3"

export interface Layer {
  hand: Hand
  /** Shapes the agent sent, including ones the lead later replaced. */
  shapes: number
  /** Left, top, width and height on the 960 by 640 artboard. */
  box: readonly [number, number, number, number]
  src: string
}

export const BOARD = { width: 960, height: 640 } as const

export const HANDS: Readonly<
  Record<Hand, { name: string; log: string; model: string; part: string; color: string }>
> = {
  lead: { name: "Drift", log: "Drift", model: "Claude Opus 5.6", part: "Plan, base and finish", color: "#9ad0f5" },
  p1: { name: "P1", log: "Painter 1", model: "Claude Sonnet 5.5", part: "Half-painted clay gatehouse", color: "#f5c26b" },
  p2: { name: "P2", log: "Painter 2", model: "Claude Sonnet 5.5", part: "Stairs, slab and props", color: "#c9a7f5" },
  p3: { name: "P3", log: "Painter 3", model: "Claude Sonnet 5.5", part: "Brush jar, palette, clay", color: "#8fdcc4" },
}

export const PAINTERS = ["p1", "p2", "p3"] as const satisfies readonly Hand[]

const ROWS: ReadonlyArray<readonly [Hand, number, number, number, number, number]> = [
  ["lead", 24, 0, 0, 960, 640],
  ["lead", 21, 66, 64, 662, 546],
  ["p2", 13, 410, 296, 240, 172],
  ["p2", 20, 410, 333, 226, 135],
  ["p2", 14, 173, 535, 276, 65],
  ["p2", 35, 336, 490, 125, 87],
  ["p1", 10, 68, 66, 295, 388],
  ["p3", 8, 700, 309, 204, 224],
  ["p3", 16, 768, 114, 114, 365],
  ["p3", 23, 676, 45, 127, 434],
  ["p3", 17, 698, 308, 152, 198],
  ["p1", 53, 123, 160, 199, 293],
  ["p1", 13, 146, 190, 152, 231],
  ["p3", 33, 480, 530, 248, 75],
  ["p1", 19, 68, 66, 321, 388],
  ["p3", 29, 742, 532, 203, 93],
  ["p3", 6, 665, 529, 84, 91],
  ["lead", 31, 79, 73, 567, 505],
  ["lead", 25, 0, 306, 846, 313],
  ["lead", 25, 0, 0, 960, 640],
  ["lead", 4, 893, 511, 53, 111],
]

export const LAYERS: readonly Layer[] = ROWS.map(([hand, shapes, x, y, w, h], i) => ({
  hand,
  shapes,
  box: [x, y, w, h],
  src: `/projects/drift-run/${String(i + 1).padStart(2, "0")}.webp`,
}))

/** Lines from the gate report of round 2. */
export const GATE_LINES: ReadonlyArray<{ level: "ok" | "warn"; text: string }> = [
  { level: "ok", text: "Edges 0.115 at 360 px" },
  { level: "ok", text: "No near copy of an earlier file" },
  { level: "warn", text: "Flat colour 0.18, floor 0.45" },
]
