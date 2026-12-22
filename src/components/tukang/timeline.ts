import type { Edit, Part, Session } from "./sessions"

export type Answer = "yes" | "no"

/** A part and the slice of the replay it takes, in ms. */
export interface Step {
  part: Part
  start: number
  end: number
}

export interface Timeline {
  /** When the prompt has been typed and sent. */
  sentAt: number
  steps: readonly Step[]
  /** The step that waits for the visitor, if the session has one. */
  ask?: Step
  end: number
}

const TYPE_MS = 18
const SAY_MS = 11
/** How long a question waits before the demo says yes by itself. */
const ASK_MS = 8000
const GAP_MS = 220

function lengthOf(part: Part): number {
  if (part.kind === "say") return part.text.length * SAY_MS
  return part.kind === "ask" ? ASK_MS : part.ms
}

export function timelineOf(session: Session, answer: Answer | null): Timeline {
  const askAt = session.parts.findIndex((p) => p.kind === "ask")
  const parts =
    answer === "no" && askAt >= 0 ? [...session.parts.slice(0, askAt + 1), ...(session.refused ?? [])] : session.parts
  const sentAt = 500 + session.prompt.length * TYPE_MS + 400
  let at = sentAt + 500
  const steps = parts.map((part): Step => {
    const start = at
    const end = start + lengthOf(part)
    at = end + GAP_MS
    return { part, start, end }
  })
  return { sentAt, steps, ask: steps[askAt], end: at }
}

/** How much of the prompt is typed at t. */
export const typedAt = (session: Session, t: number): string =>
  session.prompt.slice(0, Math.max(0, Math.floor((t - 500) / TYPE_MS)))

export const saidAt = (text: string, { start }: Step, t: number): string =>
  text.slice(0, Math.max(0, Math.floor((t - start) / SAY_MS)))

/** Command output arrives over the last two thirds of the call. */
export function linesAt(output: readonly string[], { start, end }: Step, t: number): readonly string[] {
  const from = start + (end - start) / 3
  return output.slice(0, Math.ceil(output.length * Math.min(1, Math.max(0, (t - from) / (end - from)))))
}

/** Edits that are finished at t, newest version of each file last. */
export function editsAt(steps: readonly Step[], t: number): readonly Edit[] {
  return steps.flatMap(({ part, end }) => (part.kind === "tool" && part.edit && end <= t ? [part.edit] : []))
}

/** What a new session holds before the first message, as tukang counts it. */
const BASE = { tools: 4800, prompt: 9100, memory: 1400 } as const
export const WINDOW = 123_000
/** Kept free, since tukang compacts at 85 %. */
export const BUFFER = WINDOW * 0.15
/** tukang's own estimate: 3.5 characters to a token. */
const tokensIn = (text: string): number => Math.ceil(text.length / 3.5)

export interface Usage {
  messages: number
  outputs: number
  tools: number
  prompt: number
  memory: number
}

export function usageAt(session: Session | null, timeline: Timeline | null, t: number): Usage {
  let messages = 0
  let outputs = 0
  if (session && timeline && t >= timeline.sentAt) {
    messages += tokensIn(session.prompt)
    for (const step of timeline.steps) {
      const { part } = step
      if (part.kind === "say") messages += tokensIn(saidAt(part.text, step, t))
      else if (part.kind === "think" && step.end <= t) messages += part.tokens
      else if (part.kind === "tool" && step.end <= t) outputs += part.tokens
    }
  }
  return { messages, outputs, ...BASE }
}
