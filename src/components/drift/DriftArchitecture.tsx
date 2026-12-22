"use client"

import { type ArchLink, type ArchPart, IsoArchitecture, Island, type PartDrawing } from "@/components/isometric/IsoArchitecture"
import {
  iso,
  IsoChipPins,
  IsoFaceText,
  IsoLayeredHub,
  IsoPrism,
  type IsoTone,
  lerpHex,
  ptsStr,
} from "@/components/isometric/isoPrimitives"
import { PAINTERS, RUNS } from "./driftRuns"

type PartId = "models" | "agents" | "server" | "window" | "forge" | "batch" | "adobe"

/** In reading order, from the model to the upload. */
const PARTS: readonly ArchPart<PartId>[] = [
  {
    id: "models",
    title: "Models",
    where: "Claude, Gemini, GPT, GLM, DeepSeek",
    detail:
      "One model plans and leads the picture. The painters run on a model of the same family.",
    pad: [-54, -206, 54, -118],
  },
  {
    id: "agents",
    title: "Drawing agents",
    where: "4 harnesses",
    detail:
      "One lead and up to 3 painters, run by Claude Code, Antigravity CLI, Codex CLI or a loop inside Drift. They all draw by calling tools that add shapes, look at the picture and fix it.",
    pad: [-222, -34, -112, 72],
  },
  {
    id: "server",
    title: "Studio server",
    where: "Rust, 127.0.0.1",
    detail:
      "Holds the vector document and turns each tool call into shapes. The CLIs reach it as an MCP server over local HTTP, with a new token for each run. It also runs the batches.",
    pad: [-58, -58, 58, 58],
  },
  {
    id: "window",
    title: "Studio window",
    where: "Tauri 2, Svelte 5",
    detail:
      "Shows the canvas while the agents draw, with a cursor for each of them. The pages come from the studio server.",
    pad: [-166, 126, -56, 216],
  },
  {
    id: "forge",
    title: "forge",
    where: "Rust crate",
    detail:
      "Renders each saved round and runs the gate: edges at thumbnail size, flat colour, palette and similarity to earlier files. A fail keeps the design out of the batch. A warning lets it through.",
    pad: [-26, 118, 76, 206],
  },
  {
    id: "batch",
    title: "Batch folder",
    where: "Local disk",
    detail: "Vectors go in as SVG with an EPS copy, illustrations as JPEG. A CSV holds the metadata.",
    pad: [126, 74, 224, 154],
  },
  {
    id: "adobe",
    title: "Chrome extension",
    where: "Adobe Stock",
    detail:
      "Uploads the batch and its CSV in a browser that is already signed in. A person presses Submit.",
    pad: [126, -76, 224, 6],
  },
]

const LINKS: readonly ArchLink<PartId>[] = [
  {
    from: "models",
    to: "agents",
    pts: [
      [-54, -162, 10],
      [-167, -162, 10],
      [-167, -34, 10],
    ],
    label: "",
    cycleSec: 2.8,
    delaySec: 0.1,
    outside: true,
  },
  {
    from: "agents",
    to: "server",
    pts: [
      [-112, 12, 10],
      [-58, 12, 10],
    ],
    label: "MCP",
    cycleSec: 2.3,
    delaySec: 0.5,
  },
  {
    from: "server",
    to: "window",
    pts: [
      [-20, 58, 10],
      [-20, 92, 10],
      [-106, 92, 10],
      [-106, 126, 10],
    ],
    label: "",
    cycleSec: 2.6,
    delaySec: 0.9,
  },
  {
    from: "server",
    to: "forge",
    pts: [
      [25, 58, 10],
      [25, 118, 10],
    ],
    label: "SVG",
    cycleSec: 2.7,
    delaySec: 0.7,
  },
  {
    from: "forge",
    to: "batch",
    pts: [
      [76, 134, 10],
      [126, 134, 10],
    ],
    label: "PASS",
    cycleSec: 2.9,
    delaySec: 1.2,
  },
  {
    from: "batch",
    to: "adobe",
    pts: [
      [175, 74, 10],
      [175, 6, 10],
    ],
    label: "CSV",
    cycleSec: 3.1,
    delaySec: 1.6,
    outside: true,
  },
]

/** Walls for a block in one of Drift's agent colours. */
const toneOf = (hex: string): IsoTone => ({
  top: hex,
  left: lerpHex(hex, "#463830", 0.34),
  right: lerpHex(hex, "#463830", 0.2),
})

/** The lead stands at the back, with its three painters in front. */
const CREW = [
  { name: "LEAD", color: RUNS[0].lead.color, box: [-206, -20, -128, 6], height: 50 },
  { name: "P1", color: PAINTERS[0].color, box: [-206, 22, -184, 50], height: 34 },
  { name: "P2", color: PAINTERS[1].color, box: [-178, 22, -156, 50], height: 34 },
  { name: "P3", color: PAINTERS[2].color, box: [-150, 22, -128, 50], height: 34 },
] as const

function drawPart({ part, prefix, palette, paused }: PartDrawing<PartId>): React.JSX.Element {
  const block = { prefix, stroke: palette.ink, spec: palette.spec, topPatina: false } as const
  switch (part.id) {
    case "models":
      return (
        <>
          <IsoChipPins x0={-48} y0={-200} x1={48} y1={-124} palette={palette} />
          <IsoPrism {...block} x0={-48} y0={-200} x1={48} y1={-124} z0={4} z1={18} tone={palette.chipBase} highlight={0.28} />
          <g className="iso-sub iso-sub-2">
            <g className="iso-part-1">
              <IsoPrism {...block} x0={-37} y0={-191} x1={37} y1={-133} z0={18} z1={28} tone={palette.chipLid} />
              <IsoFaceText x={-1} y={-161} z={28.2} plane="top-y" text="MODELS" fill={palette.topText} fontSize={11} fontWeight={700} />
            </g>
          </g>
        </>
      )
    case "agents":
      return (
        <Island prefix={prefix} palette={palette} part={part} label="Agents">
          {CREW.map(({ name, color, box: [x0, y0, x1, y1], height }) => (
            <g key={name}>
              <IsoPrism {...block} x0={x0} y0={y0} x1={x1} y1={y1} z0={18} z1={height} r={4} tone={toneOf(color)} />
              <IsoFaceText x={(x0 + x1) / 2} y={y1} z={(18 + height) / 2} plane="left" text={name} fill="#1d1c1b" fontSize={10} fontWeight={700} />
            </g>
          ))}
        </Island>
      )
    case "server":
      return (
        <IsoLayeredHub prefix={prefix} cx={0} cy={0} halfW={48} halfD={48} topText="DRIFT" coreText="RUST SERVER" palette={palette} paused={paused} />
      )
    case "window":
      return (
        <Island prefix={prefix} palette={palette} part={part} label="Studio">
          <IsoPrism {...block} x0={-148} y0={150} x1={-74} y1={160} z0={18} z1={70} r={3} tone={palette.lid} />
          <polygon
            points={ptsStr([iso(-143, 160.4, 65), iso(-79, 160.4, 65), iso(-79, 160.4, 24), iso(-143, 160.4, 24)])}
            fill={palette.screenFill}
            stroke={palette.ink}
            strokeWidth={0.9}
          />
          <polygon
            points={ptsStr([iso(-126, 160.6, 60), iso(-84, 160.6, 60), iso(-84, 160.6, 29), iso(-126, 160.6, 29)])}
            fill="#fff"
          />
          {CREW.map(({ name, color }, i) => {
            const [cx, cy] = iso(-118 + i * 9, 160.8, 52 - (i % 2) * 14)
            return <circle key={name} cx={cx} cy={cy} r={2.6} fill={color} stroke="#1d1c1b" strokeWidth={0.8} />
          })}
        </Island>
      )
    case "forge":
      return (
        <Island prefix={prefix} palette={palette} part={part} label="forge">
          <IsoPrism {...block} x0={-4} y0={134} x1={54} y1={184} z0={18} z1={44} tone={palette.hubCore} highlight={0.5} />
          <IsoFaceText x={25} y={160} z={44.2} plane="top-y" text="GATE" fill={palette.coreText} fontSize={14} fontWeight={700} />
        </Island>
      )
    case "batch":
      return (
        <Island prefix={prefix} palette={palette} part={part} label="Batch folder">
          {[0, 1, 2].map((i) => (
            <IsoPrism
              {...block}
              key={i}
              x0={146}
              y0={90}
              x1={204}
              y1={136}
              z0={18 + i * 8}
              z1={24 + i * 8}
              r={3}
              tone={i === 2 ? palette.lid : palette.cardSand}
            />
          ))}
          <IsoFaceText x={174} y={114} z={40.2} plane="top-y" text="SVG EPS" fill={palette.topText} fontSize={10} fontWeight={700} />
        </Island>
      )
    case "adobe":
      return (
        <Island prefix={prefix} palette={palette} part={part} label="Adobe Stock">
          <IsoPrism {...block} x0={146} y0={-60} x1={204} y1={-12} z0={18} z1={40} tone={palette.sage} />
          <IsoFaceText x={174} y={-35} z={40.2} plane="top-y" text="UPLOAD" fill={palette.wallText} fontSize={10.5} fontWeight={700} />
        </Island>
      )
  }
}

export function DriftArchitecture(): React.JSX.Element {
  return <IsoArchitecture name="Drift" hub="server" parts={PARTS} links={LINKS} renderPart={drawPart} />
}
