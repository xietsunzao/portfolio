/** Three finished Drift drawings, one per agent CLI. Models and colours follow Drift's engine list. */
export interface DriftRun {
  id: string
  harness: string
  file: string
  batch: number
  lead: { name: string; model: string; color: string; ink: string }
  painterModel: string
  /** Lines from the gate report of the last round. */
  gate: ReadonlyArray<{ level: "ok" | "warn"; text: string }>
}

export const PAINTERS = [
  { name: "P1", color: "#f5c26b", ink: "#b07a12" },
  { name: "P2", color: "#c9a7f5", ink: "#6f42b5" },
  { name: "P3", color: "#8fdcc4", ink: "#23856a" },
] as const

export const RUNS: readonly [DriftRun, ...DriftRun[]] = [
  {
    id: "claude-code",
    harness: "Claude Code",
    file: "painted-clay-dungeon-terrain-on-hobby-table",
    batch: 304,
    lead: { name: "Drift", model: "Claude Opus 5.6 High", color: "#9ad0f5", ink: "#2a78b0" },
    painterModel: "Claude Sonnet 5.5",
    gate: [
      { level: "ok", text: "Edges 0.115 at 360 px" },
      { level: "ok", text: "No near copy of an earlier file" },
      { level: "warn", text: "Flat colour 0.18, floor 0.45" },
    ],
  },
  {
    id: "antigravity",
    harness: "Antigravity CLI",
    file: "nordic-coastal-lighthouse-parallax-seascape",
    batch: 302,
    lead: { name: "Gemini", model: "Gemini 4 Neon XHigh", color: "#f5c78e", ink: "#a86214" },
    painterModel: "Gemini 4 Hydrogen",
    gate: [
      { level: "ok", text: "Edges 0.107 at 360 px" },
      { level: "ok", text: "No near copy of an earlier file" },
      { level: "ok", text: "Flat colour 0.47, floor 0.45" },
    ],
  },
  {
    id: "codex",
    harness: "Codex CLI",
    file: "haft-sin-fantail-goldfish-bowl-hyacinth-mirror-painted-eggs",
    batch: 288,
    lead: { name: "Codex", model: "GPT-6.3 Astra Medium", color: "#d4c2eb", ink: "#684a8c" },
    painterModel: "GPT-6.3 Astra Medium",
    gate: [
      { level: "ok", text: "Edges 0.236 at 360 px" },
      { level: "ok", text: "No near copy of an earlier file" },
      { level: "warn", text: "Flat colour 0.16, floor 0.45" },
    ],
  },
]
