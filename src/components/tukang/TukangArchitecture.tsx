"use client"

import { type ArchLink, type ArchPart, IsoArchitecture, Island, type PartDrawing } from "@/components/isometric/IsoArchitecture"
import { iso, IsoChipPins, IsoFaceText, IsoLayeredHub, IsoPrism, ptsStr } from "@/components/isometric/isoPrimitives"

type PartId = "provider" | "window" | "loop" | "context" | "gate" | "tools" | "ssh"

/** In reading order, from the prompt to the remote server. */
const PARTS: readonly ArchPart<PartId>[] = [
  {
    id: "window",
    title: "Desktop window",
    where: "Tauri 2, Svelte 5",
    detail:
      "Sends the prompt and shows the run as it happens: text, terminal output, diffs and questions. The server streams all of it as server-sent events.",
    pad: [-222, -34, -112, 72],
  },
  {
    id: "loop",
    title: "Agent loop",
    where: "Rust, axum",
    detail:
      "Sends the history to the model, runs the tools it asks for, adds the results and asks again. It stops when the model answers, or after 100 steps. An environment variable moves that limit between 25 and 250.",
    pad: [-58, -58, 58, 58],
  },
  {
    id: "provider",
    title: "Model provider",
    where: "OpenAI-compatible API",
    detail:
      "Any chat completions API works, such as DeepSeek, GLM, OpenRouter or a local Ollama. A dropped connection gets up to 9 attempts over about two minutes.",
    pad: [-54, -206, 54, -118],
  },
  {
    id: "gate",
    title: "Permission check",
    where: "Manual, Auto, Bypass",
    detail:
      "Decides whether a tool call needs a yes first. On the local machine, a separate guard also blocks commands that would stop Tukang itself, in every mode.",
    pad: [-26, 118, 76, 206],
  },
  {
    id: "tools",
    title: "Tools",
    where: "18 tools",
    detail:
      "Read, search and edit files, run commands, drive a headless browser, search the web, and start subagents or child sessions. Long commands move to the background and keep their log.",
    pad: [126, 74, 224, 154],
  },
  {
    id: "ssh",
    title: "SSH worker",
    where: "Python 3, no packages",
    detail:
      "For a folder on a server, Tukang copies a small Python worker over SSH and talks to it with JSON-RPC through a single connection. File tools and commands then run on that server.",
    pad: [126, -76, 224, 6],
  },
  {
    id: "context",
    title: "Context store",
    where: "Local disk",
    detail:
      "At 60% of the window, old tool output moves to files and leaves a short preview behind. At 85%, older turns become a summary. The agent can read a moved file again when it needs it.",
    pad: [-166, 126, -56, 216],
  },
]

const LINKS: readonly ArchLink<PartId>[] = [
  {
    from: "window",
    to: "loop",
    pts: [
      [-112, 12, 10],
      [-58, 12, 10],
    ],
    label: "PROMPT",
    cycleSec: 2.6,
    delaySec: 0.1,
  },
  {
    from: "loop",
    to: "provider",
    pts: [
      [0, -58, 10],
      [0, -118, 10],
    ],
    label: "",
    cycleSec: 2.4,
    delaySec: 0.5,
    outside: true,
  },
  {
    from: "loop",
    to: "context",
    pts: [
      [-20, 58, 10],
      [-20, 92, 10],
      [-106, 92, 10],
      [-106, 126, 10],
    ],
    label: "",
    cycleSec: 2.9,
    delaySec: 1.1,
  },
  {
    from: "loop",
    to: "gate",
    pts: [
      [25, 58, 10],
      [25, 118, 10],
    ],
    label: "CALL",
    cycleSec: 2.5,
    delaySec: 0.8,
  },
  {
    from: "gate",
    to: "tools",
    pts: [
      [76, 134, 10],
      [126, 134, 10],
    ],
    label: "YES",
    cycleSec: 2.8,
    delaySec: 1.3,
  },
  {
    from: "tools",
    to: "ssh",
    pts: [
      [175, 74, 10],
      [175, 6, 10],
    ],
    label: "RPC",
    cycleSec: 3.1,
    delaySec: 1.7,
    outside: true,
  },
]

function drawPart({ part, prefix, palette, paused }: PartDrawing<PartId>): React.JSX.Element {
  const block = { prefix, stroke: palette.ink, spec: palette.spec, topPatina: false } as const
  const pad = { prefix, palette, part } as const
  switch (part.id) {
    case "provider":
      return (
        <>
          <IsoChipPins x0={-48} y0={-200} x1={48} y1={-124} palette={palette} />
          <IsoPrism {...block} x0={-48} y0={-200} x1={48} y1={-124} z0={4} z1={18} tone={palette.chipBase} highlight={0.28} />
          <g className="iso-sub iso-sub-2">
            <g className="iso-part-1">
              <IsoPrism {...block} x0={-37} y0={-191} x1={37} y1={-133} z0={18} z1={28} tone={palette.chipLid} />
              <IsoFaceText x={-1} y={-161} z={28.2} plane="top-y" text="MODEL" fill={palette.topText} fontSize={11} fontWeight={700} />
            </g>
          </g>
        </>
      )
    case "loop":
      return (
        <IsoLayeredHub prefix={prefix} cx={0} cy={0} halfW={48} halfD={48} topText="Tukang" coreText="AGENT LOOP" palette={palette} paused={paused} />
      )
    case "window":
      return (
        <Island {...pad} label="Window">
          <IsoPrism {...block} x0={-206} y0={14} x1={-128} y1={24} z0={18} z1={72} r={3} tone={palette.lid} />
          <polygon
            points={ptsStr([iso(-201, 24.4, 67), iso(-133, 24.4, 67), iso(-133, 24.4, 24), iso(-201, 24.4, 24)])}
            fill={palette.screenFill}
            stroke={palette.ink}
            strokeWidth={0.9}
          />
          {[58, 49, 40, 31].map((z, i) => {
            const [x1, y1] = iso(-194, 24.6, z)
            const [x2, y2] = iso(-194 + [30, 46, 38, 20][i], 24.6, z)
            return <line key={z} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i === 0 ? "#e8a33d" : "#a3a3ae"} strokeWidth={2.6} strokeLinecap="round" />
          })}
        </Island>
      )
    case "context":
      return (
        <Island {...pad} label="Context">
          {[0, 1, 2].map((i) => (
            <IsoPrism
              {...block}
              key={i}
              x0={-144}
              y0={144}
              x1={-78}
              y1={196}
              z0={18 + i * 8}
              z1={24 + i * 8}
              r={3}
              tone={i === 2 ? palette.lid : palette.cardSand}
            />
          ))}
          <IsoFaceText x={-112} y={171} z={40.2} plane="top-y" text="HISTORY" fill={palette.topText} fontSize={10} fontWeight={700} />
        </Island>
      )
    case "gate":
      return (
        <Island {...pad} label="Permission">
          <IsoPrism {...block} x0={-4} y0={134} x1={54} y1={184} z0={18} z1={44} tone={palette.hubCore} highlight={0.5} />
          <IsoFaceText x={25} y={160} z={44.2} plane="top-y" text="CHECK" fill={palette.coreText} fontSize={13} fontWeight={700} />
        </Island>
      )
    case "tools":
      return (
        <Island {...pad} label="Tools">
          {(
            [
              ["FILES", 138, 28],
              ["SHELL", 168, 38],
              ["WEB", 198, 24],
            ] as const
          ).map(([text, x, height]) => (
            <g key={text}>
              <IsoPrism {...block} x0={x - 2} y0={92} x1={x + 20} y1={134} z0={18} z1={18 + height} r={3} tone={palette.cardSand} />
              <IsoFaceText x={x + 9} y={134} z={18 + height / 2} plane="left" text={text} fill={palette.wallText} fontSize={6} fontWeight={700} />
            </g>
          ))}
        </Island>
      )
    case "ssh":
      return (
        <Island {...pad} label="Server">
          <IsoPrism {...block} x0={146} y0={-60} x1={204} y1={-12} z0={18} z1={40} tone={palette.sage} />
          <IsoFaceText x={174} y={-35} z={40.2} plane="top-y" text="WORKER" fill={palette.wallText} fontSize={10.5} fontWeight={700} />
        </Island>
      )
  }
}

export function TukangArchitecture(): React.JSX.Element {
  return <IsoArchitecture name="Tukang" hub="loop" parts={PARTS} links={LINKS} renderPart={drawPart} />
}
