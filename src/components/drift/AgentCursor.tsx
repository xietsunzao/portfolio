import type { Ref } from "react"
import styles from "./drift.module.css"
import type { Work } from "./replay"

export type Mood = Work | "done" | "worry"

/** Strokes from Drift's own cursor faces (studio/src/canvas/miens.ts), on a 16 by 16 grid. */
const FACES: Readonly<Record<Mood, string>> = {
  sketching: "M4.6 5.2l2.1.4M11.4 5.2l-2.1.4M4.6 7.3h2.3M9.1 7.3h2.3M6.4 10.5q1.6.8 3.2 0",
  colouring: "M4.5 7.5q1.2-1.6 2.4 0M9.1 7.5q1.2-1.6 2.4 0M5.2 9.7q2.8 2.9 5.6 0",
  done: "M4.6 6.9q1.1 1.2 2.2 0M9.2 6.9q1.1 1.2 2.2 0M5.5 9.9q2.5 2.2 5 0",
  worry: "M4.3 5.2l2.3-.9M11.7 5.2l-2.3-.9M5.7 7.4h0M10.3 7.4h0M6.2 11.1q1.8-.9 3.6 0",
}

function Face({ mood }: { mood: Mood }): React.JSX.Element {
  return (
    <svg viewBox="0 0 16 16" className={styles.face} aria-hidden="true">
      <circle cx="8" cy="8" r="6.7" />
      <path d={FACES[mood]} />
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
  return (
    <div ref={ref} className={styles.cursor} style={{ ["--hand" as string]: color }}>
      <svg viewBox="0 0 16 20" className={styles.arrow} aria-hidden="true">
        <path d="M1.5 1.5v14.2l3.9-3.6 2.6 6.1 2.6-1.1-2.6-6h5.5z" />
      </svg>
      <span className={styles.tag}>
        <Face mood={mood} />
        {name}
        <span className={styles.word}>{mood}</span>
      </span>
    </div>
  )
}
