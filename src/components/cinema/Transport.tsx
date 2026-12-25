import styles from "./transport.module.css"

/** The subtitle line and the controls under a scene. The scene's engine fills them through their data attributes. */
export function Transport({ chapters, ready }: { chapters: readonly string[]; ready: boolean }): React.JSX.Element {
  return (
    <>
      <p data-sub className={`mt-4 min-h-[3.2em] text-base leading-[1.6] sm:min-h-[1.6em] ${styles.sub}`} />
      <div className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
        <button
          type="button"
          data-play
          disabled={!ready}
          className="btn-press min-h-10 min-w-[88px] rounded-full border border-border px-4 font-semibold text-foreground transition-colors duration-150 hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
        >
          Play
        </button>
        <div className={`relative min-w-0 flex-1 ${styles.track}`}>
          <input
            type="range"
            min={0}
            max={1000}
            defaultValue={0}
            disabled={!ready}
            aria-label="Playback position"
            data-range
            className={`w-full ${styles.range}`}
          />
          {chapters.slice(1).map((c) => (
            <i key={c} data-tick className={styles.tick} aria-hidden="true" />
          ))}
        </div>
        <span data-chapter aria-live="polite" className="min-w-[9ch] text-foreground">
          {chapters[0]}
        </span>
        <output data-out className="min-w-[5ch] text-right font-mono text-xs tabular-nums">
          0.0s
        </output>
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
