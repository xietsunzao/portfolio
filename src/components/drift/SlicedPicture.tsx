"use client"

import type { CSSProperties } from "react"
import { PAINTERS, RUNS } from "./driftRuns"
import styles from "./DriftStages.module.css"

/**
 * Round 3 of draft 1798142790810 cut into one SVG per component, in the order each first paints. Prefixes come from
 * the lead's artboard notes and the painter's brief; all 533 shapes land in exactly one slice.
 */
export const SLICES = [
  { file: "01-ground.svg", name: "Ground", hand: "lead", shapes: 1 },
  { file: "02-cobbles.svg", name: "Cobbles", hand: "painter", shapes: 232 },
  { file: "03-puddle.svg", name: "Puddle and glow", hand: "lead", shapes: 3 },
  { file: "04-reflections.svg", name: "Reflections", hand: "lead", shapes: 6 },
  { file: "05-rooster.svg", name: "Neon rooster", hand: "lead", shapes: 57 },
  { file: "06-ripples.svg", name: "Ripples", hand: "lead", shapes: 30 },
  { file: "07-head.svg", name: "Rooster head", hand: "lead", shapes: 12 },
  { file: "08-stones.svg", name: "Rim and island stones", hand: "lead", shapes: 41 },
  { file: "09-wheel.svg", name: "Bicycle wheel", hand: "painter", shapes: 48 },
  { file: "10-umbrella.svg", name: "Umbrella", hand: "painter", shapes: 41 },
  { file: "11-leaves.svg", name: "Leaves", hand: "painter", shapes: 62 },
] as const

const HANDS = {
  lead: { who: "lead", color: RUNS[0].lead.color },
  painter: { who: "Painter 1", color: PAINTERS[0].color },
} as const

/** The slices, stacked flat into round 3 until the figure around them opens. */
export function SliceStack({ shown, lift }: { shown: boolean; lift: number | null }): React.JSX.Element {
  return (
    <div
      className={styles.rig}
      style={{ opacity: shown ? 1 : 0, "--count": SLICES.length } as CSSProperties}
      aria-hidden={!shown}
    >
      {SLICES.map((s, i) => (
        <div
          key={s.file}
          className={styles.slice}
          data-lift={lift === i}
          style={{ "--i": i } as CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static vector slices, nothing for the optimiser to do */}
          <img src={`/projects/drift-stages/slices/${s.file}`} alt="" loading="lazy" decoding="async" />
        </div>
      ))}
    </div>
  )
}

/** Names each slice with who drew it; pointing at a row lifts that slice out of the stack. */
export function SliceLegend({ lift, onLift }: { lift: number | null; onLift: (i: number | null) => void }): React.JSX.Element {
  return (
    <ol className="mt-3 grid gap-x-4 sm:grid-cols-2" onMouseLeave={() => onLift(null)}>
      {SLICES.map((s, i) => (
        <li key={s.file}>
          <button
            type="button"
            aria-pressed={lift === i}
            onMouseEnter={() => onLift(i)}
            onFocus={() => onLift(i)}
            onBlur={() => onLift(null)}
            onClick={() => onLift(lift === i ? null : i)}
            className="flex min-h-8 w-full items-baseline gap-2 rounded-[6px] px-2 py-1 text-left text-sm text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-secondary aria-pressed:text-foreground"
          >
            <span aria-hidden="true" className="size-2 flex-none translate-y-[-1px] rounded-full" style={{ background: HANDS[s.hand].color }} />
            <span>
              <b className="font-semibold text-foreground">{s.name}</b> {HANDS[s.hand].who}, {s.shapes}{" "}
              {s.shapes === 1 ? "shape" : "shapes"}
            </span>
          </button>
        </li>
      ))}
    </ol>
  )
}
