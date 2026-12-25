"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import {
  buildEcgPoints,
  easeInOutCubic,
  getIsoPalette,
  iso,
  IsoChipPins,
  IsoCylinder,
  IsoDefs,
  IsoFaceText,
  IsoLayeredHub,
  IsoPadTicks,
  IsoPingRing,
  IsoPipe,
  IsoPrism,
  IsoRoundedShadow,
  lerp,
  measureIsoPath,
  type Pt3,
  ptsStr,
  sampleBurstPath,
  setPipeDrawProgress,
  updatePingRing,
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
    note: "Posts device results every few minutes plus HMAC-signed chart links (more than 1,000 uploads in the first pilot).",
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
  const pipeRefs = useRef<(SVGGElement | null)[]>([])
  const pingRefs = useRef<(SVGPathElement | null)[]>([])

  const pingCenters = useMemo(
    () => [
      iso(-57, -164, 2), // s1 -> webhook
      iso(10, 0, 2), // s2 -> inbox
      iso(165, 5, 2), // s3 -> writer
      iso(64, 162, 2), // s4 -> tsdb
      iso(167, 156, 2), // s5 -> nurses
      iso(-124, 163, 2), // s6 -> simrs
    ],
    [],
  )

  const measured = useMemo(
    () => [
      measureIsoPath(PATHS.s1),
      measureIsoPath(PATHS.s2),
      measureIsoPath(PATHS.s3),
      measureIsoPath(PATHS.s4),
      measureIsoPath(PATHS.s5),
      measureIsoPath(PATHS.s6),
    ],
    [],
  )

  const pipeAnimsRef = useRef(
    Array.from({ length: 6 }, () => ({
      current: 0,
      from: 0,
      to: 0,
      startMs: 0,
      delayMs: 0,
      durMs: 360,
    })),
  )

  const activeRef = useRef(activeIdx)
  activeRef.current = activeIdx

  const { hostRef, isDark, reducedMotion, entered } = useIsoAnimation(
    (t) => {
      const now = performance.now()
      const anims = pipeAnimsRef.current
      for (let i = 0; i < 6; i++) {
        const tw = anims[i]
        if (!entered && !reducedMotion) {
          tw.current = 0
        } else if (reducedMotion) {
          tw.current = tw.to
        } else if (Math.abs(tw.current - tw.to) > 0.001) {
          const elapsed = now - tw.startMs - tw.delayMs
          if (elapsed <= 0) {
            tw.current = tw.from
          } else {
            tw.current = lerp(tw.from, tw.to, easeInOutCubic(Math.min(1, elapsed / tw.durMs)))
          }
        } else {
          tw.current = tw.to
        }
        setPipeDrawProgress(pipeRefs.current[i], measured[i], tw.current)
      }

      if (ecgRef.current) {
        ecgRef.current.setAttribute("points", buildEcgPoints(-189.4, -104, 30, 36, t))
      }

      const idx = activeRef.current
      const mainPipeIdx = Math.min(5, Math.max(0, idx <= 1 ? 0 : idx - 1))
      const activePath = measured[mainPipeIdx]
      const arrivals = [-1, -1, -1, -1, -1, -1]

      if (pktMainRef.current) {
        if (!entered || anims[mainPipeIdx].current < 0.96) {
          pktMainRef.current.setAttribute("opacity", "0")
        } else {
          const s = sampleBurstPath(activePath, t, 174, 2.0, 0.05, 12, 0.58)
          if (s.traveling && s.alpha > 0.002) {
            pktMainRef.current.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)
            pktMainRef.current.setAttribute("opacity", s.alpha.toFixed(3))
          } else {
            pktMainRef.current.setAttribute("opacity", "0")
          }
          if (s.arriveT >= 0 && !reducedMotion) arrivals[mainPipeIdx] = s.arriveT
        }
      }
      if (pktWsRef.current) {
        const showWs = entered && idx >= 5 && anims[4].current >= 0.96
        if (!showWs) {
          pktWsRef.current.setAttribute("opacity", "0")
        } else {
          const s = sampleBurstPath(measured[4], t, 174, 2.2, 0.55, 12, 0.58)
          if (s.traveling && s.alpha > 0.002) {
            pktWsRef.current.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)
            pktWsRef.current.setAttribute("opacity", s.alpha.toFixed(3))
          } else {
            pktWsRef.current.setAttribute("opacity", "0")
          }
          if (s.arriveT >= 0 && !reducedMotion) arrivals[4] = s.arriveT
        }
      }
      if (pktSimrsRef.current) {
        const showSimrs = entered && idx >= 6 && anims[5].current >= 0.96
        if (!showSimrs) {
          pktSimrsRef.current.setAttribute("opacity", "0")
        } else {
          const s = sampleBurstPath(measured[5], t, 168, 2.5, 0.85, 12, 0.58)
          if (s.traveling && s.alpha > 0.002) {
            pktSimrsRef.current.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)
            pktSimrsRef.current.setAttribute("opacity", s.alpha.toFixed(3))
          } else {
            pktSimrsRef.current.setAttribute("opacity", "0")
          }
          if (s.arriveT >= 0 && !reducedMotion) arrivals[5] = s.arriveT
        }
      }

      for (let i = 0; i < 6; i++) {
        const [cx, cy] = pingCenters[i]
        updatePingRing(pingRefs.current[i], cx, cy, arrivals[i])
      }
    },
    paused,
    0.05,
    activeIdx,
  )

  useEffect(() => {
    if (!entered) return
    const now = performance.now()
    const anims = pipeAnimsRef.current
    const delays = [0, 75, 135, 185, 225, 260]
    let newlyActivated = 0
    for (let i = 0; i < 6; i++) {
      const tw = anims[i]
      const target = i === 0 ? 1 : activeIdx >= i ? 1 : 0
      if (Math.abs(tw.to - target) > 0.001 || (tw.startMs === 0 && target > 0)) {
        tw.from = tw.current
        tw.to = target
        tw.startMs = now
        if (target > tw.from) {
          tw.delayMs = delays[Math.min(newlyActivated, delays.length - 1)]
          tw.durMs = 380
          newlyActivated++
        } else {
          tw.delayMs = 0
          tw.durMs = 220
        }
      }
    }
  }, [activeIdx, entered])

  const palette = getIsoPalette(isDark)
  const step = STEPS[activeIdx]

  const entClass = (stepIndex: number) => {
    if (stepIndex === activeIdx) return "iso-ent iso-ent-active"
    if (stepIndex < activeIdx) return "iso-ent iso-ent-traversed"
    return "iso-ent iso-ent-dim"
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
            <IsoPingRing ringRef={(el) => { pingRefs.current[0] = el }} x0={-96} y0={-198} x1={-18} y1={-130} r={8} stroke={palette.accent} />
            <IsoPingRing ringRef={(el) => { pingRefs.current[1] = el }} x0={-48} y0={-56} x1={66} y1={56} r={9} stroke={palette.accent} />
            <IsoPingRing ringRef={(el) => { pingRefs.current[2] = el }} x0={118} y0={-42} x1={212} y1={52} r={8} stroke={palette.accent} />
            <IsoPingRing ringRef={(el) => { pingRefs.current[3] = el }} x0={12} y0={118} x1={116} y1={206} r={8} stroke={palette.dataPill} />
            <IsoPingRing ringRef={(el) => { pingRefs.current[4] = el }} x0={118} y0={112} x1={216} y1={200} r={8} stroke={palette.okPill} />
            <IsoPingRing ringRef={(el) => { pingRefs.current[5] = el }} x0={-172} y0={122} x1={-76} y1={204} r={8} stroke={palette.okPill} />
          </g>

          {/* Progressive Layered Pipes */}
          <g>
            <IsoPipe pipeRef={(el) => { pipeRefs.current[0] = el }} pts3D={PATHS.s1} palette={palette} kind="wire" active={activeIdx >= 0} paused={paused} progressive />
            <IsoPipe pipeRef={(el) => { pipeRefs.current[1] = el }} pts3D={PATHS.s2} palette={palette} kind="wire" active={activeIdx >= 2} paused={paused} progressive />
            <IsoPipe pipeRef={(el) => { pipeRefs.current[2] = el }} pts3D={PATHS.s3} palette={palette} kind="wire" active={activeIdx >= 3} paused={paused} progressive />
            <IsoPipe pipeRef={(el) => { pipeRefs.current[3] = el }} pts3D={PATHS.s4} palette={palette} kind="wire" active={activeIdx >= 4} paused={paused} progressive />
            <IsoPipe pipeRef={(el) => { pipeRefs.current[4] = el }} pts3D={PATHS.s5} palette={palette} kind="wire" active={activeIdx >= 5} paused={paused} progressive />
            <IsoPipe pipeRef={(el) => { pipeRefs.current[5] = el }} pts3D={PATHS.s6} palette={palette} kind="gate" active={activeIdx >= 6} paused={paused} progressive />
          </g>

          {/* 1. Bedside Monitor */}
          <g className={entClass(0)} {...hit(0, "Bedside monitor")}>
            <g className="iso-ent-body">
              <g className="iso-seq-0">
                <IsoPadTicks x0={-258} y0={-118} x1={-162} y1={-30} z0={0} z1={16} stroke={palette.tickStroke} />
                <IsoPrism prefix={uid} x0={-258} y0={-118} x1={-162} y1={-30} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-1">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={-232} y0={-108} x1={-190} y1={-70} z0={16} z1={50} r={5} tone={palette.lid} stroke={palette.ink} spec={palette.spec} topPatina={false} />
                    <polygon
                      points={ptsStr([iso(-189.6, -105, 45), iso(-189.6, -73, 45), iso(-189.6, -73, 22), iso(-189.6, -105, 22)])}
                      fill={palette.screenFill}
                      stroke={palette.ink}
                      strokeWidth={0.9}
                    />
                    <polyline ref={ecgRef} points={buildEcgPoints(-189.4, -104, 30, 36, 0.85)} fill="none" stroke={palette.screenGlow} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </g>
                <IsoFaceText x={-210} y={-30} z={8} plane="left" text="Bed 4 · HR 96" fill={palette.wallText} fontSize={12} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 2. Webhook Receiver */}
          <g className={entClass(1)} {...hit(1, "Webhook receiver")}>
            <g className="iso-ent-body">
              <g className="iso-seq-1">
                <IsoChipPins x0={-96} y0={-198} x1={-18} y1={-130} z={0} count={5} palette={palette} />
                <IsoPrism prefix={uid} x0={-96} y0={-198} x1={-18} y1={-130} z0={4} z1={17} r={6} tone={palette.chipBase} stroke={palette.ink} spec={palette.spec} highlight={0.28} topPatina={false} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={-86} y0={-189} x1={-28} y1={-139} z0={17} z1={26} r={5} tone={palette.chipLid} stroke={palette.ink} spec={palette.spec} topPatina={false} />
                    <IsoFaceText x={-58} y={-163} z={26.2} plane="top-y" text="WEBHOOK" fill={palette.topText} fontSize={9.2} fontWeight={700} />
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* 3. Center: Transactional Inbox (SKIP LOCKED) */}
          <g className={entClass(2)} {...hit(2, "Transactional inbox")}>
            <g className="iso-ent-body">
              <g className="iso-seq-2">
                <IsoLayeredHub prefix={uid} cx={10} cy={0} halfW={46} halfD={46} topText="INBOX" coreText="SKIP LOCKED" palette={palette} paused={paused} />
              </g>
            </g>
          </g>

          {/* 4. Right: Vitals Writer */}
          <g className={entClass(3)} {...hit(3, "Vitals writer")}>
            <g className="iso-ent-body">
              <g className="iso-seq-3">
                <IsoPadTicks x0={118} y0={-42} x1={212} y1={52} z0={0} z1={16} stroke={palette.tickStroke} />
                <IsoPrism prefix={uid} x0={118} y0={-42} x1={212} y1={52} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={138} y0={-24} x1={192} y1={28} z0={16} z1={36} r={5} tone={palette.sage} stroke={palette.ink} spec={palette.spec} topPatina={false} />
                    <IsoFaceText x={165} y={2} z={36.2} plane="top-y" text="WRITER" fill={palette.wallText} fontSize={11} fontWeight={700} />
                  </g>
                </g>
                <IsoFaceText x={165} y={52} z={8} plane="left" text="Vitals Writer" fill={palette.wallText} fontSize={12} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 5. Bottom-Center: TimescaleDB Cylinder */}
          <g className={entClass(4)} {...hit(4, "TimescaleDB")}>
            <g className="iso-ent-body">
              <g className="iso-seq-4">
                <IsoPadTicks x0={12} y0={118} x1={116} y1={206} z0={0} z1={16} stroke={palette.tickStroke} />
                <IsoPrism prefix={uid} x0={12} y0={118} x1={116} y1={206} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <IsoCylinder prefix={uid} cx={64} cy={156} z0={16} h={42} radius={22} palette={palette} paused={paused} />
                <IsoFaceText x={64} y={206} z={8} plane="left" text="TimescaleDB" fill={palette.wallText} fontSize={12.5} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 6. Bottom-Right: Nurse Screens */}
          <g className={entClass(5)} {...hit(5, "Nurse screens")}>
            <g className="iso-ent-body">
              <g className="iso-seq-5">
                <IsoPadTicks x0={118} y0={112} x1={216} y1={200} z0={0} z1={16} stroke={palette.tickStroke} />
                <IsoPrism prefix={uid} x0={118} y0={112} x1={216} y1={200} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-1">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={138} y0={138} x1={196} y1={148} z0={16} z1={62} r={3} tone={palette.lid} stroke={palette.ink} spec={palette.spec} topPatina={false} />
                    <polygon
                      points={ptsStr([iso(143, 148.4, 57), iso(191, 148.4, 57), iso(191, 148.4, 24), iso(143, 148.4, 24)])}
                      fill={palette.screenFill}
                      stroke={palette.ink}
                      strokeWidth={0.85}
                    />
                    <polyline points={ptsStr([iso(149, 148.8, 44), iso(181, 148.8, 44)])} fill="none" stroke={palette.screenOk} strokeWidth={2.2} strokeLinecap="round" />
                    <polyline points={ptsStr([iso(149, 148.8, 35), iso(173, 148.8, 35)])} fill="none" stroke={palette.screenGlow} strokeWidth={2.2} strokeLinecap="round" />
                    {(() => {
                      const [bx, by] = iso(185, 148.8, 52)
                      return <circle cx={bx} cy={by} r={1.9} fill={palette.screenOk} className={`iso-pip-0 ${paused ? "signal-flow-paused" : ""}`} />
                    })()}
                  </g>
                </g>
                <IsoFaceText x={167} y={200} z={8} plane="left" text="Nurse Screens" fill={palette.wallText} fontSize={12} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 7. Bottom-Left: Hospital SIMRS */}
          <g className={entClass(6)} {...hit(6, "Hospital SIMRS")}>
            <g className="iso-ent-body">
              <g className="iso-seq-6">
                <IsoPadTicks x0={-172} y0={122} x1={-76} y1={204} z0={0} z1={16} stroke={palette.tickStroke} />
                <IsoPrism prefix={uid} x0={-172} y0={122} x1={-76} y1={204} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={-152} y0={138} x1={-96} y1={184} z0={16} z1={38} r={6} tone={palette.hubCore} stroke={palette.ink} spec={palette.spec} highlight={0.5} topPatina={false} />
                    <IsoFaceText x={-124} y={161} z={38.2} plane="top-y" text="HMAC" fill={palette.coreText} fontSize={9.5} fontWeight={700} />
                  </g>
                </g>
                <IsoFaceText x={-124} y={204} z={8} plane="left" text="Hospital SIMRS" fill={palette.wallText} fontSize={12} fontWeight={650} />
              </g>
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
