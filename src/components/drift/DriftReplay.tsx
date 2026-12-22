"use client"

import Image from "next/image"
import { AgentCursor, AgentFace, type Mood } from "./AgentCursor"
import { BOARD, GATE_LINES, HANDS, type Hand, LAYERS, PAINTERS } from "./driftRun"
import styles from "./drift.module.css"
import { PlayButton } from "./PlayButton"
import { usePlayhead } from "./usePlayhead"

const ALL_HANDS: readonly Hand[] = ["lead", ...PAINTERS]
/** One step per layer, then the gate report. */
const STEPS = LAYERS.length + 1
const FIRST_PAINT = LAYERS.findIndex((l) => l.hand !== "lead")
const LEAD_BACK = LAYERS.findLastIndex((l) => l.hand !== "lead") + 1

interface HandState {
  mood: Mood
  word: string
  x: number
  y: number
  shown: boolean
  shapes: number
}

function handAt(hand: Hand, step: number): HandState {
  const own = LAYERS.map((l, i) => ({ ...l, i })).filter((l) => l.hand === hand)
  const drawing = own.find((l) => l.i === step)
  const next = own.find((l) => l.i > step)
  const past = own.findLast((l) => l.i <= step)
  const shapes = own.reduce((sum, l) => (l.i <= step ? sum + l.shapes : sum), 0)

  // A hand waits at the left edge of its next layer one step early, then sweeps right as the layer wipes in.
  const goal = drawing ?? (next?.i === step + 1 ? next : undefined) ?? past ?? next ?? own[0]
  const [bx, by, bw, bh] = goal.box
  const right = goal.i <= step
  const x = ((bx + bw * (right ? 0.9 : 0.05)) / BOARD.width) * 100
  const y = ((by + bh * 0.5) / BOARD.height) * 100

  const waiting = hand === "lead" && step >= FIRST_PAINT && step < LEAD_BACK
  const finished = !next && !drawing
  const mood: Mood = drawing ? "colour" : finished ? "done" : waiting ? "look" : "think"
  const word = drawing ? "colouring" : finished ? "done" : waiting ? "looking" : "thinking"
  const shown =
    hand === "lead" ? step <= LAYERS.length : step >= FIRST_PAINT - 1 && step < LEAD_BACK
  return { mood, word, x: Math.min(x, 94), y: Math.min(y, 88), shown, shapes }
}

export function DriftReplay(): React.JSX.Element {
  const { hostRef, step, playing, toggle } = usePlayhead(STEPS, 900, 5200)
  const gated = step === LAYERS.length
  const log = LAYERS.slice(0, step + 1)
    .map((l, i) => ({ i, hand: l.hand, text: `${HANDS[l.hand].log} draws ${l.shapes} shapes.` }))
    .slice(-5)

  return (
    <div ref={hostRef} className={`${styles.studio} overflow-hidden rounded-[12px] border`}>
      <div className="grid md:grid-cols-[232px_1fr]">
        <div className={`${styles.panel} order-2 border-t p-4 md:order-1 md:border-r md:border-t-0`}>
          <div className="flex items-center justify-between text-[13px] font-semibold">
            Crew
            <PlayButton playing={playing} onClick={toggle} />
          </div>
          <ul className="mt-3 grid gap-x-4 gap-y-2.5 text-[13px] sm:grid-cols-2 md:grid-cols-1">
            {ALL_HANDS.map((hand) => {
              const state = handAt(hand, step)
              return (
                <li key={hand} className="flex items-center gap-2">
                  <span className={styles.chip} style={{ background: HANDS[hand].color }}>
                    <AgentFace mood={state.mood} />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block font-semibold">
                      {hand === "lead" ? HANDS.lead.model : HANDS[hand].name}
                    </span>
                    <span className={`${styles.muted} block truncate text-xs`}>{HANDS[hand].part}</span>
                  </span>
                  <span className={`${styles.ok} text-xs tabular-nums`}>{state.shapes} sh</span>
                </li>
              )
            })}
          </ul>
          <p className={`${styles.muted} mt-2.5 text-xs`}>Painters on Claude Sonnet 5.5</p>
          <ol className={`${styles.rule} mt-3 hidden h-[118px] space-y-1.5 overflow-hidden border-t pt-3 text-xs md:block`}>
            {log.map((line) => (
              <li key={line.i} className="flex items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ background: HANDS[line.hand].color }}
                />
                {line.text}
              </li>
            ))}
          </ol>
        </div>

        <div className="order-1 flex flex-col justify-center p-3 sm:p-6 md:order-2">
          <div className="mb-2 flex justify-between gap-3 text-xs">
            <span className="truncate">painted-clay-dungeon-terrain-on-hobby-table</span>
            <span className={gated ? styles.warn : styles.muted}>
              {gated ? "Round 2, gate warn" : "Drawing"}
            </span>
          </div>
          <div
            className={styles.board}
            role="img"
            aria-label="Replay of a Drift run: the lead agent lays the base, three painters add the gatehouse, the stairs and the brush jar, then the lead finishes the picture"
          >
            <div className="absolute inset-0 overflow-hidden">
              {LAYERS.map((layer, i) => {
                const [x, y, w, h] = layer.box
                return (
                  <div
                    key={layer.src}
                    className={`${styles.layer} ${i <= step ? styles.layerOn : ""}`}
                    style={{
                      left: `${(x / BOARD.width) * 100}%`,
                      top: `${(y / BOARD.height) * 100}%`,
                      width: `${(w / BOARD.width) * 100}%`,
                      height: `${(h / BOARD.height) * 100}%`,
                    }}
                  >
                    <Image src={layer.src} alt="" fill unoptimized />
                  </div>
                )
              })}
            </div>
            {ALL_HANDS.map((hand) => (
              <AgentCursor key={hand} hand={hand} {...handAt(hand, step)} />
            ))}
          </div>
          <ul
            className={`${styles.stage} mt-3 flex min-h-[2.5rem] flex-wrap gap-x-5 gap-y-1 text-xs`}
            style={{ opacity: gated ? 1 : 0 }}
            aria-hidden={!gated}
          >
            {GATE_LINES.map((line) => (
              <li key={line.text}>
                <span className={line.level === "ok" ? styles.ok : styles.warn}>{line.level}</span>{" "}
                {line.text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
