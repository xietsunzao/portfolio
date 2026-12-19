"use client"

import { useId, useMemo, useRef, useState } from "react"
import {
  buildEcgPoints,
  getIsoPalette,
  iso,
  IsoDefs,
  IsoFaceText,
  IsoLayeredHub,
  IsoPadTicks,
  IsoPipe,
  IsoPrism,
  IsoRoundedShadow,
  measureIsoPath,
  type Pt3,
  ptsStr,
  sampleMeasuredPath,
} from "@/components/isometric/isoPrimitives"
import { useIsoAnimation } from "@/components/isometric/useIsoAnimation"

const BEFORE_PIPE: readonly Pt3[] = [
  [-120, -34, 10],
  [-120, 44, 10],
]

const AFTER_PIPE_1: readonly Pt3[] = [
  [84, -46, 10],
  [84, -22, 10],
]

const AFTER_PIPE_2: readonly Pt3[] = [
  [84, 30, 10],
  [84, 54, 10],
]

export function DalfinStenellaBeforeAfter(): React.JSX.Element {
  const uid = useId().replace(/:/g, "")
  const [paused, setPaused] = useState(false)

  const ecgRef = useRef<SVGPolylineElement>(null)
  const pktBeforeRef = useRef<SVGGElement>(null)
  const pktAfter1Ref = useRef<SVGGElement>(null)
  const pktAfter2Ref = useRef<SVGGElement>(null)

  const paths = useMemo(
    () => ({
      before: measureIsoPath(BEFORE_PIPE),
      after1: measureIsoPath(AFTER_PIPE_1),
      after2: measureIsoPath(AFTER_PIPE_2),
    }),
    [],
  )

  const { hostRef, isDark } = useIsoAnimation((t) => {
    if (ecgRef.current) {
      ecgRef.current.setAttribute("points", buildEcgPoints(106.5, -80, 26, 36, t))
    }
    const move = (el: SVGGElement | null, path: typeof paths.before, u: number) => {
      if (!el) return
      const s = sampleMeasuredPath(path, u, 12)
      el.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)
      el.setAttribute("opacity", s.alpha.toFixed(3))
    }
    move(pktBeforeRef.current, paths.before, t * 0.16)
    move(pktAfter1Ref.current, paths.after1, t * 0.48)
    move(pktAfter2Ref.current, paths.after2, t * 0.48 + 0.5)
  }, paused)

  const palette = getIsoPalette(isDark)

  return (
    <div ref={hostRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
          <span>Before: manual hourly paper rounds</span>
          <span aria-hidden="true">·</span>
          <span className="text-brand-ink font-semibold">After: continuous hospital LAN stream</span>
        </div>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="btn-press rounded-full border border-border bg-background px-3 py-1 font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          {paused ? "Play" : "Pause"}
        </button>
      </div>

      <div className="overflow-hidden rounded-[14px] border border-border bg-background">
        <svg
          viewBox="-268 -168 536 316"
          className="iso-stage-mask block h-auto w-full select-none"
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
          <IsoRoundedShadow prefix={uid} palette={palette} x0={-166} y0={-94} x1={-74} y1={102} r={8} />
          <IsoRoundedShadow prefix={uid} palette={palette} x0={32} y0={-98} x1={136} y1={110} r={8} />

          {/* LEFT ISLAND: Before (Manual hourly paper rounds, gently muted) */}
          <g className="iso-ent iso-ent-dim">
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
            <IsoPipe pts3D={BEFORE_PIPE} palette={palette} kind="gate" paused={paused} />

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
                y0={40}
                x1={-92}
                y1={84}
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
                y0={46}
                x1={-98}
                y1={78}
                z0={24}
                z1={29}
                r={3}
                tone={palette.cardSand}
                stroke={palette.ink}
                spec={palette.spec}
                patina={false}
              />
              <IsoFaceText x={-120} y={62} z={29.2} plane="top-y" text="CHART" fill={palette.wallText} fontSize={9.5} fontWeight={700} />
            </g>
            <IsoFaceText x={-120} y={102} z={8} plane="left" text="Before · 1x/hr" fill={palette.wallText} fontSize={12.5} fontWeight={650} />
          </g>

          {/* RIGHT ISLAND: After (Automated Continuous LAN Stream) */}
          <g className="iso-ent">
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
            <IsoPipe pts3D={AFTER_PIPE_1} palette={palette} kind="wire" paused={paused} />
            <IsoPipe pts3D={AFTER_PIPE_2} palette={palette} kind="wire" paused={paused} />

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

            {/* Mini 3-tier Telemetry Hub */}
            <g transform="translate(0 -18)">
              <IsoLayeredHub
                prefix={uid}
                cx={84}
                cy={4}
                halfW={24}
                halfD={22}
                topText="LAN"
                coreText="LIVE"
                palette={palette}
                paused={paused}
              />
            </g>

            {/* Upright Nurses Console */}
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
            <IsoFaceText x={84} y={110} z={9} plane="left" text="After · Live Stream" fill={palette.wallText} fontSize={12.5} fontWeight={650} />
          </g>

          {/* 60fps Direct-DOM Packets */}
          <g className="pointer-events-none">
            <g ref={pktBeforeRef} opacity={0}>
              <rect x={-14} y={-8} width={28} height={16} rx={8} fill={palette.legacyMid} stroke="#fff" strokeWidth={1.3} />
              <text x={0} y={0.5} fill="#fff" fontSize={8} fontWeight={700} textAnchor="middle" dominantBaseline="central" style={{ fontFamily: "var(--font-mono), ui-monospace, monospace" }}>1hr</text>
            </g>
            <g ref={pktAfter1Ref} opacity={0}>
              <rect x={-19} y={-8} width={38} height={16} rx={8} fill={palette.accentPill} stroke="#fff" strokeWidth={1.3} />
              <text x={0} y={0.5} fill="#fff" fontSize={8} fontWeight={700} textAnchor="middle" dominantBaseline="central" style={{ fontFamily: "var(--font-mono), ui-monospace, monospace" }}>HR 96</text>
            </g>
            <g ref={pktAfter2Ref} opacity={0}>
              <rect x={-14} y={-8} width={28} height={16} rx={8} fill={palette.okPill} stroke="#fff" strokeWidth={1.3} />
              <text x={0} y={0.5} fill="#fff" fontSize={8} fontWeight={700} textAnchor="middle" dominantBaseline="central" style={{ fontFamily: "var(--font-mono), ui-monospace, monospace" }}>WS</text>
            </g>
          </g>
        </svg>
      </div>

      <div className="grid gap-3 text-xs leading-[1.55] text-muted-foreground sm:grid-cols-2">
        <p className="rounded-[10px] border border-border bg-background px-3.5 py-2.5">
          <strong className="text-foreground">Before:</strong> checked and handwritten roughly once
          an hour per bedside, leaving gaps between nurse rounds.
        </p>
        <p className="rounded-[10px] border border-border bg-background px-3.5 py-2.5">
          <strong className="text-foreground">After:</strong> streamed automatically and
          continuously over the hospital LAN to every bedside tile at once.
        </p>
      </div>
    </div>
  )
}
