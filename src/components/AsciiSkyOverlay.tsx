"use client"

import { useTheme } from "next-themes"
import { useEffect, useRef } from "react"

export type AsciiSceneKind = "observatory" | "pier" | "ambient"

export interface AsciiSkyOverlayProps {
  scene?: AsciiSceneKind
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

interface CoastalParticle {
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
  glyphIdx: number
}

interface BreezeMote {
  x: number
  y: number
  vx: number
  amp: number
  freq: number
  phase: number
  vermilion: boolean
  glyph: string
}

interface WaterShimmer {
  ix: number
  iy: number
  len: number
  speed: number
  phase: number
  bright: boolean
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

interface LanternAnchor {
  ix: number
  iy: number
  reflStart: number
  reflSpan: number
  scale: number
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
const SKY_GLYPHS = [" ", ".", ":", "+", "*", "#", "%", "@", "✦"] as const
const IMG_ASPECT = 1344 / 756 // Exact aspect ratio of all 4 bespoke scenes in public/scenes/

// Pixel-calibrated 1344x756 image coordinates for the 3 Harbor Pier lanterns (1:1 identical across Dark & Paper Light)
const PIER_LANTERNS: readonly LanternAnchor[] = [
  { ix: 0.665, iy: 0.722, reflStart: 0.875, reflSpan: 0.105, scale: 0.85 },
  { ix: 0.777, iy: 0.745, reflStart: 0.905, reflSpan: 0.09, scale: 1.0 },
  { ix: 0.936, iy: 0.778, reflStart: 0.945, reflSpan: 0.055, scale: 1.15 },
]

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
 * Coastal Observatory & Lantern Harbor Pier Live ASCII Scene Overlay:
 * - Exact `object-cover object-bottom` coordinate projection (`1344x756`) so window glows,
 *   radio masts, pier lanterns, and water reflections stay pixel-locked across all viewports.
 * - `scene="observatory"` (Hero): flying 3-bird ASCII flocks, twinkling stars & click starbursts,
 *   Observatory warm window flicker & mast pulses, Dark night fireflies, Paper Light sunlit sea
 *   glints, drifting coastal wind motes/leaves, autonomous + interactive water ripples, and
 *   cursor depth parallax.
 * - `scene="pier"` (Closing banner & 404): 3 organically flickering Harbor Lanterns (Dark & Paper),
 *   dancing water lantern reflections, orbiting lantern sparks, calm bay water shimmer & ripples,
 *   and strict quiet exclusion around centered CTA typography.
 * - `scene="ambient"` (Subpage headers): calm sky stars + gentle comets + radial theme wavefront.
 * - Preserves 820ms interruptible radial Bayer-dither theme transition wavefront, IntersectionObserver
 *   offscreen pause, and prefers-reduced-motion static `t = 0` frame.
 */
export function AsciiSkyOverlay({
  scene = "observatory",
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

    const isObs = scene === "observatory"
    const isPier = scene === "pier"
    const isAmbient = scene === "ambient"

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches

    const rand = makeSeeded(isObs ? 907 : isPier ? 613 : 419)

    // 1. Seeded sky stars (strictly excluding centered headline & subtitle text zones)
    const stars: SkyStar[] = []
    const starCount = isObs ? 34 : isPier ? 18 : 14
    for (let i = 0; i < starCount; i++) {
      let x = 0.03 + rand() * 0.94
      let y = 0.04 + rand() * (isObs ? 0.44 : isPier ? 0.48 : 0.56)
      // Keep centered headline & CTA text area clean on Pier & Observatory
      if (isPier && x > 0.28 && x < 0.72 && y > 0.14) {
        x = rand() < 0.5 ? 0.04 + rand() * 0.22 : 0.74 + rand() * 0.22
      }
      if (isObs && x > 0.29 && x < 0.71 && y > 0.2 && y < 0.52) {
        y = 0.04 + rand() * 0.14
      }
      const inCenter = x > 0.3 && x < 0.7 && y > 0.14 && y < 0.52
      stars.push({
        x,
        y,
        speed: 0.65 + rand() * 1.55,
        phase: rand() * Math.PI * 2,
        canCross: !inCenter && rand() < 0.34,
        vermilion: !inCenter && rand() < 0.18,
      })
    }

    // 2. Seeded coastal sea shimmer bars in exact 1344x756 image space (1:1 aligned across Dark & Paper Light)
    const shimmers: WaterShimmer[] = []
    if (!isAmbient) {
      const shimmerCount = isObs ? 30 : 22
      for (let i = 0; i < shimmerCount; i++) {
        shimmers.push({
          ix: isObs ? 0.18 + rand() * 0.56 : 0.08 + rand() * 0.56,
          iy: isObs ? 0.745 + rand() * 0.22 : 0.705 + rand() * 0.265,
          len: 1 + Math.floor(rand() * 3),
          speed: 0.95 + rand() * 2.0,
          phase: rand() * Math.PI * 2,
          bright: rand() < 0.58,
        })
      }
    }

    // 3. Dark-mode cliffside fireflies (Observatory)
    const fireflies: CoastalParticle[] = []
    if (isObs) {
      for (let i = 0; i < 14; i++) {
        const leftSide = i < 7
        const hx = leftSide ? 0.03 + rand() * 0.22 : 0.75 + rand() * 0.22
        const hy = leftSide ? 0.56 + rand() * 0.36 : 0.6 + rand() * 0.32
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
          glyphIdx: i % 2,
        })
      }
    }

    // 4. Paper Light daylight coastal breeze motes / pine needles & warm sun specks
    const breezeMotes: BreezeMote[] = []
    const breezeGlyphs = ["·", "~", ",", "+", "✦"] as const
    if (!isAmbient) {
      const moteCount = isObs ? 18 : 12
      for (let i = 0; i < moteCount; i++) {
        const isLower = rand() < 0.65
        breezeMotes.push({
          x: rand(),
          y: isLower ? 0.56 + rand() * 0.38 : 0.08 + rand() * 0.38,
          vx: 0.014 + rand() * 0.022,
          amp: 0.012 + rand() * 0.018,
          freq: 0.8 + rand() * 1.1,
          phase: rand() * Math.PI * 2,
          vermilion: rand() < 0.38,
          glyph: breezeGlyphs[Math.floor(rand() * breezeGlyphs.length)],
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
    let nextFlockAt = isObs ? 1.6 : isPier ? 5.0 : 9999

    const ripples: WaterRipple[] = []
    let nextAutoRippleAt = isAmbient ? 9999 : 2.1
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
    const lanternHovers = [0, 0, 0]
    let lastRippleTime = 0

    // Interruptible radial ASCII theme-switch wavefront
    let sweepActive = false
    let sweepElapsed = 0
    const sweepDuration = 0.82
    let sweepOriginX = 0.84
    let sweepOriginY = 0.08
    let sweepSeed = 1

    // Exact mapping from 1344x756 scene image space -> canvas device pixels for `object-cover object-bottom`
    const mapImg = (ix: number, iy: number): { x: number; y: number; scale: number } => {
      const boxAspect = width / Math.max(1, height)
      let drawW = width
      let drawH = height
      let offsetX = 0
      let offsetY = 0
      if (boxAspect > IMG_ASPECT) {
        drawW = width
        drawH = width / IMG_ASPECT
        offsetX = 0
        offsetY = height - drawH
      } else {
        drawH = height
        drawW = height * IMG_ASPECT
        offsetX = (width - drawW) / 2
        offsetY = 0
      }
      return {
        x: (offsetX + ix * drawW) * dpr,
        y: (offsetY + iy * drawH) * dpr,
        scale: drawW / 1344,
      }
    }

    const buildAtlas = () => {
      const isDark = themeDarkRef.current
      const primaryInk = isDark ? "rgba(244, 240, 230, 0.9)" : "rgba(36, 34, 31, 0.78)"
      const softInk = isDark ? "rgba(218, 212, 198, 0.36)" : "rgba(72, 68, 60, 0.24)"
      const vermilion = isDark ? "rgba(240, 105, 68, 0.96)" : "rgba(217, 75, 39, 0.92)"

      const cellCss = isObs ? 13 : 14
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
        y: isPier
          ? 0.12 + hash2(Math.floor(t * 11), 37, 5) * 0.16
          : 0.14 + hash2(Math.floor(t * 11), 37, 5) * 0.18,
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
      if (isObs && comets.length < 3) {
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

      const pointerPxX = pointerNx * canvas.width
      const pointerPxY = pointerNy * canvas.height

      // Update simulation actors
      if (!reducedMotion) {
        tiltX += (targetTiltX - tiltX) * Math.min(1, dt * 3.0)
        tiltY += (targetTiltY - tiltY) * Math.min(1, dt * 3.0)

        if (isObs) {
          const obsPt = mapImg(0.814, 0.654)
          const hoveringTower =
            pointerActive && Math.hypot(pointerPxX - obsPt.x, pointerPxY - obsPt.y) < 115 * dpr
          towerHover += ((hoveringTower ? 1 : 0) - towerHover) * Math.min(1, dt * 4.0)
        }

        if (isPier) {
          PIER_LANTERNS.forEach((l, i) => {
            const pt = mapImg(l.ix, l.iy)
            const hovering =
              pointerActive && Math.hypot(pointerPxX - pt.x, pointerPxY - pt.y) < 90 * dpr
            lanternHovers[i] += ((hovering ? 1 : 0) - lanternHovers[i]) * Math.min(1, dt * 4.2)
          })
        }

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

        if (!isAmbient && t >= nextFlockAt && flocks.length < 2) {
          spawnFlock(t)
          nextFlockAt = t + (isObs ? 16.0 : 22.0) + hash2(Math.floor(t * 5), 23, 61) * 12.0
        }
        for (let i = flocks.length - 1; i >= 0; i--) {
          const f = flocks[i]
          f.age += dt
          f.x += f.dir * f.speed * dt
          if (f.age >= f.duration) flocks.splice(i, 1)
        }

        // Autonomous gentle coastal water ripples (especially visible in Paper Light morning bay!)
        if (!isAmbient && t >= nextAutoRippleAt && ripples.length < 7) {
          const rIx = isObs
            ? 0.22 + hash2(Math.floor(t * 7), 19, 31) * 0.52
            : 0.14 + hash2(Math.floor(t * 7), 19, 31) * 0.44
          const rIy = isObs
            ? 0.82 + hash2(Math.floor(t * 5), 29, 37) * 0.13
            : 0.76 + hash2(Math.floor(t * 5), 29, 37) * 0.18
          const pt = mapImg(rIx, rIy)
          if (pt.y > 0 && pt.y < canvas.height) {
            ripples.push({
              x: pt.x / canvas.width,
              y: pt.y / canvas.height,
              age: 0,
              maxAge: 2.1,
              maxRadius: isDark ? 26 : 32,
            })
          }
          nextAutoRippleAt = t + (isDark ? 3.8 : 2.3) + hash2(Math.floor(t * 3), 41, 13) * 1.8
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].age += dt
          if (ripples[i].age >= ripples[i].maxAge) ripples.splice(i, 1)
        }
        for (let i = starbursts.length - 1; i >= 0; i--) {
          starbursts[i].age += dt
          if (starbursts[i].age >= starbursts[i].maxAge) starbursts.splice(i, 1)
        }

        // Update dark-mode fireflies (Lissajous + cursor orbit)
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

        // Update Paper Light daylight coastal breeze motes
        if (!isDark) {
          for (const m of breezeMotes) {
            m.x += m.vx * dt
            if (m.x > 1.04) m.x = -0.04
          }
        }
      }

      const pxUnit = Math.max(2, Math.round(4 * dpr))
      const starInk = isDark ? "244, 240, 230" : "48, 44, 38"
      const birdInk = isDark ? "232, 227, 214" : "58, 54, 48"
      const vermilionRgb = isDark ? "240, 105, 68" : "217, 75, 39"

      ctx.save()
      ctx.font = `600 ${Math.round(12 * dpr)}px ${fontFamily}`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"

      // 1. Twinkling ASCII Stars + Expanding `+` Cross-Glints (Dark prominent, Light delicate sky flecks)
      const starOffX = -tiltX * 4 * dpr
      const starOffY = -tiltY * 4 * dpr
      for (const s of stars) {
        const l = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase)
        const alpha = isDark ? 0.22 + 0.72 * l * l : 0.06 + 0.18 * l * l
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

      // 2. Flying 3-Bird Coastal ASCII Flocks (4fps quantized wing flap)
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
        const baseAlpha = (isDark ? 0.82 : 0.82) * Math.max(0, edgeFade)
        flockOffsets.forEach(([oxCells, oyCells], idx) => {
          const bx = f.x * canvas.width + oxCells * f.dir * cw * 1.15 + birdOffX
          const by =
            f.y * canvas.height +
            oyCells * ch * 0.75 +
            Math.sin(t * 2.2 + f.phase + idx * 1.1) * (3.2 * dpr) +
            birdOffY
          const wingUp = Math.floor(4 * t + idx * 0.55) % 2 === 0
          ctx.fillStyle = `rgba(${birdInk}, ${baseAlpha.toFixed(3)})`
          ctx.fillText(wingUp ? "\\v/" : "~^~", Math.round(bx), Math.round(by))
        })
      }

      // 3. Diagonal ASCII Shooting Stars (Dark) & High Sky Glints
      if (isDark) {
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
            const a = (1 - idx / cometGlyphs.length) * fade * 0.92
            ctx.fillStyle = `rgba(${idx <= 1 ? vermilionRgb : starInk}, ${a.toFixed(3)})`
            ctx.fillText(glyph, Math.round(px), Math.round(py))
          })
        }
      }

      // 4. Click-to-Launch 8-Ray ASCII Starbursts (both Dark & Paper Light)
      ctx.font = `600 ${Math.round(12 * dpr)}px ${fontFamily}`
      for (const sb of starbursts) {
        const p = sb.age / sb.maxAge
        const a = (1 - p) * (isDark ? 0.92 : 0.85)
        const radius = (6 + p * 26) * dpr
        const cx = sb.x * canvas.width
        const cy = sb.y * canvas.height
        ctx.fillStyle = `rgba(${vermilionRgb}, ${a.toFixed(3)})`
        for (let r = 0; r < 8; r++) {
          const ang = (r / 8) * Math.PI * 2
          ctx.fillText(
            p < 0.45 ? "+" : "·",
            Math.round(cx + Math.cos(ang) * radius),
            Math.round(cy + Math.sin(ang) * radius),
          )
        }
      }

      // 5. Observatory Scene Anchors (pixel-locked to 1344x756 artwork!)
      if (isObs && width >= 540) {
        if (isDark) {
          // Warm flickering arched window + reflection on dark sea below
          const win = mapImg(0.814, 0.654)
          const flicker = 0.88 + 0.08 * Math.sin(7.1 * t) + 0.05 * Math.sin(12.7 * t + 1)
          const rad = (24 + towerHover * 22) * win.scale * dpr
          const glowAlpha = Math.min(0.72, (0.34 + towerHover * 0.28) * flicker)
          ctx.save()
          ctx.globalCompositeOperation = "lighter"
          const grad = ctx.createRadialGradient(win.x, win.y, 1, win.x, win.y, rad)
          grad.addColorStop(0, `rgba(255, 178, 102, ${glowAlpha.toFixed(3)})`)
          grad.addColorStop(0.5, `rgba(240, 105, 68, ${(glowAlpha * 0.48).toFixed(3)})`)
          grad.addColorStop(1, "rgba(240, 105, 68, 0)")
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.arc(win.x, win.y, rad, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()

          // Rippling golden reflection beneath cliff on right bay
          for (let b = 0; b < 5; b++) {
            const rPt = mapImg(0.814, 0.905 + b * 0.018)
            const waveX = Math.sin(t * 2.6 + b * 1.3) * 3.5 * dpr
            const barA = (0.28 + 0.16 * Math.sin(t * 3.4 + b)) * flicker
            ctx.fillStyle = `rgba(255, 196, 128, ${barA.toFixed(3)})`
            ctx.fillRect(
              Math.round(rPt.x - (9 - b) * dpr + waveX),
              Math.round(rPt.y),
              Math.round((18 - b * 2) * dpr),
              Math.max(1.5, 2 * dpr),
            )
          }

          // Dark radio mast tip pulse
          const mast = mapImg(0.835, 0.486)
          const blink = 0.5 + 0.5 * Math.sin(t * 2.8)
          if (blink > 0.35) {
            ctx.fillStyle = `rgba(${vermilionRgb}, ${(blink * 0.95).toFixed(3)})`
            ctx.fillText(blink > 0.82 ? "✦" : "+", Math.round(mast.x), Math.round(mast.y))
          }
        } else {
          // Paper Light morning Observatory (1:1 pixel-locked to exact same tower, window, dome & mast!)
          const win = mapImg(0.814, 0.654)
          const wf = 0.8 + 0.2 * Math.sin(6.4 * t)
          const winRad = (20 + towerHover * 18) * win.scale * dpr
          const wGrad = ctx.createRadialGradient(win.x, win.y, 1, win.x, win.y, winRad)
          wGrad.addColorStop(
            0,
            `rgba(255, 174, 82, ${((0.46 + towerHover * 0.22) * wf).toFixed(3)})`,
          )
          wGrad.addColorStop(0.55, `rgba(217, 75, 39, ${(0.18 * wf).toFixed(3)})`)
          wGrad.addColorStop(1, "rgba(217, 75, 39, 0)")
          ctx.fillStyle = wGrad
          ctx.beginPath()
          ctx.arc(win.x, win.y, winRad, 0, Math.PI * 2)
          ctx.fill()

          // Sunlit rippling reflection beneath cliff on right bay (same spot as night reflection)
          for (let b = 0; b < 5; b++) {
            const rPt = mapImg(0.814, 0.905 + b * 0.018)
            const waveX = Math.sin(t * 2.5 + b * 1.3) * 3.5 * dpr
            const barA = (0.36 + 0.18 * Math.sin(t * 3.2 + b)) * wf
            ctx.fillStyle = `rgba(255, 250, 232, ${barA.toFixed(3)})`
            ctx.fillRect(
              Math.round(rPt.x - (9 - b) * dpr + waveX),
              Math.round(rPt.y),
              Math.round((18 - b * 2) * dpr),
              Math.max(1.5, 2 * dpr),
            )
          }

          // Morning radio mast tip pulse + expanding crisp vermilion signal ring
          const mast = mapImg(0.835, 0.486)
          const mastPhase = (t * 0.55) % 1
          ctx.strokeStyle = `rgba(${vermilionRgb}, ${(Math.sin(mastPhase * Math.PI) * 0.55).toFixed(3)})`
          ctx.lineWidth = Math.max(1, 1.3 * dpr)
          ctx.setLineDash([pxUnit * 0.75, pxUnit * 0.75])
          ctx.beginPath()
          ctx.arc(mast.x, mast.y, (5 + mastPhase * 22) * dpr, 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])

          ctx.fillStyle = `rgba(${vermilionRgb}, ${(0.55 + 0.45 * Math.sin(t * 3.1)).toFixed(3)})`
          ctx.fillText("✦", Math.round(mast.x), Math.round(mast.y))
        }
      }

      // 6. Pier Scene Living Lanterns (3 pixel-locked flickering lanterns + dancing water reflections + moths!)
      if (isPier) {
        PIER_LANTERNS.forEach((l, i) => {
          const pt = mapImg(l.ix, l.iy)
          if (pt.x < -40 || pt.x > canvas.width + 40 || pt.y < -40 || pt.y > canvas.height + 40) {
            return
          }
          const flicker =
            0.84 + 0.1 * Math.sin(6.3 * t + i * 2.1) + 0.06 * Math.sin(12.1 * t + i * 1.3)
          const boost = lanternHovers[i]
          const haloR = (30 + boost * 24) * l.scale * pt.scale * dpr

          // A) Warm Lantern Halo
          ctx.save()
          if (isDark) ctx.globalCompositeOperation = "lighter"
          const halo = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, haloR)
          if (isDark) {
            const a = Math.min(0.78, (0.42 + boost * 0.28) * flicker)
            halo.addColorStop(0, `rgba(255, 198, 118, ${a.toFixed(3)})`)
            halo.addColorStop(0.45, `rgba(240, 105, 68, ${(a * 0.52).toFixed(3)})`)
            halo.addColorStop(1, "rgba(240, 105, 68, 0)")
          } else {
            const a = Math.min(0.55, (0.34 + boost * 0.2) * flicker)
            halo.addColorStop(0, `rgba(255, 174, 82, ${a.toFixed(3)})`)
            halo.addColorStop(0.48, `rgba(217, 75, 39, ${(a * 0.45).toFixed(3)})`)
            halo.addColorStop(1, "rgba(217, 75, 39, 0)")
          }
          ctx.fillStyle = halo
          ctx.beginPath()
          ctx.arc(pt.x, pt.y, haloR, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()

          // Tiny pulsing flame spark right inside/above the lantern glass
          ctx.font = `600 ${Math.round(10 * dpr)}px ${fontFamily}`
          ctx.fillStyle = isDark
            ? `rgba(255, 224, 166, ${(0.75 * flicker).toFixed(3)})`
            : `rgba(217, 75, 39, ${(0.7 * flicker).toFixed(3)})`
          ctx.fillText(flicker > 0.9 ? "✦" : "+", Math.round(pt.x), Math.round(pt.y))

          // B) Dancing Water Reflection Bars rippling right below each lantern
          for (let b = 0; b < 4; b++) {
            const rIy = l.reflStart + (b / 4) * l.reflSpan
            const rPt = mapImg(l.ix, rIy)
            if (rPt.y > canvas.height) continue
            const sway = Math.sin(t * (2.6 + i * 0.4) + b * 1.45) * (3.5 + b) * dpr
            const barW = Math.max(4, (14 - b * 2.2) * l.scale * dpr)
            const barAlpha =
              (isDark ? 0.36 + 0.16 * Math.sin(t * 3.8 + b + i) : 0.26 + 0.14 * Math.sin(t * 3.5 + b + i)) *
              flicker *
              (1 + boost * 0.35)
            ctx.fillStyle = isDark
              ? `rgba(255, 168, 92, ${Math.min(0.7, barAlpha).toFixed(3)})`
              : `rgba(217, 75, 39, ${Math.min(0.55, barAlpha).toFixed(3)})`
            ctx.fillRect(
              Math.round(rPt.x - barW * 0.5 + sway),
              Math.round(rPt.y),
              Math.round(barW),
              Math.max(1.5, 2 * dpr),
            )
          }

          // C) 2 tiny warm harbor sparks / moths orbiting gently near each lantern
          for (let m = 0; m < 2; m++) {
            const ang = t * (1.2 + i * 0.25 + m * 0.5) + i * 2.4 + m * 3.1
            const mx = pt.x + Math.cos(ang) * (13 + m * 7) * l.scale * dpr
            const my = pt.y + Math.sin(ang * 1.3) * (8 + m * 4) * l.scale * dpr
            const ma = (0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 3.2 + m + i))) * (isDark ? 1 : 0.85)
            ctx.fillStyle = `rgba(${vermilionRgb}, ${ma.toFixed(3)})`
            ctx.fillText("·", Math.round(mx), Math.round(my))
          }
        })
      }

      // 7. Coastal Sea Shimmer Bars & Interactive Water Ripples (Rich in BOTH Dark & Paper Light!)
      if (!isAmbient) {
        for (const sh of shimmers) {
          const wave = Math.pow(Math.max(0, Math.sin(t * sh.speed + sh.phase)), 2.6)
          if (wave < 0.08) continue
          const pt = mapImg(sh.ix, sh.iy)
          if (pt.y < 0 || pt.y > canvas.height || pt.x < 0 || pt.x > canvas.width) continue

          const barW = sh.len * pxUnit * 1.55
          const barH = Math.max(1.6, pxUnit * 0.48)
          if (isDark) {
            ctx.fillStyle = `rgba(237, 234, 226, ${(wave * 0.58).toFixed(3)})`
            ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.round(barW), barH)
          } else {
            // Paper Light morning water: crisp bright sunlit glint + subtle warm stone wave trough underneath!
            ctx.fillStyle = sh.bright
              ? `rgba(255, 254, 248, ${(wave * 0.94).toFixed(3)})`
              : `rgba(74, 68, 59, ${(wave * 0.44).toFixed(3)})`
            ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.round(barW), barH)
            if (sh.bright) {
              ctx.fillStyle = `rgba(74, 68, 59, ${(wave * 0.24).toFixed(3)})`
              ctx.fillRect(Math.round(pt.x + pxUnit * 0.4), Math.round(pt.y + barH), Math.round(barW * 0.72), 1 * dpr)
            }
          }
        }

        for (const rp of ripples) {
          const p = rp.age / rp.maxAge
          const rx = (5 + p * rp.maxRadius) * dpr
          const ry = rx * 0.34
          const a = (1 - p) * (isDark ? 0.6 : 0.55)
          const rcx = rp.x * canvas.width
          const rcy = rp.y * canvas.height
          ctx.lineWidth = Math.max(1.1, 1.4 * dpr)
          ctx.setLineDash([pxUnit, pxUnit])
          ctx.strokeStyle = isDark
            ? `rgba(237, 234, 226, ${a.toFixed(3)})`
            : `rgba(68, 62, 54, ${a.toFixed(3)})`
          ctx.beginPath()
          ctx.ellipse(rcx, rcy, rx, ry, 0, 0, Math.PI * 2)
          ctx.stroke()

          // Sunlit inner cream highlight ring on Paper Light water so ripples shimmer cleanly
          if (!isDark && rx > 8 * dpr) {
            ctx.strokeStyle = `rgba(255, 254, 248, ${(a * 0.85).toFixed(3)})`
            ctx.beginPath()
            ctx.ellipse(rcx, rcy - 1 * dpr, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2)
            ctx.stroke()
          }
          ctx.setLineDash([])
        }
      }

      // 8. Theme-Specific Atmospheric Particles:
      //    Dark Observatory -> glowing cliffside fireflies (Lissajous + cursor orbit)
      //    Paper Light Observatory & Pier -> drifting coastal breeze motes, pine flecks & vermilion leaves!
      if (isDark && isObs) {
        const ffOffX = -tiltX * 8 * dpr
        const ffOffY = -tiltY * 8 * dpr
        ctx.font = `600 ${Math.round(11 * dpr)}px ${fontFamily}`
        for (const f of fireflies) {
          const pulse = 0.5 + 0.5 * Math.sin(t * (1.5 + 2 * f.speed) + f.phase)
          const fx = Math.round(f.x * canvas.width + ffOffX)
          const fy = Math.round(f.y * canvas.height + ffOffY)
          const alpha = 0.25 + 0.7 * pulse
          if (pulse > 0.35) {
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
      } else if (!isDark && !isAmbient) {
        const breezeOffX = -tiltX * 7 * dpr
        const breezeOffY = -tiltY * 7 * dpr
        ctx.font = `600 ${Math.round(11 * dpr)}px ${fontFamily}`
        for (const m of breezeMotes) {
          let mx = m.x * canvas.width + breezeOffX
          let my =
            (m.y + Math.sin(t * m.freq + m.phase) * m.amp) * canvas.height + breezeOffY

          // Gentle pointer wind swirl when cursor glides near a daylight breeze mote
          if (canHover && pointerActive) {
            const dx = mx - pointerPxX
            const dy = my - pointerPxY
            const dist = Math.hypot(dx, dy)
            if (dist < 110 * dpr && dist > 1) {
              const push = (1 - dist / (110 * dpr)) * 18 * dpr
              mx += (dx / dist) * push
              my += (dy / dist) * push - 4 * dpr
            }
          }

          // Avoid overlapping center headline block
          const nmx = mx / canvas.width
          const nmy = my / canvas.height
          if (nmx > 0.28 && nmx < 0.72 && nmy > 0.18 && nmy < 0.56) continue

          const shimmer = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.1 + m.phase))
          ctx.fillStyle = m.vermilion
            ? `rgba(217, 75, 39, ${(shimmer * 0.65).toFixed(3)})`
            : `rgba(68, 62, 54, ${(shimmer * 0.55).toFixed(3)})`
          ctx.fillText(m.glyph, Math.round(mx), Math.round(my))
        }
      }

      ctx.restore()

      // 9. Radial ASCII Bayer-Dither Theme Transition Wavefront (during 820ms switch)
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

    const sectionEl = host.parentElement ?? host

    const isWaterSpot = (nx: number, ny: number): boolean => {
      if (isObs) return ny > 0.72 && nx > 0.14 && nx < 0.84
      if (isPier) return ny > 0.5 && nx > 0.06 && nx < 0.68
      return false
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!canHover || reducedMotion) return
      const rect = host.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      pointerActive = true
      pointerNx = (e.clientX - rect.left) / rect.width
      pointerNy = (e.clientY - rect.top) / rect.height
      targetTiltX = (pointerNx - 0.5) * 2
      targetTiltY = (pointerNy - 0.5) * 2

      if (
        !isAmbient &&
        isWaterSpot(pointerNx, pointerNy) &&
        simTime - lastRippleTime > 0.18 &&
        ripples.length < 9
      ) {
        lastRippleTime = simTime
        ripples.push({
          x: pointerNx,
          y: pointerNy,
          age: 0,
          maxAge: 1.35,
          maxRadius: 26,
        })
      }
    }

    const onPointerLeave = () => {
      pointerActive = false
      targetTiltX = 0
      targetTiltY = 0
    }

    const onPointerDown = (e: PointerEvent) => {
      if (reducedMotion || isAmbient) return
      const target = e.target as HTMLElement | null
      if (target?.closest("a, button, input, textarea, form, [role='menu']")) return

      const rect = host.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const nx = (e.clientX - rect.left) / rect.width
      const ny = (e.clientY - rect.top) / rect.height

      if (isWaterSpot(nx, ny)) {
        ripples.push({ x: nx, y: ny, age: 0, maxAge: 1.75, maxRadius: 44 })
      } else {
        starbursts.push({ x: nx, y: ny, age: 0, maxAge: 0.6 })
        if (themeDarkRef.current && ny < 0.55 && comets.length < 4) {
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
  }, [scene])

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
