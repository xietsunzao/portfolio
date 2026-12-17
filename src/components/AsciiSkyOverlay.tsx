"use client"

import { useTheme } from "next-themes"
import { useEffect, useRef } from "react"

export interface AsciiSkyOverlayProps {
  compact?: boolean
  className?: string
}

interface Comet {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  len: number
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
// Ordered density ramp from faint speck to dense ASCII sweep & starburst head.
const SKY_GLYPHS = [" ", ".", ":", "+", "*", "#", "%", "@", "✦"] as const

function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2246822519)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function easeOutStrong(t: number): number {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)
}

/**
 * Transparent Canvas 2D ASCII sky overlay + signature diagonal ASCII Bayer-dither
 * theme-switch sweep across the Coastal Observatory & Lantern Pier scenes.
 * - Pre-baked transparent glyph atlas in Martian Mono
 * - Calm 24fps ambient sky (twinkling stars, diagonal comets, side mist, subtle pointer wake)
 * - Automatic 60fps 520ms interruptible ASCII wavefront sweep when switching Dark <-> Paper
 * - IntersectionObserver offscreen pause & full prefers-reduced-motion static fallback.
 */
export function AsciiSkyOverlay({
  compact = false,
  className = "",
}: AsciiSkyOverlayProps): React.JSX.Element {
  const { resolvedTheme } = useTheme()
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const themeDarkRef = useRef<boolean>(resolvedTheme !== "light")
  const atlasRebuildRef = useRef<(() => void) | null>(null)
  const triggerSweepRef = useRef<((toDark: boolean) => void) | null>(null)

  useEffect(() => {
    const nextDark = resolvedTheme !== "light"
    if (themeDarkRef.current !== nextDark) {
      themeDarkRef.current = nextDark
      atlasRebuildRef.current?.()
      triggerSweepRef.current?.(nextDark)
    }
  }, [resolvedTheme])

  useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    if (!host || !canvas) return
    const ctx = canvas.getContext("2d", { alpha: true })
    if (!ctx) return

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches

    let width = 0
    let height = 0
    let dpr = 1
    let cw = 10
    let ch = 14
    let cols = 0
    let rows = 0
    let ox = 0
    let oy = 0
    let atlas: HTMLCanvasElement | null = null
    let inView = true
    let pointerX = -999
    let pointerY = -999
    let pointerEnergy = 0

    // Interruptible radial ASCII theme-switch wavefront expanding from the toggle switch
    let sweepActive = false
    let sweepElapsed = 0
    const sweepDuration = 0.82
    let sweepOriginX = 0.84
    let sweepOriginY = 0.08
    let sweepSeed = 1

    const comets: Comet[] = [
      {
        x: 0.88,
        y: 0.14,
        vx: -0.14,
        vy: 0.085,
        life: 0.45,
        maxLife: 1.65,
        len: 0.145,
      },
    ]
    let nextCometAt = 3.2

    const buildAtlas = () => {
      const isDark = themeDarkRef.current
      const primaryInk = isDark ? "rgba(244, 240, 230, 0.92)" : "rgba(36, 34, 31, 0.76)"
      const softInk = isDark ? "rgba(218, 212, 198, 0.36)" : "rgba(72, 68, 60, 0.22)"
      const vermilion = isDark ? "rgba(240, 105, 68, 0.96)" : "rgba(217, 75, 39, 0.92)"

      const cellCss = compact ? 14 : 13
      const fontPx = Math.round(cellCss * 0.88 * dpr)
      const cs = getComputedStyle(host)
      const monoVar = cs.getPropertyValue("--font-mono").trim()
      const family = monoVar ? `${monoVar}, ui-monospace, monospace` : "ui-monospace, monospace"
      const font = `500 ${fontPx}px ${family}`

      const probe = document.createElement("canvas").getContext("2d")
      if (!probe) return
      probe.font = font
      const m = probe.measureText("M")
      cw = Math.max(5, Math.round(Math.max(m.width * 1.15, cellCss * 0.68 * dpr)))
      ch = Math.max(7, Math.round(cellCss * dpr))
      const baseline = Math.round((ch + (m.actualBoundingBoxAscent || fontPx * 0.7)) / 2)

      atlas = document.createElement("canvas")
      atlas.width = cw * SKY_GLYPHS.length
      atlas.height = ch * 3
      const actx = atlas.getContext("2d")
      if (!actx) return
      actx.clearRect(0, 0, atlas.width, atlas.height)
      actx.font = font
      actx.textAlign = "center"
      actx.textBaseline = "alphabetic"

      const bankColors = [softInk, primaryInk, vermilion]
      bankColors.forEach((fill, row) => {
        actx.fillStyle = fill
        SKY_GLYPHS.forEach((glyph, i) => {
          if (glyph === " ") return
          actx.fillText(glyph, i * cw + cw / 2, row * ch + baseline)
        })
      })
    }

    const layout = () => {
      width = host.clientWidth
      height = host.clientHeight
      if (!width || !height) return
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      buildAtlas()
      cols = Math.max(1, Math.floor(canvas.width / cw))
      rows = Math.max(1, Math.floor(canvas.height / ch))
      ox = Math.floor((canvas.width - cols * cw) / 2)
      oy = Math.floor((canvas.height - rows * ch) / 2)
    }

    const spawnComet = (t: number) => {
      const fromRight = hash2(Math.floor(t * 7), 11, 41) > 0.25
      comets.push({
        x: fromRight
          ? 0.78 + hash2(Math.floor(t), 3, 19) * 0.18
          : 0.08 + hash2(Math.floor(t), 5, 19) * 0.16,
        y: 0.07 + hash2(Math.floor(t), 7, 23) * 0.11,
        vx: fromRight ? -0.145 : 0.145,
        vy: 0.085,
        life: 0,
        maxLife: 1.65,
        len: 0.145,
      })
    }

    const startSweep = (toDark: boolean, clientX?: number, clientY?: number) => {
      if (reducedMotion) return
      const rect = host.getBoundingClientRect()
      if (clientX !== undefined && clientY !== undefined && rect.width > 0 && rect.height > 0) {
        sweepOriginX = Math.min(1.05, Math.max(-0.05, (clientX - rect.left) / rect.width))
        sweepOriginY = Math.min(1.05, Math.max(-0.05, (clientY - rect.top) / rect.height))
      } else {
        sweepOriginX = toDark ? 0.86 : 0.82
        sweepOriginY = 0.06
      }
      // Retarget cleanly if interrupted mid-sweep
      sweepActive = true
      sweepElapsed = 0
      sweepSeed = (sweepSeed + 17) & 1023
      if (!compact && comets.length < 2) {
        comets.push({
          x: toDark ? 0.9 : 0.1,
          y: 0.12,
          vx: toDark ? -0.2 : 0.2,
          vy: 0.085,
          life: 0,
          maxLife: 1.1,
          len: 0.22,
        })
      }
    }

    atlasRebuildRef.current = () => {
      buildAtlas()
      drawFrame(simTime, 0)
    }
    triggerSweepRef.current = (toDark: boolean) => startSweep(toDark)

    const onThemeSweepEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ to?: string; clientX?: number; clientY?: number }>).detail
      const toDark = detail?.to === "dark"
      themeDarkRef.current = toDark
      buildAtlas()
      startSweep(toDark, detail?.clientX, detail?.clientY)
    }
    window.addEventListener("theme-ascii-sweep", onThemeSweepEvent)

    const drawFrame = (t: number, dt: number) => {
      if (!atlas || !cols || !rows) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      if (!reducedMotion) {
        if (sweepActive) {
          sweepElapsed += dt
          if (sweepElapsed >= sweepDuration) {
            sweepActive = false
            sweepElapsed = 0
          }
        }
        if (t >= nextCometAt && comets.length < 2) {
          spawnComet(t)
          nextCometAt = t + 4.0 + hash2(Math.floor(t * 3), 17, 9) * 4.2
        }
        for (let i = comets.length - 1; i >= 0; i--) {
          const c = comets[i]
          c.x += c.vx * dt
          c.y += c.vy * dt
          c.life += dt
          if (c.life >= c.maxLife) comets.splice(i, 1)
        }
        pointerEnergy = Math.max(0, pointerEnergy - dt * 1.5)
      }

      const starburstIdx = SKY_GLYPHS.length - 1
      const skyLimit = compact ? 0.74 : 0.7
      const aspect = width / Math.max(1, height)
      const maxRadial = Math.hypot(Math.max(sweepOriginX, 1 - sweepOriginX) * aspect, Math.max(sweepOriginY, 1 - sweepOriginY)) + 0.35
      const sweepFront = sweepActive
        ? -0.08 + easeOutStrong(sweepElapsed / sweepDuration) * (maxRadial + 0.15)
        : -2
      const sweepFade = sweepActive ? Math.sin((sweepElapsed / sweepDuration) * Math.PI) : 0

      for (let r = 0; r < rows; r++) {
        const ny = (r + 0.5) / rows
        for (let c = 0; c < cols; c++) {
          const nx = (c + 0.5) / cols
          let glyphIdx = 0
          let bank = 0

          const centerDist = Math.hypot((nx - 0.5) * 1.3, (ny - (compact ? 0.48 : 0.45)) * 1.55)
          const calm = smoothstep(0.24, 0.52, centerDist)

          const sideEdge = Math.max(smoothstep(0.22, 0.02, nx), smoothstep(0.78, 0.98, nx))
          if (sideEdge > 0.05 && ny > 0.12 && ny < 0.78) {
            const wave =
              0.5 +
              0.5 *
                Math.sin(nx * 14 + t * 0.45 + Math.cos(ny * 10 - t * 0.3)) *
                Math.cos(ny * 8 + t * 0.25)
            const mist = wave * sideEdge * 0.62
            const bayer = BAYER4[(r & 3) * 4 + (c & 3)]
            if (mist > 0.35 + bayer * 0.32) {
              glyphIdx = mist > 0.56 ? 2 : 1
              bank = 0
            }
          }

          if (ny < skyLimit) {
            const starRand = hash2(c, r, 733)
            if (starRand > 0.9925) {
              const twinkle =
                0.35 + 0.65 * Math.sin(t * (1.4 + (starRand * 100) % 2.1) + c * 2.7 + r)
              if (twinkle * calm > 0.32) {
                glyphIdx = starRand > 0.9978 ? 3 : twinkle > 0.78 ? 2 : 1
                bank = starRand > 0.9982 ? 2 : 1
              }
            }
          }

          for (let k = 0; k < comets.length; k++) {
            const cm = comets[k]
            const speedLen = Math.hypot(cm.vx, cm.vy)
            const ux = cm.vx / speedLen
            const uy = cm.vy / speedLen
            const rx = nx - cm.x
            const ry = ny - cm.y
            const proj = rx * ux + ry * uy
            const perp = Math.abs(rx * -uy + ry * ux)
            const fade = Math.sin((cm.life / cm.maxLife) * Math.PI)

            const headDist = Math.hypot(rx * (width / Math.max(1, height)), ry)
            if (headDist < 0.028 && fade > 0.12) {
              if (headDist < 0.011) {
                glyphIdx = starburstIdx
                bank = 1
              } else if (hash2(c, r, Math.floor(t * 6)) > 0.38) {
                glyphIdx = headDist < 0.019 ? 4 : 3
                bank = headDist < 0.019 ? 2 : 1
              }
            } else if (proj <= 0.008 && proj >= -cm.len && perp < 0.011 && fade > 0.1) {
              const along = 1 + proj / cm.len
              const intensity = Math.pow(along, 1.3) * fade * (1 - perp / 0.011)
              if (intensity > 0.08) {
                glyphIdx = Math.max(glyphIdx, Math.min(5, Math.ceil(intensity * 5)))
                bank = along > 0.72 ? 2 : 1
              }
            }
          }

          if (canHover && pointerEnergy > 0.03) {
            const pd = Math.hypot((nx - pointerX) * (width / Math.max(1, height)), ny - pointerY)
            if (pd < 0.14) {
              const wake = (1 - pd / 0.14) * pointerEnergy
              const bayer = BAYER4[(r & 3) * 4 + (c & 3)]
              if (wake > 0.25 + bayer * 0.45) {
                const wakeGlyph = wake > 0.72 ? 4 : wake > 0.48 ? 3 : 1
                if (wakeGlyph >= glyphIdx) {
                  glyphIdx = wakeGlyph
                  bank = pd < 0.065 && hash2(c, r, 55) > 0.35 ? 2 : 1
                }
              }
            }
          }

          // Radial ASCII Bayer-dither wavefront expanding smoothly from the theme toggle switch
          if (sweepActive) {
            const radialDist = Math.hypot((nx - sweepOriginX) * aspect, ny - sweepOriginY)
            const delta = sweepFront - radialDist
            if (delta > -0.06 && delta < 0.36) {
              const bandPos = (delta + 0.06) / 0.42
              const env = Math.sin(bandPos * Math.PI) * (0.4 + 0.6 * sweepFade)
              const bayer = BAYER4[(r & 3) * 4 + (c & 3)]
              const jitter = hash2(c, r, sweepSeed + Math.floor(sweepElapsed * 24))
              if (env > bayer * 0.68 + 0.08) {
                const ramp = Math.min(7, Math.max(1, Math.round(env * 7)))
                glyphIdx = Math.max(glyphIdx, ramp)
                // Crisp vermilion shimmer along the leading arc of the radial ASCII wave
                bank = bandPos < 0.3 && jitter > 0.28 ? 2 : bandPos < 0.68 ? 1 : 0
              }
            }
          }

          if (glyphIdx > 0) {
            ctx.drawImage(
              atlas,
              glyphIdx * cw,
              bank * ch,
              cw,
              ch,
              ox + c * cw,
              oy + r * ch,
              cw,
              ch,
            )
          }
        }
      }
    }

    let rafId = 0
    let lastTime = performance.now()
    let simTime = 0.6

    layout()
    drawFrame(simTime, 0)

    const ro = new ResizeObserver(() => {
      if (host.clientWidth !== width || host.clientHeight !== height) {
        layout()
        drawFrame(simTime, 0)
      }
    })
    ro.observe(host)

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true
      },
      { threshold: 0.05 },
    )
    io.observe(host)

    const onPointerMove = (e: PointerEvent) => {
      if (!canHover || reducedMotion) return
      const rect = host.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      pointerX = (e.clientX - rect.left) / rect.width
      pointerY = (e.clientY - rect.top) / rect.height
      pointerEnergy = 1
    }
    if (canHover) host.addEventListener("pointermove", onPointerMove, { passive: true })

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick)
      if (reducedMotion || !inView || document.hidden) {
        lastTime = now
        return
      }
      // Run at 60fps during the 520ms ASCII theme sweep, 24fps during calm ambient sky
      const frameBudgetMs = sweepActive ? 1000 / 60 : 1000 / 24
      const elapsed = now - lastTime
      if (elapsed < frameBudgetMs) return
      lastTime = now
      const dt = Math.min(0.08, elapsed / 1000)
      simTime += dt
      drawFrame(simTime, dt)
    }

    if (!reducedMotion) rafId = requestAnimationFrame(tick)

    let fontRebuilt = false
    document.fonts?.ready.then(() => {
      if (!fontRebuilt) {
        fontRebuilt = true
        layout()
        drawFrame(simTime, 0)
      }
    })

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener("theme-ascii-sweep", onThemeSweepEvent)
      if (canHover) host.removeEventListener("pointermove", onPointerMove)
    }
  }, [compact])

  return (
    <div
      ref={hostRef}
      className={`pointer-events-auto absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  )
}
