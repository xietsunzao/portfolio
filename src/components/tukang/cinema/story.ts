import type { Edit } from "../sessions"

/**
 * The session the film plays, in seconds. The project, chat, output and token counts are made up. The limits, waits,
 * order of events and interface wording follow tukang's source.
 */

export const HOST = "demo-vps"
export const PLACE = "report-jobs"
export const TITLE = "Fix the stuck report worker"
export const CHAPTERS = ["Connect", "Read", "Ask", "Recover", "Compact", "Done"] as const
export const CHAPTER_AT = [0, 7.2, 15.6, 21.8, 28.8, 41] as const
export const END = 49

/** What the connect dialog checks off, and when. */
export const STAGES = [
  { label: "SSH handshake & known_hosts", done: 1.0 },
  { label: "Probe OS & Python runtime", done: 1.7 },
  { label: "Deploy ~/.tukang/remote/ worker", done: 2.6 },
  { label: "Start JSON-RPC stdio multiplexer", done: 3.2 },
] as const
export const DIALOG_OUT = 3.9

export interface Draft {
  readonly text: string
  readonly at: number
  readonly sent: number
}
export const DRAFTS: readonly Draft[] = [
  { text: "The nightly report worker gets stuck. Find out why, fix it and get it running again.", at: 4.7, sent: 7.2 },
  { text: "Good. Email me if a report ever waits that long again.", at: 36.2, sent: 37.8 },
]

export const WORKER_EDIT: Edit = {
  path: "jobs/report_worker.py",
  from: 41,
  rows: [
    "     with db.begin():",
    '-        db.execute("LOCK TABLE reports")',
    "+        # Give up after 30 seconds, then try again on the next pass.",
    "+        db.execute(\"SET LOCAL lock_timeout = '30s'\")",
    '+        db.execute("LOCK TABLE reports")',
  ],
}
export const ALERT_EDIT: Edit = {
  path: "jobs/alerts.py",
  from: 1,
  rows: [
    "+def report_waited(report_id: int, seconds: int) -> None:",
    "+    send_mail(",
    '+        subject=f"Report {report_id} waited {seconds} s",',
    '+        body="It gave up on the lock and will try again.",',
    "+    )",
  ],
}

/** One line or card of the conversation. It comes in at `at` and, if it does not stay, folds away at `out`. */
export type Item = { readonly id: string; readonly at: number; readonly out?: number } & (
  | { readonly kind: "user"; readonly text: string }
  /** The heading over a block of calls: "Working" until `end`, then "Worked for". */
  | { readonly kind: "head"; readonly end: number }
  | {
      readonly kind: "tool"
      readonly verb: readonly [live: string, done: string]
      readonly target: string
      readonly end: number
      readonly edit?: Edit
    }
  | { readonly kind: "terminal"; readonly command: string; readonly output: readonly string[]; readonly end: number }
  | { readonly kind: "say"; readonly text: string; readonly end: number }
  | { readonly kind: "ask" }
  | { readonly kind: "retry" }
  | { readonly kind: "compacting" }
  | { readonly kind: "compacted" }
  | { readonly kind: "files"; readonly edit: Edit }
)

const RUN = ["Running", "Ran"] as const
const READ = ["Analyzing", "Analyzed"] as const
const EDIT = ["Editing", "Edited"] as const

/** The question: when it shows, when the pointer presses Submit. */
export const ASK = { at: 17.3, press: 20 } as const
const FOLD_1 = 12.9
const FOLD_2 = 33.7
const FOLD_3 = 43.8

export const ITEMS: readonly Item[] = [
  { id: "u1", kind: "user", at: 7.2, text: DRAFTS[0].text },
  { id: "h1", kind: "head", at: 7.4, end: FOLD_1 },
  { id: "log", kind: "tool", at: 7.9, out: FOLD_1, end: 9.8, verb: RUN, target: "Read the worker's log" },
  {
    id: "log-out",
    kind: "terminal",
    at: 8.0,
    out: 10.0,
    end: 9.6,
    command: "journalctl -u report-worker -n 200",
    output: ["02:00:04 report 8812 started", "02:00:04 waiting for lock on reports", "06:12:51 still waiting for lock on reports"],
  },
  { id: "worker", kind: "tool", at: 10.1, out: FOLD_1, end: 11.2, verb: READ, target: "report_worker.py" },
  { id: "locks", kind: "tool", at: 11.4, out: FOLD_1, end: 12.5, verb: READ, target: "locks.py" },
  {
    id: "s1",
    kind: "say",
    at: 12.9,
    end: 15.2,
    text: "Two workers wait for the same lock and neither gives up. I'll add a timeout, then stop the stuck one so systemd starts it fresh.",
  },
  { id: "h2", kind: "head", at: 15.6, end: FOLD_2 },
  { id: "edit", kind: "tool", at: 15.7, out: FOLD_2, end: 16.9, verb: EDIT, target: "report_worker.py", edit: WORKER_EDIT },
  { id: "ask", kind: "ask", at: ASK.at, out: ASK.press + 0.15 },
  { id: "kill", kind: "tool", at: 20.3, out: FOLD_2, end: 21.4, verb: RUN, target: "Stop the stuck worker" },
  { id: "retry", kind: "retry", at: 21.8, out: 27.1 },
  { id: "next", kind: "tool", at: 27.3, out: FOLD_2, end: 28.7, verb: RUN, target: "Follow the next run" },
  { id: "r8812", kind: "tool", at: 30.5, out: FOLD_2, end: 31.2, verb: RUN, target: "Check report 8812" },
  { id: "r8813", kind: "tool", at: 31.4, out: FOLD_2, end: 32.1, verb: RUN, target: "Check report 8813" },
  { id: "r8814", kind: "tool", at: 32.3, out: FOLD_2, end: 33, verb: RUN, target: "Check report 8814" },
  {
    id: "s2",
    kind: "say",
    at: FOLD_2 + 0.1,
    end: 35.8,
    text: "Fixed. The worker now gives up on a lock after 30 seconds and tries again. Last night's three reports are done.",
  },
  { id: "u2", kind: "user", at: 37.8, text: DRAFTS[1].text },
  { id: "compacting", kind: "compacting", at: 38.1, out: 40.5 },
  { id: "compacted", kind: "compacted", at: 40.6 },
  { id: "h3", kind: "head", at: 41.1, end: FOLD_3 },
  { id: "alert", kind: "tool", at: 41.3, out: FOLD_3, end: 42.3, verb: EDIT, target: "alerts.py", edit: ALERT_EDIT },
  { id: "tests", kind: "tool", at: 42.5, out: FOLD_3, end: 43.6, verb: RUN, target: "Run the tests" },
  {
    id: "s3",
    kind: "say",
    at: FOLD_3 + 0.1,
    end: 45.4,
    text: "Done. A report that waits longer than 30 seconds now sends you an email. All 12 tests pass.",
  },
  { id: "files", kind: "files", at: 45.6, edit: ALERT_EDIT },
]

/** The waits before each new attempt. The film shows the second one at double speed. */
export const RETRIES = [
  { at: 21.8, wait: 2, until: 23.8, attempt: 2 },
  { at: 24.4, wait: 4, until: 26.4, attempt: 3 },
] as const
/** While the connection is down, the conversation goes out of focus. */
export const OFFLINE = [21.8, 27] as const

export const CAPTIONS: readonly (readonly [at: number, text: string])[] = [
  [0.3, "Tukang copies a small Python worker to the server over SSH."],
  [7.4, "Every result the agent reads fills the model's context window."],
  [15.8, "Auto mode edits files alone. A pkill has to wait for a yes."],
  [21.9, "The model's connection drops. Tukang waits, then tries again."],
  [28.8, "At 60%, old output moves to files. The three newest results stay."],
  [38, "Above 85%, the model sums up everything before your last message."],
]

// ---------------------------------------------------------------------------------------------------------------------
// The context window, run through the same rules as tukang's agent loop (src/context/mask.rs and compact.rs).

export const WINDOW = 64_000
export const MASK_START = 0.6
const MASK_TARGET = 0.4
const KEEP_RECENT = 3
export const COMPACT_START = 0.85
/** A masked result keeps a 600 character preview and the path of the file, at 3.5 characters to a token. */
const MASKED_TOKENS = 210

type BlockKind = "base" | "message" | "output"
export interface Block {
  readonly id: string
  readonly label: string
  readonly kind: BlockKind
  readonly color: string
  /** Tokens it holds from each moment on. */
  readonly keys: { readonly at: number; readonly tokens: number }[]
  /** When its full text moved to a file. */
  maskedAt?: number
}

const COLORS = { message: "#5893f8", output: "#e68a4c" } as const

type Event =
  | { readonly at: number; readonly add: string; readonly label: string; readonly kind: "message" | "output"; readonly tokens: number; readonly user?: true }
  /** The loop is about to call the model, so it checks the window first. */
  | { readonly at: number; readonly step: true }

const EVENTS: readonly Event[] = [
  { at: 7.2, add: "m-u1", label: "Your message", kind: "message", tokens: 30, user: true },
  { at: 7.8, add: "m-think", label: "Thinking", kind: "message", tokens: 470 },
  { at: 9.8, add: "log", label: "Worker's log", kind: "output", tokens: 6000 },
  { at: 11.2, add: "worker", label: "report_worker.py", kind: "output", tokens: 6500 },
  { at: 12.5, add: "locks", label: "locks.py", kind: "output", tokens: 5200 },
  { at: 15.2, add: "m-s1", label: "Answer", kind: "message", tokens: 1200 },
  { at: 16.9, add: "edit", label: "", kind: "output", tokens: 50 },
  { at: 21.4, add: "kill", label: "", kind: "output", tokens: 20 },
  { at: 28.7, add: "next", label: "Next run's log", kind: "output", tokens: 8000 },
  { at: 29.2, step: true },
  { at: 31.2, add: "r8812", label: "Report 8812", kind: "output", tokens: 12_800 },
  { at: 31.3, step: true },
  { at: 32.1, add: "r8813", label: "Report 8813", kind: "output", tokens: 11_400 },
  { at: 32.2, step: true },
  { at: 33, add: "r8814", label: "Report 8814", kind: "output", tokens: 11_400 },
  { at: 33.3, step: true },
  { at: 35.8, add: "m-s2", label: "Answer", kind: "message", tokens: 1050 },
  { at: 37.8, add: "m-u2", label: "Your message", kind: "message", tokens: 20, user: true },
  { at: 39.6, step: true },
  { at: 42.3, add: "alert", label: "", kind: "output", tokens: 60 },
  { at: 43.6, add: "tests", label: "", kind: "output", tokens: 180 },
  { at: 45.4, add: "m-s3", label: "Answer", kind: "message", tokens: 420 },
]
const SUMMARY_TOKENS = 900

export interface ContextRun {
  /** Bottom to top, in the order the model reads them. */
  readonly blocks: readonly Block[]
  readonly compacted: { readonly at: number; readonly before: number; readonly after: number }
}

export function runContext(): ContextRun {
  const blocks: Block[] = [
    { id: "tools", label: "System tools", kind: "base", color: "#34d399", keys: [{ at: 0, tokens: 4800 }] },
    { id: "prompt", label: "System prompt", kind: "base", color: "#d9b854", keys: [{ at: 0, tokens: 9100 }] },
    { id: "memory", label: "Memory (AGENTS.md)", kind: "base", color: "#a78bfa", keys: [{ at: 0, tokens: 1400 }] },
  ]
  const now = (b: Block): number => b.keys[b.keys.length - 1]?.tokens ?? 0
  const used = (): number => blocks.reduce((n, b) => n + now(b), 0)
  let lastUser = 0
  let compacted: ContextRun["compacted"] = { at: Infinity, before: 0, after: 0 }

  for (const e of EVENTS) {
    if ("add" in e) {
      if (e.user) lastUser = blocks.length
      blocks.push({ id: e.add, label: e.label, kind: e.kind, color: COLORS[e.kind], keys: [{ at: e.at, tokens: e.tokens }] })
      continue
    }
    if (used() >= WINDOW * MASK_START) {
      // Oldest first, down to the target, but never the newest three results.
      const outputs = blocks.filter((b) => b.kind === "output")
      for (const b of outputs.slice(0, Math.max(0, outputs.length - KEEP_RECENT))) {
        if (used() <= WINDOW * MASK_TARGET) break
        if (now(b) <= MASKED_TOKENS) continue
        b.keys.push({ at: e.at, tokens: MASKED_TOKENS })
        b.maskedAt = e.at
      }
    }
    const before = used()
    if (before > WINDOW * COMPACT_START) {
      // One summary takes the place of everything before the last user message.
      for (const b of blocks.slice(0, lastUser)) if (b.kind !== "base") b.keys.push({ at: e.at, tokens: 0 })
      blocks.splice(lastUser, 0, {
        id: "summary",
        label: "Summary",
        kind: "message",
        color: COLORS.message,
        keys: [{ at: e.at, tokens: SUMMARY_TOKENS }],
      })
      compacted = { at: e.at, before, after: used() }
    }
  }
  return { blocks, compacted }
}
