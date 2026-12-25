"use client"

import { useState } from "react"
import styles from "./DriftStages.module.css"
import { SliceLegend, SliceStack, SLICES } from "./SlicedPicture"

type StageId = "concept" | "sketch" | "colour" | "polish"

interface Stage {
  id: StageId
  name: string
  line: string
  facts: ReadonlyArray<readonly [term: string, value: string]>
  /** What the frame shows, under the picture. */
  source: string
}

/** Facts from the job log, the artboard notes and the three gate reports of draft 1798142790810. */
const STAGES: readonly Stage[] = [
  {
    id: "concept",
    name: "Concept",
    line: "The batch plan blocks out the layout. The lead looks up references and writes the rules every shape must follow.",
    facts: [
      ["References", "rooster, neon sign, umbrella, cobblestone"],
      ["Stroke widths", "12, 36 and 84, nothing else"],
      ["Rule", "The bird is the only thing that glows"],
    ],
    source: "The plan's layout, 7 shapes on a page 150 wide and 100 tall",
  },
  {
    id: "sketch",
    name: "Sketching",
    line: "The lead draws the puddle and the neon bird. One painter draws the lane around it on the same artboard.",
    facts: [
      ["Lead, Claude Opus 5.6", "151 shapes"],
      ["Painter 1, Claude Sonnet 5.5", "408 shapes: cobbles, umbrella, wheel, leaves"],
    ],
    source: "Round 1 as outlines, the way Drift replays it, blue for the lead and gold for Painter 1",
  },
  {
    id: "colour",
    name: "Colouring",
    line: "Round 1 is saved filled. forge renders it at 360 px, thumbnail size, and runs the gate.",
    facts: [
      ["Gate", "Warn"],
      ["Colours at 360 px", "135, best sellers use 38 to 116"],
      ["Fill colours", "41 in 4 hues"],
      ["Flat colour", "0.25, the floor is 0.45"],
    ],
    source: "Round 1, 559 shapes",
  },
  {
    id: "polish",
    name: "Polishing",
    line: "The lead looks at the picture 6 more times and saves 2 more rounds, cutting the gradients and loose shapes. Point at the picture to take it apart.",
    facts: [
      ["Shapes", "559 to 533"],
      ["Gradients", "3 to 0"],
      ["Colours at 360 px", "135 to 127"],
      ["Fill colours", "41 to 38"],
      ["Outcome", "Flat colour stayed at 0.26, a warning, so it went into batch 313"],
    ],
    source: `Round 3, the file Drift uploaded to Adobe Stock, cut into its ${SLICES.length} components`,
  },
]

/** The batch plan's boxes for design 3, each from its top left corner. Names follow the lead's first thought. */
function PlanSketch(): React.JSX.Element {
  return (
    <svg viewBox="0 0 150 100" className="h-full w-full text-foreground" role="img" aria-label="Seven layout boxes">
      <g fill="none" stroke="currentColor" strokeWidth="1.25" opacity="0.75">
        <ellipse cx="73" cy="54" rx="63" ry="38" vectorEffect="non-scaling-stroke" />
        <ellipse cx="73" cy="49" rx="25" ry="19" vectorEffect="non-scaling-stroke" />
        <path d="M18 78V51a19 19 0 0 1 38 0v27z" vectorEffect="non-scaling-stroke" />
        <circle cx="99" cy="69" r="11" vectorEffect="non-scaling-stroke" />
        <ellipse cx="127" cy="18" rx="23" ry="18" vectorEffect="non-scaling-stroke" />
        <circle cx="17" cy="17" r="17" vectorEffect="non-scaling-stroke" />
        <ellipse cx="77" cy="79" rx="15" ry="5" vectorEffect="non-scaling-stroke" />
      </g>
      <g className="fill-muted-foreground font-mono text-[3.2px]" textAnchor="middle" dominantBaseline="central">
        <text x="117" y="52">puddle</text>
        <text x="73" y="49">body</text>
        <text x="37" y="70">tail</text>
        <text x="99" y="69">head</text>
        <text x="127" y="18">umbrella</text>
        <text x="17" y="17">wheel</text>
      </g>
    </svg>
  )
}

const PICTURES = [
  { src: "/projects/drift-stages/rooster-sketch.svg", on: "sketch" },
  { src: "/projects/drift-stages/rooster-r1.svg", on: "colour" },
] as const satisfies ReadonlyArray<{ src: string; on: StageId }>

export function DriftStages(): React.JSX.Element {
  const [active, setActive] = useState<StageId>("concept")
  const [open, setOpen] = useState(false)
  const [lift, setLift] = useState<number | null>(null)
  const stage = STAGES.find((s) => s.id === active) ?? STAGES[0]
  const polishing = active === "polish"

  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
      <figure className={`min-w-0 ${styles.figure}`} data-stage={active} data-open={polishing && open}>
        <div
          className={`relative aspect-[3/2] overflow-hidden rounded-[12px] border border-border bg-secondary ${styles.frame}`}
          tabIndex={polishing ? 0 : undefined}
          aria-label={polishing ? "Round 3 cut into its components, opens on focus" : undefined}
        >
          <div
            className="absolute inset-0 p-[4%] transition-opacity duration-300 motion-reduce:transition-none"
            style={{ opacity: active === "concept" ? 1 : 0 }}
            aria-hidden={active !== "concept"}
          >
            <PlanSketch />
          </div>
          {PICTURES.map(({ src, on }) => (
            // eslint-disable-next-line @next/next/no-img-element -- static vector rounds, nothing for the optimiser to do
            <img
              key={src}
              src={src}
              alt={on === active ? "Neon rooster reflected in a rain puddle on a cobbled lane" : ""}
              aria-hidden={on !== active}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300 motion-reduce:transition-none"
              style={{ opacity: on === active ? 1 : 0 }}
            />
          ))}
          <SliceStack shown={polishing} lift={lift} />
        </div>
        {polishing && (
          <>
            {/* Touch screens have no hover, so they open the stack with a tap. */}
            <button
              type="button"
              aria-pressed={open}
              onClick={() => setOpen((o) => !o)}
              className="btn-press mt-3 min-h-10 rounded-full border border-border px-4 text-sm font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [@media(hover:hover)]:hidden"
            >
              {open ? "Put it back together" : "Take it apart"}
            </button>
            <SliceLegend lift={lift} onLift={setLift} />
          </>
        )}
        <figcaption className="mt-3 text-sm leading-[1.55] text-muted-foreground">{stage.source}</figcaption>
      </figure>

      <ol className="border-l border-border">
        {STAGES.map((s, i) => {
          const on = s.id === active
          return (
            <li key={s.id} className="relative pb-5 pl-5 last:pb-0">
              {on && <span aria-hidden="true" className="absolute -left-px top-1 h-6 w-[2px] bg-brand" />}
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setActive(s.id)}
                className="flex min-h-8 items-baseline gap-3 rounded-[6px] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                <span className="font-mono text-xs text-muted-foreground">{i + 1}</span>
                <span
                  className={`text-base font-bold transition-colors duration-150 ${
                    on ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s.name}
                </span>
              </button>
              {on && (
                <div className="mt-2 pl-[calc(0.75rem+1ch)]">
                  <p className="text-sm leading-[1.6] text-muted-foreground">{s.line}</p>
                  <dl className="mt-3 space-y-2 text-sm leading-[1.5]">
                    {s.facts.map(([term, value]) => (
                      <div key={term}>
                        <dt className="text-xs text-muted-foreground">{term}</dt>
                        <dd className="text-foreground">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
