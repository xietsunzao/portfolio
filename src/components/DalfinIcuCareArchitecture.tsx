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
    zone: "Hospital on-premises",
    summary:
      "Patient monitors, infusion pumps, and ventilators emit continuous bedside vitals and clinical alarms on the hospital LAN.",
  },
  broker: {
    title: "Broker & transactional inbox",
    zone: "Hospital on-premises",
    summary:
      "Stores each reading before processing and claims rows with FOR UPDATE SKIP LOCKED. Failed rows are retried, and a repeated alarm is stored once.",
  },
  tsdb: {
    title: "TimescaleDB",
    zone: "Hospital on-premises",
    summary:
      "Stores per-minute patient vitals locally on site for continuous trend charts and ICU flowsheet PDF exports.",
  },
  api: {
    title: "Backend API (NestJS)",
    zone: "Hospital on-premises",
    summary:
      "Handles OAuth 2.0 / RBAC auth, hospital licensing validation, and HMAC-signed SIMRS uploads every few minutes.",
  },
  dashboard: {
    title: "Clinician dashboard",
    zone: "Hospital on-premises",
    summary:
      "Real-time React ICU display giving nursing staff live WebSocket vitals and alarms for every monitored bed.",
  },
  license: {
    title: "Cloud license API",
    zone: "External cloud",
    summary:
      "Validates per-hospital contract status with a 30-day offline grace period so internet outages never halt monitoring.",
  },
  simrs: {
    title: "Hospital SIMRS",
    zone: "Hospital-owned external",
    summary:
      "Receives device results and HMAC-signed chart links every few minutes per ICU patient (more than 1,000 uploads in the first pilot).",
  },
  installer: {
    title: "Rust desktop installer",
    zone: "On-site deployment",
    summary:
      "Cross-platform installer & Linux CLI enabling hospital IT staff to deploy and update the Docker Compose stack without an engineer on site.",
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

  const pipeAnimsRef = useRef(
    Array.from({ length: 7 }, () => ({
      current: 0,
      from: 0,
      to: 1,
      startMs: 0,
      delayMs: 0,
      durMs: 360,
    })),
  )

  const packets = useMemo(
    () => [
      { id: "c1", pipeIdx: 0, pingIdx: 0, path: measuredList[0], speedPx: 174, cycleSec: 2.3, delaySec: 0.1, label: "HR 96", kind: "accent" as const },
      { id: "c2", pipeIdx: 1, pingIdx: 1, path: measuredList[1], speedPx: 170, cycleSec: 2.5, delaySec: 0.55, label: "", kind: "data" as const },
      { id: "c3", pipeIdx: 2, pingIdx: 2, path: measuredList[2], speedPx: 178, cycleSec: 2.6, delaySec: 0.85, label: "WS", kind: "ok" as const },
      { id: "c4", pipeIdx: 3, pingIdx: 3, path: measuredList[3], speedPx: 172, cycleSec: 2.5, delaySec: 0.4, label: "", kind: "accent" as const },
      { id: "c5", pipeIdx: 4, pingIdx: 4, path: measuredList[4], speedPx: 165, cycleSec: 3.1, delaySec: 0.7, label: "30d", kind: "accent" as const },
      { id: "c6", pipeIdx: 5, pingIdx: 5, path: measuredList[5], speedPx: 168, cycleSec: 3.0, delaySec: 1.1, label: "HMAC", kind: "ok" as const },
    ],
    [measuredList],
  )

  const { hostRef, isDark, reducedMotion, entered } = useIsoAnimation(
    (t) => {
      const now = performance.now()
      const anims = pipeAnimsRef.current
      for (let i = 0; i < measuredList.length; i++) {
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
        setPipeDrawProgress(pipeRefs.current[i], measuredList[i], tw.current)
      }

      if (ecgRef.current) {
        ecgRef.current.setAttribute("points", buildEcgPoints(-151.4, -14, 34, 36, t))
      }
      const arrivals = [-1, -1, -1, -1, -1, -1]
      for (let i = 0; i < packets.length; i++) {
        const node = pktRefs.current[i]
        if (!node) continue
        const sp = packets[i]
        if (!entered || anims[sp.pipeIdx].current < 0.96) {
          node.setAttribute("opacity", "0")
          continue
        }
        const s = sampleBurstPath(sp.path, t, sp.speedPx, sp.cycleSec, sp.delaySec, 14, 0.58)
        if (s.traveling && s.alpha > 0.002) {
          node.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)
          node.setAttribute("opacity", s.alpha.toFixed(3))
        } else {
          node.setAttribute("opacity", "0")
        }
        if (s.arriveT >= 0 && !reducedMotion) arrivals[sp.pingIdx] = s.arriveT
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
    const anims = pipeAnimsRef.current
    const delays = [0, 70, 130, 180, 220]
    let seq = 0
    for (let i = 0; i < C4_PIPE_ENDPOINTS.length; i++) {
      const [a, b] = C4_PIPE_ENDPOINTS[i]
      const connected = selected === "broker" || a === selected || b === selected
      const tw = anims[i]
      const target = connected ? 1 : 0
      if (Math.abs(tw.to - target) > 0.001 || tw.startMs === 0) {
        tw.from = tw.current
        tw.to = target
        tw.startMs = now
        if (target > tw.from) {
          tw.delayMs = delays[Math.min(seq, delays.length - 1)]
          tw.durMs = 380
          seq++
        } else {
          tw.delayMs = 0
          tw.durMs = 220
        }
      }
    }
  }, [selected, entered])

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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-xs text-muted-foreground">
          Dalfin ICU Care container deployment (C4 level 2) · click any 3D island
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
          <IsoFaceText x={-112} y={-210} z={2} plane="top-y" text="HOSPITAL ON-PREMISES" fill={palette.inkMuted} fontSize={10} fontWeight={700} letterSpacing={1.2} />
          <IsoFaceText x={258} y={-20} z={2} plane="top-y" text="EXTERNAL & DEPLOY" fill={palette.accent} fontSize={9.5} fontWeight={700} letterSpacing={1.1} />

          {/* Floor Shadows */}
          <g>
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-54} y0={-206} x1={54} y1={-118} r={8} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-222} y0={-28} x1={-116} y1={66} r={8} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-58} y0={-58} x1={58} y1={58} r={9} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-166} y0={126} x1={-56} y1={216} r={8} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={-26} y0={118} x1={76} y1={206} r={8} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={126} y0={-206} x1={224} y1={-132} r={8} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={126} y0={-76} x1={224} y1={6} r={8} />
            <IsoRoundedShadow prefix={uid} palette={palette} x0={126} y0={74} x1={224} y1={154} r={8} />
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
              <g className="iso-seq-2">
                <IsoChipPins x0={-48} y0={-200} x1={48} y1={-124} z={0} count={6} palette={palette} />
                <IsoPrism prefix={uid} x0={-48} y0={-200} x1={48} y1={-124} z0={4} z1={18} r={6} tone={palette.chipBase} stroke={palette.ink} spec={palette.spec} highlight={0.28} topPatina={false} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={-36} y0={-190} x1={36} y1={-134} z0={18} z1={28} r={6} tone={palette.chipLid} stroke={palette.ink} spec={palette.spec} highlight={0.78} topPatina={false} />
                    <IsoFaceText x={-1} y={-161} z={28.2} plane="top-y" text="NESTJS" fill={palette.topText} fontSize={10.5} fontWeight={700} letterSpacing={0.4} />
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* 2. Left: Bedside Medical Devices */}
          <g className={entClass("devices")} {...hit("devices")}>
            <g className="iso-ent-body">
              <g className="iso-seq-0">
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
                <IsoFaceText x={-169} y={66} z={9} plane="left" text="Devices" fill={palette.wallText} fontSize={13} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 3. Center: 3-Tier Broker / Transactional Inbox Hub */}
          <g className={entClass("broker")} {...hit("broker")}>
            <g className="iso-ent-body">
              <g className="iso-seq-1">
                <IsoLayeredHub prefix={uid} cx={0} cy={0} halfW={46} halfD={46} topText="INBOX" coreText="TELEMETRY" palette={palette} paused={paused} />
              </g>
            </g>
          </g>

          {/* 4. Bottom-Left: Clinician Dashboard */}
          <g className={entClass("dashboard")} {...hit("dashboard")}>
            <g className="iso-ent-body">
              <g className="iso-seq-3">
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
                <IsoFaceText x={-111} y={216} z={9} plane="left" text="Dashboard" fill={palette.wallText} fontSize={13} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 5. Bottom-Center: TimescaleDB Cylinder */}
          <g className={entClass("tsdb")} {...hit("tsdb")}>
            <g className="iso-ent-body">
              <g className="iso-seq-4">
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
              <g className="iso-seq-5">
                <IsoPrism prefix={uid} x0={126} y0={-206} x1={224} y1={-132} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={144} y0={-192} x1={206} y1={-146} z0={16} z1={36} r={6} tone={palette.hubCore} stroke={palette.ink} spec={palette.spec} highlight={0.5} topPatina={false} />
                    <IsoFaceText x={174} y={-168} z={36.2} plane="top-y" text="30d GRACE" fill={palette.coreText} fontSize={8} fontWeight={700} />
                  </g>
                </g>
                <IsoFaceText x={175} y={-132} z={8} plane="left" text="Cloud License" fill={palette.wallText} fontSize={12} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 7. Satellite Mid-Right: Hospital SIMRS */}
          <g className={entClass("simrs")} {...hit("simrs")}>
            <g className="iso-ent-body">
              <g className="iso-seq-5">
                <IsoPrism prefix={uid} x0={126} y0={-76} x1={224} y1={6} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={146} y0={-60} x1={204} y1={-12} z0={16} z1={38} r={6} tone={palette.lid} stroke={palette.ink} spec={palette.spec} topPatina={false} />
                    <IsoFaceText x={175} y={-36} z={38.2} plane="top-y" text="SIMRS" fill={palette.topText} fontSize={11} fontWeight={700} />
                  </g>
                </g>
                <IsoFaceText x={175} y={6} z={8} plane="left" text="Hospital SIMRS" fill={palette.wallText} fontSize={12} fontWeight={650} />
              </g>
            </g>
          </g>

          {/* 8. Satellite Bottom-Right: Rust Desktop Installer */}
          <g className={entClass("installer")} {...hit("installer")}>
            <g className="iso-ent-body">
              <g className="iso-seq-6">
                <IsoPrism prefix={uid} x0={126} y0={74} x1={224} y1={154} z0={0} z1={16} r={6} tone={palette.pad} stroke={palette.ink} spec={palette.spec} />
                <g className="iso-sub iso-sub-2">
                  <g className="iso-part-1">
                    <IsoPrism prefix={uid} x0={146} y0={90} x1={204} y1={134} z0={16} z1={36} r={5} tone={palette.sage} stroke={palette.ink} spec={palette.spec} topPatina={false} />
                    <IsoFaceText x={174} y={113} z={36.2} plane="top-y" text="RUST CLI" fill={palette.wallText} fontSize={8.2} fontWeight={700} />
                  </g>
                </g>
                <IsoFaceText x={175} y={154} z={8} plane="left" text="Installer" fill={palette.wallText} fontSize={12} fontWeight={650} />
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
                      <rect x={-pillW / 2} y={-8.5} width={pillW} height={17} rx={8.5} fill={fill} stroke="#fff" strokeWidth={1.35} />
                      <text x={0} y={0.5} fill="#fff" fontSize={8.2} fontWeight={700} textAnchor="middle" dominantBaseline="central" style={{ fontFamily: "var(--font-mono), ui-monospace, monospace" }}>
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

      {/* Synced Module Readout & Clean Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-border bg-background px-4 py-3.5">
        <div className="min-w-0 grow basis-60">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-foreground">{activeInfo.title}</span>
            <span className="font-mono text-[11px] text-brand-ink">{activeInfo.zone}</span>
          </div>
          <p className="mt-1 text-xs leading-[1.58] text-muted-foreground">{activeInfo.summary}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-4 rounded-full bg-brand" aria-hidden="true" />
            Live LAN vitals
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-0.5 w-4 border-t-2 border-dashed border-brand"
              aria-hidden="true"
            />
            Periodic sync
          </span>
        </div>
      </div>
    </div>
  )
}
