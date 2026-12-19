"use client"

import { useId, useMemo, useRef, useState } from "react"
import {
  buildEcgPoints,
  getIsoPalette,
  iso,
  IsoChipPins,
  IsoCylinder,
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

interface ReadingStep {
  num: number
  title: string
  note: string
  focus: "bed" | "webhook" | "inbox" | "writer" | "tsdb" | "nurses" | "simrs"
}

const STEPS: readonly ReadingStep[] = [
  {
    num: 1,
    title: "Bedside monitor",
    note: "Bed 4 monitor emits HR 96 alongside infusion pumps over the hospital LAN.",
    focus: "bed",
  },
  {
    num: 2,
    title: "Webhook receiver",
    note: "Ingests bedside payloads with exponential retry backoff and alarm deduplication.",
    focus: "webhook",
  },
  {
    num: 3,
    title: "Transactional inbox",
    note: "Concurrent PostgreSQL workers claim rows via FOR UPDATE SKIP LOCKED without duplicates.",
    focus: "inbox",
  },
  {
    num: 4,
    title: "Vitals writer & WS fan-out",
    note: "Writes per-minute readings and fans out live frames to WebSocket and storage simultaneously.",
    focus: "writer",
  },
  {
    num: 5,
    title: "TimescaleDB history",
    note: "Persists continuous per-minute vitals locally for trend charts and ICU flowsheet PDFs.",
    focus: "tsdb",
  },
  {
    num: 6,
    title: "Nurse screens",
    note: "Live Bed 4 vitals and alarms update on the nurses' React dashboard over WebSocket.",
    focus: "nurses",
  },
  {
    num: 7,
    title: "Hospital SIMRS",
    note: "Posts device results every 5 minutes plus HMAC-signed chart links (1,221/1,221 accepted).",
    focus: "simrs",
  },
]

const PATHS: Record<string, readonly Pt3[]> = {
  s1: [
    [-182, -118, 10],
    [-182, -164, 10],
    [-96, -164, 10],
  ],
  s2: [
    [-18, -164, 10],
    [10, -164, 10],
    [10, -56, 10],
  ],
  s3: [
    [66, 0, 10],
    [118, 0, 10],
  ],
  s4: [
    [118, 30, 10],
    [76, 30, 10],
    [76, 118, 10],
  ],
  s5: [
    [164, 52, 10],
    [164, 112, 10],
  ],
  s6: [
    [12, 164, 10],
    [-76, 164, 10],
  ],
}

export function ReadingPath(): React.JSX.Element {
  const uid = useId().replace(/:/g, "")
  const [activeIdx, setActiveIdx] = useState(2)
  const [paused, setPaused] = useState(false)

  const ecgRef = useRef<SVGPolylineElement>(null)
  const pktMainRef = useRef<SVGGElement>(null)
  const pktWsRef = useRef<SVGGElement>(null)
  const pktSimrsRef = useRef<SVGGElement>(null)

  const measured = useMemo(
    () => ({
      s1: measureIsoPath(PATHS.s1),
      s2: measureIsoPath(PATHS.s2),
      s3: measureIsoPath(PATHS.s3),
      s4: measureIsoPath(PATHS.s4),
      s5: measureIsoPath(PATHS.s5),
      s6: measureIsoPath(PATHS.s6),
    }),
    [],
  )

  const activeRef = useRef(activeIdx)
  activeRef.current = activeIdx

  const { hostRef, isDark } = useIsoAnimation((t) => {
    if (ecgRef.current) {
      ecgRef.current.setAttribute("points", buildEcgPoints(-189.4, -104, 30, 36, t))
    }

    const idx = activeRef.current
    const activePath =
      idx <= 1
        ? measured.s1
        : idx === 2
          ? measured.s2
          : idx === 3
            ? measured.s3
            : idx === 4
              ? measured.s4
              : idx === 5
                ? measured.s5
                : measured.s6

    if (pktMainRef.current) {
      const s = sampleMeasuredPath(activePath, t * 0.52, 12)
      pktMainRef.current.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)
      pktMainRef.current.setAttribute("opacity", s.alpha.toFixed(3))
    }
    if (pktWsRef.current) {
      const showWs = idx >= 4
      if (!showWs) {
        pktWsRef.current.setAttribute("opacity", "0")
      } else {
        const s = sampleMeasuredPath(measured.s5, t * 0.44 + 0.3, 12)
        pktWsRef.current.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)
        pktWsRef.current.setAttribute("opacity", s.alpha.toFixed(3))
      }
    }
    if (pktSimrsRef.current) {
      const showSimrs = idx >= 5
      if (!showSimrs) {
        pktSimrsRef.current.setAttribute("opacity", "0")
      } else {
        const s = sampleMeasuredPath(measured.s6, t * 0.32 + 0.5, 12)
        pktSimrsRef.current.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)
        pktSimrsRef.current.setAttribute("opacity", s.alpha.toFixed(3))
      }
    }
  }, paused)

  const palette = getIsoPalette(isDark)
  const step = STEPS[activeIdx]

  const entClass = (focusKey: ReadingStep["focus"]) => {
    const active = step.focus === focusKey
    return `iso-ent ${active ? "iso-ent-active" : "iso-ent-dim"}`
  }

  const hit = (idx: number, title: string) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": `Step ${idx + 1}: ${title}`,
    onClick: () => setActiveIdx(idx),
    onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        setActiveIdx(idx)
      }
    },
  })

  return (
    <div ref={hostRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Reading journey steps">
          {STEPS.map((s, i) => {
            const active = i === activeIdx
            return (
              <button
                key={s.num}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveIdx(i)}
                className={`btn-press inline-flex h-7 items-center rounded-md border px-2 font-mono text-xs tabular-nums ${
                  active
                    ? "border-brand bg-brand text-white"
                    : i < activeIdx
                      ? "border-border bg-background text-foreground"
                      : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                {s.num}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveIdx((i) => (i + 1) % STEPS.length)}
            className="btn-press rounded-full border border-border bg-background px-3 py-1 font-mono text-xs text-foreground hover:border-foreground/40"
          >
            Next hop →
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="btn-press rounded-full border border-border bg-background px-3 py-1 font-mono text-xs text-muted-foreground hover:text-foreground"
          >
            {paused ? "Play" : "Pause"}
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[14px] border border-border bg-background">
        <svg
          viewBox="-356 -240 730 458"
          className="iso-stage-mask block h-auto w-full select-none"
          style={{ aspectRatio: "16 / 9.8" }}
          role="img"
          aria-label="3D isometric 7-hop journey of one Bed 4 heart-rate reading from bedside monitor through webhook receiver, transactional inbox, vitals writer, TimescaleDB, nurse screens, and hospital SIMRS"
        >
          <IsoDefs prefix={uid} palette={palette} />
          <rect
            x="-1200"
            y="-700"
            width="2400"
            height="1400"
            fill={`url(#${uid}-grid)`}
            mask={`url(#${uid}-grid-mask)`}
          />

          {/* Floor shadows */}
          <g>
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-258} y0={-118} x1={-162} y1={-30} r={8} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-98} y0={-202} x1={-16} y1={-128} r={8} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-48} y0={-56} x1={66} y1={56} r={9} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={118} y0={-42} x1={212} y1={52} r={8} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={12} y0={118} x1={116} y1={206} r={8} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={118} y0={112} x1={216} y1={200} r={8} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-172} y0={122} x1={-76} y1={204} r={8} />
          </g>

          {/* Layered Pipes */}
          <g>
            <IsoPipe pts3D={PATHS.s1} palette={palette} kind="wire" active={activeIdx >= 0} paused={paused} />
            <IsoPipe pts3D={PATHS.s2} palette={palette} kind="wire" active={activeIdx >= 1} paused={paused} />
            <IsoPipe pts3D={PATHS.s3} palette={palette} kind="wire" active={activeIdx >= 2} paused={paused} />
            <IsoPipe pts3D={PATHS.s4} palette={palette} kind="wire" active={activeIdx >= 3} paused={paused} />
            <IsoPipe pts3D={PATHS.s5} palette={palette} kind="wire" active={activeIdx >= 4} paused={paused} />
            <IsoPipe pts3D={PATHS.s6} palette={palette} kind="gate" active={activeIdx >= 5} paused={paused} />
          </g>

          {/* 1. Bedside Monitor */}
          <g className={entClass("bed")} {...hit(0, "Bedside monitor")}>
            <g className="iso-ent-body">
              <IsoPadTicks x0={-258} y0={-118} x1={-162} y1={-30} z0={0} z1={16} stroke={palette.tickStroke} />
              <IsoPrism prefix={uid} x0={-258} y0={-118} x1={-162} y1={-30} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
              <IsoPrism prefix={uid} x0={-232} y0={-108} x1={-190} y1={-70} z0={16} z1={50} r={5} tone={palette.lid} stroke={palette.ink} spec={palette.spec} />
              <polygon
                points={ptsStr([iso(-189.6, -105, 45), iso(-189.6, -73, 45), iso(-189.6, -73, 22), iso(-189.6, -105, 22)])}
                fill={palette.screenFill}
                stroke={palette.ink}
                strokeWidth={0.9}
              />
              <polyline ref={ecgRef} points={buildEcgPoints(-189.4, -104, 30, 36, 0.85)} fill="none" stroke={palette.screenGlow} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
              <IsoFaceText x={-210} y={-30} z={8} plane="left" text="Bed 4 · HR 96" fill={palette.wallText} fontSize={12} fontWeight={650} />
            </g>
          </g>

          {/* 2. Webhook Receiver */}
          <g className={entClass("webhook")} {...hit(1, "Webhook receiver")}>
            <g className="iso-ent-body">
              <IsoChipPins x0={-96} y0={-198} x1={-18} y1={-130} z={0} count={5} palette={palette} />
              <IsoPrism prefix={uid} x0={-96} y0={-198} x1={-18} y1={-130} z0={4} z1={17} r={6} tone={palette.chipBase} stroke={palette.ink} spec={palette.spec} highlight={0.28} />
              <IsoPrism prefix={uid} x0={-86} y0={-189} x1={-28} y1={-139} z0={17} z1={26} r={5} tone={palette.chipLid} stroke={palette.ink} spec={palette.spec} />
              <IsoFaceText x={-58} y={-163} z={26.2} plane="top-y" text="WEBHOOK" fill={palette.topText} fontSize={9.2} fontWeight={700} />
            </g>
          </g>

          {/* 3. Center: Transactional Inbox (SKIP LOCKED) */}
          <g className={entClass("inbox")} {...hit(2, "Transactional inbox")}>
            <g className="iso-ent-body">
              <IsoLayeredHub prefix={uid} cx={10} cy={0} halfW={46} halfD={46} topText="INBOX" coreText="SKIP LOCKED" palette={palette} />
            </g>
          </g>

          {/* 4. Right: Vitals Writer */}
          <g className={entClass("writer")} {...hit(3, "Vitals writer")}>
            <g className="iso-ent-body">
              <IsoPadTicks x0={118} y0={-42} x1={212} y1={52} z0={0} z1={16} stroke={palette.tickStroke} />
              <IsoPrism prefix={uid} x0={118} y0={-42} x1={212} y1={52} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
              <IsoPrism prefix={uid} x0={138} y0={-24} x1={192} y1={28} z0={16} z1={36} r={5} tone={palette.sage} stroke={palette.ink} spec={palette.spec} />
              <IsoFaceText x={165} y={2} z={36.2} plane="top-y" text="WRITER" fill={palette.wallText} fontSize={11} fontWeight={700} />
              <IsoFaceText x={165} y={52} z={8} plane="left" text="Vitals Writer" fill={palette.wallText} fontSize={12} fontWeight={650} />
            </g>
          </g>

          {/* 5. Bottom-Center: TimescaleDB Cylinder */}
          <g className={entClass("tsdb")} {...hit(4, "TimescaleDB")}>
            <g className="iso-ent-body">
              <IsoPadTicks x0={12} y0={118} x1={116} y1={206} z0={0} z1={16} stroke={palette.tickStroke} />
              <IsoPrism prefix={uid} x0={12} y0={118} x1={116} y1={206} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
              <IsoCylinder prefix={uid} cx={64} cy={156} z0={16} h={42} radius={22} palette={palette} />
              <IsoFaceText x={64} y={206} z={8} plane="left" text="TimescaleDB" fill={palette.wallText} fontSize={12.5} fontWeight={650} />
            </g>
          </g>

          {/* 6. Bottom-Right: Nurse Screens */}
          <g className={entClass("nurses")} {...hit(5, "Nurse screens")}>
            <g className="iso-ent-body">
              <IsoPadTicks x0={118} y0={112} x1={216} y1={200} z0={0} z1={16} stroke={palette.tickStroke} />
              <IsoPrism prefix={uid} x0={118} y0={112} x1={216} y1={200} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
              <IsoPrism prefix={uid} x0={138} y0={138} x1={196} y1={148} z0={16} z1={62} r={3} tone={palette.lid} stroke={palette.ink} spec={palette.spec} />
              <polygon
                points={ptsStr([iso(143, 148.4, 57), iso(191, 148.4, 57), iso(191, 148.4, 24), iso(143, 148.4, 24)])}
                fill={palette.screenFill}
                stroke={palette.ink}
                strokeWidth={0.85}
              />
              <polyline points={ptsStr([iso(149, 148.8, 44), iso(181, 148.8, 44)])} fill="none" stroke={palette.screenOk} strokeWidth={2.2} strokeLinecap="round" />
              <polyline points={ptsStr([iso(149, 148.8, 35), iso(173, 148.8, 35)])} fill="none" stroke={palette.screenGlow} strokeWidth={2.2} strokeLinecap="round" />
              <IsoFaceText x={167} y={200} z={8} plane="left" text="Nurse Screens" fill={palette.wallText} fontSize={12} fontWeight={650} />
            </g>
          </g>

          {/* 7. Bottom-Left: Hospital SIMRS */}
          <g className={entClass("simrs")} {...hit(6, "Hospital SIMRS")}>
            <g className="iso-ent-body">
              <IsoPadTicks x0={-172} y0={122} x1={-76} y1={204} z0={0} z1={16} stroke={palette.tickStroke} />
              <IsoPrism prefix={uid} x0={-172} y0={122} x1={-76} y1={204} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
              <IsoPrism prefix={uid} x0={-152} y0={138} x1={-96} y1={184} z0={16} z1={38} r={6} tone={palette.hubCore} stroke={palette.ink} spec={palette.spec} highlight={0.5} />
              <IsoFaceText x={-124} y={161} z={38.2} plane="top-y" text="HMAC 5m" fill={palette.coreText} fontSize={9.5} fontWeight={700} />
              <IsoFaceText x={-124} y={204} z={8} plane="left" text="Hospital SIMRS" fill={palette.wallText} fontSize={12} fontWeight={650} />
            </g>
          </g>

          {/* 60fps Direct-DOM Packets */}
          <g className="pointer-events-none">
            <g ref={pktMainRef} opacity={0}>
              <rect x={-19} y={-8.5} width={38} height={17} rx={8.5} fill={palette.accentPill} stroke="#fff" strokeWidth={1.35} />
              <text x={0} y={0.5} fill="#fff" fontSize={8.2} fontWeight={700} textAnchor="middle" dominantBaseline="central" style={{ fontFamily: "var(--font-mono), ui-monospace, monospace" }}>HR 96</text>
            </g>
            <g ref={pktWsRef} opacity={0}>
              <rect x={-14} y={-8.5} width={28} height={17} rx={8.5} fill={palette.okPill} stroke="#fff" strokeWidth={1.35} />
              <text x={0} y={0.5} fill="#fff" fontSize={8.2} fontWeight={700} textAnchor="middle" dominantBaseline="central" style={{ fontFamily: "var(--font-mono), ui-monospace, monospace" }}>WS</text>
            </g>
            <g ref={pktSimrsRef} opacity={0}>
              <rect x={-18} y={-8.5} width={36} height={17} rx={8.5} fill={palette.okPill} stroke="#fff" strokeWidth={1.35} />
              <text x={0} y={0.5} fill="#fff" fontSize={8.2} fontWeight={700} textAnchor="middle" dominantBaseline="central" style={{ fontFamily: "var(--font-mono), ui-monospace, monospace" }}>HMAC</text>
            </g>
          </g>
        </svg>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-[12px] border border-border bg-background px-4 py-3">
        <div>
          <span className="font-mono text-xs font-semibold tabular-nums text-brand-ink">
            Step {step.num} of {STEPS.length} · {step.title}
          </span>
          <p className="mt-1 text-xs leading-[1.58] text-muted-foreground">{step.note}</p>
        </div>
      </div>
    </div>
  )
}
