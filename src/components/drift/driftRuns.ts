import batches from "./batches.json"

export type Level = "pass" | "warn"

export interface Check {
  level: Level
  title: string
  value: string
  target: string
  detail: string
  chips?: readonly string[]
}

/** Who, what, and how many shapes, or the gate's verdict when a round was saved. The lead is 0. */
export type LogLine = readonly [hand: number, what: string, detail: number | string]

export interface Design {
  name: string
  draft: string
  rounds: number
  level: Level
  crew: ReadonlyArray<{ part: string; shapes: number }>
  checks: readonly Check[]
  log: readonly LogLine[]
  /** The one design of the batch that ships as an SVG and can be replayed. The others are pictures. */
  replay?: boolean
}

export interface DriftRun {
  id: string
  harness: string
  lead: { name: string; model: string; color: string; ink: string }
  painterModel: string
  batch: number
  designs: readonly Design[]
}

export const PAINTERS = [
  { name: "Painter 1", color: "#f5c26b", ink: "#b07a12" },
  { name: "Painter 2", color: "#c9a7f5", ink: "#6f42b5" },
  { name: "Painter 3", color: "#8fdcc4", ink: "#23856a" },
] as const

/** batches.json comes from Drift's job logs and gate reports, so its shape is checked here once. */
const batchOf = (id: keyof typeof batches): { batch: number; designs: readonly Design[] } =>
  batches[id] as unknown as { batch: number; designs: readonly Design[] }

/** One real batch per agent CLI. Models and colours follow Drift's engine list. */
export const RUNS: readonly [DriftRun, ...DriftRun[]] = [
  {
    id: "claude-code",
    harness: "Claude Code",
    lead: { name: "Drift", model: "Claude Opus 5.6 High", color: "#9ad0f5", ink: "#2a78b0" },
    painterModel: "Claude Sonnet 5.5",
    ...batchOf("claude-code"),
  },
  {
    id: "antigravity",
    harness: "Antigravity CLI",
    lead: { name: "Gemini", model: "Gemini 4 Neon XHigh", color: "#f5c78e", ink: "#a86214" },
    painterModel: "Gemini 4 Hydrogen",
    ...batchOf("antigravity"),
  },
  {
    id: "codex",
    harness: "Codex CLI",
    lead: { name: "Codex", model: "GPT-6.3 Astra Medium", color: "#d4c2eb", ink: "#684a8c" },
    painterModel: "GPT-6.3 Astra Medium",
    ...batchOf("codex"),
  },
]
