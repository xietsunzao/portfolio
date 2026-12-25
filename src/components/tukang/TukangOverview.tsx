import { ArrowLeft, CircleX, FileDiff, FlaskConical, SquareTerminal } from "lucide-react"
import { type Edit, nameOf } from "./sessions"
import { BUFFER_SHARE, type Step, type Usage } from "./timeline"
import { Changes, DiffView, Total } from "./TukangChat"
import { WorkGrid } from "./TukangMenu"
import styles from "./tukang.module.css"

const kilo = (n: number): string => (n < 1000 ? String(Math.round(n)) : `${(n / 1000).toFixed(1)}K`)

interface Props {
  usage: Usage
  /** Every part of usage added up. */
  used: number
  /** The size of the model's context window, in tokens. */
  window: number
  steps: readonly Step[]
  t: number
  edits: readonly Edit[]
  reviewing: boolean
  onReview: (on: boolean) => void
}

function CommandGlyph({ name, live, failed }: { name: string; live: boolean; failed: boolean }): React.JSX.Element {
  if (live) return <WorkGrid label="Running" />
  if (failed) return <CircleX size={13} className={styles.failed} role="img" aria-label="Failed" />
  if (/test/i.test(name)) return <FlaskConical size={13} className={styles.add} role="img" aria-label="Tests passed" />
  return <SquareTerminal size={13} role="img" aria-label="Done" />
}

export function TukangOverview({ usage, used, window, steps, t, edits, reviewing, onReview }: Props): React.JSX.Element {
  const share = (n: number): number => (n / window) * 100
  const buffer = window * BUFFER_SHARE
  const parts = [
    { name: "Messages", tokens: usage.messages, color: "#5893f8" },
    { name: "Tool outputs", tokens: usage.outputs, color: "#e68a4c" },
    { name: "System tools (18)", tokens: usage.tools, color: "#34d399" },
    { name: "System prompt", tokens: usage.prompt, color: "#d9b854" },
    { name: "Memory (AGENTS.md)", tokens: usage.memory, color: "#a78bfa" },
  ]
  const rest = [
    { name: "Autocompact buffer", tokens: buffer, color: "var(--field)" },
    { name: "Free space", tokens: Math.max(0, window - buffer - used), color: "var(--border-strong)" },
  ]
  const commands = steps.flatMap(({ part, start, end }) =>
    part.kind === "tool" && part.command && start <= t ? [{ start, part, live: t < end }] : [],
  )
  const row = ({ name, tokens, color }: (typeof parts)[number]): React.JSX.Element => (
    <div key={name}>
      <dt>
        <i style={{ background: color }} />
        {name}
      </dt>
      <dd>
        <b>{kilo(tokens)}</b>
        <span>{share(tokens).toFixed(1)}%</span>
      </dd>
    </div>
  )

  return (
    <aside className={styles.overview} aria-label="Session overview">
      <div className={styles.card}>
        <div className={styles.cardHead}>
          {reviewing ? (
            <button type="button" onClick={() => onReview(false)}>
              <ArrowLeft size={13} aria-hidden="true" />
              Overview
            </button>
          ) : (
            <button type="button" onClick={() => onReview(true)}>
              <FileDiff size={13} aria-hidden="true" />
              Review
              {edits.length > 0 && <Total edits={edits} />}
            </button>
          )}
        </div>

        {reviewing ? (
          <div className={styles.review}>
            {edits.length === 0 && <p>No files changed yet.</p>}
            {edits.map((edit) => (
              <section key={edit.path}>
                <h4>
                  <span className={styles.cut}>{nameOf(edit.path)}</span>
                  <Changes edit={edit} />
                </h4>
                <DiffView edit={edit} />
              </section>
            ))}
          </div>
        ) : (
          <div className={styles.overviewBody}>
            <section>
              <h4>
                Context <span>{Math.round(share(used))}%</span>
              </h4>
              <p className={styles.contextSum}>
                <strong>~{Math.round(share(used))}% used</strong>
                <span>
                  {kilo(used)} / {window / 1000}K
                </span>
              </p>
              <div className={styles.meter} aria-hidden="true">
                {parts.map(({ name, tokens, color }) => (
                  <i key={name} style={{ width: `${share(tokens)}%`, background: color }} />
                ))}
                <i className={styles.buffer} style={{ width: `${share(buffer)}%` }} />
              </div>
              <p className={styles.compact}>
                Auto-compact at <span>Auto (85%)</span>
              </p>
              <dl>
                {parts.map(row)}
                {rest.map(row)}
              </dl>
            </section>

            <section>
              <h4>
                Background Tasks <span>{commands.length}</span>
              </h4>
              {commands.length === 0 && <p className={styles.muted}>Nothing has run yet.</p>}
              <ul>
                {commands.map(({ start, part, live }) => (
                  <li key={start}>
                    <CommandGlyph name={part.target} live={live} failed={part.failed !== undefined} />
                    <span className={styles.cut}>{part.target}</span>
                  </li>
                ))}
              </ul>
            </section>

            {edits.length > 0 && (
              <section>
                <h4>
                  Modified Files <span>{edits.length}</span>
                </h4>
                <ul>
                  {edits.map((edit) => (
                    <li key={edit.path}>
                      <span className={styles.cut}>{nameOf(edit.path)}</span>
                      <Changes edit={edit} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
