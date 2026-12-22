"use client"

import { Pause, Play, RotateCcw } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { AgentCursor, AgentFace, type Mood } from "./AgentCursor"
import { type DriftRun, PAINTERS, RUNS } from "./driftRuns"
import styles from "./drift.module.css"
import { handOf, parseDrawing, replay, type Run, shapesOf } from "./replay"

type Phase = "loading" | "drawing" | "done" | "failed"

interface HandState {
  mood: Mood
  drawn: number
}

/** The lead, then the three painters. */
const HANDS = [0, 1, 2, 3] as const
const IDLE: readonly HandState[] = HANDS.map(() => ({ mood: "sketching", drawn: 0 }))

interface Goal {
  x: number
  y: number
  ease: number
}

/** Glides each cursor toward its goal, as Drift's canvas does, and returns the way to stop it. */
function glide(goals: readonly Goal[], cursors: ReadonlyArray<HTMLDivElement | null>): () => void {
  const at = goals.map(({ x, y }) => ({ x, y }))
  let last = performance.now()
  let frame = 0
  const step = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    goals.forEach((goal, i) => {
      const pos = at[i]
      const el = cursors[i]
      if (!pos || !el) return
      const k = 1 - Math.exp(-goal.ease * dt)
      pos.x += (goal.x - pos.x) * k
      pos.y += (goal.y - pos.y) * k
      el.style.transform = `translate(${pos.x}cqw, ${pos.y}cqh)`
      el.toggleAttribute("data-flip", pos.x > 72)
    })
    frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
  return () => cancelAnimationFrame(frame)
}

export function DriftReplay(): React.JSX.Element {
  const hostRef = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLDivElement>(null)
  const cursorRefs = useRef<(HTMLDivElement | null)[]>([])
  const runRef = useRef<Run | null>(null)
  const pausedRef = useRef(false)

  const [picked, setPicked] = useState<DriftRun>(RUNS[0])
  /** 0 is the first showing. Every press of a harness or Play again adds one. */
  const [take, setTake] = useState(0)
  const [seen, setSeen] = useState(false)
  const [visible, setVisible] = useState(false)
  const [playing, setPlaying] = useState(true)
  const [phase, setPhase] = useState<Phase>("loading")
  const [hands, setHands] = useState(IDLE)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        const now = entry?.isIntersecting ?? false
        setVisible(now)
        if (now) setSeen(true)
      },
      { threshold: 0.2 },
    )
    observer.observe(host)
    return () => observer.disconnect()
  }, [])

  const paused = !playing || !visible
  useEffect(() => {
    pausedRef.current = paused
    if (runRef.current) runRef.current.paused = paused
  }, [paused])

  useEffect(() => {
    const paper = paperRef.current
    if (!seen || !paper) return
    const run: Run = { stop: false, paused: pausedRef.current }
    runRef.current = run
    const abort = new AbortController()
    let stopGlide = (): void => undefined
    const change = (hand: number, next: (s: HandState) => HandState): void =>
      setHands((all) => all.map((s, i) => (i === hand ? next(s) : s)))

    const start = async (): Promise<void> => {
      const res = await fetch(`/projects/drift-runs/${picked.id}.svg`, { signal: abort.signal })
      if (!res.ok) throw new Error(`drawing ${picked.id}: ${res.status}`)
      const root = parseDrawing(await res.text())
      if (run.stop) return
      paper.replaceChildren(root)

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      if (still && take === 0) {
        const owners = shapesOf(root).map((el) => handOf(el.id))
        setHands(HANDS.map((h) => ({ mood: "done", drawn: owners.filter((o) => o === h).length })))
        setPhase("done")
        return
      }

      setHands(IDLE)
      setPhase("drawing")
      const { width, height } = root.viewBox.baseVal
      const goals: Goal[] = HANDS.map((h) => ({ x: 20 + h * 18, y: 50, ease: 12 }))
      stopGlide = glide(goals, cursorRefs.current)
      await replay(root, run, {
        still,
        ink: (hand) => PAINTERS[hand - 1]?.ink ?? picked.lead.ink,
        aim: (x, y, ease, hand) => {
          goals[hand] = { x: (x / width) * 100, y: (y / height) * 100, ease }
        },
        work: (what, hand) => change(hand, (s) => ({ ...s, mood: what ?? "done" })),
        drawn: (hand) => change(hand, (s) => ({ ...s, drawn: s.drawn + 1 })),
      })
      stopGlide()
      if (!run.stop) setPhase("done")
    }

    start().catch(() => {
      if (!run.stop) setPhase("failed")
    })
    return () => {
      run.stop = true
      abort.abort()
      stopGlide()
    }
  }, [seen, picked, take])

  const restart = (next: DriftRun): void => {
    setPicked(next)
    setTake((n) => n + 1)
    setPlaying(true)
    setPhase("loading")
  }

  const crew = [picked.lead, ...PAINTERS]
  const over = phase === "done" || phase === "failed"
  const [Icon, action] = over
    ? ([RotateCcw, "Play again"] as const)
    : playing
      ? ([Pause, "Pause"] as const)
      : ([Play, "Play"] as const)
  const status = {
    loading: "Loading",
    drawing: playing ? "Drawing" : "Paused",
    done: picked.gate.some((g) => g.level === "warn") ? "Gate warn" : "Gate pass",
    failed: "Could not load the drawing",
  }[phase]

  return (
    <div ref={hostRef} className={`${styles.studio} overflow-hidden rounded-[12px] border`}>
      <div className={`${styles.panel} flex flex-wrap items-center gap-2 border-b p-3 sm:px-4`}>
        <div role="group" aria-label="Agent harness" className="flex flex-wrap gap-1.5">
          {RUNS.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={r === picked}
              onClick={() => restart(r)}
              className={`${styles.pick} min-h-9 rounded-[4px] border px-3 text-[13px] font-semibold`}
            >
              {r.harness}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => (over ? restart(picked) : setPlaying((p) => !p))}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-[4px] border border-current px-3 text-[13px] font-semibold sm:ml-auto"
        >
          <Icon className="h-3 w-3" aria-hidden="true" />
          {action}
        </button>
      </div>

      <div className="grid md:grid-cols-[272px_1fr]">
        <div className={`${styles.panel} order-2 border-t p-4 md:order-1 md:border-r md:border-t-0`}>
          <ul className="grid gap-x-6 gap-y-3 text-[13px] sm:grid-cols-2 md:grid-cols-1">
            {crew.map((agent, i) => (
              <li key={agent.name} className="flex items-center gap-2">
                <span className={styles.chip} style={{ background: agent.color }}>
                  <AgentFace mood={hands[i]?.mood ?? "done"} />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block font-semibold">{agent.name}</span>
                  <span className={`${styles.muted} block text-xs`}>
                    {i === 0 ? picked.lead.model : picked.painterModel}
                  </span>
                </span>
                <span className={`${styles.ok} w-[4.25rem] shrink-0 text-right text-xs tabular-nums`}>{hands[i]?.drawn} shapes</span>
              </li>
            ))}
          </ul>
          <ul
            className={`${styles.gate} mt-4 space-y-1.5 border-t pt-4 text-xs`}
            style={{ opacity: phase === "done" ? 1 : 0 }}
            aria-hidden={phase !== "done"}
          >
            {picked.gate.map((line) => (
              <li key={line.text}>
                <span className={line.level === "ok" ? styles.ok : styles.warn}>{line.level}</span>{" "}
                {line.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="order-1 min-w-0 p-3 sm:p-5 md:order-2">
          <div className="mb-2 flex justify-between gap-3 text-xs">
            <span className="truncate">{picked.file}</span>
            <span className={`${styles.muted} shrink-0`}>{status}</span>
          </div>
          <div
            className={styles.board}
            role="img"
            aria-label={`Replay of batch ${picked.batch}, ${picked.file.replaceAll("-", " ")}, drawn by a lead agent and three painters`}
          >
            <div ref={paperRef} className={styles.paper} />
            {crew.map((agent, i) => (
              <AgentCursor
                key={HANDS[i]}
                ref={(el) => {
                  cursorRefs.current[i] = el
                }}
                name={agent.name}
                color={agent.color}
                mood={hands[i]?.mood ?? "done"}
                shown={phase === "drawing"}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
