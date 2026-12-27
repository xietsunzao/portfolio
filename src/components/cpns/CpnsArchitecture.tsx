"use client"

import { type ArchLink, type ArchPart, IsoArchitecture, Island, type PartDrawing } from "@/components/isometric/IsoArchitecture"
import {
  iso,
  IsoChipPins,
  IsoCylinder,
  IsoFaceText,
  IsoLayeredHub,
  IsoPrism,
  ptsStr,
} from "@/components/isometric/isoPrimitives"

type PartId = "browser" | "api" | "scoring" | "database" | "mentor" | "model"

/** In reading order, from the exam room to the AI model. */
const PARTS: readonly ArchPart<PartId>[] = [
  {
    id: "browser",
    title: "Exam room",
    where: "SvelteKit 3, Svelte 5",
    detail:
      "Keeps every answer in the browser first, then sends it to the API. If the connection drops, the exam goes on, and all answers are sent again when it is handed in.",
    pad: [-222, -34, -112, 72],
  },
  {
    id: "api",
    title: "Go API",
    where: "net/http",
    detail:
      "Owns each attempt: whose it is, when it ends and whether it is closed. It is one static binary without C code, limited to 256 MB of memory. CI stops a change when Go test coverage falls below 85%.",
    pad: [-58, -58, 58, 58],
  },
  {
    id: "scoring",
    title: "Scoring",
    where: "Plain Go functions",
    detail:
      "TWK and TIU answers earn 5 points or none, and each TKP option is worth 1 to 5. A pass needs all three marks in the same attempt. These functions know nothing about HTTP or the database.",
    pad: [-54, -206, 54, -118],
  },
  {
    id: "database",
    title: "SQLite",
    where: "One file, WAL mode",
    detail:
      "Holds the question packages, attempts, answers and finished lessons. All queries share one connection, which avoids lock errors. Numbered migrations run when the API starts.",
    pad: [-166, 126, -56, 216],
  },
  {
    id: "mentor",
    title: "Mentor",
    where: "Go service",
    detail:
      "Turns a question into a short lesson and saves it until the question changes. Asking questions is limited to 25 a day per person. It refuses while that person has the same package open as an exam.",
    pad: [-26, 118, 76, 206],
  },
  {
    id: "model",
    title: "AI model",
    where: "Gemini or an OpenAI-compatible API",
    detail:
      "Writes the lessons and answers questions about them. It is optional: without a key, or when a lesson fails the check, the lesson is built from rules instead.",
    pad: [126, 74, 224, 154],
  },
]

const LINKS: readonly ArchLink<PartId>[] = [
  {
    from: "browser",
    to: "api",
    pts: [
      [-112, 12, 10],
      [-58, 12, 10],
    ],
    label: "ANSWER",
    cycleSec: 2.6,
    delaySec: 0.1,
  },
  {
    from: "api",
    to: "scoring",
    pts: [
      [0, -58, 10],
      [0, -118, 10],
    ],
    label: "",
    cycleSec: 2.4,
    delaySec: 0.5,
  },
  {
    from: "api",
    to: "database",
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
    from: "api",
    to: "mentor",
    pts: [
      [25, 58, 10],
      [25, 118, 10],
    ],
    label: "ASK",
    cycleSec: 2.5,
    delaySec: 0.8,
  },
  {
    from: "mentor",
    to: "model",
    pts: [
      [76, 134, 10],
      [126, 134, 10],
    ],
    label: "",
    cycleSec: 2.8,
    delaySec: 1.3,
    outside: true,
  },
]

function drawPart({ part, prefix, palette, paused }: PartDrawing<PartId>): React.JSX.Element {
  const block = { prefix, stroke: palette.ink, spec: palette.spec, topPatina: false } as const
  const pad = { prefix, palette, part } as const
  switch (part.id) {
    case "browser":
      return (
        <Island {...pad} label="Exam room">
          <IsoPrism {...block} x0={-206} y0={14} x1={-128} y1={24} z0={18} z1={72} r={3} tone={palette.lid} />
          <polygon
            points={ptsStr([iso(-201, 24.4, 67), iso(-133, 24.4, 67), iso(-133, 24.4, 24), iso(-201, 24.4, 24)])}
            fill={palette.screenFill}
            stroke={palette.ink}
            strokeWidth={0.9}
          />
          {/* The question grid, partly answered. */}
          {Array.from({ length: 20 }, (_, k) => {
            const x = -196 + (k % 5) * 12.4
            const z = 63 - Math.floor(k / 5) * 9.6
            return (
              <polygon
                key={k}
                points={ptsStr([iso(x, 24.6, z), iso(x + 9, 24.6, z), iso(x + 9, 24.6, z - 6.6), iso(x, 24.6, z - 6.6)])}
                fill={k < 12 ? "#3b9e7e" : "#6d7480"}
              />
            )
          })}
        </Island>
      )
    case "api":
      return (
        <IsoLayeredHub prefix={prefix} cx={0} cy={0} halfW={48} halfD={48} topText="CAT CPNS" coreText="GO API" palette={palette} paused={paused} />
      )
    case "scoring":
      return (
        <Island {...pad} label="Scoring">
          {(
            [
              ["TWK", -44, 30],
              ["TIU", -14, 24],
              ["TKP", 16, 40],
            ] as const
          ).map(([text, x, height]) => (
            <g key={text}>
              <IsoPrism {...block} x0={x} y0={-182} x1={x + 28} y1={-138} z0={18} z1={18 + height} r={3} tone={palette.cardSand} />
              <IsoFaceText x={x + 14} y={-138} z={18 + height / 2} plane="left" text={text} fill={palette.wallText} fontSize={8} fontWeight={700} />
            </g>
          ))}
        </Island>
      )
    case "database":
      return (
        <Island {...pad} label="SQLite">
          <IsoCylinder prefix={prefix} palette={palette} cx={-111} cy={170} z0={18} h={34} radius={27} paused={paused} />
        </Island>
      )
    case "mentor":
      return (
        <Island {...pad} label="Mentor">
          <IsoPrism {...block} x0={-8} y0={130} x1={58} y1={190} z0={18} z1={44} tone={palette.hubCore} highlight={0.5} />
          <IsoFaceText x={25} y={160} z={44.2} plane="top-y" text="LESSON" fill={palette.coreText} fontSize={12} fontWeight={700} />
        </Island>
      )
    case "model":
      return (
        <>
          <IsoChipPins x0={130} y0={80} x1={220} y1={148} palette={palette} />
          <IsoPrism {...block} x0={130} y0={80} x1={220} y1={148} z0={4} z1={18} tone={palette.chipBase} highlight={0.28} />
          <g className="iso-sub iso-sub-2">
            <g className="iso-part-1">
              <IsoPrism {...block} x0={141} y0={88} x1={209} y1={140} z0={18} z1={28} tone={palette.chipLid} />
              <IsoFaceText x={175} y={114} z={28.2} plane="top-y" text="MODEL" fill={palette.topText} fontSize={11} fontWeight={700} />
            </g>
          </g>
        </>
      )
  }
}

export function CpnsArchitecture(): React.JSX.Element {
  return <IsoArchitecture name="CAT SKD CPNS" hub="api" parts={PARTS} links={LINKS} renderPart={drawPart} />
}
