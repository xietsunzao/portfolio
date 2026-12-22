import { HANDS, type Hand } from "./driftRun"
import styles from "./drift.module.css"

export type Mood = "think" | "colour" | "look" | "done"

/** Strokes from Drift's own cursor faces (studio/src/canvas/miens.ts), on a 16 by 16 grid. */
const FACES: Readonly<Record<Mood, { lines: string; dots: string }>> = {
  think: { lines: "M4.4 4.3l2.3.4M9.3 4.7l2.3-.4M6.6 10.9h2.8", dots: "M6.2 6.5h0M10.6 6.5h0" },
  colour: { lines: "M4.5 7.5q1.2-1.6 2.4 0M9.1 7.5q1.2-1.6 2.4 0M5.2 9.7q2.8 2.9 5.6 0", dots: "" },
  look: {
    lines:
      "M4.1 6.9a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M8.7 6.9a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M7.5 11.1h1",
    dots: "M5.7 6.9h0M10.3 6.9h0",
  },
  done: { lines: "M4.6 6.9q1.1 1.2 2.2 0M9.2 6.9q1.1 1.2 2.2 0M5.5 9.9q2.5 2.2 5 0", dots: "" },
}

export function AgentFace({ mood }: { mood: Mood }): React.JSX.Element {
  return (
    <svg viewBox="0 0 16 16" className={styles.face} aria-hidden="true">
      <circle cx="8" cy="8" r="6.7" />
      <path d={FACES[mood].lines} />
      <path d={FACES[mood].dots} strokeWidth="1.95" />
    </svg>
  )
}

interface AgentCursorProps {
  hand: Hand
  mood: Mood
  word: string
  /** Percent of the stage, 0 to 100. */
  x: number
  y: number
  shown: boolean
}

export function AgentCursor({ hand, mood, word, x, y, shown }: AgentCursorProps): React.JSX.Element {
  return (
    <div
      className={styles.cursor}
      style={{
        transform: `translate(${x}cqw, ${y}cqh)`,
        opacity: shown ? 1 : 0,
        ["--hand" as string]: HANDS[hand].color,
      }}
    >
      <svg viewBox="0 0 16 20" className={styles.arrow} aria-hidden="true">
        <path d="M1.5 1.5v14.2l3.9-3.6 2.6 6.1 2.6-1.1-2.6-6h5.5z" />
      </svg>
      <span className={`${styles.tag} ${x > 72 ? styles.tagLeft : ""}`}>
        <AgentFace mood={mood} />
        {HANDS[hand].name}
        <span className={styles.word}>{word}</span>
      </span>
    </div>
  )
}
