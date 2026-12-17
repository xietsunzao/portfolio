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

interface BirdFlock {
  x: number
  y: number
  dir: 1 | -1
  speed: number
  age: number
  duration: number
  phase: number
}

interface Firefly {
  hx: number
  hy: number
  x: number
  y: number
  speed: number
  phase: number
  orbitRx: number
  orbitRy: number
  pull: number
  vermilion: boolean
}

interface WaterShimmer {
  x: number
  y: number
  len: number
  speed: number
  phase: number
}

interface WaterRipple {
  x: number
  y: number
  age: number
  maxAge: number
  maxRadius: number
}

interface SkyStarburst {
  x: number
  y: number
  age: number
  maxAge: number
}

interface SkyStar {
  x: number
  y: number
  speed: number
  phase: number
  canCross: boolean
  vermilion: boolean
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
// Ordered density ramp for Bayer theme wavefront & comets.
const SKY_GLYPHS = [" ", ".", ":", "+", "*", "#", "%", "@", "✦"] as const

function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2246822519)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function easeOutStrong(t: number): number {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)
}

function makeSeeded(seed: number): () => number {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Coastal Observatory Live ASCII Scene Overlay:
 * - Flying 3-bird V-formation coastal ASCII flocks (4fps quantized wing flap + bobbing)
 * - Deterministic twinkling ASCII stars + expanding `+` cross-glints outside the headline zone
 * - Diagonal ASCII shooting stars (`· : + * ✦`) + click-sky starburst & comet launch
 * - Observatory tower warm window flicker (with hover boost) + antenna mast vermilion beacon pulse
 * - Calm coastal sea ASCII shimmer bars + interactive pointer/click water ripples
 * - Cliffside embers/fireflies wandering in Lissajous paths & softly orbiting near the cursor
 * - Subtle cursor depth parallax + interruptible 820ms radial Bayer-dither theme transition wavefront
 * - IntersectionObserver offscreen pause & prefers-reduced-motion static `t = 0` frame.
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

    // Seed deterministic coastal atmosphere actors once
    const rand = makeSeeded(compact ? 419 : 907)

    // 1. Seeded sky stars (excluding central headline box x:0.30..0.70, y:0.12..0.52 for cross-glints)
    const stars: SkyStar[] = []
    const starCount = compact ? 16 : 34
    for (let i = 0; i < starCount; i++) {
      const x = 0.03 + rand() * 0.94
      const y = 0.04 + rand() * (compact ? 0.56 : 0.44)
      const inCenter = x > 0.3 && x < 0.7 && y > 0.14 && y < 0.5
      stars.push({
        x,
        y,
        speed: 0.65 + rand() * 1.55,
        phase: rand() * Math.PI * 2,
        canCross: !inCenter && rand() < 0.32,
        vermilion: !inCenter && rand() < 0.16,
      })
    }

    // 2. Seeded calm coastal sea shimmer bars (y: 0.74..0.95)
    const shimmers: WaterShimmer[] = []
    const shimmerCount = compact ? 10 : 20
    for (let i = 0; i < shimmerCount; i++) {
      shimmers.push({
        x: 0.22 + rand() * 0.56,
        y: (compact ? 0.68 : 0.74) + rand() * 0.22,
        len: 1 + Math.floor(rand() * 3),
        speed: 1.0 + rand() * 2.1,
        phase: rand() * Math.PI * 2,
      })
    }

    // 3. Seeded cliffside coastal fireflies / warm embers (left pines + right cliff stairs)
    const fireflies: Firefly[] = []
    if (!compact) {
      for (let i = 0; i < 14; i++) {
        const leftSide = i < 7
        const hx = leftSide ? 0.03 + rand() * 0.21 : 0.76 + rand() * 0.21
        const hy = leftSide ? 0.58 + rand() * 0.34 : 0.62 + rand() * 0.3
        fireflies.push({
          hx,
          hy,
          x: hx,
          y: hy,
          speed: 0.35 + rand() * 0.45,
          phase: rand() * Math.PI * 2,
          orbitRx: 0.016 + rand() * 0.022,
          orbitRy: 0.018 + rand() * 0.024,
          pull: 0,
          vermilion: rand() < 0.55,
        })
      }
    }

    const comets: Comet[] = [
      {
        x: 0.84,
        y: 0.14,
        vx: -0.16,
        vy: 0.09,
        life: 0.3,
        maxLife: 1.25,
        len: 0.14,
      },
    ]
    let nextCometAt = 6.5

    const flocks: BirdFlock[] = []
    let nextFlockAt = compact ? 9999 : 1.6

    const ripples: WaterRipple[] = []
    const starbursts: SkyStarburst[] = []

    let width = 0
    let height = 0
    let dpr = 1
    let cw = 10
    let ch = 14
    let cols = 0
    let rows = 0
    let ox = 0
    let oy = 0
    let fontFamily = "ui-monospace, monospace"
    let atlas: HTMLCanvasElement | null = null
    let inView = true

    // Pointer & hover states
    let pointerActive = false
    let pointerNx = 0.5
    let pointerNy = 0.5
    let tiltX = 0
    let tiltY = 0
    let targetTiltX = 0
    let targetTiltY = 0
    let towerHover = 0
    let lastRippleTime = 0

    // Interruptible radial ASCII theme-switch wavefront
    let sweepActive = false
    let sweepElapsed = 0
    const sweepDuration = 0.82
    let sweepOriginX = 0.84
    let sweepOriginY = 0.08
    let sweepSeed = 1

    const buildAtlas = () => {
      const isDark = themeDarkRef.current
      const primaryInk = isDark ? "rgba(244, 240, 230, 0.9)" : "rgba(36, 34, 31, 0.78)"
      const softInk = isDark ? "rgba(218, 212, 198, 0.36)" : "rgba(72, 68, 60, 0.24)"
      const vermilion = isDark ? "rgba(240, 105, 68, 0.96)" : "rgba(217, 75, 39, 0.92)"

      const cellCss = compact ? 14 : 13
      const fontPx = Math.round(cellCss * 0.88 * dpr)
      const cs = getComputedStyle(host)
      const monoVar = cs.getPropertyValue("--font-mono").trim()
      fontFamily = monoVar ? `${monoVar}, ui-monospace, monospace` : "ui-monospace, monospace"
      const font = `500 ${fontPx}px ${fontFamily}`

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

    const spawnComet = (t: number, startX?: number, startY?: number) => {
      const fromRight =
        startX !== undefined ? startX > 0.5 : hash2(Math.floor(t * 7), 11, 41) > 0.35
      comets.push({
        x:
          startX ??
          (fromRight
            ? 0.7 + hash2(Math.floor(t), 3, 19) * 0.24
            : 0.08 + hash2(Math.floor(t), 5, 19) * 0.22),
        y: startY ?? 0.07 + hash2(Math.floor(t), 7, 23) * 0.14,
        vx: fromRight ? -0.18 : 0.18,
        vy: 0.105,
        life: 0,
        maxLife: 1.05,
        len: 0.135,
      })
    }

    const spawnFlock = (t: number) => {
      const dir: 1 | -1 = hash2(Math.floor(t * 5), 29, 73) > 0.5 ? 1 : -1
      const duration = 14 + hash2(Math.floor(t * 3), 13, 17) * 5
      flocks.push({
        x: dir === 1 ? -0.06 : 1.06,
        y: 0.14 + hash2(Math.floor(t * 11), 37, 5) * 0.18,
        dir,
        speed: 1.12 / duration,
        age: 0,
        duration,
        phase: hash2(Math.floor(t), 43, 11) * Math.PI * 2,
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
      sweepActive = true
      sweepElapsed = 0
      sweepSeed = (sweepSeed + 17) & 1023
      if (!compact && comets.length < 3) {
        spawnComet(simTime, toDark ? 0.88 : 0.12, 0.11)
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
      const isDark = themeDarkRef.current
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Update simulation clocks
      if (!reducedMotion) {
        tiltX += (targetTiltX - tiltX) * Math.min(1, dt * 3.0)
        tiltY += (targetTiltY - tiltY) * Math.min(1, dt * 3.0)

        const hoveringTower =
          !compact &&
          pointerActive &&
          pointerNx > 0.77 &&
          pointerNx < 0.93 &&
          pointerNy > 0.42 &&
          pointerNy < 0.78
        towerHover += ((hoveringTower ? 1 : 0) - towerHover) * Math.min(1, dt * 4.0)

        if (sweepActive) {
          sweepElapsed += dt
          if (sweepElapsed >= sweepDuration) {
            sweepActive = false
            sweepElapsed = 0
          }
        }

        if (t >= nextCometAt && comets.length < 3) {
          spawnComet(t)
          nextCometAt = t + 7.0 + hash2(Math.floor(t * 3), 17, 9) * 8.0
        }
        for (let i = comets.length - 1; i >= 0; i--) {
          const c = comets[i]
          c.x += c.vx * dt
          c.y += c.vy * dt
          c.life += dt
          if (c.life >= c.maxLife) comets.splice(i, 1)
        }

        if (!compact && t >= nextFlockAt && flocks.length < 2) {
          spawnFlock(t)
          nextFlockAt = t + 16.0 + hash2(Math.floor(t * 5), 23, 61) * 12.0
        }
        for (let i = flocks.length - 1; i >= 0; i--) {
          const f = flocks[i]
          f.age += dt
          f.x += f.dir * f.speed * dt
          if (f.age >= f.duration) flocks.splice(i, 1)
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].age += dt
          if (ripples[i].age >= ripples[i].maxAge) ripples.splice(i, 1)
        }
        for (let i = starbursts.length - 1; i >= 0; i--) {
          starbursts[i].age += dt
          if (starbursts[i].age >= starbursts[i].maxAge) starbursts.splice(i, 1)
        }

        // Update cliffside fireflies (Lissajous wander + gentle cursor orbit pull)
        for (const f of fireflies) {
          const lx =
            f.hx +
            Math.sin(t * f.speed + f.phase) * 0.018 +
            Math.sin(t * f.speed * 2.3 + f.phase) * 0.006
          const ly = f.hy + Math.cos(t * f.speed * 0.8 + f.phase) * 0.02

          const nearCursor =
            canHover &&
            pointerActive &&
            Math.hypot((pointerNx - f.hx) * (width / Math.max(1, height)), pointerNy - f.hy) < 0.24
          f.pull += ((nearCursor ? 1 : 0) - f.pull) * Math.min(1, dt * 2.2)

          const oxPos = pointerNx + Math.cos(t * (1.2 + f.speed) + f.phase) * f.orbitRx
          const oyPos = pointerNy + Math.sin(t * (1.1 + f.speed) + f.phase) * f.orbitRy
          f.x = lx + (oxPos - lx) * f.pull
          f.y = ly + (oyPos - ly) * f.pull
        }
      }

      const pxUnit = Math.max(2, Math.round(4 * dpr))
      const starInk = isDark ? "244, 240, 230" : "44, 41, 36"
      const birdInk = isDark ? "232, 227, 214" : "58, 54, 48"
      const vermilionRgb = isDark ? "240, 105, 68" : "217, 75, 39"
      const shimmerRgb = isDark ? "237, 234, 226" : "76, 71, 63"

      ctx.save()
      ctx.font = `600 ${Math.round(12 * dpr)}px ${fontFamily}`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"

      // 1. Deterministic Twinkling ASCII Stars + Expanding `+` Cross-Glints
      const starOffX = -tiltX * 4 * dpr
      const starOffY = -tiltY * 4 * dpr
      for (const s of stars) {
        const l = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase)
        const alpha = (isDark ? 0.22 + 0.72 * l * l : 0.08 + 0.26 * l * l)
        const sx = Math.round(s.x * canvas.width + starOffX)
        const sy = Math.round(s.y * canvas.height + starOffY)
        const rgb = s.vermilion ? vermilionRgb : starInk
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`

        if (s.canCross && l > 0.58) {
          ctx.fillText("+", sx, sy)
        } else {
          ctx.fillText(l > 0.68 ? ":" : "·", sx, sy)
        }
      }

      // 2. Flying 3-Bird Coastal ASCII Flocks (4fps staggered quantized wing flap)
      const birdOffX = -tiltX * 6 * dpr
      const birdOffY = -tiltY * 6 * dpr
      const flockOffsets: readonly [number, number][] = [
        [0, 0],
        [-2.6, -1.4],
        [-5.0, 1.3],
      ]
      ctx.font = `600 ${Math.round(13 * dpr)}px ${fontFamily}`
      for (const f of flocks) {
        const edgeFade = Math.min(1, f.age / 1.2, (f.duration - f.age) / 1.2)
        const baseAlpha = (isDark ? 0.82 : 0.78) * Math.max(0, edgeFade)
        flockOffsets.forEach(([oxCells, oyCells], idx) => {
          const bx =
            f.x * canvas.width + oxCells * f.dir * cw * 1.15 + birdOffX
          const by =
            f.y * canvas.height +
            oyCells * ch * 0.75 +
            Math.sin(t * 2.2 + f.phase + idx * 1.1) * (3.2 * dpr) +
            birdOffY
          const wingUp = Math.floor(4 * t + idx * 0.55) % 2 === 0
          const sprite = wingUp ? "\\v/" : "~^~"
          ctx.fillStyle = `rgba(${birdInk}, ${baseAlpha.toFixed(3)})`
          ctx.fillText(sprite, Math.round(bx), Math.round(by))
        })
      }

      // 3. Diagonal ASCII Shooting Stars / Comets (`· : + * ✦`)
      const cometGlyphs = ["✦", "*", "+", ":", "·", "·"]
      ctx.font = `600 ${Math.round(12 * dpr)}px ${fontFamily}`
      for (const cm of comets) {
        const prog = cm.life / cm.maxLife
        const fade = prog < 0.7 ? Math.min(1, prog * 5) : (1 - prog) / 0.3
        if (fade <= 0.02) continue
        const speedLen = Math.hypot(cm.vx, cm.vy)
        const ux = cm.vx / speedLen
        const uy = cm.vy / speedLen
        cometGlyphs.forEach((glyph, idx) => {
          const back = (idx / cometGlyphs.length) * cm.len
          const px = (cm.x - ux * back) * canvas.width + starOffX
          const py = (cm.y - uy * back) * canvas.height + starOffY
          const a = (1 - idx / cometGlyphs.length) * fade * (isDark ? 0.92 : 0.75)
          const rgb = idx <= 1 ? vermilionRgb : starInk
          ctx.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`
          ctx.fillText(glyph, Math.round(px), Math.round(py))
        })
      }

      // 4. Click-to-Launch 8-Ray ASCII Starbursts
      for (const sb of starbursts) {
        const p = sb.age / sb.maxAge
        const a = (1 - p) * (isDark ? 0.92 : 0.8)
        const radius = (6 + p * 26) * dpr
        const cx = sb.x * canvas.width
        const cy = sb.y * canvas.height
        ctx.fillStyle = `rgba(${vermilionRgb}, ${a.toFixed(3)})`
        for (let r = 0; r < 8; r++) {
          const ang = (r / 8) * Math.PI * 2
          const gx = cx + Math.cos(ang) * radius
          const gy = cy + Math.sin(ang) * radius
          ctx.fillText(p < 0.45 ? "+" : "·", Math.round(gx), Math.round(gy))
        }
      }

      // 5. Observatory Tower Warm Window Glow + Mast Beacon Pulse (Hero only)
      if (!compact && width >= 640) {
        // Arched observatory window glow (Dark mode: warm additive flicker + hover boost)
        if (isDark) {
          const wx = canvas.width * 0.842
          const wy = canvas.height * 0.625
          const flicker = 0.88 + 0.08 * Math.sin(7.1 * t) + 0.05 * Math.sin(12.7 * t + 1)
          const rad = (24 + towerHover * 20) * dpr
          const glowAlpha = Math.min(0.68, (0.28 + towerHover * 0.24) * flicker)
          ctx.save()
          ctx.globalCompositeOperation = "lighter"
          const grad = ctx.createRadialGradient(wx, wy, 1, wx, wy, rad)
          grad.addColorStop(0, `rgba(255, 168, 92, ${glowAlpha.toFixed(3)})`)
          grad.addColorStop(0.5, `rgba(240, 105, 68, ${(glowAlpha * 0.45).toFixed(3)})`)
          grad.addColorStop(1, "rgba(240, 105, 68, 0)")
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.arc(wx, wy, rad, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }

        // Observatory radio mast telemetry beacon blink
        const mx = canvas.width * 0.861
        const my = canvas.height * 0.422
        const blink = 0.5 + 0.5 * Math.sin(t * 2.8)
        if (blink > 0.35) {
          ctx.fillStyle = `rgba(${vermilionRgb}, ${(blink * 0.92).toFixed(3)})`
          ctx.fillText(blink > 0.82 ? "✦" : "+", Math.round(mx), Math.round(my))
        }
      }

      // 6. Coastal Sea Horizontal Shimmer Bars & Interactive Pixel-Ellipse Water Ripples
      for (const sh of shimmers) {
        const wave = Math.pow(Math.max(0, Math.sin(t * sh.speed + sh.phase)), 3)
        if (wave < 0.08) continue
        const a = wave * (isDark ? 0.55 : 0.36)
        const sx = Math.round(sh.x * canvas.width)
        const sy = Math.round(sh.y * canvas.height)
        ctx.fillStyle = `rgba(${shimmerRgb}, ${a.toFixed(3)})`
        ctx.fillRect(sx, sy, sh.len * pxUnit * 1.4, Math.max(1.5, pxUnit * 0.45))
      }

      for (const rp of ripples) {
        const p = rp.age / rp.maxAge
        const rx = (4 + p * rp.maxRadius) * dpr
        const ry = rx * 0.34
        const a = (1 - p) * (isDark ? 0.58 : 0.45)
        ctx.strokeStyle = `rgba(${shimmerRgb}, ${a.toFixed(3)})`
        ctx.lineWidth = Math.max(1, 1.3 * dpr)
        ctx.setLineDash([pxUnit, pxUnit])
        ctx.beginPath()
        ctx.ellipse(rp.x * canvas.width, rp.y * canvas.height, rx, ry, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
      }

      // 7. Cliffside Coastal Embers / Fireflies (Lissajous + Cursor Orbit)
      if (!compact) {
        const ffOffX = -tiltX * 8 * dpr
        const ffOffY = -tiltY * 8 * dpr
        ctx.font = `600 ${Math.round(11 * dpr)}px ${fontFamily}`
        for (const f of fireflies) {
          const pulse = 0.5 + 0.5 * Math.sin(t * (1.5 + 2 * f.speed) + f.phase)
          const fx = Math.round(f.x * canvas.width + ffOffX)
          const fy = Math.round(f.y * canvas.height + ffOffY)
          const alpha = (isDark ? 0.25 + 0.7 * pulse : 0.16 + 0.45 * pulse)

          if (isDark && pulse > 0.35) {
            ctx.save()
            ctx.globalCompositeOperation = "lighter"
            const rad = 11 * dpr
            const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, rad)
            const glowRgb = f.vermilion ? "240, 105, 68" : "244, 232, 198"
            g.addColorStop(0, `rgba(${glowRgb}, ${(alpha * 0.42).toFixed(3)})`)
            g.addColorStop(1, `rgba(${glowRgb}, 0)`)
            ctx.fillStyle = g
            ctx.beginPath()
            ctx.arc(fx, fy, rad, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
          }

          ctx.fillStyle = `rgba(${f.vermilion ? vermilionRgb : starInk}, ${alpha.toFixed(3)})`
          ctx.fillText(pulse > 0.72 ? "+" : "·", fx, fy)
        }
      }

      ctx.restore()

      // 8. Radial ASCII Bayer-Dither Theme Transition Wavefront (only during 820ms switch)
      if (sweepActive) {
        const aspect = width / Math.max(1, height)
        const maxRadial =
          Math.hypot(
            Math.max(sweepOriginX, 1 - sweepOriginX) * aspect,
            Math.max(sweepOriginY, 1 - sweepOriginY),
          ) + 0.35
        const sweepFront = -0.08 + easeOutStrong(sweepElapsed / sweepDuration) * (maxRadial + 0.15)
        const sweepFade = Math.sin((sweepElapsed / sweepDuration) * Math.PI)

        for (let r = 0; r < rows; r++) {
          const ny = (r + 0.5) / rows
          for (let c = 0; c < cols; c++) {
            const nx = (c + 0.5) / cols
            const radialDist = Math.hypot((nx - sweepOriginX) * aspect, ny - sweepOriginY)
            const delta = sweepFront - radialDist
            if (delta > -0.06 && delta < 0.36) {
              const bandPos = (delta + 0.06) / 0.42
              const env = Math.sin(bandPos * Math.PI) * (0.4 + 0.6 * sweepFade)
              const bayer = BAYER4[(r & 3) * 4 + (c & 3)]
              const jitter = hash2(c, r, sweepSeed + Math.floor(sweepElapsed * 24))
              if (env > bayer * 0.68 + 0.08) {
                const glyphIdx = Math.min(7, Math.max(1, Math.round(env * 7)))
                const bank = bandPos < 0.3 && jitter > 0.28 ? 2 : bandPos < 0.68 ? 1 : 0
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

    // Listen on parent <section> so pointer events work seamlessly across interactive hero foreground
    const sectionEl = host.parentElement ?? host

    const onPointerMove = (e: PointerEvent) => {
      if (!canHover || reducedMotion) return
      const rect = host.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      pointerActive = true
      pointerNx = (e.clientX - rect.left) / rect.width
      pointerNy = (e.clientY - rect.top) / rect.height
      targetTiltX = (pointerNx - 0.5) * 2
      targetTiltY = (pointerNy - 0.5) * 2

      // Moving pointer over the calm sea spawns subtle pixel water ripples
      if (
        !compact &&
        pointerNy > 0.72 &&
        pointerNx > 0.16 &&
        pointerNx < 0.84 &&
        simTime - lastRippleTime > 0.18 &&
        ripples.length < 8
      ) {
        lastRippleTime = simTime
        ripples.push({
          x: pointerNx,
          y: pointerNy,
          age: 0,
          maxAge: 1.2,
          maxRadius: 24,
        })
      }
    }

    const onPointerLeave = () => {
      pointerActive = false
      targetTiltX = 0
      targetTiltY = 0
    }

    const onPointerDown = (e: PointerEvent) => {
      if (reducedMotion || compact) return
      // Ignore clicks on buttons, links, inputs, or forms
      const target = e.target as HTMLElement | null
      if (target?.closest("a, button, input, textarea, form, [role='menu']")) return

      const rect = host.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const nx = (e.clientX - rect.left) / rect.width
      const ny = (e.clientY - rect.top) / rect.height

      if (ny > 0.72 && nx > 0.14 && nx < 0.86) {
        ripples.push({ x: nx, y: ny, age: 0, maxAge: 1.65, maxRadius: 42 })
      } else {
        starbursts.push({ x: nx, y: ny, age: 0, maxAge: 0.6 })
        if (ny < 0.55 && comets.length < 4) {
          spawnComet(simTime, nx, ny)
        }
      }
    }

    if (canHover) {
      sectionEl.addEventListener("pointermove", onPointerMove, { passive: true })
      sectionEl.addEventListener("pointerleave", onPointerLeave)
    }
    sectionEl.addEventListener("pointerdown", onPointerDown, { passive: true })

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick)
      if (reducedMotion || !inView || document.hidden) {
        lastTime = now
        return
      }
      const frameBudgetMs = sweepActive ? 1000 / 60 : 1000 / 30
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
      if (canHover) {
        sectionEl.removeEventListener("pointermove", onPointerMove)
        sectionEl.removeEventListener("pointerleave", onPointerLeave)
      }
      sectionEl.removeEventListener("pointerdown", onPointerDown)
    }
  }, [compact])

  return (
    <div
      ref={hostRef}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  )
}
