"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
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
  IsoPingRing,
  IsoPipe,
  IsoPrism,
  IsoRoundedShadow,
  measureIsoPath,
  type Pt3,
  ptsStr,
  sampleBurstPath,
  setPipeDrawProgress,
  updatePingRing,
} from "@/components/isometric/isoPrimitives"
import { aimPipes, blockAt, isoAt, landsAt, newPipes, packetAlpha, stepPipe } from "@/components/isometric/isoMotion"
import { useIsoAnimation } from "@/components/isometric/useIsoAnimation"

type C4NodeId =
  | "devices"
  | "broker"
  | "tsdb"
  | "api"
  | "dashboard"
  | "license"
  | "simrs"
  | "installer"

const C4_INFO: Record<C4NodeId, { title: string; zone: string; summary: string }> = {
  devices: {
    title: "Medical devices",
    zone: "Inside the hospital",
    summary:
      "Patient monitors, infusion pumps and ventilators. A small box at the bed reads them and passes vitals and alarms to the hub.",
  },
  broker: {
    title: "Inbox",
    zone: "Inside the hospital",
    summary:
      "Stores each reading before anything is done with it. Workers claim rows with FOR UPDATE SKIP LOCKED, failed rows are tried again, and a repeated reading is stored once.",
  },
  tsdb: {
    title: "TimescaleDB",
    zone: "Inside the hospital",
    summary:
      "Keeps one row of vitals per minute, for trend charts and the ICU flowsheet PDF.",
  },
  api: {
    title: "Backend API (NestJS)",
    zone: "Inside the hospital",
    summary:
      "Signs people in, checks the hospital's license and uploads results to SIMRS every few minutes.",
  },
  dashboard: {
    title: "Clinician dashboard",
    zone: "Inside the hospital",
    summary:
      "A React screen that shows nurses live vitals and alarms for each monitored bed, over WebSocket.",
  },
  license: {
    title: "Cloud license API",
    zone: "Cloud",
    summary:
      "Checks each hospital's contract. Monitoring goes on for 30 days without it.",
  },
  simrs: {
    title: "Hospital SIMRS",
    zone: "The hospital's own system",
    summary:
      "Receives each ICU patient's device results every few minutes.",
  },
  installer: {
    title: "Rust desktop installer",
    zone: "Run on site",
    summary:
      "A desktop app and a Linux command line tool. Hospital IT uses them to install and update the stack without an engineer on site.",
  },
}

const C4_PIPES: Record<string, readonly Pt3[]> = {
  devToBroker: [
    [-116, 12, 10],
    [-58, 12, 10],
  ],
  brokerToTsdb: [
    [16, 58, 10],
    [16, 118, 10],
  ],
  brokerToDash: [
    [-20, 58, 10],
    [-20, 92, 10],
    [-106, 92, 10],
    [-106, 126, 10],
  ],
  brokerToApi: [
    [0, -58, 10],
    [0, -118, 10],
  ],
  apiToCloud: [
    [54, -172, 10],
    [126, -172, 10],
  ],
  apiToSimrs: [
    [54, -142, 10],
    [94, -142, 10],
    [94, -36, 10],
    [126, -36, 10],
  ],
  installerToSite: [
    [126, 112, 10],
    [76, 112, 10],
  ],
}

const C4_ADJ: Record<C4NodeId, readonly C4NodeId[]> = {
  devices: ["broker"],
  broker: ["devices", "tsdb", "dashboard", "api"],
  tsdb: ["broker", "installer"],
  dashboard: ["broker"],
  api: ["broker", "license", "simrs"],
  license: ["api"],
  simrs: ["api"],
  installer: ["tsdb"],
}

const C4_PIPE_ENDPOINTS: readonly [C4NodeId, C4NodeId][] = [
  ["devices", "broker"],
  ["broker", "tsdb"],
  ["broker", "dashboard"],
  ["broker", "api"],
  ["api", "license"],
  ["api", "simrs"],
  ["installer", "tsdb"],
]

/** The blocks drop in from the back to the front. */
const ORDER: Record<C4NodeId, number> = {
  api: 0,
  devices: 1,
  broker: 2,
  license: 3,
  dashboard: 4,
  simrs: 5,
  tsdb: 6,
  installer: 7,
}

export function DalfinIcuCareArchitecture(): React.JSX.Element {
  const uid = useId().replace(/:/g, "")
  const [selected, setSelected] = useState<C4NodeId>("broker")
  const [paused, setPaused] = useState(false)

  const ecgRef = useRef<SVGPolylineElement>(null)
  const pktRefs = useRef<(SVGGElement | null)[]>([])
  const pipeRefs = useRef<(SVGGElement | null)[]>([])
  const pingRefs = useRef<(SVGPathElement | null)[]>([])

  const pingCenters = useMemo(
    () => [
      iso(0, 0, 2), // 0: broker
      iso(25, 162, 2), // 1: tsdb
      iso(-111, 171, 2), // 2: dashboard
      iso(0, -162, 2), // 3: api
      iso(175, -169, 2), // 4: license
      iso(175, -35, 2), // 5: simrs
    ],
    [],
  )

  const measuredList = useMemo(
    () => [
      measureIsoPath(C4_PIPES.devToBroker),
      measureIsoPath(C4_PIPES.brokerToTsdb),
      measureIsoPath(C4_PIPES.brokerToDash),
      measureIsoPath(C4_PIPES.brokerToApi),
      measureIsoPath(C4_PIPES.apiToCloud),
      measureIsoPath(C4_PIPES.apiToSimrs),
      measureIsoPath(C4_PIPES.installerToSite),
    ],
    [],
  )

  const pipesRef = useRef(newPipes(C4_PIPE_ENDPOINTS.length))

  const packets = useMemo(
    () => [
      { id: "c1", pipeIdx: 0, pingIdx: 0, path: measuredList[0], speedPx: 174, cycleSec: 2.3, delaySec: 0.1, label: "HR 96", kind: "accent" as const },
      { id: "c2", pipeIdx: 1, pingIdx: 1, path: measuredList[1], speedPx: 170, cycleSec: 2.5, delaySec: 0.55, label: "", kind: "data" as const },
      { id: "c3", pipeIdx: 2, pingIdx: 2, path: measuredList[2], speedPx: 178, cycleSec: 2.6, delaySec: 0.85, label: "Live", kind: "ok" as const },
      { id: "c4", pipeIdx: 3, pingIdx: 3, path: measuredList[3], speedPx: 172, cycleSec: 2.5, delaySec: 0.4, label: "", kind: "accent" as const },
      { id: "c5", pipeIdx: 4, pingIdx: 4, path: measuredList[4], speedPx: 165, cycleSec: 3.1, delaySec: 0.7, label: "License", kind: "accent" as const },
      { id: "c6", pipeIdx: 5, pingIdx: 5, path: measuredList[5], speedPx: 168, cycleSec: 3.0, delaySec: 1.1, label: "POST", kind: "ok" as const },
    ],
    [measuredList],
  )

  const { hostRef, isDark, reducedMotion, entered } = useIsoAnimation(
    (t) => {
      const now = performance.now()
      const pipes = pipesRef.current
      pipes.forEach((pipe, i) => {
        stepPipe(pipe, now, t, reducedMotion)
        setPipeDrawProgress(pipeRefs.current[i], measuredList[i], pipe.current)
      })

      if (ecgRef.current) {
        ecgRef.current.setAttribute("points", buildEcgPoints(-151.4, -14, 34, 36, t))
      }
      const arrivals = [-1, -1, -1, -1, -1, -1]
      for (let i = 0; i < packets.length; i++) {
        const node = pktRefs.current[i]
        if (!node) continue
        const sp = packets[i]
        const pipe = pipes[sp.pipeIdx]
        const seen = reducedMotion ? 0 : packetAlpha(pipe)
        if (seen === 0) {
          node.setAttribute("opacity", "0")
          continue
        }
        const s = sampleBurstPath(sp.path, t - (pipe.openedAt ?? t), sp.speedPx, sp.cycleSec, sp.delaySec, 14, 0.58)
        if (s.traveling && s.alpha > 0.002) {
          node.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)
          node.setAttribute("opacity", (s.alpha * seen).toFixed(3))
        } else {
          node.setAttribute("opacity", "0")
        }
        if (s.arriveT >= 0) arrivals[sp.pingIdx] = s.arriveT
      }
      for (let i = 0; i < 6; i++) {
        const [cx, cy] = pingCenters[i]
        updatePingRing(pingRefs.current[i], cx, cy, arrivals[i])
      }
    },
    paused,
    0.05,
    selected,
  )

  useEffect(() => {
    if (!entered) return
    const now = performance.now()
    C4_PIPE_ENDPOINTS.forEach(([from, to], i) => {
      pipesRef.current[i].readyMs = now + Math.max(landsAt(ORDER[from]), landsAt(ORDER[to]))
    })
  }, [entered])

  useEffect(() => {
    if (!entered) return
    const pipes = pipesRef.current
    aimPipes(pipes, C4_PIPE_ENDPOINTS.map(([from, to]) => selected === "broker" || from === selected || to === selected))
    // No frame follows this one under reduced motion.
    if (reducedMotion) pipes.forEach((pipe, i) => setPipeDrawProgress(pipeRefs.current[i], measuredList[i], pipe.to))
  }, [selected, entered, reducedMotion, measuredList])

  const palette = getIsoPalette(isDark)
  const activeInfo = C4_INFO[selected]

  const entClass = (id: C4NodeId) => {
    if (selected === id) return "iso-ent iso-ent-active"
    if (selected === "broker" || C4_ADJ[selected].includes(id)) return "iso-ent iso-ent-traversed"
    return "iso-ent iso-ent-dim"
  }

  const hit = (id: C4NodeId) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": `Inspect ${C4_INFO[id].title}`,
    onClick: () => setSelected(id),
    onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        setSelected(id)
      }
    },
  })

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
          viewBox="-356 -232 764 452"
          className="iso-stage-mask iso-still block h-auto w-full select-none"
          style={{ aspectRatio: "16 / 9.5" }}
          role="img"
          aria-label="Dalfin ICU Care 3D isometric C4 container diagram showing hospital on-premises islands, cloud license API, hospital SIMRS, and Rust desktop installer"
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

          {/* Subtle On-Premises vs External Boundary Divider Wall (OS Visualized User/Kernel wall tribute!) */}
          <path
            d={`M${iso(96, -230, 0).join(" ")}L${iso(96, 215, 0).join(" ")}`}
            fill="none"
            stroke={palette.tickStroke}
            strokeWidth={1.3}
            strokeDasharray="6 6"
            opacity={0.7}
          />
          <IsoFaceText x={-112} y={-210} z={2} plane="top-y" text="Inside the hospital" fill={palette.inkMuted} fontSize={15} fontWeight={650} />
          <IsoFaceText x={258} y={-20} z={2} plane="top-y" text="Outside" fill={palette.inkMuted} fontSize={15} fontWeight={650} />

          {/* Floor Shadows */}
          <g>
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-54} y0={-206} x1={54} y1={-118} r={8} at={blockAt(ORDER.api)} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-222} y0={-28} x1={-116} y1={66} r={8} at={blockAt(ORDER.devices)} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-58} y0={-58} x1={58} y1={58} r={9} at={blockAt(ORDER.broker)} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-166} y0={126} x1={-56} y1={216} r={8} at={blockAt(ORDER.dashboard)} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-26} y0={118} x1={76} y1={206} r={8} at={blockAt(ORDER.tsdb)} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={126} y0={-206} x1={224} y1={-132} r={8} at={blockAt(ORDER.license)} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={126} y0={-76} x1={224} y1={6} r={8} at={blockAt(ORDER.simrs)} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={126} y0={74} x1={224} y1={154} r={8} at={blockAt(ORDER.installer)} />
            <IsoPingRing ringRef={(el) => { pingRefs.current[0] = el }} x0={-58} y0={-58} x1={58} y1={58} r={9} stroke={palette.accent} />
            <IsoPingRing ringRef={(el) => { pingRefs.current[1] = el }} x0={-26} y0={118} x1={76} y1={206} r={8} stroke={palette.dataPill} />
            <IsoPingRing ringRef={(el) => { pingRefs.current[2] = el }} x0={-166} y0={126} x1={-56} y1={216} r={8} stroke={palette.okPill} />
            <IsoPingRing ringRef={(el) => { pingRefs.current[3] = el }} x0={-50} y0={-202} x1={50} y1={-122} r={8} stroke={palette.accent} />
            <IsoPingRing ringRef={(el) => { pingRefs.current[4] = el }} x0={126} y0={-206} x1={224} y1={-132} r={8} stroke={palette.accent} />
            <IsoPingRing ringRef={(el) => { pingRefs.current[5] = el }} x0={126} y0={-76} x1={224} y1={6} r={8} stroke={palette.okPill} />
          </g>

          {/* Progressive Pipes */}
          <g>
            <IsoPipe pipeRef={(el) => { pipeRefs.current[0] = el }} pts3D={C4_PIPES.devToBroker} palette={palette} kind="wire" paused={paused} progressive />
            <IsoPipe pipeRef={(el) => { pipeRefs.current[1] = el }} pts3D={C4_PIPES.brokerToTsdb} palette={palette} kind="wire" paused={paused} progressive />
            <IsoPipe pipeRef={(el) => { pipeRefs.current[2] = el }} pts3D={C4_PIPES.brokerToDash} palette={palette} kind="wire" paused={paused} progressive />
            <IsoPipe pipeRef={(el) => { pipeRefs.current[3] = el }} pts3D={C4_PIPES.brokerToApi} palette={palette} kind="wire" paused={paused} progressive />
            <IsoPipe pipeRef={(el) => { pipeRefs.current[4] = el }} pts3D={C4_PIPES.apiToCloud} palette={palette} kind="gate" paused={paused} progressive />
            <IsoPipe pipeRef={(el) => { pipeRefs.current[5] = el }} pts3D={C4_PIPES.apiToSimrs} palette={palette} kind="gate" paused={paused} progressive />
            <IsoPipe pipeRef={(el) => { pipeRefs.current[6] = el }} pts3D={C4_PIPES.installerToSite} palette={palette} kind="legacy" paused={paused} progressive />
          </g>

          {/* 1. Top: NestJS Backend API Chip */}
          <g className={entClass("api")} {...hit("api")}>
            <g className="iso-ent-body">
              <g className="iso-seq" {...isoAt(blockAt(ORDER.api))}>
                <IsoChipPins x0={-48} y0={-200} x1={48} y1={-124} z={0} count={6} palette={palette} />
                <IsoPrism prefix={uid} x0={-48} y0={-200} x1={48} y1={-124} z0={4} z1={18} r={6} tone={palette.chipBase} stroke={palette.ink} spec={palette.spec} highlight={0.28} topPatina={false} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={-36} y0={-194} x1={36} y1={-130} z0={18} z1={28} r={6} tone={palette.chipLid} stroke={palette.ink} spec={palette.spec} highlight={0.78} topPatina={false} />
                    <IsoFaceText x={0} y={-162} z={28.2} plane="top-y" text="NestJS" fill={palette.topText} fontSize={14} fontWeight={700} />
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* 2. Left: Bedside Medical Devices */}
          <g className={entClass("devices")} {...hit("devices")}>
            <g className="iso-ent-body">
              <g className="iso-seq" {...isoAt(blockAt(ORDER.devices))}>
                <IsoPadTicks x0={-222} y0={-28} x1={-116} y1={66} z0={0} z1={18} stroke={palette.tickStroke} />
                <IsoPrism prefix={uid} x0={-222} y0={-28} x1={-116} y1={66} z0={0} z1={18} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={-206} y0={-16} x1={-188} y1={32} z0={18} z1={48} r={3} tone={palette.cardWarm} stroke={palette.ink} spec={palette.spec} topPatina={false} />
                  </g>
                </g>
                <g className="iso-sub iso-sub-1">
                  <g className="iso-part-2">
                    <IsoPrism prefix={uid} x0={-174} y0={-18} x1={-152} y1={26} z0={18} z1={54} r={4} tone={palette.lid} stroke={palette.ink} spec={palette.spec} topPatina={false} />
                    <polygon
                      points={ptsStr([iso(-151.6, -15, 49), iso(-151.6, 22, 49), iso(-151.6, 22, 24), iso(-151.6, -15, 24)])}
                      fill={palette.screenFill}
                      stroke={palette.ink}
                      strokeWidth={0.9}
                    />
                    <polyline ref={ecgRef} points={buildEcgPoints(-151.4, -14, 34, 36, 0.85)} fill="none" stroke={palette.screenGlow} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </g>
                <IsoFaceText x={-169} y={66} z={9} plane="left" text="Devices" fill={palette.wallText} fontSize={15} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 3. Center: 3-Tier Broker / Transactional Inbox Hub */}
          <g className={entClass("broker")} {...hit("broker")}>
            <g className="iso-ent-body">
              <g className="iso-seq" {...isoAt(blockAt(ORDER.broker))}>
                <IsoLayeredHub prefix={uid} cx={0} cy={0} halfW={46} halfD={46} topText="Inbox" coreText="Telemetry" coreSize={13} palette={palette} paused={paused} />
              </g>
            </g>
          </g>

          {/* 4. Bottom-Left: Clinician Dashboard */}
          <g className={entClass("dashboard")} {...hit("dashboard")}>
            <g className="iso-ent-body">
              <g className="iso-seq" {...isoAt(blockAt(ORDER.dashboard))}>
                <IsoPadTicks x0={-166} y0={126} x1={-56} y1={216} z0={0} z1={18} stroke={palette.tickStroke} />
                <IsoPrism prefix={uid} x0={-166} y0={126} x1={-56} y1={216} z0={0} z1={18} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-1">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={-140} y0={150} x1={-80} y1={160} z0={18} z1={68} r={3} tone={palette.lid} stroke={palette.ink} spec={palette.spec} topPatina={false} />
                    <polygon
                      points={ptsStr([iso(-135, 160.4, 62), iso(-85, 160.4, 62), iso(-85, 160.4, 28), iso(-135, 160.4, 28)])}
                      fill={palette.screenFill}
                      stroke={palette.ink}
                      strokeWidth={0.9}
                    />
                    <polyline points={ptsStr([iso(-128, 160.8, 49), iso(-98, 160.8, 49)])} fill="none" stroke={palette.screenOk} strokeWidth={2.2} strokeLinecap="round" />
                    <polyline points={ptsStr([iso(-128, 160.8, 39), iso(-104, 160.8, 39)])} fill="none" stroke={palette.screenGlow} strokeWidth={2.2} strokeLinecap="round" />
                  </g>
                </g>
                <IsoFaceText x={-111} y={216} z={9} plane="left" text="Dashboard" fill={palette.wallText} fontSize={15} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 5. Bottom-Center: TimescaleDB Cylinder */}
          <g className={entClass("tsdb")} {...hit("tsdb")}>
            <g className="iso-ent-body">
              <g className="iso-seq" {...isoAt(blockAt(ORDER.tsdb))}>
                <IsoPadTicks x0={-26} y0={118} x1={76} y1={206} z0={0} z1={18} stroke={palette.tickStroke} />
                <IsoPrism prefix={uid} x0={-26} y0={118} x1={76} y1={206} z0={0} z1={18} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <IsoCylinder prefix={uid} cx={25} cy={156} z0={18} h={42} radius={22} palette={palette} paused={paused} />
                <IsoFaceText x={25} y={206} z={9} plane="left" text="TimescaleDB" fill={palette.wallText} fontSize={13} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 6. Satellite Top-Right: Cloud License API */}
          <g className={entClass("license")} {...hit("license")}>
            <g className="iso-ent-body">
              <g className="iso-seq" {...isoAt(blockAt(ORDER.license))}>
                <IsoPrism prefix={uid} x0={126} y0={-206} x1={224} y1={-132} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={144} y0={-198} x1={206} y1={-140} z0={16} z1={36} r={6} tone={palette.hubCore} stroke={palette.ink} spec={palette.spec} highlight={0.5} topPatina={false} />
                    <IsoFaceText x={175} y={-169} z={36.2} plane="top-y" text="30 days" fill={palette.coreText} fontSize={11.5} fontWeight={700} />
                  </g>
                </g>
                <IsoFaceText x={175} y={-132} z={8} plane="left" text="License" fill={palette.wallText} fontSize={15} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 7. Satellite Mid-Right: Hospital SIMRS */}
          <g className={entClass("simrs")} {...hit("simrs")}>
            <g className="iso-ent-body">
              <g className="iso-seq" {...isoAt(blockAt(ORDER.simrs))}>
                <IsoPrism prefix={uid} x0={126} y0={-76} x1={224} y1={6} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={146} y0={-60} x1={204} y1={-12} z0={16} z1={38} r={6} tone={palette.lid} stroke={palette.ink} spec={palette.spec} topPatina={false} />
                  </g>
                </g>
                <IsoFaceText x={175} y={6} z={8} plane="left" text="SIMRS" fill={palette.wallText} fontSize={15} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 8. Satellite Bottom-Right: Rust Desktop Installer */}
          <g className={entClass("installer")} {...hit("installer")}>
            <g className="iso-ent-body">
              <g className="iso-seq" {...isoAt(blockAt(ORDER.installer))}>
                <IsoPrism prefix={uid} x0={126} y0={74} x1={224} y1={154} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={146} y0={90} x1={204} y1={134} z0={16} z1={36} r={5} tone={palette.sage} stroke={palette.ink} spec={palette.spec} topPatina={false} />
                    <IsoFaceText x={174} y={113} z={36.2} plane="top-y" text="Rust" fill={palette.wallText} fontSize={14} fontWeight={700} />
                  </g>
                </g>
                <IsoFaceText x={175} y={154} z={8} plane="left" text="Installer" fill={palette.wallText} fontSize={15} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 60fps Direct-DOM Packets */}
          <g className="pointer-events-none">
            {packets.map((sp, i) => {
              const fill =
                sp.kind === "ok"
                  ? palette.okPill
                  : sp.kind === "data"
                    ? palette.dataPill
                    : palette.accentPill
              const pillW = sp.label ? sp.label.length * 7 + 16 : 0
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
                      <rect x={-pillW / 2} y={-11} width={pillW} height={22} rx={11} fill={fill} stroke="#fff" strokeWidth={1.35} />
                      <text x={0} y={0.5} fill="#fff" fontSize={13} fontWeight={700} textAnchor="middle" dominantBaseline="central" className="tabular-nums">
                        {sp.label}
                      </text>
                    </>
                  ) : (
                    <>
                      <circle r={5.2} fill={palette.pipeHi} opacity={0.85} />
                      <circle r={2.9} fill="#fff" stroke={fill} strokeWidth={1.6} />
                    </>
                  )}
                </g>
              )
            })}
          </g>
        </svg>
      </div>

      {/* The labels in the drawing are too small to read or tap on a phone. */}
      <div className="flex flex-wrap gap-2 sm:hidden">
        {(Object.keys(C4_INFO) as C4NodeId[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={selected === id}
            onClick={() => setSelected(id)}
            className="btn-press min-h-11 rounded-[10px] border border-border px-3.5 text-sm text-muted-foreground aria-pressed:bg-foreground aria-pressed:font-semibold aria-pressed:text-background"
          >
            {C4_INFO[id].title}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-4" aria-live="polite">
        <div className="min-w-0 grow basis-60">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-foreground">{activeInfo.title}</span>
            <span className="text-sm text-muted-foreground">{activeInfo.zone}</span>
          </div>
          <p className="mt-1 max-w-[62ch] leading-[1.6] text-muted-foreground">{activeInfo.summary}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-4 rounded-full bg-brand" aria-hidden="true" />
            Live vitals
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-0.5 w-4 border-t-2 border-dashed border-brand"
              aria-hidden="true"
            />
            Every few minutes
          </span>
        </div>
      </div>
    </div>
  )
}
