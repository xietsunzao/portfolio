import { useEffect, useRef } from "react"
import { FaceChip, type Mood } from "./AgentCursor"
import { type Check, type Design, type DriftRun, type LogLine, PAINTERS } from "./driftRuns"
import styles from "./drift.module.css"

function sentence(run: DriftRun, [hand, what, detail]: LogLine, name: string): string {
  if (what.startsWith("round")) return `Round ${what.slice(6)} saved, gate ${detail}.`
  const who = hand === 0 ? run.lead.name : PAINTERS[hand - 1]?.name
  switch (what) {
    case "sets up":
      return `${who} sets up the artboard for ${name}.`
    case "thought":
      return `${who} thought · ${detail.toLocaleString("en")} words`
    case "looks":
      return `${who} looks at the drawing.`
    case "looks up":
      return `${who} looks up ${detail}.`
    case "lists":
      return `${who} lists the shapes.`
    case "writes metadata":
      return `${who} writes the metadata.`
    case "done":
      return `${who} is done.`
    default:
      return `${who} ${what} ${detail} ${detail === 1 ? "shape" : "shapes"}.`
  }
}

const MOODS: Readonly<Record<string, Mood>> = {
  "sets up": "got",
  thought: "think",
  looks: "look",
  "looks up": "read",
  lists: "read",
  "writes metadata": "read",
  changes: "adjust",
  removes: "adjust",
  done: "done",
}

/** The face an Activity line shows, mapped as Drift maps tool calls (studio/src/canvas/miens.ts lineMood). */
export function lineMood([, what, detail]: LogLine): Mood {
  if (what.startsWith("round")) return detail === "pass" ? "done" : "worry"
  return MOODS[what] ?? "sketch"
}

interface ActivityPanelProps {
  run: DriftRun
  design: Design
  /** 0 to 1, how much of this design's log has happened. */
  progress: number
  moods: readonly Mood[]
  onPick: (design: Design) => void
}

export function ActivityPanel({ run, design, progress, moods, onPick }: ActivityPanelProps): React.JSX.Element {
  const listRef = useRef<HTMLOListElement>(null)
  const done = progress >= 1
  const lines = design.log.slice(0, Math.max(1, Math.ceil(design.log.length * progress)))

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [design, lines.length, done])

  return (
    <div className={styles.left}>
      <div className={styles.tabs} aria-hidden="true">
        <span className={styles.tabOn}>Activity</span>
        <span>Ideas</span>
        <span>Usage</span>
      </div>
      <div className={styles.body}>
        <p>
          <strong>Batch {run.batch}</strong> <span className={styles.muted}>{run.designs.length} designs</span>
        </p>
        <ol className={styles.designs}>
          {run.designs.map((d, i) => (
            <li key={d.name}>
              <button type="button" aria-pressed={d === design} onClick={() => onPick(d)}>
                <span className={styles.muted}>{i + 1}</span>
                <span className={styles.cut}>{d.name}</span>
                <span className={styles.muted}>{d === design && !done ? "Drawing" : `In batch ${run.batch}`}</span>
              </button>
            </li>
          ))}
        </ol>

        <div className={styles.crew}>
          <h3>Crew</h3>
          <div className={styles.crewRow}>
            <FaceChip mood={moods[0]} color={run.lead.color} />
            <span className={styles.crewLead}>{run.lead.model}</span>
            <span className={done ? styles.pass : undefined}>{done ? "Done" : "Drawing"}</span>
          </div>
          {run.painterModel !== run.lead.model && <p className={styles.muted}>Painters on {run.painterModel}</p>}
          {design.crew.map(({ part, shapes }, i) => (
            <div key={i} className={styles.crewRow}>
              <FaceChip mood={moods[i + 1]} color={PAINTERS[i].color} />
              <b>P{i + 1}</b>
              <span className={`${styles.muted} ${styles.cut}`}>{part}</span>
              <span className={done ? styles.pass : undefined}>{shapes} sh</span>
            </div>
          ))}
        </div>

        {/* Focusable so the keyboard can scroll it. */}
        <ol ref={listRef} className={styles.log} tabIndex={0} aria-label={`Activity log of ${design.name}`}>
          {lines.map((line, i) => (
            <li key={i}>
              <FaceChip mood={lineMood(line)} color={line[0] === 0 ? run.lead.color : PAINTERS[line[0] - 1].color} />
              <span>{sentence(run, line, design.name)}</span>
            </li>
          ))}
          {done && (
            <li>
              <FaceChip mood="done" color={run.lead.color} />
              <span>{run.lead.name} is done.</span>
            </li>
          )}
        </ol>
      </div>
    </div>
  )
}

function Issue({ check }: { check: Check }): React.JSX.Element {
  return (
    <article className={styles.issue}>
      <div>
        <h4>{check.title}</h4>
        <b className={styles.warn}>{check.value}</b>
      </div>
      <p className={styles.muted}>{check.detail}</p>
      {check.chips && (
        <ul>
          {check.chips.map((chip) => (
            <li key={chip}>{chip}</li>
          ))}
        </ul>
      )}
      <p className={styles.muted}>Target: {check.target}</p>
    </article>
  )
}

interface GatePanelProps {
  run: DriftRun
  design: Design
  done: boolean
}

export function GatePanel({ run, design, done }: GatePanelProps): React.JSX.Element {
  const issues = design.checks.filter((c) => c.level === "warn")
  const passed = design.checks.filter((c) => c.level === "pass")
  return (
    <div className={styles.right}>
      <div className={styles.heading}>
        <h3>{design.name}</h3>
        <p className={styles.muted}>
          Draft {design.draft} · round {design.rounds} of {design.rounds} · 4800 × 3200 px
        </p>
      </div>
      <div className={styles.tabs} aria-hidden="true">
        <span className={styles.tabOn}>
          Gate {done && <i className={issues.length ? styles.pipWarn : styles.pipPass} />}
        </span>
        <span>Metadata</span>
      </div>
      <div className={`${styles.body} ${styles.gate}`} tabIndex={0} role="group" aria-label="Gate report">
        {!done ? (
          <p className={styles.muted}>The gate report shows once {run.lead.name} has rendered a round.</p>
        ) : (
          <>
            <div className={styles.verdict}>
              <div>
                <span className={issues.length ? styles.pillWarn : styles.pillPass}>
                  {issues.length
                    ? `Warn · ${issues.length} ${issues.length === 1 ? "check needs" : "checks need"} a look`
                    : "Pass · Ready for Adobe Stock"}
                </span>
                <span className={styles.muted}>
                  <strong>{passed.length}</strong>/{design.checks.length} pass
                </span>
              </div>
              <div className={styles.segs} aria-hidden="true">
                {[...issues, ...passed].map((c) => (
                  <i key={c.title} className={c.level === "warn" ? styles.pipWarn : styles.pipPass} />
                ))}
              </div>
            </div>
            {issues.length > 0 && (
              <p className={styles.sectionHead}>
                <strong>Needs attention</strong>
                <span className={styles.muted}>
                  {issues.length} of {design.checks.length}
                </span>
              </p>
            )}
            {issues.map((c) => (
              <Issue key={c.title} check={c} />
            ))}
            <p className={styles.sectionHead}>
              <strong>Passed checks ({passed.length})</strong>
            </p>
            <ul className={styles.passed}>
              {passed.map((c) => (
                <li key={c.title}>
                  <i className={styles.pipPass} aria-hidden="true" />
                  <span>
                    {c.title}
                    <small className={styles.muted}>{c.target}</small>
                  </span>
                  <span className={styles.muted}>{c.value}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
