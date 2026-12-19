"use client"

import { useTheme } from "next-themes"
import { useEffect, useRef, useState } from "react"

export interface PipelineAsciiConduitProps {
  activeStage: number
  onSelectStage: (index: number) => void
}

interface ConduitMote {
  x: number
  y: number
  vx: number
  phase: number
  glyph: string
  brand: boolean
}

const NODE_POSITIONS = [0.167, 0.5, 0.833] as const
const NODE_LABELS = ["01 LAN", "02 LOCK", "03 SIMRS"] as const
const GLYPHS = [".", ":", "+", "*", "·"] as const

function makeSeeded(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

const MOTES: readonly ConduitMote[] = (() => {
  const rand = makeSeeded(202604)
  return Array.from({ length: 38 }, () => ({
    x: rand(),
    y: 0.14 + rand() * 0.72,
    vx: 0.012 + rand() * 0.022,
    phase: rand() * Math.PI * 2,
    glyph: GLYPHS[Math.floor(rand() * GLYPHS.length)],
    brand: rand() < 0.28,
  }))
})()

export function PipelineAsciiConduit({
  activeStage,
  onSelectStage,
}: PipelineAsciiConduitProps): React.JSX.Element {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hoverXRef = useRef(-1)
  const simTimeRef = useRef(0.65)
  const drawRef = useRef<(() => void) | null>(null)
  const activeStageRef = useRef(activeStage)
  activeStageRef.current = activeStage

  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    setMounted(true)
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  const isDark = mounted ? resolvedTheme !== "light" : true
  const isDarkRef = useRef(isDark)
  isDarkRef.current = isDark

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let cssW = 0
    let cssH = 0
    let dpr = 1

    const resize = () => {
      const rect = wrap.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      cssW = rect.width
      cssH = rect.height
      const w = Math.round(cssW * dpr)
      const h = Math.round(cssH * dpr)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
    }

    const draw = (t: number) => {
      if (!cssW || !cssH) resize()
      if (!cssW || !cssH) return

      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.save()
      ctx.scale(dpr, dpr)

      const dark = isDarkRef.current
      const ink = dark ? "rgba(240,237,230," : "rgba(24,23,21,"
      const brand = dark ? "rgba(230,90,53," : "rgba(196,62,28,"
      const bgFill = dark ? "#161513" : "#f7f5f0"
      const hoverX = hoverXRef.current
      const stage = activeStageRef.current

      // 1. Hero-inspired drifting observatory ASCII motes (calm, recessed)
      ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, monospace"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"

      for (let i = 0; i < MOTES.length; i++) {
        const m = MOTES[i]
        const mx = ((m.x + t * m.vx) % 1) * cssW
        const my = (m.y + Math.sin(t * 1.35 + m.phase) * 0.08) * cssH
        const nearHover = hoverX >= 0 ? Math.max(0, 1 - Math.abs(mx / cssW - hoverX) * 5.2) : 0
        const twinkle = 0.14 + 0.12 * Math.sin(t * 2.0 + m.phase)
        const alpha = Math.min(0.85, twinkle + nearHover * 0.45)
        ctx.fillStyle = `${m.brand || nearHover > 0.35 ? brand : ink}${alpha.toFixed(2)})`
        ctx.fillText(m.glyph, mx, my)
      }

      // 2. Calibrated horizontal ASCII signal rail connecting [01] -> [02] -> [03]
      const cy = cssH * 0.5
      const railStart = Math.max(20, cssW * 0.05)
      const railEnd = cssW - railStart
      const railSpan = Math.max(1, railEnd - railStart)
      const stepPx = cssW < 480 ? 10 : 12

      // Snappy burst sweep (~175 px/s travel + quiet dwell matching OS Visualized cadence)
      const travelSec = Math.max(1.2, railSpan / 175)
      const cycleSec = travelSec + 0.9
      const phaseSec = (t % cycleSec)
      const traveling = !reducedMotion && phaseSec <= travelSec
      const pktX = traveling ? railStart + (phaseSec / travelSec) * railSpan : -100

      for (let x = railStart; x <= railEnd; x += stepPx) {
        const distPkt = traveling ? Math.abs(x - pktX) : 999
        const isLead = distPkt < 14
        const isTrail = traveling && x < pktX && pktX - x < 68
        const normX = x / cssW
        const inActiveZone = Math.abs(normX - NODE_POSITIONS[stage]) < 0.165
        const ch = isLead ? "+" : isTrail ? ":" : "·"
        const alpha = isLead ? 0.96 : isTrail ? 0.54 : inActiveZone ? 0.36 : 0.18
        ctx.fillStyle = `${isLead || isTrail ? brand : ink}${alpha.toFixed(2)})`
        ctx.fillText(ch, x, cy)
      }

      // 3. Three calibrated stage nodes ([01 LAN], [02 LOCK], [03 SIMRS]) with arrival spark
      const compact = cssW < 460
      const boxW = compact ? 58 : 74
      const boxH = 22
      ctx.font = `700 ${compact ? 9.5 : 10.5}px ui-monospace, SFMono-Regular, Menlo, monospace`

      for (let i = 0; i < NODE_POSITIONS.length; i++) {
        const x = NODE_POSITIONS[i] * cssW
        const hit = traveling && Math.abs(pktX - x) < 26
        const active = stage === i
        const lit = active || hit

        ctx.fillStyle = bgFill
        ctx.fillRect(x - boxW / 2, cy - boxH / 2, boxW, boxH)

        ctx.strokeStyle = `${lit ? brand : ink}${active ? "0.82" : hit ? "0.68" : "0.24"})`
        ctx.lineWidth = active ? 1.25 : 1
        ctx.strokeRect(x - boxW / 2 + 0.5, cy - boxH / 2 + 0.5, boxW - 1, boxH - 1)

        ctx.fillStyle = `${lit ? brand : ink}${lit ? "0.96" : "0.76"})`
        ctx.fillText(NODE_LABELS[i], x, cy + 0.5)
      }

      ctx.restore()
    }

    resize()
    drawRef.current = () => draw(simTimeRef.current)
    const ro = new ResizeObserver(() => {
      resize()
      draw(simTimeRef.current)
    })
    ro.observe(wrap)

    draw(simTimeRef.current)

    if (reducedMotion) {
      return () => {
        drawRef.current = null
        ro.disconnect()
      }
    }

    let inView = true
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true
      },
      { threshold: 0.05 },
    )
    io.observe(wrap)

    let rafId = 0
    let lastNow = performance.now()
    let lastPaint = 0

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick)
      if (!inView || document.hidden) {
        lastNow = now
        return
      }
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000))
      lastNow = now
      simTimeRef.current += dt

      // 30fps calm cadence (60fps while pointer interacts) keeps CPU minimal
      const interval = hoverXRef.current >= 0 ? 16 : 32
      if (now - lastPaint >= interval) {
        lastPaint = now
        draw(simTimeRef.current)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      drawRef.current = null
      cancelAnimationFrame(rafId)
      io.disconnect()
      ro.disconnect()
    }
  }, [reducedMotion, isDark])

  // Redraw immediately when activeStage changes while paused or under reduced motion
  useEffect(() => {
    drawRef.current?.()
  }, [activeStage])

  return (
    <div
      ref={wrapRef}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        hoverXRef.current = (e.clientX - r.left) / Math.max(1, r.width)
      }}
      onPointerLeave={() => {
        hoverXRef.current = -1
      }}
      className="relative h-[54px] w-full overflow-hidden rounded-[12px] border border-border bg-background"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none block h-full w-full"
      />

      {/* 4 quiet Coastal Observatory ASCII corner reticles */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-2 top-1 select-none font-mono text-[11px] leading-none text-muted-foreground opacity-45"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-1 select-none font-mono text-[11px] leading-none text-muted-foreground opacity-45"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 left-2 select-none font-mono text-[11px] leading-none text-muted-foreground opacity-45"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 right-2 select-none font-mono text-[11px] leading-none text-muted-foreground opacity-45"
      >
        +
      </span>

      {/* Keyboard & click targets aligned directly over the 3 conduit nodes */}
      <div className="absolute inset-0 grid grid-cols-3" role="tablist" aria-label="Hospital telemetry pipeline stages">
        {NODE_LABELS.map((label, idx) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={activeStage === idx}
            aria-label={`Highlight stage ${label}`}
            onClick={() => onSelectStage(idx)}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") onSelectStage(idx)
            }}
            className="h-full w-full cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
          />
        ))}
      </div>
    </div>
  )
}
