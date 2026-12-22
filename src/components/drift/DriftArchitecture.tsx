"use client"

import { type ReactNode, useEffect, useId, useRef, useState } from "react"
import {
  easeInOutCubic,
  getIsoPalette,
  iso,
  IsoChipPins,
  IsoDefs,
  IsoFaceText,
  IsoLayeredHub,
  IsoPadTicks,
  type IsoPalette,
  IsoPingRing,
  IsoPipe,
  IsoPrism,
  IsoRoundedShadow,
  type IsoTone,
  lerp,
  lerpHex,
  measureIsoPath,
  type Pt3,
  ptsStr,
  sampleBurstPath,
  setPipeDrawProgress,
  updatePingRing,
} from "@/components/isometric/isoPrimitives"
import { useIsoAnimation } from "@/components/isometric/useIsoAnimation"
import { PAINTERS, RUNS } from "./driftRuns"

type PartId = "models" | "agents" | "server" | "window" | "forge" | "batch" | "adobe"

interface Part {
  id: PartId
  title: string
  where: string
  detail: string
  /** Floor area on the isometric grid: x0, y0, x1, y1. */
  pad: readonly [number, number, number, number]
}

/** In reading order, from the model to the upload. */
const PARTS: readonly Part[] = [
  {
    id: "models",
    title: "Models",
    where: "Claude, Gemini, GPT, GLM, DeepSeek",
    detail:
      "One model plans and leads the picture. The painters run on a model of the same family.",
    pad: [-54, -206, 54, -118],
  },
  {
    id: "agents",
    title: "Drawing agents",
    where: "4 harnesses",
    detail:
      "One lead and up to 3 painters, run by Claude Code, Antigravity CLI, Codex CLI or a loop inside Drift. They all draw by calling tools that add shapes, look at the picture and fix it.",
    pad: [-222, -34, -112, 72],
  },
  {
    id: "server",
    title: "Studio server",
    where: "Rust, 127.0.0.1",
    detail:
      "Holds the vector document and turns each tool call into shapes. The CLIs reach it as an MCP server over local HTTP, with a new token for each run. It also runs the batches.",
    pad: [-58, -58, 58, 58],
  },
  {
    id: "window",
    title: "Studio window",
    where: "Tauri 2, Svelte 5",
    detail:
      "Shows the canvas while the agents draw, with a cursor for each of them. The pages come from the studio server.",
    pad: [-166, 126, -56, 216],
  },
  {
    id: "forge",
    title: "forge",
    where: "Rust crate",
    detail:
      "Renders each saved round and runs the gate: edges at thumbnail size, flat colour, palette and similarity to earlier files. A fail keeps the design out of the batch. A warning lets it through.",
    pad: [-26, 118, 76, 206],
  },
  {
    id: "batch",
    title: "Batch folder",
    where: "Local disk",
    detail: "Vectors go in as SVG with an EPS copy, illustrations as JPEG. A CSV holds the metadata.",
    pad: [126, 74, 224, 154],
  },
  {
    id: "adobe",
    title: "Chrome extension",
    where: "Adobe Stock",
    detail:
      "Uploads the batch and its CSV in a browser that is already signed in. A person presses Submit.",
    pad: [126, -76, 224, 6],
  },
]

interface Link {
  from: PartId
  to: PartId
  pts: readonly Pt3[]
  label: string
  cycleSec: number
  delaySec: number
}

const LINKS: readonly Link[] = [
  {
    from: "models",
    to: "agents",
    pts: [
      [-54, -162, 10],
      [-167, -162, 10],
      [-167, -34, 10],
    ],
    label: "",
    cycleSec: 2.8,
    delaySec: 0.1,
  },
  {
    from: "agents",
    to: "server",
    pts: [
      [-112, 12, 10],
      [-58, 12, 10],
    ],
    label: "MCP",
    cycleSec: 2.3,
    delaySec: 0.5,
  },
  {
    from: "server",
    to: "window",
    pts: [
      [-20, 58, 10],
      [-20, 92, 10],
      [-106, 92, 10],
      [-106, 126, 10],
    ],
    label: "",
    cycleSec: 2.6,
    delaySec: 0.9,
  },
  {
    from: "server",
    to: "forge",
    pts: [
      [25, 58, 10],
      [25, 118, 10],
    ],
    label: "SVG",
    cycleSec: 2.7,
    delaySec: 0.7,
  },
  {
    from: "forge",
    to: "batch",
    pts: [
      [76, 134, 10],
      [126, 134, 10],
    ],
    label: "PASS",
    cycleSec: 2.9,
    delaySec: 1.2,
  },
  {
    from: "batch",
    to: "adobe",
    pts: [
      [175, 74, 10],
      [175, 6, 10],
    ],
    label: "CSV",
    cycleSec: 3.1,
    delaySec: 1.6,
  },
]

const MEASURED = LINKS.map((link) => measureIsoPath(link.pts))

const touches = (link: Link, id: PartId): boolean => link.from === id || link.to === id

/** Walls for a block in one of Drift's agent colours. */
const toneOf = (hex: string): IsoTone => ({
  top: hex,
  left: lerpHex(hex, "#463830", 0.34),
  right: lerpHex(hex, "#463830", 0.2),
})

/** The lead stands at the back, with its three painters in front. */
const CREW = [
  { name: "LEAD", color: RUNS[0].lead.color, box: [-206, -20, -128, 6], height: 50 },
  { name: "P1", color: PAINTERS[0].color, box: [-206, 22, -184, 50], height: 34 },
  { name: "P2", color: PAINTERS[1].color, box: [-178, 22, -156, 50], height: 34 },
  { name: "P3", color: PAINTERS[2].color, box: [-150, 22, -128, 50], height: 34 },
] as const

interface BlockProps {
  prefix: string
  palette: IsoPalette
}

/** A pad with its name on the front wall, and whatever stands on it. */
function Island({
  prefix,
  palette,
  part,
  label,
  children,
}: BlockProps & { part: Part; label: string; children: ReactNode }): React.JSX.Element {
  const [x0, y0, x1, y1] = part.pad
  return (
    <>
      <IsoPadTicks x0={x0} y0={y0} x1={x1} y1={y1} z1={18} stroke={palette.tickStroke} />
      <IsoPrism
        prefix={prefix}
        x0={x0}
        y0={y0}
        x1={x1}
        y1={y1}
        z0={0}
        z1={18}
        tone={palette.pad}
        stroke={palette.ink}
        spec={palette.spec}
      />
      <g className="iso-sub iso-sub-1">
        <g className="iso-part-1">{children}</g>
      </g>
      <IsoFaceText
        x={(x0 + x1) / 2}
        y={y1}
        z={9}
        plane="left"
        text={label}
        fill={palette.wallText}
        fontSize={12.5}
      />
    </>
  )
}

function PartBody({ part, prefix, palette, paused }: BlockProps & { part: Part; paused: boolean }): React.JSX.Element {
  const block = { prefix, stroke: palette.ink, spec: palette.spec, topPatina: false } as const
  switch (part.id) {
    case "models":
      return (
        <>
          <IsoChipPins x0={-48} y0={-200} x1={48} y1={-124} palette={palette} />
          <IsoPrism {...block} x0={-48} y0={-200} x1={48} y1={-124} z0={4} z1={18} tone={palette.chipBase} highlight={0.28} />
          <g className="iso-sub iso-sub-2">
            <g className="iso-part-1">
              <IsoPrism {...block} x0={-37} y0={-191} x1={37} y1={-133} z0={18} z1={28} tone={palette.chipLid} />
              <IsoFaceText x={-1} y={-161} z={28.2} plane="top-y" text="MODELS" fill={palette.topText} fontSize={11} fontWeight={700} />
            </g>
          </g>
        </>
      )
    case "agents":
      return (
        <Island prefix={prefix} palette={palette} part={part} label="Agents">
          {CREW.map(({ name, color, box: [x0, y0, x1, y1], height }) => (
            <g key={name}>
              <IsoPrism {...block} x0={x0} y0={y0} x1={x1} y1={y1} z0={18} z1={height} r={4} tone={toneOf(color)} />
              <IsoFaceText x={(x0 + x1) / 2} y={y1} z={(18 + height) / 2} plane="left" text={name} fill="#1d1c1b" fontSize={10} fontWeight={700} />
            </g>
          ))}
        </Island>
      )
    case "server":
      return (
        <IsoLayeredHub prefix={prefix} cx={0} cy={0} halfW={48} halfD={48} topText="DRIFT" coreText="RUST SERVER" palette={palette} paused={paused} />
      )
    case "window":
      return (
        <Island prefix={prefix} palette={palette} part={part} label="Studio">
          <IsoPrism {...block} x0={-148} y0={150} x1={-74} y1={160} z0={18} z1={70} r={3} tone={palette.lid} />
          <polygon
            points={ptsStr([iso(-143, 160.4, 65), iso(-79, 160.4, 65), iso(-79, 160.4, 24), iso(-143, 160.4, 24)])}
            fill={palette.screenFill}
            stroke={palette.ink}
            strokeWidth={0.9}
          />
          <polygon
            points={ptsStr([iso(-126, 160.6, 60), iso(-84, 160.6, 60), iso(-84, 160.6, 29), iso(-126, 160.6, 29)])}
            fill="#fff"
          />
          {CREW.map(({ name, color }, i) => {
            const [cx, cy] = iso(-118 + i * 9, 160.8, 52 - (i % 2) * 14)
            return <circle key={name} cx={cx} cy={cy} r={2.6} fill={color} stroke="#1d1c1b" strokeWidth={0.8} />
          })}
        </Island>
      )
    case "forge":
      return (
        <Island prefix={prefix} palette={palette} part={part} label="forge">
          <IsoPrism {...block} x0={-4} y0={134} x1={54} y1={184} z0={18} z1={44} tone={palette.hubCore} highlight={0.5} />
          <IsoFaceText x={25} y={160} z={44.2} plane="top-y" text="GATE" fill={palette.coreText} fontSize={14} fontWeight={700} />
        </Island>
      )
    case "batch":
      return (
        <Island prefix={prefix} palette={palette} part={part} label="Batch folder">
          {[0, 1, 2].map((i) => (
            <IsoPrism
              {...block}
              key={i}
              x0={146}
              y0={90}
              x1={204}
              y1={136}
              z0={18 + i * 8}
              z1={24 + i * 8}
              r={3}
              tone={i === 2 ? palette.lid : palette.cardSand}
            />
          ))}
          <IsoFaceText x={174} y={114} z={40.2} plane="top-y" text="SVG EPS" fill={palette.topText} fontSize={10} fontWeight={700} />
        </Island>
      )
    case "adobe":
      return (
        <Island prefix={prefix} palette={palette} part={part} label="Adobe Stock">
          <IsoPrism {...block} x0={146} y0={-60} x1={204} y1={-12} z0={18} z1={40} tone={palette.sage} />
          <IsoFaceText x={174} y={-35} z={40.2} plane="top-y" text="UPLOAD" fill={palette.wallText} fontSize={10.5} fontWeight={700} />
        </Island>
      )
  }
}

/** Blocks nearer the viewer are painted later. */
const BACK_TO_FRONT = [...PARTS].sort((a, b) => a.pad[0] + a.pad[1] - b.pad[0] - b.pad[1])

export function DriftArchitecture(): React.JSX.Element {
  const uid = useId().replace(/:/g, "")
  const [selected, setSelected] = useState<PartId>("server")
  const [paused, setPaused] = useState(false)
  const packetRefs = useRef<(SVGGElement | null)[]>([])
  const pipeRefs = useRef<(SVGGElement | null)[]>([])
  const pingRefs = useRef<(SVGPathElement | null)[]>([])
  const pipes = useRef(LINKS.map(() => ({ current: 0, from: 0, to: 0, startMs: 0 })))

  const { hostRef, isDark, reducedMotion, entered } = useIsoAnimation(
    (time) => {
      const now = performance.now()
      LINKS.forEach((link, i) => {
        const pipe = pipes.current[i]
        pipe.current = reducedMotion
          ? pipe.to
          : lerp(pipe.from, pipe.to, easeInOutCubic((now - pipe.startMs) / 380))
        setPipeDrawProgress(pipeRefs.current[i], MEASURED[i], pipe.current)

        const packet = packetRefs.current[i]
        const moving = entered && !reducedMotion && pipe.current > 0.96
        const s = sampleBurstPath(MEASURED[i], time, 172, link.cycleSec, link.delaySec, 14, 0.58)
        packet?.setAttribute("opacity", moving && s.traveling ? s.alpha.toFixed(3) : "0")
        packet?.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)

        const [x0, y0, x1, y1] = PARTS.find((p) => p.id === link.to)!.pad
        const [cx, cy] = iso((x0 + x1) / 2, (y0 + y1) / 2, 2)
        updatePingRing(pingRefs.current[i], cx, cy, moving ? s.arriveT : -1)
      })
    },
    paused,
    0.05,
    selected,
  )

  // The server is the hub, so picking it shows every link. Any other part shows only its own.
  useEffect(() => {
    if (!entered) return
    LINKS.forEach((link, i) => {
      const pipe = pipes.current[i]
      const to = selected === "server" || touches(link, selected) ? 1 : 0
      if (pipe.to === to) return
      Object.assign(pipe, { from: pipe.current, to, startMs: performance.now() + (to ? i * 70 : 0) })
      // No frame follows this one under reduced motion.
      if (reducedMotion) setPipeDrawProgress(pipeRefs.current[i], MEASURED[i], to)
    })
  }, [selected, entered, reducedMotion])

  const palette = getIsoPalette(isDark)
  const active = PARTS.find((p) => p.id === selected)!
  const stateOf = (id: PartId): string => {
    if (id === selected) return "iso-ent-active"
    const near = LINKS.some((link) => touches(link, id) && touches(link, selected))
    return selected === "server" || near ? "iso-ent-traversed" : "iso-ent-dim"
  }

  return (
    <div ref={hostRef} className="rounded-[16px] border border-border bg-secondary p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Pick a part to see what it does.</p>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="btn-press min-h-9 rounded-full border border-border bg-background px-3.5 text-xs font-semibold text-foreground"
        >
          {paused ? "Play" : "Pause"}
        </button>
      </div>

      <div className="mt-4 overflow-hidden rounded-[14px] border border-border bg-background">
        {/* The buttons below are the keyboard and screen reader way in, so the drawing stays out of both. */}
        <svg viewBox="-366 -206 664 430" className="iso-stage-mask block h-auto w-full select-none" aria-hidden="true">
          <IsoDefs prefix={uid} palette={palette} />
          <rect x="-1200" y="-700" width="2400" height="1400" fill={`url(#${uid}-grid)`} mask={`url(#${uid}-grid-mask)`} />
          {PARTS.map(({ id, pad: [x0, y0, x1, y1] }) => (
            <IsoRoundedShadow key={id} prefix={uid} palette={palette} x0={x0} y0={y0} x1={x1} y1={y1} />
          ))}
          {LINKS.map((link, i) => {
            const [x0, y0, x1, y1] = PARTS.find((p) => p.id === link.to)!.pad
            return (
              <g key={`${link.from}-${link.to}`}>
                <IsoPingRing ringRef={(el) => { pingRefs.current[i] = el }} x0={x0} y0={y0} x1={x1} y1={y1} stroke={palette.accent} />
                <IsoPipe
                  pipeRef={(el) => { pipeRefs.current[i] = el }}
                  pts3D={link.pts}
                  palette={palette}
                  kind={link.from === "models" || link.to === "adobe" ? "gate" : "wire"}
                  paused={paused}
                  progressive
                />
              </g>
            )
          })}
          {BACK_TO_FRONT.map((part) => (
            <g key={part.id} className={`iso-ent ${stateOf(part.id)}`} onClick={() => setSelected(part.id)}>
              <g className="iso-ent-body">
                <g className={`iso-seq-${PARTS.indexOf(part)}`}>
                  <PartBody part={part} prefix={uid} palette={palette} paused={paused} />
                </g>
              </g>
            </g>
          ))}
          <g className="pointer-events-none">
            {LINKS.map((link, i) => {
              const width = link.label.length * 5.6 + 12
              return (
                <g key={`${link.from}-${link.to}`} ref={(el) => { packetRefs.current[i] = el }} opacity={0}>
                  {link.label ? (
                    <>
                      <rect x={-width / 2} y={-8.5} width={width} height={17} rx={8.5} fill={palette.accentPill} stroke="#fff" strokeWidth={1.35} />
                      <text fill="#fff" fontSize={8.2} fontWeight={700} textAnchor="middle" dominantBaseline="central" className="font-mono">
                        {link.label}
                      </text>
                    </>
                  ) : (
                    <circle r={3.6} fill="#fff" stroke={palette.accentPill} strokeWidth={1.8} />
                  )}
                </g>
              )
            })}
          </g>
        </svg>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Parts of Drift">
        {PARTS.map(({ id, title }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === selected}
            onClick={() => setSelected(id)}
            className={`btn-press min-h-9 rounded-full border px-3.5 text-xs font-semibold ${
              id === selected
                ? "border-brand bg-background text-foreground"
                : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {title}
          </button>
        ))}
      </div>

      <div className="mt-4 min-h-[9.5rem] rounded-[12px] border border-border bg-background px-4 py-3.5 sm:min-h-[7rem]" aria-live="polite">
        <h3 className="flex flex-wrap items-baseline gap-x-2.5 text-sm font-bold text-foreground">
          {active.title}
          <span className="font-mono text-[11px] font-normal text-muted-foreground">{active.where}</span>
        </h3>
        <p className="mt-1.5 max-w-[72ch] text-sm leading-[1.6] text-muted-foreground">{active.detail}</p>
      </div>
    </div>
  )
}
