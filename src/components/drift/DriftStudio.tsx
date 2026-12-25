"use client"

import Image from "next/image"
import { type CSSProperties, useEffect, useRef, useState } from "react"
import { AgentCursor, type Mood } from "./AgentCursor"
import { type Design, type DriftRun, PAINTERS, RUNS } from "./driftRuns"
import styles from "./drift.module.css"
import { parseDrawing, replay, type Run } from "./replay"
import { BarActions, BarViews, TitleBar, ToolRail } from "./StudioChrome"
import { ActivityPanel, GatePanel, lineMood } from "./StudioPanels"

type Phase = "loading" | "drawing" | "done" | "failed"

interface Goal {
  x: number
  y: number
  ease: number
}

interface View {
  x: number
  y: number
  z: number
}

/** The lead, then the three painters. */
const HANDS = [0, 1, 2, 3] as const
const allHands = (mood: Mood): readonly Mood[] => HANDS.map(() => mood)

/** How many of the latest Activity lines can still show on a cursor's face. */
const RECENT = 6

/**
 * A hand's face while drawing: a recent Activity line of its own (thinking, looking, reading) wins over the replay's
 * sketching or colouring, as Drift's faces flash a tool's mood over the work the tag names.
 */
function faceOf(log: Design["log"], shown: number, hand: number, work: Mood): Mood {
  if (work === "done") return work
  for (let i = shown - 1; i >= Math.max(0, shown - RECENT); i--) {
    const line = log[i]
    if (line?.[0] !== hand) continue
    const mood = lineMood(line)
    return mood === "sketch" ? work : mood
  }
  return work
}

/** Boards are 480 wide on Drift's canvas and sit in two columns. */
const BOARD = { w: 480, h: 320, stepX: 575, stepY: 429 } as const
const spot = (i: number): { x: number; y: number } => ({ x: (i % 2) * BOARD.stepX, y: Math.floor(i / 2) * BOARD.stepY })

/** Centres a box of the canvas in the space above the brief box. */
function frame(box: { x: number; y: number; w: number; h: number }, size: { w: number; h: number }): View {
  const top = 44
  const bottom = 150
  const z = Math.min((size.w - 48) / box.w, (size.h - top - bottom) / box.h, 1.6)
  return {
    z,
    x: size.w / 2 - (box.x + box.w / 2) * z,
    y: top + (size.h - top - bottom) / 2 - (box.y + box.h / 2) * z,
  }
}

const fitAll = (count: number, size: { w: number; h: number }): View =>
  frame({ x: 0, y: 0, w: BOARD.stepX + BOARD.w, h: (Math.ceil(count / 2) - 1) * BOARD.stepY + BOARD.h }, size)

/** Glides each cursor toward its goal, as Drift's canvas does, and returns the way to stop it. */
function glide(goals: readonly Goal[], cursors: ReadonlyArray<HTMLDivElement | null>): () => void {
  const at = goals.map(({ x, y }) => ({ x, y }))
  let last = performance.now()
  let request = 0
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
      el.style.transform = `translate(${pos.x}cqw, ${pos.y}cqh) scale(calc(1 / var(--drift-z)))`
      el.toggleAttribute("data-flip", pos.x > 72)
    })
    request = requestAnimationFrame(step)
  }
  request = requestAnimationFrame(step)
  return () => cancelAnimationFrame(request)
}

export function DriftStudio(): React.JSX.Element {
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLDivElement>(null)
  const cursorRefs = useRef<(HTMLDivElement | null)[]>([])
  const runRef = useRef<Run | null>(null)
  const pausedRef = useRef(false)

  const [run, setRun] = useState<DriftRun>(RUNS[0])
  const drawnIndex = run.designs.findIndex((d) => d.replay)
  const drawn = run.designs[drawnIndex]
  /** Each showing of a drawing. The first one stands still under reduced motion, and Skip asks for a still one. */
  const [take, setTake] = useState({ n: 0, still: false })
  const [phase, setPhase] = useState<Phase>("loading")
  const [progress, setProgress] = useState(0)
  const [moods, setMoods] = useState(allHands("sketch"))
  const [playing, setPlaying] = useState(true)
  const [seen, setSeen] = useState(false)
  const [visible, setVisible] = useState(false)

  const [picked, setPicked] = useState<Design>(drawn)
  const [size, setSize] = useState({ w: 628, h: 646 })
  /** Where the canvas looks: one board, all of them, or a zoom the reader chose. */
  const [look, setLook] = useState<number | "all" | View>("all")
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)

  useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    if (!host || !canvas) return
    const seenBy = new IntersectionObserver(
      ([entry]) => {
        const now = entry?.isIntersecting ?? false
        setVisible(now)
        if (now) setSeen(true)
      },
      { threshold: 0.2 },
    )
    seenBy.observe(canvas)
    const sized = new ResizeObserver(() => setSize({ w: canvas.clientWidth, h: canvas.clientHeight }))
    sized.observe(canvas)
    return () => {
      seenBy.disconnect()
      sized.disconnect()
    }
  }, [])

  const paused = !playing || !visible
  useEffect(() => {
    pausedRef.current = paused
    if (runRef.current) runRef.current.paused = paused
  }, [paused])

  useEffect(() => {
    const paper = paperRef.current
    if (!seen || !paper) return
    const current: Run = { stop: false, paused: pausedRef.current }
    runRef.current = current
    const abort = new AbortController()
    let stopGlide = (): void => undefined

    const finish = (): void => {
      setMoods(allHands("done"))
      setProgress(1)
      setPhase("done")
      setLook("all")
    }

    const start = async (): Promise<void> => {
      const res = await fetch(`/projects/drift-runs/${run.id}.svg`, { signal: abort.signal })
      if (!res.ok) throw new Error(`drawing ${run.id}: ${res.status}`)
      const root = parseDrawing(await res.text())
      if (current.stop) return
      paper.replaceChildren(root)

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      if (take.still || (reduced && take.n === 0)) return finish()

      setMoods(allHands("sketch"))
      setProgress(0)
      setPhase("drawing")
      setLook(drawnIndex)
      const { width, height } = root.viewBox.baseVal
      const goals: Goal[] = HANDS.map((h) => ({ x: 20 + h * 18, y: 50, ease: 12 }))
      stopGlide = glide(goals, cursorRefs.current)
      await replay(root, current, {
        still: reduced,
        ink: (hand) => PAINTERS[hand - 1]?.ink ?? run.lead.ink,
        aim: (x, y, ease, hand) => {
          goals[hand] = { x: (x / width) * 100, y: (y / height) * 100, ease }
        },
        work: (what, hand) => {
          const mood = what === "sketching" ? "sketch" : what === "colouring" ? "colour" : "done"
          setMoods((all) => all.map((m, i) => (i === hand ? mood : m)))
        },
        progress: setProgress,
      })
      stopGlide()
      if (!current.stop) finish()
    }

    start().catch(() => {
      if (!current.stop) setPhase("failed")
    })
    return () => {
      current.stop = true
      abort.abort()
      stopGlide()
    }
  }, [seen, run, drawnIndex, take])

  const show = (next: DriftRun, still = false): void => {
    setRun(next)
    setPicked(next.designs.find((d) => d.replay) ?? next.designs[0])
    setTake(({ n }) => ({ n: n + 1, still }))
    setPlaying(true)
    if (!still) setPhase("loading")
  }

  const view =
    look === "all"
      ? fitAll(run.designs.length, size)
      : typeof look === "number"
        ? frame({ ...spot(look), w: BOARD.w, h: BOARD.h }, size)
        : look
  const zoomBy = (k: number): void => {
    const z = Math.min(3, Math.max(0.15, view.z * k))
    const s = z / view.z
    setLook({ z, x: size.w / 2 - (size.w / 2 - view.x) * s, y: size.h / 2 - (size.h / 2 - view.y) * s })
  }

  const busy = phase === "drawing" || phase === "loading"
  const isDone = (d: Design): boolean => d !== drawn || phase === "done"
  const agents = [run.lead, ...PAINTERS]
  const shown = Math.ceil(drawn.log.length * progress)
  const faces = isDone(drawn) ? allHands("done") : moods.map((m, h) => faceOf(drawn.log, shown, h, m))
  const statusOf = (d: Design): string => {
    if (isDone(d)) return `In batch ${run.batch}`
    if (phase === "failed") return "Could not load"
    return phase === "loading" ? "Loading" : `replay of round ${d.rounds} · ${Math.round(progress * 100)}%`
  }

  return (
    <div ref={hostRef}>
      <div role="group" aria-label="Agent harness" className="mb-4 flex flex-wrap gap-1.5">
        {RUNS.map((r) => (
          <button
            key={r.id}
            type="button"
            aria-pressed={r === run}
            onClick={() => show(r)}
            className={`btn-press min-h-10 rounded-full border px-4 text-sm font-semibold ${
              r === run
                ? "border-brand bg-secondary text-foreground"
                : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {r.harness}
          </button>
        ))}
      </div>

      <div className={styles.window}>
        <TitleBar />
        <div className={styles.app} data-left={leftOpen} data-right={rightOpen}>
          <div className={styles.bar}>
            <BarViews />
            <span className={styles.crumb} aria-hidden="true">
              <span className={styles.muted}>Recent /</span> <b>{picked.name}</b>
            </span>
            <BarActions />
            <div className={styles.zoom} role="group" aria-label="Zoom">
              <button type="button" aria-label="Zoom out" onClick={() => zoomBy(0.8)}>
                −
              </button>
              <span>{Math.round(view.z * 100)}%</span>
              <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1.25)}>
                +
              </button>
              <button type="button" onClick={() => setLook("all")}>
                Fit
              </button>
            </div>
          </div>
          <ToolRail />

          <ActivityPanel
            run={run}
            design={picked}
            progress={isDone(picked) ? 1 : progress}
            moods={picked === drawn ? faces : allHands("done")}
            onPick={(d) => {
              setPicked(d)
              setLook(run.designs.indexOf(d))
            }}
          />

          <div ref={canvasRef} className={styles.canvas}>
            <div
              className={styles.world}
              style={{ "--drift-x": view.x, "--drift-y": view.y, "--drift-z": view.z } as CSSProperties}
            >
              {run.designs.map((d, i) => {
                const { x, y } = spot(i)
                return (
                  <div
                    key={d.name}
                    className={`${styles.board} ${d === picked ? styles.boardOn : ""}`}
                    style={{ left: x, top: y }}
                  >
                    <div className={styles.label}>
                      <b>{d.name}</b>
                      <span className={styles.dims}>4800 × 3200</span>
                      <span className={isDone(d) ? styles.pass : styles.accent}>{statusOf(d)}</span>
                    </div>
                    {d === drawn ? (
                      <div ref={paperRef} className={styles.paper} />
                    ) : (
                      <div className={styles.paper}>
                        <Image src={`/projects/drift-runs/${d.name}.webp`} alt="" fill unoptimized />
                      </div>
                    )}
                    <button
                      type="button"
                      className={styles.pickBoard}
                      aria-label={`Select ${d.name.replaceAll("-", " ")}`}
                      aria-pressed={d === picked}
                      onClick={() => setPicked(d)}
                    />
                    {d === drawn && (
                      <div className={styles.cursors} data-on={phase === "drawing"} aria-hidden="true">
                        {agents.map((agent, h) => (
                          <AgentCursor
                            key={h}
                            ref={(el) => {
                              cursorRefs.current[h] = el
                            }}
                            name={agent.name}
                            color={agent.color}
                            mood={faces[h]}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <button
              type="button"
              className={`${styles.seam} ${styles.seamLeft}`}
              aria-label={leftOpen ? "Hide left panel" : "Show left panel"}
              onClick={() => setLeftOpen((o) => !o)}
            >
              {leftOpen ? "‹" : "›"}
            </button>
            <button
              type="button"
              className={`${styles.seam} ${styles.seamRight}`}
              aria-label={rightOpen ? "Hide gate panel" : "Show gate panel"}
              onClick={() => setRightOpen((o) => !o)}
            >
              {rightOpen ? "›" : "‹"}
            </button>

            <div className={`${styles.prompt} ${busy ? styles.promptBusy : ""}`}>
              {!busy && (
                <p className={styles.brief} aria-hidden="true">
                  Brief for {run.lead.name}, e.g. bioswale cross section with check dam, underdrain and native plants…
                </p>
              )}
              <div className={styles.promptBar}>
                <i className={styles.pipPass} aria-hidden="true" />
                {busy && (
                  <span className={styles.provider} style={{ background: run.lead.color }}>
                    {run.lead.name}
                  </span>
                )}
                <b className={styles.cut}>{run.lead.model}</b>
                {busy && (
                  <span className={`${styles.muted} ${styles.meta}`}>{playing ? "Drawing (3 painters)" : "Paused"}</span>
                )}
                <span className={styles.promptKeys}>
                  {busy ? (
                    <>
                      <button type="button" onClick={() => setPlaying((p) => !p)}>
                        {playing ? "Pause" : "Play"}
                      </button>
                      <button type="button" onClick={() => show(run, true)}>
                        Skip
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className={styles.draw}
                      aria-label="Draw, plays the replay again"
                      onClick={() => show(run)}
                    >
                      Draw
                    </button>
                  )}
                </span>
              </div>
            </div>
          </div>

          <GatePanel run={run} design={picked} done={isDone(picked)} />
        </div>
      </div>
    </div>
  )
}
