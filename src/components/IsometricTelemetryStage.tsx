"use client"

import { useEffect, useId, useMemo, useRef } from "react"
import {
  buildEcgPoints,
  easeBackOut,
  easeInOutCubic,
  easeOutCubic,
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
import { blockAt, DROP, isoAt } from "@/components/isometric/isoMotion"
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

const STAGE_ORDER: readonly TelemetryNodeId[] = ["device", "webhook", "inbox", "tsdb", "ws"]

// OS Visualized buoyant sequential build-up timings (viewport-triggered & on tab switch)
const BUILD_SPEC: Record<TelemetryNodeId, { delay: number; dur: number; lift: number }> = {
  webhook: { delay: blockAt(0), dur: DROP, lift: 84 },
  device: { delay: blockAt(1), dur: DROP, lift: 84 },
  inbox: { delay: blockAt(2), dur: DROP, lift: 96 },
  tsdb: { delay: blockAt(3), dur: DROP, lift: 84 },
  ws: { delay: blockAt(4), dur: DROP, lift: 84 },
}

// 80% arrival timestamp (`h[id] = delay + dur * 0.8`) matching OS Visualized `JR.goTo`
const LAND_80: Record<TelemetryNodeId, number> = {
  device: BUILD_SPEC.device.delay + BUILD_SPEC.device.dur * 0.8,
  webhook: BUILD_SPEC.webhook.delay + BUILD_SPEC.webhook.dur * 0.8,
  inbox: BUILD_SPEC.inbox.delay + BUILD_SPEC.inbox.dur * 0.8,
  tsdb: BUILD_SPEC.tsdb.delay + BUILD_SPEC.tsdb.dur * 0.8,
  ws: BUILD_SPEC.ws.delay + BUILD_SPEC.ws.dur * 0.8,
}

// Projected centers for isometric arrival ping rings
const RING_CENTERS: Record<TelemetryNodeId, readonly [number, number]> = {
  device: iso(-168, 42, 2),
  webhook: iso(0, -168, 2),
  inbox: iso(0, 0, 2),
  tsdb: iso(176, -28, 2),
  ws: iso(16, 174, 2),
}

const PIPES = {
  devToInbox: [
    [-110, 26, 10],
    [-58, 26, 10],
  ] as readonly Pt3[],
  webhookToInbox: [
    [0, -120, 10],
    [0, -58, 10],
  ] as readonly Pt3[],
  inboxToTsdb: [
    [58, -14, 10],
    [118, -14, 10],
  ] as readonly Pt3[],
  inboxToWs: [
    [14, 58, 10],
    [14, 124, 10],
  ] as readonly Pt3[],
  legacyBypass: [
    [-110, -2, 10],
    [-82, -2, 10],
    [-82, -168, 10],
    [-56, -168, 10],
  ] as readonly Pt3[],
  legacyToWs: [
    [56, -168, 10],
    [94, -168, 10],
    [94, 174, 10],
    [80, 174, 10],
  ] as readonly Pt3[],
}

type PipeKey = keyof typeof PIPES
const PIPE_KEYS: readonly PipeKey[] = [
  "devToInbox",
  "webhookToInbox",
  "inboxToTsdb",
  "inboxToWs",
  "legacyBypass",
  "legacyToWs",
]

const PIPE_ENDPOINTS: Record<PipeKey, readonly [TelemetryNodeId, TelemetryNodeId]> = {
  devToInbox: ["device", "inbox"],
  webhookToInbox: ["webhook", "inbox"],
  inboxToTsdb: ["inbox", "tsdb"],
  inboxToWs: ["inbox", "ws"],
  legacyBypass: ["device", "webhook"],
  legacyToWs: ["webhook", "ws"],
}

interface CamTransform {
  tx: number
  ty: number
  scale: number
}

// Gentle GPU-composited camera focus offsets (static SVG viewBox = zero SVG pattern re-rasterization!)
const PIPELINE_CAMS: Record<TelemetryNodeId, CamTransform> = {
  device: { tx: 3.4, ty: -1.1, scale: 1.06 },
  webhook: { tx: -1.9, ty: 3.2, scale: 1.06 },
  inbox: { tx: 0, ty: 0, scale: 1.01 },
  tsdb: { tx: -3.4, ty: -0.9, scale: 1.06 },
  ws: { tx: 1.8, ty: -3.4, scale: 1.06 },
}

const CUTOVER_CAM: CamTransform = { tx: 0, ty: 0, scale: 1 }

interface PipeTween {
  current: number
  from: number
  to: number
  startMs: number
  delayMs: number
  durMs: number
  settledAt: number
}

export function IsometricTelemetryStage({
  variant,
  selectedNodeId = "inbox",
  onSelectNode,
  routeMode = "shadow",
  paused = false,
  ariaLabel,
}: IsometricTelemetryStageProps): React.JSX.Element {
  const uid = useId().replace(/:/g, "")
  const camWrapRef = useRef<HTMLDivElement>(null)
  const ecgRef = useRef<SVGPolylineElement>(null)
  const wsBar1Ref = useRef<SVGPolylineElement>(null)
  const wsBar2Ref = useRef<SVGPolylineElement>(null)
  const cardWarmRef = useRef<SVGGElement>(null)
  const cardSandRef = useRef<SVGGElement>(null)
  const chipCapRef = useRef<SVGGElement>(null)
  const hubReactRef = useRef<SVGGElement>(null)
  const simrsCubeRef = useRef<SVGGElement>(null)
  const wsMonitorRef = useRef<SVGGElement>(null)
  const pktRefs = useRef<(SVGGElement | null)[]>([])

  const enterRefs = useRef<Record<TelemetryNodeId, SVGGElement | null>>({
    device: null,
    webhook: null,
    inbox: null,
    tsdb: null,
    ws: null,
  })
  const shadowRefs = useRef<Record<TelemetryNodeId, SVGGElement | null>>({
    device: null,
    webhook: null,
    inbox: null,
    tsdb: null,
    ws: null,
  })
  const pingRefs = useRef<Record<TelemetryNodeId, SVGPathElement | null>>({
    device: null,
    webhook: null,
    inbox: null,
    tsdb: null,
    ws: null,
  })
  const pipeRefs = useRef<Record<PipeKey, SVGGElement | null>>({
    devToInbox: null,
    webhookToInbox: null,
    inboxToTsdb: null,
    inboxToWs: null,
    legacyBypass: null,
    legacyToWs: null,
  })

  const stageIdx = Math.max(0, STAGE_ORDER.indexOf(selectedNodeId))
  const legacyActive = variant === "cutover" && (routeMode === "off" || routeMode === "shadow")
  const inboxActive = !(variant === "cutover" && routeMode === "off")

  const targetCam =
    variant === "cutover" ? CUTOVER_CAM : (PIPELINE_CAMS[selectedNodeId] ?? PIPELINE_CAMS.inbox)

  const camState = useRef<{
    current: CamTransform
    from: CamTransform
    to: CamTransform
    startMs: number
    durMs: number
    settled: boolean
  }>({
    current: { ...targetCam },
    from: { ...targetCam },
    to: { ...targetCam },
    startMs: 0,
    durMs: 540,
    settled: false,
  })

  useEffect(() => {
    const cs = camState.current
    cs.from = { ...cs.current }
    cs.to = { ...targetCam }
    cs.startMs = performance.now()
    cs.settled = false
  }, [targetCam])

  const pipeTargets = useMemo<Record<PipeKey, number>>(() => {
    if (variant === "cutover") {
      return {
        devToInbox: inboxActive ? 1 : 0,
        webhookToInbox: 0,
        inboxToTsdb: inboxActive ? 1 : 0,
        inboxToWs: inboxActive ? 1 : 0,
        legacyBypass: legacyActive ? 1 : 0,
        legacyToWs: legacyActive ? 1 : 0,
      }
    }
    return {
      devToInbox: 1,
      webhookToInbox: stageIdx >= 1 ? 1 : 0,
      inboxToTsdb: stageIdx >= 3 ? 1 : 0,
      inboxToWs: stageIdx >= 4 ? 1 : 0,
      legacyBypass: 0,
      legacyToWs: 0,
    }
  }, [variant, stageIdx, inboxActive, legacyActive])

  const buildWaveRef = useRef<{ startMs: number; active: boolean; variant: string }>({
    startMs: 0,
    active: false,
    variant,
  })

  const pipeAnimRef = useRef<Record<PipeKey, PipeTween>>({
    devToInbox: { current: 0, from: 0, to: 0, startMs: 0, delayMs: 0, durMs: 420, settledAt: 0 },
    webhookToInbox: { current: 0, from: 0, to: 0, startMs: 0, delayMs: 0, durMs: 420, settledAt: 0 },
    inboxToTsdb: { current: 0, from: 0, to: 0, startMs: 0, delayMs: 0, durMs: 420, settledAt: 0 },
    inboxToWs: { current: 0, from: 0, to: 0, startMs: 0, delayMs: 0, durMs: 420, settledAt: 0 },
    legacyBypass: { current: 0, from: 0, to: 0, startMs: 0, delayMs: 0, durMs: 420, settledAt: 0 },
    legacyToWs: { current: 0, from: 0, to: 0, startMs: 0, delayMs: 0, durMs: 420, settledAt: 0 },
  })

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

  // Snappy OS Visualized burst packet definitions (`TR = 175 px/sec`, clean dwell, target ping)
  const packetSpecs = useMemo(() => {
    if (variant === "cutover") {
      return [
        {
          id: "c-dev",
          pipe: "devToInbox" as PipeKey,
          target: "inbox" as TelemetryNodeId,
          path: measured.devToInbox,
          speedPx: 175,
          cycleSec: 2.2,
          delaySec: 0.08,
          label: "HR 96",
          kind: "accent" as const,
          enabled: inboxActive,
        },
        {
          id: "c-tsdb",
          pipe: "inboxToTsdb" as PipeKey,
          target: "tsdb" as TelemetryNodeId,
          path: measured.inboxToTsdb,
          speedPx: 172,
          cycleSec: 2.5,
          delaySec: 0.55,
          label: "",
          kind: "data" as const,
          enabled: inboxActive,
        },
        {
          id: "c-ws",
          pipe: "inboxToWs" as PipeKey,
          target: "ws" as TelemetryNodeId,
          path: measured.inboxToWs,
          speedPx: routeMode === "shadow" ? 162 : 178,
          cycleSec: 2.3,
          delaySec: 0.9,
          label: routeMode === "shadow" ? "SHDW" : "WS",
          kind: routeMode === "shadow" ? ("data" as const) : ("ok" as const),
          enabled: inboxActive,
        },
        {
          id: "c-leg1",
          pipe: "legacyBypass" as PipeKey,
          target: "webhook" as TelemetryNodeId,
          path: measured.legacyBypass,
          speedPx: 180,
          cycleSec: 2.7,
          delaySec: 0.15,
          label: routeMode === "off" ? "AMQP" : "OLD",
          kind: "legacy" as const,
          enabled: legacyActive,
        },
        {
          id: "c-leg2",
          pipe: "legacyToWs" as PipeKey,
          target: "ws" as TelemetryNodeId,
          path: measured.legacyToWs,
          speedPx: 185,
          cycleSec: 2.7,
          delaySec: 1.05,
          label: "",
          kind: "legacy" as const,
          enabled: legacyActive,
        },
      ]
    }

    return [
      {
        id: "p-dev",
        pipe: "devToInbox" as PipeKey,
        target: "inbox" as TelemetryNodeId,
        path: measured.devToInbox,
        speedPx: 175,
        cycleSec: 2.25,
        delaySec: 0.05,
        label: selectedNodeId === "device" ? "HR 96" : "",
        kind: "accent" as const,
        enabled: true,
      },
      {
        id: "p-wh",
        pipe: "webhookToInbox" as PipeKey,
        target: "inbox" as TelemetryNodeId,
        path: measured.webhookToInbox,
        speedPx: 175,
        cycleSec: 2.45,
        delaySec: 0.65,
        label: selectedNodeId === "webhook" || selectedNodeId === "inbox" ? "LOCK" : "",
        kind: "accent" as const,
        enabled: stageIdx >= 1,
      },
      {
        id: "p-tsdb",
        pipe: "inboxToTsdb" as PipeKey,
        target: "tsdb" as TelemetryNodeId,
        path: measured.inboxToTsdb,
        speedPx: 172,
        cycleSec: 2.4,
        delaySec: 0.35,
        label: selectedNodeId === "tsdb" ? "5m OK" : "",
        kind: "data" as const,
        enabled: stageIdx >= 3,
      },
      {
        id: "p-ws",
        pipe: "inboxToWs" as PipeKey,
        target: "ws" as TelemetryNodeId,
        path: measured.inboxToWs,
        speedPx: 178,
        cycleSec: 2.35,
        delaySec: 0.48,
        label: selectedNodeId === "ws" ? "WS" : "",
        kind: "ok" as const,
        enabled: stageIdx >= 4,
      },
    ]
  }, [variant, routeMode, selectedNodeId, stageIdx, inboxActive, legacyActive, measured])

  const specsRef = useRef(packetSpecs)
  specsRef.current = packetSpecs
  const focusStateRef = useRef({ variant, selectedNodeId, routeMode, stageIdx })
  focusStateRef.current = { variant, selectedNodeId, routeMode, stageIdx }

  const triggerKey = `${variant}:${selectedNodeId}:${routeMode}`

  const { hostRef, isDark, reducedMotion, entered } = useIsoAnimation(
    (simTime) => {
      const now = performance.now()
      const bw = buildWaveRef.current

      // 1. OS Visualized Buoyant Drop-In Wave (decoupled easeOutCubic opacity + easeBackOut lift, 1:1 shadow sync)
      if (!entered && !reducedMotion) {
        for (const id of STAGE_ORDER) {
          const el = enterRefs.current[id]
          const sh = shadowRefs.current[id]
          if (el) el.setAttribute("opacity", "0")
          if (sh) sh.setAttribute("opacity", "0")
        }
      } else if (bw.active) {
        let allDone = true
        for (const id of STAGE_ORDER) {
          const spec = BUILD_SPEC[id]
          const el = enterRefs.current[id]
          const sh = shadowRefs.current[id]
          const a = reducedMotion ? 1 : Math.min(1, Math.max(0, (now - bw.startMs - spec.delay) / spec.dur))
          if (a < 1) allDone = false
          const op = easeOutCubic(a)
          const lift = (1 - easeBackOut(a)) * spec.lift
          const tr = Math.abs(lift) > 0.05 ? `translate(0 ${(-lift).toFixed(2)})` : ""
          const opStr = op.toFixed(3)
          if (el) {
            el.setAttribute("opacity", opStr)
            if (tr) el.setAttribute("transform", tr)
            else el.removeAttribute("transform")
          }
          if (sh) {
            sh.setAttribute("opacity", opStr)
            if (tr) sh.setAttribute("transform", tr)
            else sh.removeAttribute("transform")
          }
        }
        if (allDone) bw.active = false
      }

      // 2. Pure GPU-composited camera glide (ZERO viewBox mutation, ZERO SVG pattern re-rasterization!)
      const wrap = camWrapRef.current
      if (wrap) {
        const cs = camState.current
        if (!cs.settled) {
          const rawT = reducedMotion ? 1 : Math.min(1, Math.max(0, (now - cs.startMs) / cs.durMs))
          const e = easeInOutCubic(rawT)
          cs.current = {
            tx: lerp(cs.from.tx, cs.to.tx, e),
            ty: lerp(cs.from.ty, cs.to.ty, e),
            scale: lerp(cs.from.scale, cs.to.scale, e),
          }
          wrap.style.transform = `translate3d(${cs.current.tx.toFixed(2)}%, ${cs.current.ty.toFixed(2)}%, 0) scale(${cs.current.scale.toFixed(4)})`
          if (rawT >= 1) cs.settled = true
        }
      }

      // 3. Causal Progressive Pipe Drawing (waits until endpoint islands are 80% landed during build-up!)
      const anims = pipeAnimRef.current
      for (const key of PIPE_KEYS) {
        const tw = anims[key]
        if (!entered && !reducedMotion) {
          tw.current = 0
        } else if (reducedMotion) {
          tw.current = tw.to
          tw.settledAt = 0
        } else if (Math.abs(tw.current - tw.to) > 0.001) {
          const elapsed = now - tw.startMs - tw.delayMs
          if (elapsed <= 0) {
            tw.current = tw.from
          } else {
            const u = Math.min(1, elapsed / tw.durMs)
            tw.current = lerp(tw.from, tw.to, easeInOutCubic(u))
            if (u >= 1) {
              tw.current = tw.to
              if (tw.to >= 0.99 && tw.settledAt === 0) tw.settledAt = now
            }
          }
        } else {
          tw.current = tw.to
          if (tw.to >= 0.99 && tw.settledAt === 0) tw.settledAt = now
        }
        setPipeDrawProgress(pipeRefs.current[key], measured[key], tw.current)
      }

      // 4. Live 60fps Bed 4 ECG & Nurses vital bars
      if (ecgRef.current) {
        ecgRef.current.setAttribute("points", buildEcgPoints(-153.2, 8, 36, 36, simTime))
      }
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

      // 5. Snappy 175 px/s Burst Packets + Reactive Arrival Ping Rings & Hardware Hit-Bumps
      const specs = specsRef.current
      const arrivalByNode: Record<TelemetryNodeId, number> = {
        device: -1,
        webhook: -1,
        inbox: -1,
        tsdb: -1,
        ws: -1,
      }

      for (let i = 0; i < specs.length; i++) {
        const node = pktRefs.current[i]
        const sp = specs[i]
        if (!node) continue
        const tw = anims[sp.pipe]
        // Strict causal settle gate: packets wait 120ms after pipe finishes drawing
        const pipeReady =
          entered && tw.current >= 0.98 && (reducedMotion || now - tw.settledAt >= 120)
        if (!sp.enabled || !pipeReady) {
          node.setAttribute("opacity", "0")
          continue
        }
        const s = sampleBurstPath(sp.path, simTime, sp.speedPx, sp.cycleSec, sp.delaySec, 14, 0.62)
        if (s.traveling && s.alpha > 0.002) {
          node.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)
          node.setAttribute("opacity", s.alpha.toFixed(3))
        } else {
          node.setAttribute("opacity", "0")
        }
        if (s.arriveT >= 0 && !reducedMotion) {
          const prev = arrivalByNode[sp.target]
          if (prev < 0 || s.arriveT < prev) arrivalByNode[sp.target] = s.arriveT
        }
      }

      // Update reactive perimeter ping rings around each island on packet impact
      for (const id of STAGE_ORDER) {
        const [cx, cy] = RING_CENTERS[id]
        updatePingRing(pingRefs.current[id], cx, cy, arrivalByNode[id])
      }

      // Reactive hit-bump envelope: sharp tactile pop on arrival (`0..0.38s` of ping window)
      const hitBump = (arriveT: number, amp: number) => {
        if (arriveT < 0 || arriveT > 0.65 || reducedMotion) return 0
        const u = arriveT / 0.65
        const env = u < 0.28 ? easeOutCubic(u / 0.28) : 1 - easeInOutCubic((u - 0.28) / 0.72)
        return -env * amp
      }

      // Bed 4 ICU calm alternating HR/SpO2 upright cards (OS Visualized P1/P2 turn-taking)
      const beat = (phase: number) => {
        const p = ((phase % 1) + 1) % 1
        if (p >= 0.44) return 0
        const half = p < 0.22 ? p / 0.22 : (0.44 - p) / 0.22
        return easeInOutCubic(half)
      }
      const fs = focusStateRef.current
      if (cardWarmRef.current && cardSandRef.current) {
        const amp = reducedMotion
          ? 0
          : fs.variant === "pipeline" && fs.selectedNodeId === "device"
            ? 5.5
            : 2.2
        const y1 = -beat(simTime * 0.34) * amp
        const y2 = -beat(simTime * 0.34 + 0.5) * amp
        cardWarmRef.current.setAttribute("transform", y1 ? `translate(0 ${y1.toFixed(2)})` : "")
        cardSandRef.current.setAttribute("transform", y2 ? `translate(0 ${y2.toFixed(2)})` : "")
      }

      // Reactive hardware bumps directly triggered by packet impact (`arrive()`)!
      if (hubReactRef.current) {
        const yh = hitBump(arrivalByNode.inbox, 3.2)
        hubReactRef.current.setAttribute("transform", yh ? `translate(0 ${yh.toFixed(2)})` : "")
      }
      if (chipCapRef.current) {
        const yc =
          hitBump(arrivalByNode.webhook, 3.0) ||
          (!reducedMotion && fs.variant === "pipeline" && fs.selectedNodeId === "webhook"
            ? -beat(simTime * 0.4 + 0.35) * 2.2
            : 0)
        chipCapRef.current.setAttribute("transform", yc ? `translate(0 ${yc.toFixed(2)})` : "")
      }
      if (simrsCubeRef.current) {
        const ys = hitBump(arrivalByNode.tsdb, 4.2)
        simrsCubeRef.current.setAttribute("transform", ys ? `translate(0 ${ys.toFixed(2)})` : "")
      }
      if (wsMonitorRef.current) {
        const yw = hitBump(arrivalByNode.ws, 3.4)
        wsMonitorRef.current.setAttribute("transform", yw ? `translate(0 ${yw.toFixed(2)})` : "")
      }
    },
    paused,
    0.05,
    triggerKey,
  )

  // Trigger OS Visualized sequential drop-in wave when scrolling into view OR switching Tab 1 <-> Tab 2
  useEffect(() => {
    if (!entered) return
    const now = performance.now()
    const bw = buildWaveRef.current
    const isFreshBuild = bw.startMs === 0 || bw.variant !== variant
    if (isFreshBuild) {
      bw.startMs = now
      bw.active = true
      bw.variant = variant
      // Reset all pipes cleanly so links wait until endpoint islands reach 80% landed!
      const anims = pipeAnimRef.current
      for (const key of PIPE_KEYS) {
        const tw = anims[key]
        tw.current = 0
        tw.from = 0
        tw.to = 0
        tw.settledAt = 0
        setPipeDrawProgress(pipeRefs.current[key], measured[key], 0)
      }
    }
  }, [entered, variant, measured])

  // Schedule causal progressive pipe draw (respects 80% endpoint arrival during build-up wave!)
  useEffect(() => {
    if (!entered) return
    const now = performance.now()
    const bw = buildWaveRef.current
    const inBuild = bw.active && now - bw.startMs < 1200
    const anims = pipeAnimRef.current
    const stepDelays = [0, 80, 145, 195]
    let seq = 0

    for (const key of PIPE_KEYS) {
      const tw = anims[key]
      const nextTarget = pipeTargets[key]
      if (Math.abs(tw.to - nextTarget) > 0.001 || (inBuild && nextTarget > 0 && tw.current < 0.01)) {
        tw.from = tw.current
        tw.to = nextTarget
        tw.startMs = now
        if (nextTarget > tw.from) {
          tw.settledAt = 0
          if (inBuild) {
            const [fromId, toId] = PIPE_ENDPOINTS[key]
            const readyAt = bw.startMs + Math.max(LAND_80[fromId], LAND_80[toId]) + 45 + seq * 75
            tw.delayMs = Math.max(0, readyAt - now)
            tw.durMs = 420
          } else {
            tw.delayMs = stepDelays[Math.min(seq, stepDelays.length - 1)]
            tw.durMs = 360
          }
          seq++
        } else {
          tw.delayMs = 0
          tw.durMs = 220
          tw.settledAt = 0
        }
      }
    }
  }, [entered, pipeTargets, variant])

  const palette = getIsoPalette(isDark)

  // 3-tier composite-only focus hierarchy (Lead 1.0/-7px, Traversed 0.78/0px, Pending 0.34/+2px)
  const entClass = (id: TelemetryNodeId) => {
    if (variant === "cutover") {
      if (routeMode === "off") {
        if (id === "webhook") return "iso-ent iso-ent-active"
        if (id === "device" || id === "ws") return "iso-ent iso-ent-traversed"
        return "iso-ent iso-ent-dim"
      }
      if (routeMode === "shadow") {
        if (id === "inbox") return "iso-ent iso-ent-active"
        return "iso-ent iso-ent-traversed"
      }
      if (id === "ws") return "iso-ent iso-ent-active"
      if (id === "webhook") return "iso-ent iso-ent-dim"
      return "iso-ent iso-ent-traversed"
    }

    const idx = STAGE_ORDER.indexOf(id)
    if (idx === stageIdx) return "iso-ent iso-ent-active"
    if (idx < stageIdx) return "iso-ent iso-ent-traversed"
    return "iso-ent iso-ent-dim"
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

  return (
    <div
      ref={hostRef}
      className="relative overflow-hidden rounded-[14px] border border-border bg-background"
    >
      <div className="iso-stage-mask overflow-hidden">
        <div
          ref={camWrapRef}
          className="w-full"
          style={{ transformOrigin: "50% 50%", willChange: "transform" }}
        >
          <svg
            viewBox="-316 -206 632 384"
            className="block h-auto w-full select-none"
            style={{ aspectRatio: "16 / 9.6" }}
            role="img"
            aria-label={ariaLabel}
          >
            <IsoDefs prefix={uid} palette={palette} />

            {/* 1. Isometric Drafting Paper Grid + ASCII '+' intersection reticles */}
            <rect
              x="-1200"
              y="-700"
              width="2400"
              height="1400"
              fill={`url(#${uid}-grid)`}
              mask={`url(#${uid}-grid-mask)`}
            />

            {/* 2. Synced Zero-Blur Floor Shadows + Reactive Arrival Ping Rings */}
            <g>
              <g ref={(el) => { shadowRefs.current.webhook = el }}>
                <IsoRoundedShadow prefix={uid} palette={palette} x0={-58} y0={-216} x1={58} y1={-120} r={8} />
              </g>
              <g ref={(el) => { shadowRefs.current.device = el }}>
                <IsoRoundedShadow prefix={uid} palette={palette} x0={-226} y0={-8} x1={-110} y1={92} r={8} />
              </g>
              <g ref={(el) => { shadowRefs.current.inbox = el }}>
                <IsoRoundedShadow prefix={uid} palette={palette} x0={-58} y0={-58} x1={58} y1={58} r={9} />
              </g>
              <g ref={(el) => { shadowRefs.current.tsdb = el }}>
                <IsoRoundedShadow prefix={uid} palette={palette} x0={118} y0={-80} x1={234} y1={24} r={8} />
              </g>
              <g ref={(el) => { shadowRefs.current.ws = el }}>
                <IsoRoundedShadow prefix={uid} palette={palette} x0={-48} y0={124} x1={80} y1={224} r={8} />
              </g>

              {/* Reactive Arrival Ping Rings (fire on packet impact!) */}
              <IsoPingRing ringRef={(el) => { pingRefs.current.device = el }} x0={-226} y0={-8} x1={-110} y1={92} r={8} stroke={palette.accent} />
              <IsoPingRing ringRef={(el) => { pingRefs.current.webhook = el }} x0={-50} y0={-208} x1={50} y1={-128} r={8} stroke={palette.legacyHi} />
              <IsoPingRing ringRef={(el) => { pingRefs.current.inbox = el }} x0={-58} y0={-58} x1={58} y1={58} r={9} stroke={palette.accent} />
              <IsoPingRing ringRef={(el) => { pingRefs.current.tsdb = el }} x0={118} y0={-80} x1={234} y1={24} r={8} stroke={palette.dataPill} />
              <IsoPingRing ringRef={(el) => { pingRefs.current.ws = el }} x0={-48} y0={124} x1={80} y1={224} r={8} stroke={palette.okPill} />
            </g>

            {/* 3. Progressive Geometric Polyline Copper & Gate Connectors */}
            <g>
              {variant === "cutover" && (
                <>
                  <IsoPipe
                    pipeRef={(el) => {
                      pipeRefs.current.legacyBypass = el
                    }}
                    pts3D={PIPES.legacyBypass}
                    palette={palette}
                    kind={routeMode === "shadow" ? "gate" : "legacy"}
                    active={legacyActive}
                    paused={paused}
                    progressive
                  />
                  <IsoPipe
                    pipeRef={(el) => {
                      pipeRefs.current.legacyToWs = el
                    }}
                    pts3D={PIPES.legacyToWs}
                    palette={palette}
                    kind={routeMode === "shadow" ? "gate" : "legacy"}
                    active={legacyActive}
                    paused={paused}
                    progressive
                  />
                </>
              )}
              {variant === "pipeline" && (
                <IsoPipe
                  pipeRef={(el) => {
                    pipeRefs.current.webhookToInbox = el
                  }}
                  pts3D={PIPES.webhookToInbox}
                  palette={palette}
                  kind="wire"
                  active={stageIdx >= 1}
                  paused={paused}
                  progressive
                />
              )}
              <IsoPipe
                pipeRef={(el) => {
                  pipeRefs.current.devToInbox = el
                }}
                pts3D={PIPES.devToInbox}
                palette={palette}
                kind="wire"
                active={inboxActive}
                paused={paused}
                progressive
              />
              <IsoPipe
                pipeRef={(el) => {
                  pipeRefs.current.inboxToTsdb = el
                }}
                pts3D={PIPES.inboxToTsdb}
                palette={palette}
                kind="wire"
                active={variant === "cutover" ? inboxActive : stageIdx >= 3}
                paused={paused}
                progressive
              />
              <IsoPipe
                pipeRef={(el) => {
                  pipeRefs.current.inboxToWs = el
                }}
                pts3D={PIPES.inboxToWs}
                palette={palette}
                kind={variant === "cutover" && routeMode === "shadow" ? "gate" : "wire"}
                active={variant === "cutover" ? inboxActive : stageIdx >= 4}
                paused={paused}
                progressive
              />
            </g>

            {/* 4. Top Island: Webhook Chip (Pipeline) OR Legacy AMQP Chip (Cutover) */}
            <g ref={(el) => { enterRefs.current.webhook = el }} {...isoAt(BUILD_SPEC.webhook.delay)}>
              <g className={entClass("webhook")} {...hit("webhook", "Webhook receiver")}>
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
                    topPatina={false}
                  />
                  {[-184, -168, -152].map((ly, idx) => {
                    const [px, py] = iso(48.3, ly, 11)
                    return (
                      <circle
                        key={ly}
                        cx={px}
                        cy={py}
                        r={1.55}
                        fill={palette.screenGlow}
                        className={`iso-pip-${idx} ${paused ? "signal-flow-paused" : ""}`}
                      />
                    )
                  })}
                  <g ref={chipCapRef}>
                    <g className="iso-sub iso-sub-2">
                      <IsoPrism
                        prefix={uid}
                        x0={-37}
                        y0={-201}
                        x1={37}
                        y1={-135}
                        z0={18}
                        z1={28}
                        r={6}
                        tone={palette.chipLid}
                        stroke={palette.ink}
                        spec={palette.spec}
                        highlight={0.78}
                        topPatina={false}
                      />
                      <IsoFaceText
                        x={0}
                        y={-168}
                        z={28.2}
                        plane="top-y"
                        text={variant === "cutover" ? "LEGACY" : "WEBHOOK"}
                        fill={palette.topText}
                        fontSize={9}
                        fontWeight={700}
                        letterSpacing={0.3}
                      />
                    </g>
                  </g>
                </g>
              </g>
            </g>

            {/* 5. Left Island: Bed 4 Bedside Monitor + Live ECG + Alternating Vitals Cards */}
            <g ref={(el) => { enterRefs.current.device = el }} {...isoAt(BUILD_SPEC.device.delay)}>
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
                  <g ref={cardWarmRef}>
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
                      topPatina={false}
                    />
                  </g>
                  <g ref={cardSandRef}>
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
                      topPatina={false}
                    />
                  </g>
                  <g className="iso-sub iso-sub-1">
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
                      topPatina={false}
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
                  </g>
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
            </g>

            {/* 6. Center Flagship Hub: 3-Tier Rounded INBOX / SKIP LOCKED */}
            <g ref={(el) => { enterRefs.current.inbox = el }} {...isoAt(BUILD_SPEC.inbox.delay)}>
              <g className={entClass("inbox")} {...hit("inbox", "Transactional inbox")}>
                <g className="iso-ent-body">
                  <g ref={hubReactRef}>
                    <IsoLayeredHub
                      prefix={uid}
                      cx={0}
                      cy={0}
                      halfW={46}
                      halfD={46}
                      topText="INBOX"
                      coreText="SKIP LOCKED"
                      palette={palette}
                      paused={paused}
                    />
                  </g>
                </g>
              </g>
            </g>

            {/* 7. Right Island: TimescaleDB Cylinder + SIMRS 5m Sync */}
            <g ref={(el) => { enterRefs.current.tsdb = el }} {...isoAt(BUILD_SPEC.tsdb.delay)}>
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
                    paused={paused}
                  />
                  <g ref={simrsCubeRef}>
                    <g className="iso-sub iso-sub-2">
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
                        topPatina={false}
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
                    </g>
                  </g>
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
            </g>

            {/* 8. Bottom Island: WebSocket Gateway & Nurses Live Screen */}
            <g ref={(el) => { enterRefs.current.ws = el }} {...isoAt(BUILD_SPEC.ws.delay)}>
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
                  <g ref={wsMonitorRef}>
                    <g className="iso-sub iso-sub-1">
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
                        topPatina={false}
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
                      {(() => {
                        const [bx, by] = iso(38, 162.8, 59)
                        return (
                          <circle
                            cx={bx}
                            cy={by}
                            r={2.1}
                            fill={palette.screenOk}
                            className={`iso-pip-0 ${paused ? "signal-flow-paused" : ""}`}
                          />
                        )
                      })()}
                    </g>
                  </g>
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
            </g>

            {/* 9. 60fps Snappy Burst Packets (175 px/s, zero React re-renders) */}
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
      </div>
    </div>
  )
}
