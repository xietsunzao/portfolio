"use client"

import { useId, useRef, useState } from "react"
import {
  buildEcgPoints,
  easeInOutCubic,
  easeOutCubic,
  getIsoPalette,
  iso,
  IsoDefs,
  IsoFaceText,
  IsoLayeredHub,
  IsoPadTicks,
  IsoPingRing,
  IsoPipe,
  IsoPrism,
  IsoRoundedShadow,
  measureIsoPath,
  type Pt3,
  ptsStr,
  setPipeDrawProgress,
  updatePingRing,
} from "@/components/isometric/isoPrimitives"
import { isoAt } from "@/components/isometric/isoMotion"
import { useIsoAnimation } from "@/components/isometric/useIsoAnimation"

const BEFORE_PIPE: readonly Pt3[] = [
  [-120, -34, 10],
  [-120, 36, 10],
]

const AFTER_PIPE_1: readonly Pt3[] = [
  [84, -46, 10],
  [84, -22, 10],
]

const AFTER_PIPE_2: readonly Pt3[] = [
  [84, 30, 10],
  [84, 54, 10],
]

interface Hop {
  from: Pt3
  to: Pt3
}

/** The nurse carries one value from the monitor to the chart. */
const ROUND: Hop = { from: [-120, -52, 44], to: [-120, 60, 38] }
const TO_LAN: Hop = { from: [84, -66, 60], to: [84, -8, 74] }
const TO_SCREEN: Hop = { from: [84, 16, 70], to: [84, 70, 68] }

const ROUND_CYCLE = 5
const ROUND_TRAVEL = 2.4
const LIVE_CYCLE = 2.2
const LIVE_TRAVEL = LIVE_CYCLE / 2
const PING_SEC = 0.7

/** When each side starts to drop in, in ms, and when its first reading leaves, in seconds. */
const BEFORE_AT = 0
const AFTER_AT = 520
const ROUND_FROM = 1.5
const LIVE_FROM = 2.2
/** Each wire is drawn once both of its ends are down, in seconds. */
const WIRES = [
  { path: measureIsoPath(BEFORE_PIPE), at: 0.95 },
  { path: measureIsoPath(AFTER_PIPE_1), at: 1.55 },
  { path: measureIsoPath(AFTER_PIPE_2), at: 1.75 },
] as const
const START = 0.85

/** Moves a pill along its hop in a low arc. u runs from 0 to 1, and anything else hides it. */
function placeHop(el: SVGGElement | null, { from, to }: Hop, u: number): void {
  if (!el) return
  if (u < 0 || u > 1) {
    el.setAttribute("opacity", "0")
    return
  }
  const e = 0.5 - 0.5 * Math.cos(Math.PI * u)
  const [x0, y0] = iso(...from)
  const [x1, y1] = iso(...to)
  const edge = easeOutCubic(Math.min(1, Math.min(u, 1 - u) / 0.22))
  const x = x0 + (x1 - x0) * e
  const y = y0 + (y1 - y0) * e - 7 * Math.sin(Math.PI * e)
  el.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(0.8 + 0.2 * edge).toFixed(3)})`)
  el.setAttribute("opacity", edge.toFixed(3))
}

const CHART_CENTER = iso(-120, 64, 16)
const LAN_CENTER = iso(84, 4, 68)

export function DalfinIcuCareBeforeAfter(): React.JSX.Element {
  const uid = useId().replace(/:/g, "")
  const [paused, setPaused] = useState(false)

  const ecgRef = useRef<SVGPolylineElement>(null)
  const pktBeforeRef = useRef<SVGGElement>(null)
  const pktAfter1Ref = useRef<SVGGElement>(null)
  const pktAfter2Ref = useRef<SVGGElement>(null)

  const chartPingRef = useRef<SVGPathElement>(null)
  const lanPingRef = useRef<SVGPathElement>(null)
  const traceRef = useRef<SVGPolylineElement>(null)
  const wireRefs = useRef<(SVGGElement | null)[]>([])

  const { hostRef, isDark, reducedMotion, entered } = useIsoAnimation((time) => {
    // Time since the diagram was seen. Reduced motion gets one frame with everything in place.
    const t = reducedMotion ? LIVE_FROM + START : entered ? time - START : 0
    WIRES.forEach(({ path, at }, i) => setPipeDrawProgress(wireRefs.current[i], path, easeInOutCubic((t - at) / 0.4)))
    ecgRef.current?.setAttribute("points", buildEcgPoints(106.5, -80, 26, 36, t))

    // One reading an hour: a slow round, then a long wait.
    const round = t < ROUND_FROM ? -1 : (t - ROUND_FROM) % ROUND_CYCLE
    placeHop(pktBeforeRef.current, ROUND, round / ROUND_TRAVEL)
    updatePingRing(chartPingRef.current, ...CHART_CENTER, (round - ROUND_TRAVEL) / PING_SEC)

    // The live side never waits: the next reading leaves as the last one lands.
    const live = t < LIVE_FROM ? -1 : (t - LIVE_FROM) % LIVE_CYCLE
    placeHop(pktAfter1Ref.current, TO_LAN, live / LIVE_TRAVEL)
    placeHop(pktAfter2Ref.current, TO_SCREEN, (live - LIVE_TRAVEL) / LIVE_TRAVEL)
    updatePingRing(lanPingRef.current, ...LAN_CENTER, (live - LIVE_TRAVEL) / PING_SEC)
    traceRef.current?.setAttribute("stroke-dashoffset", (1 - easeOutCubic(Math.min(1, Math.max(0, live) / 0.9))).toFixed(3))
  }, paused, START)

  const palette = getIsoPalette(isDark)

  return (
    <div ref={hostRef} className="space-y-4">
      <div className="relative overflow-hidden rounded-[14px] border border-border bg-background">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="btn-press absolute right-3 top-3 z-10 rounded-full border border-border bg-background px-3.5 py-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          {paused ? "Play" : "Pause"}
        </button>
        <svg
          viewBox="-268 -168 536 316"
          className="iso-stage-mask iso-still block h-auto w-full select-none"
          style={{ aspectRatio: "16 / 9.4" }}
          role="img"
          aria-label="Before and after 3D isometric comparison: manual hourly bedside paper charting versus automated continuous ICU telemetry stream"
        >
          <IsoDefs prefix={uid} palette={palette} />
          <rect
            x="-900"
            y="-500"
            width="1800"
            height="1000"
            fill={`url(#${uid}-grid)`}
            mask={`url(#${uid}-grid-mask)`}
          />

          {/* Floor shadows */}
          <IsoRoundedShadow prefix={uid} palette={palette} x0={-166} y0={-94} x1={-74} y1={102} r={8} at={BEFORE_AT} />
          <IsoRoundedShadow prefix={uid} palette={palette} x0={32} y0={-98} x1={136} y1={110} r={8} at={AFTER_AT} />

          {/* LEFT ISLAND: Before (Manual hourly paper rounds, gently muted) */}
          <g className="iso-ent iso-ent-dim">
            <g className="iso-seq" {...isoAt(BEFORE_AT)}>
            <IsoPadTicks x0={-166} y0={-94} x1={-74} y1={102} z0={0} z1={16} stroke={palette.tickStroke} />
            <IsoPrism
              prefix={uid}
              x0={-166}
              y0={-94}
              x1={-74}
              y1={102}
              z0={0}
              z1={16}
              r={7}
              tone={palette.pad}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.5}
            />
            <IsoPipe pipeRef={(el) => { wireRefs.current[0] = el }} pts3D={BEFORE_PIPE} palette={palette} kind="gate" />

            {/* Unconnected Monitor */}
            <g className="iso-part-1">
              <IsoPrism
                prefix={uid}
                x0={-144}
                y0={-82}
                x1={-100}
                y1={-40}
                z0={16}
                z1={46}
                r={5}
                tone={palette.lid}
                stroke={palette.ink}
                spec={palette.spec}
                topPatina={false}
              />
              <polygon
                points={ptsStr([
                  iso(-99.5, -77, 42),
                  iso(-99.5, -45, 42),
                  iso(-99.5, -45, 22),
                  iso(-99.5, -77, 22),
                ])}
                fill={palette.screenFill}
                stroke={palette.ink}
                strokeWidth={0.85}
              />
            </g>

            {/* Paper Chart Stack */}
            <g className="iso-part-2">
              <IsoPrism
                prefix={uid}
                x0={-148}
                y0={34}
                x1={-92}
                y1={94}
                z0={16}
                z1={24}
                r={4}
                tone={palette.lid}
                stroke={palette.ink}
                spec={palette.spec}
                topPatina={false}
              />
              <IsoPrism
                prefix={uid}
                x0={-142}
                y0={40}
                x1={-98}
                y1={88}
                z0={24}
                z1={29}
                r={3}
                tone={palette.cardSand}
                stroke={palette.ink}
                spec={palette.spec}
                patina={false}
              />
              <IsoFaceText x={-120} y={64} z={29.2} plane="top-y" text="Chart" fill={palette.wallText} fontSize={12} fontWeight={700} />
            </g>
            <IsoFaceText x={-120} y={102} z={8} plane="left" text="Before" fill={palette.wallText} fontSize={14} fontWeight={650} />
            </g>
          </g>

          {/* RIGHT ISLAND: After (Automated Continuous LAN Stream) */}
          <g className="iso-ent">
            <g className="iso-seq" {...isoAt(AFTER_AT)}>
            <IsoPadTicks x0={32} y0={-98} x1={136} y1={110} z0={0} z1={18} stroke={palette.tickStroke} />
            <IsoPrism
              prefix={uid}
              x0={32}
              y0={-98}
              x1={136}
              y1={110}
              z0={0}
              z1={18}
              r={7}
              tone={palette.pad}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.55}
            />
            <IsoPipe pipeRef={(el) => { wireRefs.current[1] = el }} pts3D={AFTER_PIPE_1} palette={palette} kind="wire" />
            <IsoPipe pipeRef={(el) => { wireRefs.current[2] = el }} pts3D={AFTER_PIPE_2} palette={palette} kind="wire" />

            {/* Live Bedside ECG Monitor */}
            <g className="iso-part-1">
              <IsoPrism
                prefix={uid}
                x0={60}
                y0={-86}
                x1={106}
                y1={-48}
                z0={18}
                z1={50}
                r={5}
                tone={palette.lid}
                stroke={palette.ink}
                spec={palette.spec}
                topPatina={false}
              />
              <polygon
                points={ptsStr([
                  iso(106.4, -82, 46),
                  iso(106.4, -52, 46),
                  iso(106.4, -52, 24),
                  iso(106.4, -82, 24),
                ])}
                fill={palette.screenFill}
                stroke={palette.ink}
                strokeWidth={0.85}
              />
            </g>

            {/* Mini 3-tier Telemetry Hub */}
            <g transform="translate(0 -18)" {...isoAt(AFTER_AT + 130)}>
              <IsoLayeredHub
                prefix={uid}
                cx={84}
                cy={4}
                halfW={24}
                halfD={22}
                topText="LAN"
                coreText="Live"
                coreSize={12}
                palette={palette}
              />
            </g>

            {/* Upright Nurses Console */}
            <g className="iso-part-1" {...isoAt(AFTER_AT + 330)}>
            <IsoPrism
              prefix={uid}
              x0={54}
              y0={66}
              x1={114}
              y1={76}
              z0={18}
              z1={64}
              r={3}
              tone={palette.lid}
              stroke={palette.ink}
              spec={palette.spec}
            />
            <polygon
              points={ptsStr([
                iso(59, 76.4, 58),
                iso(109, 76.4, 58),
                iso(109, 76.4, 26),
                iso(59, 76.4, 26),
              ])}
              fill={palette.screenFill}
              stroke={palette.ink}
              strokeWidth={0.85}
            />
            <polyline
              points={ptsStr([iso(66, 76.8, 46), iso(96, 76.8, 46)])}
              fill="none"
              stroke={palette.screenOk}
              strokeOpacity={0.35}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <polyline
              points={ptsStr([iso(66, 76.8, 37), iso(88, 76.8, 37)])}
              fill="none"
              stroke={palette.screenGlow}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            </g>
            <IsoFaceText x={84} y={110} z={9} plane="left" text="After" fill={palette.wallText} fontSize={14} fontWeight={650} />
            </g>
          </g>

        </svg>

        {/* Everything that moves has its own layer, so a frame repaints only these few shapes. */}
        <svg
          viewBox="-268 -168 536 316"
          className="pointer-events-none absolute inset-0 h-full w-full will-change-transform"
          aria-hidden="true"
        >
          <IsoPingRing ringRef={chartPingRef} x0={-152} y0={30} x1={-88} y1={98} z={16} stroke={palette.legacyMid} />
          <IsoPingRing ringRef={lanPingRef} x0={60} y0={-18} x1={108} y1={26} z={68} stroke={palette.accentPill} />
          <g className="iso-shadow" {...isoAt(AFTER_AT + 600)}>
            <polyline
              ref={ecgRef}
              points={buildEcgPoints(106.5, -80, 26, 36, 0.85)}
              fill="none"
              stroke={palette.screenGlow}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <polyline
            ref={traceRef}
            points={ptsStr([iso(66, 76.8, 46), iso(96, 76.8, 46)])}
            pathLength={1}
            strokeDasharray="1 1"
            fill="none"
            stroke={palette.screenOk}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <g>
            <g ref={pktBeforeRef} opacity={0}>
              <rect x={-23} y={-10} width={46} height={20} rx={10} fill={palette.legacyMid} stroke="#fff" strokeWidth={1.3} />
              <text x={0} y={0.5} fill="#fff" fontSize={12} fontWeight={700} textAnchor="middle" dominantBaseline="central" className="tabular-nums">1 hour</text>
            </g>
            <g ref={pktAfter1Ref} opacity={0}>
              <rect x={-23} y={-10} width={46} height={20} rx={10} fill={palette.accentPill} stroke="#fff" strokeWidth={1.3} />
              <text x={0} y={0.5} fill="#fff" fontSize={12} fontWeight={700} textAnchor="middle" dominantBaseline="central" className="tabular-nums">HR 96</text>
            </g>
            <g ref={pktAfter2Ref} opacity={0}>
              <rect x={-23} y={-10} width={46} height={20} rx={10} fill={palette.okPill} stroke="#fff" strokeWidth={1.3} />
              <text x={0} y={0.5} fill="#fff" fontSize={12} fontWeight={700} textAnchor="middle" dominantBaseline="central" className="tabular-nums">HR 96</text>
            </g>
          </g>
        </svg>
      </div>

      <div className="grid gap-x-12 gap-y-4 leading-[1.6] text-muted-foreground sm:grid-cols-2">
        <p>
          <strong className="text-foreground">Before:</strong> one round an hour, and nothing in between.
        </p>
        <p>
          <strong className="text-foreground">After:</strong> each monitor sends its numbers by itself, over the
          hospital&apos;s own network.
        </p>
      </div>
    </div>
  )
}
