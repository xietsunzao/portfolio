"use client"

import type React from "react"
import { isoAt } from "./isoMotion"

export type Pt2 = readonly [number, number]
export type Pt3 = readonly [number, number, number]

// Exact 30-degree true isometric projection matching OS Visualized (O = cos(pi/6), St = 0.5)
export const ISO_X = 0.8660254
export const ISO_Y = 0.5

function r2(v: number): number {
  return Math.round(v * 100) / 100
}

export function iso(x: number, y: number, z = 0): Pt2 {
  return [r2((x - y) * ISO_X), r2((x + y) * ISO_Y - z)]
}

export function ptsStr(pts: readonly Pt2[]): string {
  return pts.map(([x, y]) => `${x},${y}`).join(" ")
}

export function pathClosed(pts: readonly Pt2[]): string {
  if (pts.length === 0) return ""
  return `M${pts.map(([x, y]) => `${x} ${y}`).join("L")}Z`
}

export function pathOpen(pts: readonly Pt2[]): string {
  if (pts.length === 0) return ""
  return `M${pts.map(([x, y]) => `${x} ${y}`).join("L")}`
}

export function isoPolylineD(pts3D: readonly Pt3[]): string {
  return pathOpen(pts3D.map(([x, y, z]) => iso(x, y, z)))
}

// Smooth cubic & overshoot easing curves (matching OS Visualized mR)
export function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2
}

export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return 1 - Math.pow(1 - c, 3)
}

export function easeBackOut(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return 1 + 2.35 * Math.pow(c - 1, 3) + 1.35 * Math.pow(c - 1, 2)
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function parseHex(hex: string): readonly [number, number, number] {
  const h = hex.replace("#", "")
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function lerpHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = parseHex(hexA)
  const [r2v, g2, b2] = parseHex(hexB)
  const k = Math.max(0, Math.min(1, t))
  const r = Math.round(r1 + (r2v - r1) * k)
  const g = Math.round(g1 + (g2 - g1) * k)
  const b = Math.round(b1 + (b2 - b1) * k)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

/**
 * Sample a rounded rectangle in 2D world (x, y) space before isometric projection.
 * Mirrors OS Visualized's `wt(x0, y0, x1, y1, r, segs=6)` so corners wrap smoothly.
 */
export function roundedRect2D(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius = 0,
  segs = 6,
): Pt2[] {
  const r = Math.max(0, Math.min(radius, (x1 - x0) / 2, (y1 - y0) / 2))
  if (r <= 0.1) {
    return [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ]
  }
  const corners: readonly [number, number, number, number][] = [
    [x1 - r, y0 + r, -Math.PI / 2, 0],
    [x1 - r, y1 - r, 0, Math.PI / 2],
    [x0 + r, y1 - r, Math.PI / 2, Math.PI],
    [x0 + r, y0 + r, Math.PI, (3 * Math.PI) / 2],
  ]
  const pts: Pt2[] = []
  for (const [cx, cy, a0, a1] of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + ((a1 - a0) * i) / segs
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
    }
  }
  return pts
}

/**
 * Andrew's monotone chain 2D convex hull for clean outer silhouette stroke around rounded prisms.
 */
export function convexHull2D(points: readonly Pt2[]): Pt2[] {
  if (points.length <= 3) return [...points]
  const sorted = [...points].sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]))
  const cross = (o: Pt2, a: Pt2, b: Pt2) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

  const lower: Pt2[] = []
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop()
    }
    lower.push(p)
  }
  const upper: Pt2[] = []
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i]
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop()
    }
    upper.push(p)
  }
  lower.pop()
  upper.pop()
  return [...lower, ...upper]
}

export interface MeasuredIsoPath {
  pts: Pt2[]
  cumLen: number[]
  totalLen: number
}

export function measureIsoPath(pts3D: readonly Pt3[]): MeasuredIsoPath {
  const pts = pts3D.map(([x, y, z]) => iso(x, y, z))
  const cumLen = [0]
  let total = 0
  for (let i = 0; i < pts.length - 1; i++) {
    total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
    cumLen.push(total)
  }
  return { pts, cumLen, totalLen: total }
}

/**
 * OS Visualized snappy pixel-velocity burst packet sampler (`TR = 175 px/sec`, `ER = 14px` edge fade).
 * Instead of crawling endlessly, a packet zips cleanly across the rail in `totalLen / speedPx`,
 * triggers a crisp arrival window (`arriveT` in `0..1` over `pingSec`), then rests cleanly before the next burst.
 */
export function sampleBurstPath(
  path: MeasuredIsoPath,
  simTime: number,
  speedPx = 172,
  cycleSec = 2.4,
  delaySec = 0,
  fadePx = 14,
  pingSec = 0.62,
): { x: number; y: number; alpha: number; traveling: boolean; arriveT: number } {
  // Eased travel peaks at about 1.6 times the average speed, so the trip gets longer to match.
  const travelSec = Math.max(0.6, (path.totalLen / speedPx) * 1.35)
  const effectiveCycle = Math.max(cycleSec, travelSec + pingSec + 0.18)
  const raw = simTime - delaySec
  if (raw < 0) {
    return { x: path.pts[0][0], y: path.pts[0][1], alpha: 0, traveling: false, arriveT: -1 }
  }
  const phaseSec = raw % effectiveCycle
  if (phaseSec <= travelSec) {
    const u = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, phaseSec / travelSec))
    const dist = u * path.totalLen
    const fade = Math.min(fadePx, path.totalLen / 3)
    const alpha = Math.min(1, Math.min(dist, path.totalLen - dist) / fade)
    for (let i = 0; i < path.pts.length - 1; i++) {
      const start = path.cumLen[i]
      const end = path.cumLen[i + 1]
      if (dist <= end || i === path.pts.length - 2) {
        const segLen = end - start
        const f = segLen > 0 ? (dist - start) / segLen : 0
        return {
          x: path.pts[i][0] + (path.pts[i + 1][0] - path.pts[i][0]) * f,
          y: path.pts[i][1] + (path.pts[i + 1][1] - path.pts[i][1]) * f,
          alpha,
          traveling: true,
          arriveT: -1,
        }
      }
    }
  }
  const after = phaseSec - travelSec
  const arriveT = after >= 0 && after <= pingSec ? after / pingSec : -1
  const last = path.pts[path.pts.length - 1]
  return { x: last[0], y: last[1], alpha: 0, traveling: false, arriveT }
}

/**
 * Direct-DOM updater for an isometric arrival ping ring (`IsoPingRing`).
 * Expands from scale `0.92 -> 1.20` while fading `0 -> 0.92 -> 0` over `arriveT` (`0..1`).
 */
export function updatePingRing(
  ringEl: SVGPathElement | null,
  cx: number,
  cy: number,
  arriveT: number,
): void {
  if (!ringEl) return
  if (arriveT < 0 || arriveT >= 1) {
    if (ringEl.dataset.pOn !== "0") {
      ringEl.dataset.pOn = "0"
      ringEl.setAttribute("opacity", "0")
    }
    return
  }
  ringEl.dataset.pOn = "1"
  const e = easeOutCubic(arriveT)
  const scale = 0.92 + 0.28 * e
  const opacity = arriveT < 0.16 ? (arriveT / 0.16) * 0.92 : (1 - (arriveT - 0.16) / 0.84) * 0.92
  ringEl.setAttribute("opacity", Math.max(0, opacity).toFixed(3))
  ringEl.setAttribute(
    "transform",
    `translate(${r2(cx)} ${r2(cy)}) scale(${scale.toFixed(4)}) translate(${r2(-cx)} ${r2(-cy)})`,
  )
}

/**
 * Lightweight isometric perimeter arrival ring (`OS Visualized .ping-ring` equivalent).
 * Driven directly via ref in `rAF` (0 filters, pure vector stroke + transform + opacity).
 */
export function IsoPingRing({
  ringRef,
  x0,
  y0,
  x1,
  y1,
  z = 2,
  r = 8,
  stroke,
}: {
  ringRef: React.Ref<SVGPathElement>
  x0: number
  y0: number
  x1: number
  y1: number
  z?: number
  r?: number
  stroke: string
}): React.JSX.Element {
  const pts = roundedRect2D(x0 - 4, y0 - 4, x1 + 4, y1 + 4, r + 2, 4).map(([x, y]) => iso(x, y, z))
  return (
    <path
      ref={ringRef}
      d={pathClosed(pts)}
      fill="none"
      stroke={stroke}
      strokeWidth={2.1}
      opacity={0}
      pointerEvents="none"
    />
  )
}

/**
 * OS Visualized geometric polyline clipping (`HR(pts, draw)`):
 * returns the exact sub-polyline from 0% to `progress` along a measured 3D rail
 * so copper pipes physically draw outward from source to target on step transitions.
 */
export function partialIsoPathD(path: MeasuredIsoPath, progress: number): string {
  if (progress <= 0.002 || path.pts.length < 2) return ""
  if (progress >= 0.998) return pathOpen(path.pts)
  const target = progress * path.totalLen
  const out: Pt2[] = [path.pts[0]]
  for (let i = 0; i < path.pts.length - 1; i++) {
    const start = path.cumLen[i]
    const end = path.cumLen[i + 1]
    if (target >= end) {
      out.push(path.pts[i + 1])
    } else {
      const segLen = end - start
      const f = segLen > 0 ? Math.max(0, (target - start) / segLen) : 0
      out.push([
        r2(path.pts[i][0] + (path.pts[i + 1][0] - path.pts[i][0]) * f),
        r2(path.pts[i][1] + (path.pts[i + 1][1] - path.pts[i][1]) * f),
      ])
      break
    }
  }
  return pathOpen(out)
}

/**
 * Direct-DOM progressive pipe updater with settled-state guard (zero DOM writes once settled).
 */
export function setPipeDrawProgress(
  group: SVGGElement | null,
  path: MeasuredIsoPath,
  progress: number,
): void {
  if (!group) return
  const clamped = Math.max(0, Math.min(1, progress))
  const key = clamped.toFixed(3)
  if (group.dataset.drawP === key) return
  group.dataset.drawP = key
  const d = partialIsoPathD(path, clamped)
  const hidden = d === ""
  const nodes = group.querySelectorAll<SVGPathElement>("path[data-pipe-draw='1']")
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i]
    if (hidden) {
      el.setAttribute("opacity", "0")
    } else {
      el.removeAttribute("opacity")
      el.setAttribute("d", d)
    }
  }
}

export interface IsoTone {
  top: string
  left: string
  right: string
}

export interface IsoPalette {
  gridStroke: string
  gridNode: string
  shadowFill: string
  shadowOpacity: number
  tickStroke: string
  pad: IsoTone
  lid: IsoTone
  hubBase: IsoTone
  hubCore: IsoTone
  hubTop: IsoTone
  chipBase: IsoTone
  chipLid: IsoTone
  sage: IsoTone
  cardWarm: IsoTone
  cardSand: IsoTone
  cylTop: string
  cylSide: string
  cylMid: string
  cylDark: string
  screenFill: string
  screenGlow: string
  screenOk: string
  ink: string
  inkMuted: string
  topText: string
  wallText: string
  coreText: string
  spec: string
  pipeOuter: string
  pipeMid: string
  pipeHi: string
  gateLine: string
  gateUnder: string
  legacyOuter: string
  legacyMid: string
  legacyHi: string
  accent: string
  accentPill: string
  okPill: string
  dataPill: string
  patinaInk: string
  patinaLightOpacity: number
  patinaDeepOpacity: number
  patinaTopOpacity: number
  patinaShadowInk: string
  patinaShadowOpacity: number
}

export function getIsoPalette(isDark: boolean): IsoPalette {
  if (!isDark) {
    return {
      gridStroke: "#EAE1D5",
      gridNode: "#B6A18E",
      shadowFill: "#7A4A2A",
      shadowOpacity: 0.1,
      tickStroke: "#9C8A7E",
      pad: { top: "#F6ECE2", left: "#E3CFC0", right: "#ECDBCD" },
      lid: { top: "#FDF6EE", left: "#EFE0D3", right: "#E7D5C6" },
      hubBase: { top: "#F4E6DA", left: "#E7D4C5", right: "#EEDFD2" },
      hubCore: { top: "#F2A174", left: "#EB9665", right: "#DF814E" },
      hubTop: { top: "#FDF5EC", left: "#F0DFD0", right: "#E7D2C1" },
      chipBase: { top: "#8C8680", left: "#6D6863", right: "#5E5A55" },
      chipLid: { top: "#ECE8E3", left: "#CFCAC5", right: "#C0BBB5" },
      sage: { top: "#B8C7B2", left: "#9EB097", right: "#8EA187" },
      cardWarm: { top: "#F0B191", left: "#CE7D5B", right: "#DF906C" },
      cardSand: { top: "#F8DEA8", left: "#DBAB69", right: "#EEC683" },
      cylTop: "#E2E8EA",
      cylSide: "#C2CDD1",
      cylMid: "#D8E1E4",
      cylDark: "#9AA8AE",
      screenFill: "#202A2E",
      screenGlow: "#EC6438",
      screenOk: "#479D6E",
      ink: "#463830",
      inkMuted: "#6F6056",
      topText: "#554B44",
      wallText: "#2D2520",
      coreText: "#FFF7F0",
      spec: "#FFFFFF",
      pipeOuter: "#B86036",
      pipeMid: "#E9905C",
      pipeHi: "#F9CCA8",
      gateLine: "#9A7B69",
      gateUnder: "#ECD9CA",
      legacyOuter: "#6C645E",
      legacyMid: "#9C938B",
      legacyHi: "#D4CCC5",
      accent: "#C84B24",
      accentPill: "#D15036",
      okPill: "#43875C",
      dataPill: "#3B7D87",
      patinaInk: "#3A2B22",
      patinaLightOpacity: 0.25,
      patinaDeepOpacity: 0.42,
      patinaTopOpacity: 0.12,
      patinaShadowInk: "#66422A",
      patinaShadowOpacity: 0.28,
    }
  }

  return {
    gridStroke: "#282522",
    gridNode: "#75685C",
    shadowFill: "#000000",
    shadowOpacity: 0.4,
    tickStroke: "#5C544D",
    pad: { top: "#302C28", left: "#24211E", right: "#292622" },
    lid: { top: "#3C3732", left: "#2E2A26", right: "#262320" },
    hubBase: { top: "#2E2A26", left: "#23201D", right: "#282521" },
    hubCore: { top: "#E57A4B", left: "#D46638", right: "#BE5328" },
    hubTop: { top: "#423D37", left: "#332F2A", right: "#2A2723" },
    chipBase: { top: "#3E3B37", left: "#2C2A27", right: "#23211F" },
    chipLid: { top: "#6A655F", left: "#524E49", right: "#45423E" },
    sage: { top: "#465645", left: "#374436", right: "#2D382C" },
    cardWarm: { top: "#C7714D", left: "#9E5334", right: "#B1603E" },
    cardSand: { top: "#C6A468", left: "#9A7D49", right: "#AE8F57" },
    cylTop: "#6F838A",
    cylSide: "#4D5F66",
    cylMid: "#5F737B",
    cylDark: "#38464C",
    screenFill: "#12191C",
    screenGlow: "#F57044",
    screenOk: "#56BA82",
    ink: "#141210",
    inkMuted: "#6F6860",
    topText: "#EAE3DA",
    wallText: "#D6CFC5",
    coreText: "#FFF6EE",
    spec: "#FFF4E8",
    pipeOuter: "#8C3E22",
    pipeMid: "#E67B48",
    pipeHi: "#FAD0AE",
    gateLine: "#967F72",
    gateUnder: "#322C28",
    legacyOuter: "#36332F",
    legacyMid: "#625D57",
    legacyHi: "#8F8880",
    accent: "#E66238",
    accentPill: "#E65F36",
    okPill: "#4DA673",
    dataPill: "#4C9AA6",
    patinaInk: "#E8DDD0",
    patinaLightOpacity: 0.16,
    patinaDeepOpacity: 0.3,
    patinaTopOpacity: 0.09,
    patinaShadowInk: "#948576",
    patinaShadowOpacity: 0.24,
  }
}

export function IsoDefs({
  prefix,
  palette,
}: {
  prefix: string
  palette: IsoPalette
}): React.JSX.Element {
  return (
    <defs>
      {/* Exact OS Visualized 30-degree isometric drafting grid (58.89 x 34) + ASCII '+' intersection reticles */}
      <pattern id={`${prefix}-grid`} width="58.89" height="34" patternUnits="userSpaceOnUse">
        <path
          d="M0 0L58.89 34M58.89 0L0 34"
          fill="none"
          stroke={palette.gridStroke}
          strokeWidth="1"
        />
        <path
          d="M27.3 17H31.6M29.45 14.85V19.15M0 0H2.2M0 0V2.2M56.69 0H58.89M58.89 0V2.2M0 31.8V34M0 34H2.2M58.89 31.8V34M56.69 34H58.89"
          fill="none"
          stroke={palette.gridNode}
          strokeOpacity="0.6"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
      </pattern>

      <radialGradient id={`${prefix}-grid-fade`} cx="50%" cy="50%" r="54%">
        <stop offset="0%" stopColor="#fff" stopOpacity="0.95" />
        <stop offset="72%" stopColor="#fff" stopOpacity="0.32" />
        <stop offset="100%" stopColor="#fff" stopOpacity="0" />
      </radialGradient>

      <mask id={`${prefix}-grid-mask`}>
        <rect x="-1400" y="-900" width="2800" height="1800" fill={`url(#${prefix}-grid-fade)`} />
      </mask>

      {/* Smooth metallic cylinder side gradient */}
      <linearGradient id={`${prefix}-cyl-grad`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={palette.cylSide} />
        <stop offset="44%" stopColor={palette.cylMid} />
        <stop offset="100%" stopColor={palette.cylDark} />
      </linearGradient>

      {/* Tier 1: Mid-lit ASCII/Bayer patina ('.' and ':') for left-facing walls */}
      <pattern id={`${prefix}-patina-light`} width="9" height="9" patternUnits="userSpaceOnUse">
        <rect
          x="1.5"
          y="1.5"
          width="1.2"
          height="1.2"
          fill={palette.patinaInk}
          fillOpacity={palette.patinaLightOpacity}
        />
        <rect
          x="6"
          y="4.8"
          width="1.15"
          height="1.15"
          fill={palette.patinaInk}
          fillOpacity={palette.patinaLightOpacity * 0.95}
        />
        <rect
          x="6"
          y="7.1"
          width="1.15"
          height="1.15"
          fill={palette.patinaInk}
          fillOpacity={palette.patinaLightOpacity * 0.95}
        />
      </pattern>

      {/* Tier 2: Deep-shaded ASCII/Bayer patina ('+', ':', '.', 'x') for right-facing walls & cylinder shade */}
      <pattern id={`${prefix}-patina-deep`} width="9" height="9" patternUnits="userSpaceOnUse">
        <path
          d="M2.2 0.7V3.7M0.7 2.2H3.7"
          stroke={palette.patinaInk}
          strokeWidth="0.9"
          strokeOpacity={palette.patinaDeepOpacity}
          strokeLinecap="square"
        />
        <rect
          x="6.2"
          y="1"
          width="1.1"
          height="1.1"
          fill={palette.patinaInk}
          fillOpacity={palette.patinaDeepOpacity * 0.9}
        />
        <rect
          x="6.2"
          y="3"
          width="1.1"
          height="1.1"
          fill={palette.patinaInk}
          fillOpacity={palette.patinaDeepOpacity * 0.9}
        />
        <rect
          x="1.7"
          y="6.2"
          width="1.15"
          height="1.15"
          fill={palette.patinaInk}
          fillOpacity={palette.patinaDeepOpacity * 0.85}
        />
        <path
          d="M5.6 5.6L7.9 7.9M7.9 5.6L5.6 7.9"
          stroke={palette.patinaInk}
          strokeWidth="0.85"
          strokeOpacity={palette.patinaDeepOpacity * 0.92}
          strokeLinecap="square"
        />
      </pattern>

      {/* Tier 3: Airy ceramic ASCII grain ('.' and micro '+') for top surfaces without hurting typography contrast */}
      <pattern id={`${prefix}-patina-top`} width="12" height="12" patternUnits="userSpaceOnUse">
        <rect
          x="2.4"
          y="2.4"
          width="1.05"
          height="1.05"
          fill={palette.patinaInk}
          fillOpacity={palette.patinaTopOpacity}
        />
        <path
          d="M8.8 7.6V10M7.6 8.8H10"
          stroke={palette.patinaInk}
          strokeWidth="0.7"
          strokeOpacity={palette.patinaTopOpacity * 1.1}
          strokeLinecap="square"
        />
      </pattern>

      {/* Tier 4: Ordered ASCII halftone pattern inside floating island cast shadows */}
      <pattern id={`${prefix}-patina-shadow`} width="8" height="8" patternUnits="userSpaceOnUse">
        <rect
          x="1.4"
          y="1.4"
          width="1.2"
          height="1.2"
          fill={palette.patinaShadowInk}
          fillOpacity={palette.patinaShadowOpacity}
        />
        <path
          d="M5.8 4.4V7.2M4.4 5.8H7.2"
          stroke={palette.patinaShadowInk}
          strokeWidth="0.85"
          strokeOpacity={palette.patinaShadowOpacity * 0.95}
          strokeLinecap="square"
        />
      </pattern>
    </defs>
  )
}

/**
 * Rounded Isometric Extruded Prism (exact OS Visualized `Et.prism` math):
 * - Polygonal rounded corners (`segs=6`)
 * - Continuous corner-wrap facet shading via `lerpHex(right, left, atan2(ny, nx)/(pi/2))`
 * - Subtle engraved ASCII/Bayer patina over shaded walls
 * - Recessed `-1.4px` specular top-edge white bevel
 * - Seamless 2D Convex Hull outer contour stroke (zero ugly inner corner creases!)
 */
export function IsoPrism({
  prefix,
  x0,
  y0,
  x1,
  y1,
  z0,
  z1,
  r = 6,
  segs = 4,
  tone,
  stroke,
  spec,
  strokeWidth = 1.25,
  highlight = 0.65,
  patina = true,
  topPatina = true,
}: {
  prefix: string
  x0: number
  y0: number
  x1: number
  y1: number
  z0: number
  z1: number
  r?: number
  segs?: number
  tone: IsoTone
  stroke: string
  spec: string
  strokeWidth?: number
  highlight?: number
  patina?: boolean
  topPatina?: boolean
}): React.JSX.Element {
  const base2D = roundedRect2D(x0, y0, x1, y1, r, segs)
  const topPts = base2D.map(([x, y]) => iso(x, y, z1))
  const botPts = base2D.map(([x, y]) => iso(x, y, z0))
  const n = base2D.length

  const sideQuads: { d: string; fill: string }[] = []
  const deepTop: Pt2[] = []
  const deepBot: Pt2[] = []
  const lightTop: Pt2[] = []
  const lightBot: Pt2[] = []
  const specPts: Pt2[] = []
  let specStarted = false

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const dx = base2D[j][0] - base2D[i][0]
    const dy = base2D[j][1] - base2D[i][1]
    // Outward normal for clockwise 2D loop in screen Y-down coords is (dy, -dx)
    const nx = dy
    const ny = -dx
    const frontFacing = nx + ny > 1e-4

    if (frontFacing) {
      const s = Math.max(0, Math.min(1, Math.atan2(ny, nx) / (Math.PI / 2)))
      const fill = lerpHex(tone.right, tone.left, s)
      sideQuads.push({
        d: pathClosed([topPts[i], topPts[j], botPts[j], botPts[i]]),
        fill,
      })
      if (patina) {
        if (s < 0.48) {
          if (deepTop.length === 0) {
            deepTop.push(topPts[i])
            deepBot.push(botPts[i])
          }
          deepTop.push(topPts[j])
          deepBot.push(botPts[j])
        } else {
          if (lightTop.length === 0) {
            lightTop.push(topPts[i])
            lightBot.push(botPts[i])
          }
          lightTop.push(topPts[j])
          lightBot.push(botPts[j])
        }
      }
      if (!specStarted) {
        specPts.push(iso(base2D[i][0], base2D[i][1], z1 - 1.35))
        specStarted = true
      }
      specPts.push(iso(base2D[j][0], base2D[j][1], z1 - 1.35))
    }
  }

  const deepPatinaD =
    deepTop.length >= 2 ? pathClosed([...deepTop, ...deepBot.slice().reverse()]) : ""
  const lightPatinaD =
    lightTop.length >= 2 ? pathClosed([...lightTop, ...lightBot.slice().reverse()]) : ""
  const hull = convexHull2D([...topPts, ...botPts])

  return (
    <g>
      {sideQuads.map((q, idx) => (
        <path
          key={idx}
          d={q.d}
          fill={q.fill}
          stroke={q.fill}
          strokeWidth={0.65}
          strokeLinejoin="round"
        />
      ))}
      {patina && deepPatinaD && (
        <path d={deepPatinaD} fill={`url(#${prefix}-patina-deep)`} pointerEvents="none" className="iso-grain" />
      )}
      {patina && lightPatinaD && (
        <path d={lightPatinaD} fill={`url(#${prefix}-patina-light)`} pointerEvents="none" className="iso-grain" />
      )}

      {/* Top cap + airy ASCII ceramic grain */}
      <path d={pathClosed(topPts)} fill={tone.top} />
      {patina && topPatina && (
        <path d={pathClosed(topPts)} fill={`url(#${prefix}-patina-top)`} pointerEvents="none" className="iso-grain" />
      )}

      {/* Specular recessed front bevel */}
      {highlight > 0 && specPts.length >= 2 && (
        <path
          d={pathOpen(specPts)}
          fill="none"
          stroke={spec}
          strokeOpacity={highlight}
          strokeWidth={1.15}
          strokeLinecap="round"
        />
      )}

      {/* Subtle top rim */}
      <path
        d={pathClosed(topPts)}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth * 0.82}
        strokeLinejoin="round"
      />

      {/* Seamless outer convex-hull silhouette */}
      <path
        d={pathClosed(hull)}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    </g>
  )
}

export function IsoRoundedShadow({
  prefix,
  palette,
  x0,
  y0,
  x1,
  y1,
  z = 0,
  r = 8,
  grow = 3,
  dx = 7,
  dy = 9,
  opacity,
  halftone = true,
  at,
}: {
  prefix: string
  palette: IsoPalette
  x0: number
  y0: number
  x1: number
  y1: number
  z?: number
  r?: number
  grow?: number
  dx?: number
  dy?: number
  opacity?: number
  halftone?: boolean
  /** When its block starts to drop. The shadow fades in under it, and a ring marks the landing. */
  at?: number
}): React.JSX.Element {
  const outerPts = roundedRect2D(
    x0 - grow - 5,
    y0 - grow - 5,
    x1 + grow + 5,
    y1 + grow + 5,
    r + 3,
    4,
  ).map(([x, y]) => iso(x, y, z))
  const innerPts = roundedRect2D(x0 - grow, y0 - grow, x1 + grow, y1 + grow, r, 4).map(([x, y]) =>
    iso(x, y, z),
  )
  const outerD = pathClosed(outerPts)
  const innerD = pathClosed(innerPts)
  const baseOp = opacity ?? palette.shadowOpacity
  const shadow = (
    <g transform={`translate(${dx} ${dy})`} pointerEvents="none">
      <path d={outerD} fill={palette.shadowFill} opacity={r2(baseOp * 0.36)} />
      <path d={innerD} fill={palette.shadowFill} opacity={r2(baseOp * 0.85)} />
      {halftone && <path d={innerD} fill={`url(#${prefix}-patina-shadow)`} />}
    </g>
  )
  if (at === undefined) return shadow
  const [cx, cy] = iso((x0 + x1) / 2, (y0 + y1) / 2, z)
  return (
    <g {...isoAt(at)} pointerEvents="none">
      <g className="iso-shadow">{shadow}</g>
      <path
        d={pathClosed(outerPts.map(([x, y]) => [r2(x - cx), r2(y - cy)]))}
        fill="none"
        stroke={palette.accent}
        strokeWidth={2}
        opacity={0}
        className="iso-landing"
        data-x={cx}
        data-y={cy}
      />
    </g>
  )
}

/**
 * OS Visualized signature drafting whisker ticks around rounded hardware pads (`Ft`).
 */
export function IsoPadTicks({
  x0,
  y0,
  x1,
  y1,
  z0 = 0,
  z1 = 22,
  stroke,
  len = 11,
  gap = 5,
}: {
  x0: number
  y0: number
  x1: number
  y1: number
  z0?: number
  z1?: number
  stroke: string
  len?: number
  gap?: number
}): React.JSX.Element {
  const segs: [Pt2, Pt2][] = []
  for (const z of [z0, z1]) {
    // Whiskers extending cleanly off the front-left and front-right outer edges
    segs.push([iso(x0 - gap, y1, z), iso(x0 - gap - len, y1, z)])
    segs.push([iso(x1 + gap, y1, z), iso(x1 + gap + len, y1, z)])
    segs.push([iso(x1, y0 - gap, z), iso(x1, y0 - gap - len, z)])
  }
  return (
    <g stroke={stroke} strokeWidth={0.8} strokeOpacity={0.55} strokeLinecap="round">
      {segs.map(([a, b], i) => (
        <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
      ))}
    </g>
  )
}

/** The widest a label may run across its face. */
const LABEL_FILL = 0.72

/** The size at which a label fits a face, going by the site font's average letter widths. */
function fitLabel(text: string, face: number, size: number, letterSpacing = 0): number {
  const ems = [...text].reduce((sum, c) => sum + (c === " " ? 0.25 : /[A-Z]/.test(c) ? 0.66 : 0.55), 0)
  return Math.min(size, r2((face * LABEL_FILL - letterSpacing * text.length) / ems))
}

/**
 * True Isometric Face-Printed Typography (exact OS Visualized `Et.text` affine matrices).
 * Zero flat floating sticker rectangles!
 */
export function IsoFaceText({
  x,
  y,
  z,
  plane,
  text,
  fill,
  fontSize = 14,
  fontWeight = 650,
  letterSpacing,
}: {
  x: number
  y: number
  z: number
  plane: "top-y" | "top-x" | "left" | "right"
  text: string
  fill: string
  fontSize?: number
  fontWeight?: number
  letterSpacing?: number
}): React.JSX.Element {
  const [gx, gy] = iso(x, y, z)
  const matrix =
    plane === "top-y"
      ? `matrix(0.87 -0.5 0.87 0.5 ${gx} ${gy})`
      : plane === "top-x"
        ? `matrix(0.87 0.5 -0.87 0.5 ${gx} ${gy})`
        : plane === "left"
          ? `matrix(0.87 0.5 0 1 ${gx} ${gy})`
          : `matrix(0.87 -0.5 0 1 ${gx} ${gy})`

  return (
    <text
      transform={matrix}
      fill={fill}
      fontSize={fontSize}
      fontWeight={fontWeight}
      letterSpacing={letterSpacing}
      textAnchor="middle"
      dominantBaseline="central"
      className="pointer-events-none select-none"
      style={{ fontFamily: "var(--font-sans), system-ui, sans-serif" }}
    >
      {text}
    </text>
  )
}

export function IsoCylinder({
  prefix,
  cx,
  cy,
  z0,
  h,
  radius,
  palette,
  paused = false,
}: {
  prefix: string
  cx: number
  cy: number
  z0: number
  h: number
  radius: number
  palette: IsoPalette
  paused?: boolean
}): React.JSX.Element {
  const rx = r2(radius * Math.SQRT2 * ISO_X)
  const ry = r2(radius * Math.SQRT2 * ISO_Y)
  const [bx, by] = iso(cx, cy, z0)
  const [tx, ty] = iso(cx, cy, z0 + h)
  const sidePath = `M${r2(tx - rx)} ${ty}L${r2(bx - rx)} ${by}A${rx} ${ry} 0 0 0 ${r2(bx + rx)} ${by}L${r2(tx + rx)} ${ty}Z`
  const rightShadePath = `M${r2(tx)} ${r2(ty + ry)}L${r2(bx)} ${r2(by + ry)}A${rx} ${ry} 0 0 0 ${r2(bx + rx)} ${by}L${r2(tx + rx)} ${ty}Z`

  return (
    <g className="iso-sub iso-sub-1">
      <g className="iso-part-1">
        <path
          d={sidePath}
          fill={`url(#${prefix}-cyl-grad)`}
          stroke={palette.ink}
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
        <path d={sidePath} fill={`url(#${prefix}-patina-light)`} pointerEvents="none" className="iso-grain" />
        <path d={rightShadePath} fill={`url(#${prefix}-patina-deep)`} pointerEvents="none" className="iso-grain" />
        {[0.67, 0.34].map((f, idx) => {
          const [, my] = iso(cx, cy, z0 + h * f)
          const arcD = `M${r2(bx - rx)} ${my}A${rx} ${ry} 0 0 0 ${r2(bx + rx)} ${my}`
          return (
            <g key={f}>
              <path
                d={arcD}
                fill="none"
                stroke={palette.ink}
                strokeOpacity={0.35}
                strokeWidth={1}
              />
              <path
                d={arcD}
                fill="none"
                stroke={palette.pipeHi}
                strokeWidth={1.45}
                strokeLinecap="round"
                className={`iso-platter-${idx} ${paused ? "signal-flow-paused" : ""}`}
              />
            </g>
          )
        })}
        <ellipse
          cx={tx}
          cy={ty}
          rx={rx}
          ry={ry}
          fill={palette.cylTop}
          stroke={palette.ink}
          strokeWidth={1.1}
        />
        <path
          d={`M${r2(tx - rx * 0.72)} ${r2(ty - ry * 0.35)}A${r2(rx * 0.78)} ${r2(ry * 0.78)} 0 0 1 ${r2(tx + rx * 0.72)} ${r2(ty - ry * 0.35)}`}
          fill="none"
          stroke={palette.spec}
          strokeOpacity={0.65}
          strokeWidth={1.15}
          strokeLinecap="round"
        />
      </g>
    </g>
  )
}

export function IsoChipPins({
  x0,
  y0,
  x1,
  y1,
  z = 0,
  count = 6,
  palette,
}: {
  x0: number
  y0: number
  x1: number
  y1: number
  z?: number
  count?: number
  palette: IsoPalette
}): React.JSX.Element {
  const stepX = (x1 - x0 - 16) / Math.max(1, count - 1)
  const stepY = (y1 - y0 - 16) / Math.max(1, count - 1)
  const pins: React.JSX.Element[] = []

  for (let i = 0; i < count; i++) {
    const px = x0 + 8 + i * stepX
    const [a1, a2] = iso(px, y1 + 1, z + 5)
    const [b1, b2] = iso(px, y1 + 5, z + 5)
    const [c1, c2] = iso(px, y1 + 5, z)
    pins.push(
      <polyline
        key={`l-${i}`}
        points={`${a1},${a2} ${b1},${b2} ${c1},${c2}`}
        fill="none"
        stroke={palette.chipLid.left}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />,
      <polyline
        key={`ls-${i}`}
        points={`${a1},${a2} ${b1},${b2} ${c1},${c2}`}
        fill="none"
        stroke={palette.ink}
        strokeWidth={0.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />,
    )

    const py = y0 + 8 + i * stepY
    const [d1, d2] = iso(x1 + 1, py, z + 5)
    const [e1, e2] = iso(x1 + 5, py, z + 5)
    const [f1, f2] = iso(x1 + 5, py, z)
    pins.push(
      <polyline
        key={`r-${i}`}
        points={`${d1},${d2} ${e1},${e2} ${f1},${f2}`}
        fill="none"
        stroke={palette.chipLid.right}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />,
      <polyline
        key={`rs-${i}`}
        points={`${d1},${d2} ${e1},${e2} ${f1},${f2}`}
        fill="none"
        stroke={palette.ink}
        strokeWidth={0.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />,
    )
  }
  return <g>{pins}</g>
}

/**
 * Iconic OS-Visualized 3-Tier Rounded Center Hub:
 * Base cream plinth -> glowing vermilion core collar (with left-wall face text) -> rounded ceramic lid (with top-face text).
 */
export function IsoLayeredHub({
  prefix,
  cx,
  cy,
  halfW = 48,
  halfD = 48,
  topText,
  coreText,
  coreSize = 8.5,
  palette,
  paused = false,
}: {
  prefix: string
  cx: number
  cy: number
  halfW?: number
  halfD?: number
  topText: string
  coreText: string
  coreSize?: number
  palette: IsoPalette
  paused?: boolean
}): React.JSX.Element {
  const bw = halfW + 10
  const bd = halfD + 10
  const pipCoords = [-18, 0, 18].map((dy) => iso(cx + halfW + 0.4, cy + dy, 23.5))

  return (
    <g>
      {/* Tier 0: Base cream plinth */}
      <IsoPrism
        prefix={prefix}
        x0={cx - bw}
        y0={cy - bd}
        x1={cx + bw}
        y1={cy + bd}
        z0={0}
        z1={15}
        r={7}
        tone={palette.hubBase}
        stroke={palette.ink}
        spec={palette.spec}
        highlight={0.5}
      />
      <IsoRoundedShadow
        prefix={prefix}
        palette={palette}
        x0={cx - halfW}
        y0={cy - halfD}
        x1={cx + halfW}
        y1={cy + halfD}
        z={15}
        r={9}
        grow={2}
        dx={3}
        dy={3}
        opacity={0.16}
        halftone={false}
      />

      {/* Tier 1: Vermilion core collar (articulates independently on entrance & focus) */}
      <g className="iso-sub iso-hub-core">
        <g className="iso-part-1">
          <IsoPrism
            prefix={prefix}
            x0={cx - halfW}
            y0={cy - halfD}
            x1={cx + halfW}
            y1={cy + halfD}
            z0={15}
            z1={32}
            r={9}
            tone={palette.hubCore}
            stroke={palette.ink}
            spec={palette.spec}
            highlight={0.35}
            topPatina={false}
          />
          <IsoFaceText
            x={cx}
            y={cy + halfD}
            z={23.5}
            plane="left"
            text={coreText}
            fill={palette.coreText}
            fontSize={fitLabel(coreText, halfW * 2, coreSize, coreSize > 10 ? 0 : 0.6)}
            fontWeight={700}
            letterSpacing={coreSize > 10 ? undefined : 0.6}
          />
          {/* 3 sequential lock-claim LED pips along right-facing core collar */}
          {pipCoords.map(([px, py], i) => (
            <circle
              key={i}
              cx={px}
              cy={py}
              r={1.65}
              fill={palette.coreText}
              className={`iso-pip-${i} ${paused ? "signal-flow-paused" : ""}`}
            />
          ))}
        </g>
      </g>

      {/* Tier 2: Ceramic lid (drops in last & opens a crisp floating micro-gap on focus) */}
      <g className="iso-sub iso-hub-top">
        <g className="iso-part-2">
          <IsoPrism
            prefix={prefix}
            x0={cx - halfW}
            y0={cy - halfD}
            x1={cx + halfW}
            y1={cy + halfD}
            z0={32}
            z1={50}
            r={9}
            tone={palette.hubTop}
            stroke={palette.ink}
            spec={palette.spec}
            highlight={0.85}
          />
          <IsoFaceText
            x={cx}
            y={cy}
            z={50.2}
            plane="top-y"
            text={topText}
            fill={palette.topText}
            fontSize={fitLabel(topText, halfD * 2, 22, 0.6)}
            fontWeight={700}
            letterSpacing={0.6}
          />
        </g>
      </g>
    </g>
  )
}

/**
 * 3-Pass Layered Copper / Gate Pipe matching OS Visualized `.link--wire` and `.link--gate`.
 * Supports optional `pipeRef` + `progressive` mode for smooth direct-DOM geometric polyline drawing.
 */
export function IsoPipe({
  pts3D,
  palette,
  kind = "wire",
  active = true,
  paused = false,
  pipeRef,
  progressive = false,
}: {
  pts3D: readonly Pt3[]
  palette: IsoPalette
  kind?: "wire" | "gate" | "legacy"
  active?: boolean
  paused?: boolean
  pipeRef?: React.Ref<SVGGElement>
  progressive?: boolean
}): React.JSX.Element {
  const d = isoPolylineD(pts3D)
  if (kind === "gate") {
    return (
      <g
        ref={pipeRef}
        style={{
          opacity: active ? 1 : 0.22,
          transition: "opacity 320ms cubic-bezier(0.23, 1, 0.32, 1)",
        }}
      >
        {progressive && (
          <path
            className="iso-track"
            d={d}
            fill="none"
            stroke={palette.gateUnder}
            strokeOpacity={0.35}
            strokeWidth={4.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        <path
          data-pipe-draw="1"
          d={d}
          fill="none"
          stroke={palette.gateUnder}
          strokeWidth={5.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          data-pipe-draw="1"
          d={d}
          fill="none"
          stroke={palette.gateLine}
          strokeWidth={1.65}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="6 5"
          className={`iso-dash-run ${paused ? "signal-flow-paused" : ""}`}
        />
      </g>
    )
  }

  const c1 = kind === "legacy" ? palette.legacyOuter : palette.pipeOuter
  const c2 = kind === "legacy" ? palette.legacyMid : palette.pipeMid
  const c3 = kind === "legacy" ? palette.legacyHi : palette.pipeHi

  return (
    <g
      ref={pipeRef}
      style={{
        opacity: progressive ? 1 : active ? 1 : 0.24,
        transition: "opacity 320ms cubic-bezier(0.23, 1, 0.32, 1)",
      }}
    >
      {progressive && (
        <path
          className="iso-track"
          d={d}
          fill="none"
          stroke={c1}
          strokeOpacity={0.2}
          strokeWidth={4.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <path
        data-pipe-draw="1"
        d={d}
        fill="none"
        stroke={c1}
        strokeWidth={5.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        data-pipe-draw="1"
        d={d}
        fill="none"
        stroke={c2}
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        data-pipe-draw="1"
        d={d}
        fill="none"
        stroke={c3}
        strokeWidth={1.05}
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(0 -1.15)"
      />
      {kind === "wire" && active && (
        <path
          data-pipe-draw="1"
          d={d}
          fill="none"
          stroke={palette.spec}
          strokeOpacity={0.72}
          strokeWidth={1.15}
          strokeLinecap="square"
          strokeDasharray="1.4 7.6"
          transform="translate(0 -1.15)"
          className={`iso-dash-run ${paused ? "signal-flow-paused" : ""}`}
        />
      )}
    </g>
  )
}

/** One heartbeat as [phase, height] pairs. */
const ECG_KNOTS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.4, 0],
  [0.45, -2],
  [0.51, 5.4],
  [0.57, -2.6],
  [0.62, 0],
  [1, 0],
]

export function buildEcgPoints(
  xFace: number,
  yStart: number,
  ySpan: number,
  zMid: number,
  phaseTime: number,
): string {
  const pts: string[] = []
  // Fewer points than this and the peaks flicker as the wave slides past them.
  for (let i = 0; i <= 80; i++) {
    const f = i / 80
    const raw = (f * 2.0 - phaseTime * 0.8) % 1
    const p = raw < 0 ? raw + 1 : raw
    const k = ECG_KNOTS.findIndex(([at]) => at >= p)
    const [p0, v0] = ECG_KNOTS[Math.max(0, k - 1)]
    const [p1, v1] = ECG_KNOTS[k]
    const spike = p1 > p0 ? lerp(v0, v1, (p - p0) / (p1 - p0)) : v1
    const [ex, ey] = iso(xFace, yStart + f * ySpan, zMid + spike)
    pts.push(`${ex},${ey}`)
  }
  return pts.join(" ")
}
