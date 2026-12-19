"use client"

import { useEffect, useId, useMemo, useRef } from "react"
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
  IsoPipe,
  IsoPrism,
  IsoRoundedShadow,
  lerp,
  measureIsoPath,
  type Pt3,
  ptsStr,
  sampleMeasuredPath,
} from "@/components/isometric/isoPrimitives"
import { useIsoAnimation } from "@/components/isometric/useIsoAnimation"

export type TelemetryNodeId = "device" | "webhook" | "inbox" | "tsdb" | "ws"
export type CutoverMode = "off" | "shadow" | "primary"

export interface IsometricTelemetryStageProps {
  variant: "pipeline" | "cutover"
  selectedNodeId?: TelemetryNodeId
  onSelectNode?: (id: TelemetryNodeId) => void
  routeMode?: CutoverMode
  paused?: boolean
  ariaLabel: string
}

const PIPES: Record<string, readonly Pt3[]> = {
  devToInbox: [
    [-110, 26, 10],
    [-58, 26, 10],
  ],
  webhookToInbox: [
    [0, -120, 10],
    [0, -58, 10],
  ],
  inboxToTsdb: [
    [58, -14, 10],
    [118, -14, 10],
  ],
  inboxToWs: [
    [14, 58, 10],
    [14, 124, 10],
  ],
  legacyBypass: [
    [-110, -2, 10],
    [-82, -2, 10],
    [-82, -168, 10],
    [-56, -168, 10],
  ],
  legacyToWs: [
    [56, -168, 10],
    [94, -168, 10],
    [94, 174, 10],
    [80, 174, 10],
  ],
}

interface CamBox {
  x: number
  y: number
  w: number
  h: number
}

const PIPELINE_CAMS: Record<TelemetryNodeId, CamBox> = {
  device: { x: -316, y: -190, w: 602, h: 364 },
  webhook: { x: -302, y: -210, w: 604, h: 366 },
  inbox: { x: -308, y: -198, w: 616, h: 372 },
  tsdb: { x: -292, y: -198, w: 608, h: 368 },
  ws: { x: -308, y: -182, w: 616, h: 374 },
}

const CUTOVER_CAM: CamBox = { x: -308, y: -200, w: 616, h: 374 }

export function IsometricTelemetryStage({
  variant,
  selectedNodeId = "inbox",
  onSelectNode,
  routeMode = "shadow",
  paused = false,
  ariaLabel,
}: IsometricTelemetryStageProps): React.JSX.Element {
  const uid = useId().replace(/:/g, "")
  const svgRef = useRef<SVGSVGElement>(null)
  const ecgRef = useRef<SVGPolylineElement>(null)
  const wsBar1Ref = useRef<SVGPolylineElement>(null)
  const wsBar2Ref = useRef<SVGPolylineElement>(null)
  const pktRefs = useRef<(SVGGElement | null)[]>([])

  const targetCam =
    variant === "cutover" ? CUTOVER_CAM : (PIPELINE_CAMS[selectedNodeId] ?? PIPELINE_CAMS.inbox)

  // Smooth interruptible 680ms easeInOutCubic camera tween state (mutates viewBox directly at 60fps)
  const camState = useRef<{
    current: CamBox
    from: CamBox
    to: CamBox
    startMs: number
    durMs: number
  }>({
    current: { ...targetCam },
    from: { ...targetCam },
    to: { ...targetCam },
    startMs: 0,
    durMs: 680,
  })

  useEffect(() => {
    const cs = camState.current
    cs.from = { ...cs.current }
    cs.to = { ...targetCam }
    cs.startMs = performance.now()
  }, [targetCam])

  const measured = useMemo(
    () => ({
      devToInbox: measureIsoPath(PIPES.devToInbox),
      webhookToInbox: measureIsoPath(PIPES.webhookToInbox),
      inboxToTsdb: measureIsoPath(PIPES.inboxToTsdb),
      inboxToWs: measureIsoPath(PIPES.inboxToWs),
      legacyBypass: measureIsoPath(PIPES.legacyBypass),
      legacyToWs: measureIsoPath(PIPES.legacyToWs),
    }),
    [],
  )

  const legacyActive = variant === "cutover" && (routeMode === "off" || routeMode === "shadow")
  const inboxActive = !(variant === "cutover" && routeMode === "off")

  // Define packet specs stably so refs bind once and animate at silky 60fps via direct DOM transform
  const packetSpecs = useMemo(() => {
    if (variant === "cutover") {
      return [
        {
          id: "c-dev",
          path: measured.devToInbox,
          phase: 0.1,
          speed: 0.42,
          label: "HR 96",
          kind: "accent" as const,
          enabled: inboxActive,
        },
        {
          id: "c-tsdb",
          path: measured.inboxToTsdb,
          phase: 0.35,
          speed: 0.38,
          label: "",
          kind: "data" as const,
          enabled: inboxActive,
        },
        {
          id: "c-ws",
          path: measured.inboxToWs,
          phase: 0.55,
          speed: routeMode === "shadow" ? 0.34 : 0.44,
          label: routeMode === "shadow" ? "SHDW" : "WS",
          kind: routeMode === "shadow" ? ("data" as const) : ("ok" as const),
          enabled: inboxActive,
        },
        {
          id: "c-leg1",
          path: measured.legacyBypass,
          phase: 0.18,
          speed: 0.3,
          label: routeMode === "off" ? "AMQP" : "OLD",
          kind: "legacy" as const,
          enabled: legacyActive,
        },
        {
          id: "c-leg2",
          path: measured.legacyToWs,
          phase: 0.52,
          speed: 0.28,
          label: "",
          kind: "legacy" as const,
          enabled: legacyActive,
        },
      ]
    }

    return [
      {
        id: "p-dev",
        path: measured.devToInbox,
        phase: 0.12,
        speed: 0.4,
        label: selectedNodeId === "device" ? "HR 96" : "",
        kind: "accent" as const,
        enabled: true,
      },
      {
        id: "p-wh",
        path: measured.webhookToInbox,
        phase: 0.42,
        speed: 0.38,
        label: selectedNodeId === "webhook" || selectedNodeId === "inbox" ? "LOCK" : "",
        kind: "accent" as const,
        enabled: true,
      },
      {
        id: "p-tsdb",
        path: measured.inboxToTsdb,
        phase: 0.22,
        speed: 0.36,
        label: selectedNodeId === "tsdb" ? "5m OK" : "",
        kind: "data" as const,
        enabled: true,
      },
      {
        id: "p-ws",
        path: measured.inboxToWs,
        phase: 0.6,
        speed: 0.42,
        label: selectedNodeId === "ws" ? "WS" : "",
        kind: "ok" as const,
        enabled: true,
      },
    ]
  }, [variant, routeMode, selectedNodeId, inboxActive, legacyActive, measured])

  const specsRef = useRef(packetSpecs)
  specsRef.current = packetSpecs

  const { hostRef, isDark, reducedMotion } = useIsoAnimation((simTime) => {
    // 1. Silky 60fps viewBox camera glide (zero React re-renders)
    const svg = svgRef.current
    if (svg) {
      const cs = camState.current
      const rawT = reducedMotion ? 1 : Math.min(1, (performance.now() - cs.startMs) / cs.durMs)
      const e = easeInOutCubic(rawT)
      cs.current = {
        x: lerp(cs.from.x, cs.to.x, e),
        y: lerp(cs.from.y, cs.to.y, e),
        w: lerp(cs.from.w, cs.to.w, e),
        h: lerp(cs.from.h, cs.to.h, e),
      }
      svg.setAttribute(
        "viewBox",
        `${cs.current.x.toFixed(1)} ${cs.current.y.toFixed(1)} ${cs.current.w.toFixed(1)} ${cs.current.h.toFixed(1)}`,
      )
    }

    // 2. Live 60fps Bed 4 ECG trace
    if (ecgRef.current) {
      ecgRef.current.setAttribute("points", buildEcgPoints(-153.2, 8, 36, 36, simTime))
    }

    // 3. Live 60fps Nurses Console vital bars
    if (wsBar1Ref.current) {
      const len1 = 18 + Math.sin(simTime * 2.1) * 5
      wsBar1Ref.current.setAttribute(
        "points",
        ptsStr([iso(-8, 162.8, 42), iso(-8 + len1, 162.8, 42)]),
      )
    }
    if (wsBar2Ref.current) {
      const len2 = 24 + Math.cos(simTime * 1.6) * 4.5
      wsBar2Ref.current.setAttribute(
        "points",
        ptsStr([iso(-8, 162.8, 52), iso(-8 + len2, 162.8, 52)]),
      )
    }

    // 4. 60fps Packet motion with smooth 14px endpoint fade
    const specs = specsRef.current
    for (let i = 0; i < specs.length; i++) {
      const node = pktRefs.current[i]
      const sp = specs[i]
      if (!node) continue
      if (!sp.enabled) {
        node.setAttribute("opacity", "0")
        continue
      }
      const sample = sampleMeasuredPath(sp.path, simTime * sp.speed + sp.phase, 14)
      node.setAttribute("transform", `translate(${sample.x.toFixed(2)} ${sample.y.toFixed(2)})`)
      node.setAttribute("opacity", sample.alpha.toFixed(3))
    }
  }, paused)

  const palette = getIsoPalette(isDark)

  // Focus & gentle desaturation choreography (OS Visualized `dim` rule)
  const entClass = (id: TelemetryNodeId, forceDim = false) => {
    if (variant === "cutover") {
      return `iso-ent ${forceDim ? "iso-ent-dim" : ""}`
    }
    const isFocused = selectedNodeId === id
    const isDimmed = !isFocused && selectedNodeId !== "inbox" && id !== "inbox"
    return `iso-ent ${isFocused ? "iso-ent-active" : isDimmed ? "iso-ent-dim" : ""}`
  }

  const hit = (id: TelemetryNodeId, label: string) =>
    onSelectNode
      ? {
          role: "button" as const,
          tabIndex: 0,
          "aria-label": `Inspect ${label}`,
          onClick: () => onSelectNode(id),
          onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              onSelectNode(id)
            }
          },
        }
      : {}

  const initVb = `${targetCam.x} ${targetCam.y} ${targetCam.w} ${targetCam.h}`

  return (
    <div
      ref={hostRef}
      className="relative overflow-hidden rounded-[14px] border border-border bg-background"
    >
      <svg
        ref={svgRef}
        viewBox={initVb}
        className="iso-stage-mask block h-auto w-full select-none"
        style={{ aspectRatio: "16 / 9.6" }}
        role="img"
        aria-label={ariaLabel}
      >
        <IsoDefs prefix={uid} palette={palette} />

        {/* 1. Isometric Drafting Paper Grid */}
        <rect
          x="-1200"
          y="-700"
          width="2400"
          height="1400"
          fill={`url(#${uid}-grid)`}
          mask={`url(#${uid}-grid-mask)`}
        />

        {/* 2. Floor Drop Shadows (separated layer like OS Visualized `layer-floor`) */}
        <g>
          <IsoRoundedShadow prefix={uid} palette={palette} x0={-58} y0={-216} x1={58} y1={-120} r={8} />
          <IsoRoundedShadow prefix={uid} palette={palette} x0={-226} y0={-8} x1={-110} y1={92} r={8} />
          <IsoRoundedShadow prefix={uid} palette={palette} x0={-58} y0={-58} x1={58} y1={58} r={9} />
          <IsoRoundedShadow prefix={uid} palette={palette} x0={118} y0={-80} x1={234} y1={24} r={8} />
          <IsoRoundedShadow prefix={uid} palette={palette} x0={-48} y0={124} x1={80} y1={224} r={8} />
        </g>

        {/* 3. Layered Copper & Gate Connectors */}
        <g>
          {variant === "cutover" && (
            <>
              <IsoPipe
                pts3D={PIPES.legacyBypass}
                palette={palette}
                kind={routeMode === "shadow" ? "gate" : "legacy"}
                active={legacyActive}
                paused={paused}
              />
              <IsoPipe
                pts3D={PIPES.legacyToWs}
                palette={palette}
                kind={routeMode === "shadow" ? "gate" : "legacy"}
                active={legacyActive}
                paused={paused}
              />
            </>
          )}
          {variant === "pipeline" && (
            <IsoPipe
              pts3D={PIPES.webhookToInbox}
              palette={palette}
              kind="wire"
              active={selectedNodeId === "webhook" || selectedNodeId === "inbox"}
              paused={paused}
            />
          )}
          <IsoPipe
            pts3D={PIPES.devToInbox}
            palette={palette}
            kind="wire"
            active={inboxActive}
            paused={paused}
          />
          <IsoPipe
            pts3D={PIPES.inboxToTsdb}
            palette={palette}
            kind="wire"
            active={inboxActive}
            paused={paused}
          />
          <IsoPipe
            pts3D={PIPES.inboxToWs}
            palette={palette}
            kind={variant === "cutover" && routeMode === "shadow" ? "gate" : "wire"}
            active={inboxActive}
            paused={paused}
          />
        </g>

        {/* 4. Top Island: Webhook Chip (Pipeline) OR Legacy AMQP Chip (Cutover) */}
        <g
          className={entClass("webhook", variant === "cutover" && !legacyActive)}
          {...hit("webhook", "Webhook receiver")}
        >
          <g className="iso-ent-body">
            <IsoChipPins x0={-48} y0={-206} x1={48} y1={-130} z={0} count={6} palette={palette} />
            <IsoPrism
              prefix={uid}
              x0={-48}
              y0={-206}
              x1={48}
              y1={-130}
              z0={4}
              z1={18}
              r={6}
              tone={palette.chipBase}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.28}
            />
            <IsoPrism
              prefix={uid}
              x0={-37}
              y0={-196}
              x1={37}
              y1={-140}
              z0={18}
              z1={28}
              r={6}
              tone={palette.chipLid}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.78}
            />
            <IsoFaceText
              x={-1}
              y={-166}
              z={28.2}
              plane="top-y"
              text={variant === "cutover" ? "LEGACY" : "WEBHOOK"}
              fill={palette.topText}
              fontSize={10.5}
              fontWeight={700}
              letterSpacing={0.35}
            />
          </g>
        </g>

        {/* 5. Left Island: Bed 4 Bedside Monitor + Live ECG + Vitals Cards */}
        <g className={entClass("device")} {...hit("device", "Bedside medical device")}>
          <g className="iso-ent-body">
            <IsoPadTicks x0={-226} y0={-8} x1={-110} y1={92} z0={0} z1={18} stroke={palette.tickStroke} />
            <IsoPrism
              prefix={uid}
              x0={-226}
              y0={-8}
              x1={-110}
              y1={92}
              z0={0}
              z1={18}
              r={6}
              tone={palette.pad}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.55}
            />
            {/* Upright Vitals Slabs (P1/P2 tribute!) */}
            <IsoPrism
              prefix={uid}
              x0={-212}
              y0={4}
              x1={-198}
              y1={56}
              z0={18}
              z1={56}
              r={3}
              tone={palette.cardWarm}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.5}
            />
            <IsoPrism
              prefix={uid}
              x0={-192}
              y0={4}
              x1={-178}
              y1={56}
              z0={18}
              z1={46}
              r={3}
              tone={palette.cardSand}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.5}
            />
            {/* Rounded Bedside Monitor + Live 60fps ECG */}
            <IsoPrism
              prefix={uid}
              x0={-174}
              y0={4}
              x1={-154}
              y1={50}
              z0={18}
              z1={54}
              r={4}
              tone={palette.lid}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.75}
            />
            <polygon
              points={ptsStr([
                iso(-153.4, 8, 49),
                iso(-153.4, 46, 49),
                iso(-153.4, 46, 24),
                iso(-153.4, 8, 24),
              ])}
              fill={palette.screenFill}
              stroke={palette.ink}
              strokeWidth={0.9}
            />
            <polyline
              ref={ecgRef}
              points={buildEcgPoints(-153.2, 8, 36, 36, 0.85)}
              fill="none"
              stroke={palette.screenGlow}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <IsoFaceText
              x={-168}
              y={92}
              z={9}
              plane="left"
              text="Bed 4 ICU"
              fill={palette.wallText}
              fontSize={13.5}
              fontWeight={650}
            />
          </g>
        </g>

        {/* 6. Center Flagship Hub: 3-Tier Rounded INBOX / SKIP LOCKED */}
        <g
          className={entClass("inbox", variant === "cutover" && !inboxActive)}
          {...hit("inbox", "Transactional inbox")}
        >
          <g className="iso-ent-body">
            <IsoLayeredHub
              prefix={uid}
              cx={0}
              cy={0}
              halfW={46}
              halfD={46}
              topText="INBOX"
              coreText="SKIP LOCKED"
              palette={palette}
            />
          </g>
        </g>

        {/* 7. Right Island: TimescaleDB Cylinder + SIMRS 5m Sync */}
        <g className={entClass("tsdb")} {...hit("tsdb", "TimescaleDB and SIMRS sync")}>
          <g className="iso-ent-body">
            <IsoPadTicks x0={118} y0={-80} x1={234} y1={24} z0={0} z1={18} stroke={palette.tickStroke} />
            <IsoPrism
              prefix={uid}
              x0={118}
              y0={-80}
              x1={234}
              y1={24}
              z0={0}
              z1={18}
              r={6}
              tone={palette.pad}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.55}
            />
            <IsoCylinder
              prefix={uid}
              cx={156}
              cy={-30}
              z0={18}
              h={40}
              radius={21}
              palette={palette}
            />
            {/* Compact SIMRS 5m Satellite Cube right on the persistence pad */}
            <IsoPrism
              prefix={uid}
              x0={192}
              y0={-62}
              x1={222}
              y1={-18}
              z0={18}
              z1={42}
              r={5}
              tone={palette.hubCore}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.5}
            />
            <IsoFaceText
              x={207}
              y={-40}
              z={42.2}
              plane="top-y"
              text="SIMRS"
              fill={palette.coreText}
              fontSize={9}
              fontWeight={700}
            />
            <IsoFaceText
              x={176}
              y={24}
              z={9}
              plane="left"
              text="TimescaleDB"
              fill={palette.wallText}
              fontSize={13.5}
              fontWeight={650}
            />
          </g>
        </g>

        {/* 8. Bottom Island: WebSocket Gateway & Nurses Live Screen */}
        <g className={entClass("ws")} {...hit("ws", "WebSocket gateway and nurses dashboard")}>
          <g className="iso-ent-body">
            <IsoPadTicks x0={-48} y0={124} x1={80} y1={224} z0={0} z1={18} stroke={palette.tickStroke} />
            <IsoPrism
              prefix={uid}
              x0={-48}
              y0={124}
              x1={80}
              y1={224}
              z0={0}
              z1={18}
              r={6}
              tone={palette.pad}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.55}
            />
            {/* Slim Upright Nurses Display Panel */}
            <IsoPrism
              prefix={uid}
              x0={-22}
              y0={150}
              x1={52}
              y1={162}
              z0={18}
              z1={72}
              r={3}
              tone={palette.lid}
              stroke={palette.ink}
              spec={palette.spec}
              highlight={0.75}
            />
            <polygon
              points={ptsStr([
                iso(-16, 162.4, 65),
                iso(46, 162.4, 65),
                iso(46, 162.4, 28),
                iso(-16, 162.4, 28),
              ])}
              fill={palette.screenFill}
              stroke={palette.ink}
              strokeWidth={0.9}
            />
            <polyline
              ref={wsBar1Ref}
              points={ptsStr([iso(-8, 162.8, 42), iso(12, 162.8, 42)])}
              fill="none"
              stroke={palette.screenGlow}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            <polyline
              ref={wsBar2Ref}
              points={ptsStr([iso(-8, 162.8, 52), iso(18, 162.8, 52)])}
              fill="none"
              stroke={palette.screenOk}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            <IsoFaceText
              x={16}
              y={224}
              z={9}
              plane="left"
              text="Nurses WS"
              fill={palette.wallText}
              fontSize={13.5}
              fontWeight={650}
            />
          </g>
        </g>

        {/* 9. 60fps Direct-DOM Animated Packets (zero React re-renders) */}
        <g className="pointer-events-none">
          {packetSpecs.map((sp, i) => {
            const fill =
              sp.kind === "ok"
                ? palette.okPill
                : sp.kind === "data"
                  ? palette.dataPill
                  : sp.kind === "legacy"
                    ? palette.legacyMid
                    : palette.accentPill
            const pillW = sp.label ? sp.label.length * 5.6 + 12 : 0
            return (
              <g
                key={sp.id}
                ref={(el) => {
                  pktRefs.current[i] = el
                }}
                opacity={0}
              >
                {sp.label ? (
                  <>
                    <rect
                      x={-pillW / 2}
                      y={-8.5}
                      width={pillW}
                      height={17}
                      rx={8.5}
                      fill={fill}
                      stroke="#ffffff"
                      strokeWidth={1.4}
                    />
                    <text
                      x={0}
                      y={0.5}
                      fill="#ffffff"
                      fontSize={8.5}
                      fontWeight={700}
                      textAnchor="middle"
                      dominantBaseline="central"
                      style={{ fontFamily: "var(--font-mono), ui-monospace, monospace" }}
                    >
                      {sp.label}
                    </text>
                  </>
                ) : (
                  <>
                    <circle r={5.4} fill={palette.pipeHi} opacity={0.85} />
                    <circle r={3.0} fill="#ffffff" stroke={fill} strokeWidth={1.7} />
                  </>
                )}
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}
