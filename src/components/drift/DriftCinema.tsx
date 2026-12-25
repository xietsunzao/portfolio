"use client"

import { useEffect, useRef, useState } from "react"
import { mountCinema, type CinemaData } from "./cinema/engine"
import { CHAPTERS, HANDS, REFERENCES } from "./cinema/script"
import styles from "./DriftCinema.module.css"

const DATA_URL = "/projects/drift-stages/desert-cinema.json"
const POSTER = "/projects/drift-stages/desert-r3.svg"

// The batch plan's layout boxes for this design, in its 150 by 100 grid (brief.txt).
const PLAN = (
  <>
    <rect x="0" y="62" width="150" height="38" pathLength="1" />
    <rect x="10" y="10" width="34" height="72" pathLength="1" />
    <ellipse cx="46" cy="74" rx="18" ry="10" pathLength="1" />
    <ellipse cx="81" cy="56" rx="19" ry="18" pathLength="1" />
    <path d="M112 76V22a14 14 0 0 1 28 0v54z" pathLength="1" />
    <rect x="84" y="72" width="42" height="20" pathLength="1" />
    <rect x="40" y="46" width="74" height="16" pathLength="1" />
  </>
)

function isCinemaData(v: unknown): v is CinemaData {
  if (typeof v !== "object" || v === null) return false
  const d = v as Record<string, unknown>
  return typeof d.defs === "string" && Array.isArray(d.layers) && Array.isArray(d.meta) && typeof d.calls === "number"
}

/** Design 2 of batch 313 played back from its job log: the lead looks up references, plans and lays the base, the
 *  painters talk on the bench, the lead calls each to work, and all four paint the picture shape by shape. */
export function DriftCinema(): React.JSX.Element {
  const root = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const [data, setData] = useState<CinemaData | null>(null)
  const [ready, setReady] = useState(false)

  // The run's layers are about 100 KB, so they load only as the section comes near the screen.
  useEffect(() => {
    const el = root.current
    if (!el) return
    let cancelled = false
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return
        near.disconnect()
        fetch(DATA_URL)
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
          .then((json: unknown) => {
            if (!cancelled && isCinemaData(json)) setData(json)
          })
          .catch(() => {
            // The poster stays: round 3 itself, so a failed load still shows the finished picture.
          })
      },
      { rootMargin: "600px 0px" },
    )
    near.observe(el)
    return () => {
      cancelled = true
      near.disconnect()
    }
  }, [])

  useEffect(() => {
    const el = root.current
    const box = frame.current
    if (!data || !el || !box) return
    const q = <T extends Element>(sel: string): T => el.querySelector(sel) as T
    const qa = <T extends Element>(sel: string): T[] => Array.from(el.querySelectorAll<T>(sel))
    const stop = mountCinema(
      {
        frame: box,
        cam: q("[data-cam]"),
        rig: q("[data-rig]"),
        plan: q("[data-plan]"),
        planSvg: q("[data-plan-svg]"),
        planShapes: qa<SVGGeometryElement>("[data-plan-svg] > *"),
        refs: q("[data-refs]"),
        layers: q("[data-layers]"),
        defs: q("[data-defs]"),
        planes: qa("[data-cursor-plane]"),
        cursors: q("[data-cursors]"),
        cues: q("[data-cues]"),
        ticks: qa("[data-tick]"),
        chapter: q("[data-chapter]"),
        sub: q("[data-sub]"),
        log: q("[data-log]"),
        marks: q("[data-marks]"),
        gate: q("[data-gate]"),
        play: q("[data-play]"),
        range: q("[data-range]"),
        out: q("[data-out]"),
      },
      data,
      {
        cursor: styles.cursor ?? "",
        arrow: styles.arrow ?? "",
        tag: styles.tag ?? "",
        face: styles.face ?? "",
        who: styles.who ?? "",
        word: styles.word ?? "",
        swatch: styles.swatch ?? "",
        ref: styles.ref ?? "",
        logWho: styles.logWho ?? "",
        logTo: styles.logTo ?? "",
      },
    )
    setReady(true)
    return () => {
      stop()
      setReady(false)
    }
  }, [data])

  return (
    <div ref={root} className={`max-w-[60rem] ${styles.cinema}`}>
      <figure className="min-w-0">
        <div
          ref={frame}
          className={`relative aspect-[3/2] overflow-hidden rounded-[12px] border border-border bg-secondary ${styles.frame}`}
          role="img"
          aria-label="The lead looks up four references, sketches the plan and lays the base; three painters talk on the bench, are called to work and paint the desert sign yard beside the lead, one shape at a time. The lead boxes three parts to redo and fixes them itself, then saves three rounds, each checked by the gate."
        >
          <div className={styles.view}>
            <div className={styles.cam} data-cam>
              <div className={styles.rig} data-rig>
                <div className={styles.plane} data-plan>
                  <div className={styles.paper} />
                  <div className={styles.refs} data-refs />
                  <svg className={styles.plan} viewBox="0 0 150 100" aria-hidden="true" data-plan-svg>
                    {PLAN}
                  </svg>
                </div>
                <div className={styles.layers} data-layers />
                {HANDS.map((h) => (
                  <div key={h.who} className={styles.plane} data-cursor-plane>
                    <i className={styles.mark} />
                  </div>
                ))}
              </div>
              <svg className={styles.marks} viewBox="0 0 4800 3200" aria-hidden="true" data-marks />
            </div>
            <svg className={styles.cues} aria-hidden="true" data-cues />
            <div className={styles.gate} aria-hidden="true" data-gate />
            <div aria-hidden="true" data-cursors />
          </div>
          <svg className={styles.defs} aria-hidden="true" data-defs />
          {!ready && (
            // eslint-disable-next-line @next/next/no-img-element -- a static vector round, nothing for the optimiser to do
            <img src={POSTER} alt="" className="absolute inset-0 h-full w-full object-cover" decoding="async" />
          )}
        </div>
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
            {CHAPTERS.slice(1).map((c) => (
              <i key={c} data-tick className={styles.tick} aria-hidden="true" />
            ))}
          </div>
          <span data-chapter aria-live="polite" className="min-w-[9ch] text-foreground">
            {CHAPTERS[0]}
          </span>
          <output data-out className="min-w-[5ch] text-right font-mono text-xs tabular-nums">
            0.0s
          </output>
        </div>
        <figcaption className="mt-4 max-w-[62ch] text-sm leading-[1.55] text-muted-foreground">
          The timing is compressed, the order is not. Bench chatter and the benched painters&apos; reactions are
          staged; every other line, box and gate result comes from the run.
          <details className={`mt-3 ${styles.more}`}>
            <summary>Transcript</summary>
            <ol data-log className={`mt-3 grid gap-3 ${styles.log}`} />
          </details>
          <details className={`mt-2 ${styles.more}`}>
            <summary>Sources</summary>
            <p className="mt-2">
              Reference photos from Wikimedia Commons:{" "}
              {REFERENCES.map((r, k) => (
                <span key={r.page}>
                  <a href={r.page} className="underline decoration-border underline-offset-2 hover:decoration-brand">
                    {r.title}
                  </a>{" "}
                  ({r.credit}){k < REFERENCES.length - 1 ? "; " : "."}
                </span>
              ))}
            </p>
          </details>
        </figcaption>
      </figure>
    </div>
  )
}
