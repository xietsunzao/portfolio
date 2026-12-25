import { Pause, Play, RotateCcw } from "lucide-react"
import styles from "./transport.module.css"

/** The subtitle line and the controls under a scene. The scene's engine fills them through their data attributes. */
export function Transport({ chapters, ready }: { chapters: readonly string[]; ready: boolean }): React.JSX.Element {
  return (
    <>
      <p data-sub className={`mt-4 min-h-[3.2em] text-base leading-[1.6] sm:min-h-[1.6em] ${styles.sub}`} />
      <div className={styles.bar}>
        <button type="button" data-play data-state="play" aria-label="Play" disabled={!ready} className={`btn-press ${styles.play}`}>
          <Play size={18} fill="currentColor" aria-hidden="true" />
          <Pause size={18} fill="currentColor" aria-hidden="true" />
          <RotateCcw size={18} aria-hidden="true" />
        </button>
        <div className={styles.track}>
          <div className={styles.line} aria-hidden="true">
            <i className={styles.fill} />
            {chapters.slice(1).map((c) => (
              <i key={c} data-tick className={styles.tick} />
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={1000}
            defaultValue={0}
            disabled={!ready}
            aria-label="Playback position"
            data-range
            className={styles.range}
          />
        </div>
        <span data-chapter className={styles.chapter}>
          {chapters[0]}
        </span>
      </div>
    </>
  )
}

/** Longer text a reader can open under the controls. */
export function More({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <details className={`mt-2 ${styles.more}`}>
      <summary>{title}</summary>
      {children}
    </details>
  )
}
