import type { Ref } from "react"
import styles from "./drift.module.css"

export type Mood = "idle" | "got" | "read" | "think" | "sketch" | "colour" | "look" | "adjust" | "worry" | "done"

interface Mien {
  br: string
  ey: string
  dots: string
  mo: string
}

// A zero-length path with round caps renders as a dot that scales cleanly during blinks.
const dots = (y: number, a = 5.7, b = 10.3): string => `M${a} ${y}h0M${b} ${y}h0`

/** Drift's own cursor faces (studio/src/canvas/miens.ts) on a 16 by 16 grid: brows, line eyes, dot eyes, mouth. */
const MIENS: Readonly<Record<Mood, Mien>> = {
  idle: { br: "", ey: "", dots: dots(7.1), mo: "M5.8 10.2q2.2 1.6 4.4 0" },
  got: { br: "M4.3 4.4l2.4-.5M9.3 3.9l2.4.5", ey: "", dots: dots(6.9), mo: "M5.3 9.8q2.7 2.4 5.4 0" },
  read: { br: "", ey: "", dots: dots(8.1, 5.4, 10.0), mo: "M6.6 11.2h2.8" },
  think: { br: "M4.4 4.3l2.3.4M9.3 4.7l2.3-.4", ey: "", dots: dots(6.5, 6.2, 10.6), mo: "M6.6 10.9h2.8" },
  sketch: { br: "M4.6 5.2l2.1.4M11.4 5.2l-2.1.4", ey: "M4.6 7.3h2.3M9.1 7.3h2.3", dots: "", mo: "M6.4 10.5q1.6.8 3.2 0" },
  colour: { br: "", ey: "M4.5 7.5q1.2-1.6 2.4 0M9.1 7.5q1.2-1.6 2.4 0", dots: "", mo: "M5.2 9.7q2.8 2.9 5.6 0" },
  look: {
    br: "",
    ey: "M4.1 6.9a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M8.7 6.9a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0",
    dots: dots(6.9),
    mo: "M7.5 11.1h1",
  },
  adjust: { br: "M4.5 4.7l2.3-.7M9.3 5.0l2.2.2", ey: "", dots: dots(7.1), mo: "M6.1 10.7l3.8-.7" },
  worry: { br: "M4.3 5.2l2.3-.9M11.7 5.2l-2.3-.9", ey: "", dots: dots(7.4), mo: "M6.2 11.1q1.8-.9 3.6 0" },
  done: { br: "", ey: "M4.6 6.9q1.1 1.2 2.2 0M9.2 6.9q1.1 1.2 2.2 0", dots: "", mo: "M5.5 9.9q2.5 2.2 5 0" },
}

/** The words a cursor tag adds after the name, as Drift's tags do. */
const WORDS: Partial<Record<Mood, string>> = {
  got: "setting up",
  read: "reading",
  think: "thinking",
  sketch: "sketching",
  colour: "colouring",
  look: "looking",
  adjust: "adjusting",
}

function Face({ mood }: { mood: Mood }): React.JSX.Element {
  const m = MIENS[mood]
  return (
    <svg viewBox="0 0 16 16" className={styles.face} data-mood={mood} aria-hidden="true">
      <g className={styles.head}>
        <circle cx="8" cy="8" r="6.7" />
        <g className={styles.br}>{m.br && <path d={m.br} />}</g>
        <g className={styles.ey}>
          {m.ey && <path d={m.ey} />}
          {m.dots && <path className={styles.dot} d={m.dots} />}
        </g>
        <path d={m.mo} />
      </g>
    </svg>
  )
}

export function FaceChip({ mood, color }: { mood: Mood; color: string }): React.JSX.Element {
  return (
    <span className={styles.chip} style={{ background: color }}>
      <Face mood={mood} />
    </span>
  )
}

interface AgentCursorProps {
  /** The replay moves the cursor through this element's transform. */
  ref: Ref<HTMLDivElement>
  name: string
  color: string
  mood: Mood
}

export function AgentCursor({ ref, name, color, mood }: AgentCursorProps): React.JSX.Element {
  const word = WORDS[mood]
  return (
    <div ref={ref} className={styles.cursor} style={{ ["--hand" as string]: color }}>
      <svg viewBox="0 0 16 20" className={styles.arrow} aria-hidden="true">
        <path d="M1.5 1.5v14.2l3.9-3.6 2.6 6.1 2.6-1.1-2.6-6h5.5z" />
      </svg>
      <span className={styles.tag}>
        <Face mood={mood} />
        {name}
        {word && <span className={styles.word}>{word}</span>}
      </span>
    </div>
  )
}
