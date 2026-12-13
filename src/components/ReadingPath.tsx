"use client"

import { useEffect, useRef, useState } from "react"
import { Box } from "@/components/SystemsScene"
import "@/components/systems-scene.css"

type Dir = "right" | "down"

// One red segment of the reading's route. The path stops 10 units short of the tip, where its head sits.
type Segment = {
  d: string
  tip: readonly [number, number]
  dir: Dir
  delay: number
}

type Node = {
  x: number
  y: number
  width?: number
  title: string
  note: string
  // Seconds into the run when the reading arrives. Left out for boxes off the reading's route.
  at?: number
}

type EdgeLabel = { x: number; y: number; text: string; anchor?: "middle" | "end" }

type Layout = {
  id: string
  viewBox: string
  boundary: { x: number; y: number; width: number; height: number; label: string }
  nodes: readonly Node[]
  segments: readonly Segment[]
  // Grey edges off the route: the pumps and their hub.
  edges: readonly string[]
  labels: readonly EdgeLabel[]
}

// The reading reaches each box 0.75 s after the last one. systems-scene.css gives each edge 0.5 s of travel.
const step = 0.75

function at(n: number): number {
  return n * step
}

function leave(n: number): number {
  return at(n) + 0.15
}

const desktop: Layout = {
  id: "rp-desktop",
  viewBox: "0 0 1200 476",
  boundary: { x: 232, y: 36, width: 748, height: 428, label: "Hospital servers, on-premises" },
  nodes: [
    { x: 2, y: 60, width: 212, title: "Bedside monitor", note: "bed 4: HR 96", at: at(0) },
    { x: 252, y: 60, width: 212, title: "Webhook receiver", note: "retry, alarm dedup", at: at(1) },
    { x: 502, y: 60, width: 212, title: "Transactional inbox", note: "SKIP LOCKED claims", at: at(2) },
    { x: 752, y: 60, width: 212, title: "Vitals writer", note: "per-minute rows", at: at(3) },
    { x: 2, y: 220, width: 212, title: "Infusion pumps", note: "same ICU bed" },
    { x: 252, y: 220, width: 212, title: "Infusion device hub", note: "deployed by the CLI" },
    { x: 502, y: 220, width: 212, title: "TimescaleDB", note: "vitals history", at: at(4) },
    { x: 752, y: 220, width: 212, title: "WebSocket gateway", note: "one feed per bed", at: at(4) },
    { x: 1000, y: 220, title: "Nurse screens", note: "live vitals, alarms", at: at(5) },
    { x: 502, y: 380, width: 212, title: "SIMRS integration", note: "every 5 minutes", at: at(5) },
    { x: 1000, y: 380, title: "Hospital SIMRS", note: "hospital-owned", at: at(6) },
  ],
  segments: [
    { d: "M214,92 H242", tip: [252, 92], dir: "right", delay: leave(0) },
    { d: "M464,92 H492", tip: [502, 92], dir: "right", delay: leave(1) },
    { d: "M714,92 H742", tip: [752, 92], dir: "right", delay: leave(2) },
    { d: "M800,124 V172 H608 V210", tip: [608, 220], dir: "down", delay: leave(3) },
    { d: "M880,124 V210", tip: [880, 220], dir: "down", delay: leave(3) },
    { d: "M964,252 H990", tip: [1000, 252], dir: "right", delay: leave(4) },
    { d: "M608,284 V370", tip: [608, 380], dir: "down", delay: leave(4) },
    { d: "M714,396 H990", tip: [1000, 396], dir: "right", delay: leave(5) },
    { d: "M714,432 H990", tip: [1000, 432], dir: "right", delay: leave(5) },
  ],
  edges: ["M214,252 H248", "M358,220 V128"],
  labels: [
    { x: 233, y: 50, text: "webhook", anchor: "middle" },
    { x: 368, y: 178, text: "readings" },
    { x: 618, y: 162, text: "per-minute vitals" },
    { x: 1000, y: 208, text: "WebSocket" },
    { x: 726, y: 388, text: "results every 5 min" },
    { x: 726, y: 424, text: "HMAC-signed chart links" },
  ],
}

// Phones get their own drawing: one column, two where the route splits, so labels keep their real size.
const mobile: Layout = {
  id: "rp-mobile",
  viewBox: "0 0 340 992",
  boundary: { x: 2, y: 100, width: 336, height: 664, label: "On-premises" },
  nodes: [
    { x: 6, y: 8, width: 166, title: "Bedside monitor", note: "bed 4: HR 96", at: at(0) },
    { x: 176, y: 8, width: 158, title: "Infusion pumps", note: "same ICU bed" },
    { x: 176, y: 136, width: 158, title: "Infusion hub", note: "deployed by CLI" },
    { x: 6, y: 248, width: 328, title: "Webhook receiver", note: "retry, alarm dedup", at: at(1) },
    { x: 6, y: 356, width: 328, title: "Transactional inbox", note: "SKIP LOCKED claims", at: at(2) },
    { x: 6, y: 464, width: 328, title: "Vitals writer", note: "per-minute rows", at: at(3) },
    { x: 6, y: 584, width: 162, title: "WebSocket", note: "per-bed feed", at: at(4) },
    { x: 172, y: 584, width: 162, title: "TimescaleDB", note: "vitals history", at: at(4) },
    { x: 172, y: 692, width: 162, title: "SIMRS sync", note: "every 5 minutes", at: at(5) },
    { x: 6, y: 808, width: 162, title: "Nurse screens", note: "live vitals", at: at(5) },
    { x: 6, y: 920, width: 328, title: "Hospital SIMRS", note: "hospital-owned", at: at(6) },
  ],
  segments: [
    { d: "M40,72 V238", tip: [40, 248], dir: "down", delay: leave(0) },
    { d: "M170,312 V346", tip: [170, 356], dir: "down", delay: leave(1) },
    { d: "M170,420 V454", tip: [170, 464], dir: "down", delay: leave(2) },
    { d: "M87,528 V574", tip: [87, 584], dir: "down", delay: leave(3) },
    { d: "M253,528 V574", tip: [253, 584], dir: "down", delay: leave(3) },
    { d: "M87,648 V798", tip: [87, 808], dir: "down", delay: leave(4) },
    { d: "M253,648 V682", tip: [253, 692], dir: "down", delay: leave(4) },
    { d: "M253,756 V910", tip: [253, 920], dir: "down", delay: leave(5) },
  ],
  edges: ["M255,72 V132", "M255,200 V244"],
  labels: [
    { x: 52, y: 124, text: "On-premises" },
    { x: 48, y: 200, text: "webhook" },
    { x: 263, y: 230, text: "readings" },
    { x: 245, y: 892, text: "results every 5 min", anchor: "end" },
    { x: 245, y: 910, text: "HMAC-signed links", anchor: "end" },
  ],
}

function head([x, y]: readonly [number, number], dir: Dir): string {
  return dir === "right"
    ? `M${x - 10},${y - 5} L${x},${y} L${x - 10},${y + 5} z`
    : `M${x - 5},${y - 10} L${x},${y} L${x + 5},${y - 10} z`
}

// The dot runs the whole segment, through the head, to the box edge.
function full(segment: Segment): string {
  const [x, y] = segment.tip
  return `${segment.d} ${segment.dir === "right" ? `H${x}` : `V${y}`}`
}

function delayStyle(seconds: number): React.CSSProperties {
  return { "--d": `${seconds}s` } as React.CSSProperties
}

function Drawing({ layout }: { layout: Layout }): React.JSX.Element {
  const { boundary } = layout
  return (
    <svg
      className={`rp-map ${layout.id}`}
      viewBox={layout.viewBox}
      role="img"
      aria-label="One heart-rate reading from the bedside monitor through the webhook receiver, transactional inbox and vitals writer, then to TimescaleDB and the SIMRS integration, which posts results every 5 minutes and HMAC-signed chart links to the hospital SIMRS, and through the WebSocket gateway to the nurse screens. Infusion pumps reach the webhook receiver through the infusion device hub."
      focusable="false"
    >
      <defs>
        <marker
          id={`${layout.id}-arrow`}
          viewBox="0 0 8 8"
          refX="7.2"
          refY="4"
          markerWidth="8"
          markerHeight="8"
          markerUnits="userSpaceOnUse"
          orient="auto-start-reverse"
        >
          <path className="arrowhead" d="M0 0 L8 4 L0 8 z" />
        </marker>
      </defs>
      <rect className="boundary" x={boundary.x} y={boundary.y} width={boundary.width} height={boundary.height} />
      {layout.id === "rp-desktop" && (
        <text className="edge-label" x={boundary.x} y={boundary.y - 10}>
          {boundary.label}
        </text>
      )}
      {layout.edges.map((d) => (
        <path key={d} className="edge" d={d} markerEnd={`url(#${layout.id}-arrow)`} />
      ))}
      {layout.segments.map((segment) => (
        <g key={segment.d} style={delayStyle(segment.delay)}>
          <path className="trail" pathLength={100} d={segment.d} />
          <path className="head" d={head(segment.tip, segment.dir)} />
          <path className="dot" pathLength={100} d={full(segment)} />
        </g>
      ))}
      {layout.labels.map((label) => (
        <text key={label.text} className="edge-label" x={label.x} y={label.y} textAnchor={label.anchor}>
          {label.text}
        </text>
      ))}
      {layout.nodes.map((node) => (
        <Box
          key={node.title}
          x={node.x}
          y={node.y}
          width={node.width}
          title={node.title}
          note={node.note}
          lit={node.at === undefined ? undefined : "path"}
          delay={node.at === undefined ? undefined : `${node.at}s`}
        />
      ))}
    </svg>
  )
}

type State = "still" | "armed" | "playing"

// Server-rendered as the finished drawing. With motion allowed, it rewinds and plays once when it scrolls into view.
export function ReadingPath(): React.JSX.Element {
  const root = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<State>("still")

  useEffect(() => {
    const el = root.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    setState("armed")
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setState("playing")
          observer.disconnect()
        }
      },
      { threshold: 0.45 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  function replay(): void {
    setState("armed")
    // Two frames, so the rewound state paints before the animations restart.
    requestAnimationFrame(() => requestAnimationFrame(() => setState("playing")))
  }

  return (
    <div ref={root} className="reading-path mt-8" data-state={state}>
      <Drawing layout={desktop} />
      <Drawing layout={mobile} />
      {state !== "still" && (
        <button type="button" className="pencil-link mt-4" onClick={replay}>
          Play the reading again
        </button>
      )}
    </div>
  )
}
