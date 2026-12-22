import { FileDiff } from "lucide-react"
import { Changes, DiffView } from "./TukangChat"
import { type Edit, nameOf } from "./sessions"
import { BUFFER, type Step, type Usage, WINDOW } from "./timeline"
import styles from "./tukang.module.css"

const kilo = (n: number): string => (n < 1000 ? String(Math.round(n)) : `${(n / 1000).toFixed(1)}K`)
const share = (n: number): string => `${((n / WINDOW) * 100).toFixed(1)}%`

interface Props {
  usage: Usage
  steps: readonly Step[]
  t: number
  edits: readonly Edit[]
  host?: string
  reviewing: boolean
  onReview: (on: boolean) => void
}

export function TukangOverview({ usage, steps, t, edits, host, reviewing, onReview }: Props): React.JSX.Element {
  const used = usage.messages + usage.outputs + usage.tools + usage.prompt + usage.memory
  const parts = [
    { name: "Messages", tokens: usage.messages, color: "#5893f8" },
    { name: "Tool outputs", tokens: usage.outputs, color: "#e68a4c" },
    { name: "System tools (18)", tokens: usage.tools, color: "#34d399" },
    { name: "System prompt", tokens: usage.prompt, color: "#d9b854" },
    { name: "Memory (AGENTS.md)", tokens: usage.memory, color: "#a78bfa" },
  ]
  const rest = [
    { name: "Autocompact buffer", tokens: BUFFER, color: "#50505c" },
    { name: "Free space", tokens: WINDOW - BUFFER - used, color: "#2b2b34" },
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
        <span>{share(tokens)}</span>
      </dd>
    </div>
  )

  return (
    <aside className={styles.overview} aria-label="Session overview">
      <div className={styles.card}>
        <div className={styles.cardTabs} role="group" aria-label="Side panel">
          <button type="button" aria-pressed={!reviewing} onClick={() => onReview(false)}>
            Overview
          </button>
          <button type="button" aria-pressed={reviewing} onClick={() => onReview(true)}>
            <FileDiff size={13} aria-hidden="true" />
            Review
          </button>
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
                Context <span>{Math.round((used / WINDOW) * 100)}%</span>
              </h4>
              <p className={styles.contextSum}>
                <strong>~{Math.round((used / WINDOW) * 100)}% used</strong>
                <span>
                  {kilo(used)} / {WINDOW / 1000}K
                </span>
              </p>
              <div className={styles.meter} aria-hidden="true">
                {parts.map(({ name, tokens, color }) => (
                  <i key={name} style={{ width: `${(tokens / WINDOW) * 100}%`, background: color }} />
                ))}
                <i className={styles.buffer} style={{ width: `${(BUFFER / WINDOW) * 100}%` }} />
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
                {host ? "Remote Runs" : "Commands"} <span>{commands.length}</span>
              </h4>
              {commands.length === 0 && <p className={styles.muted}>Nothing has run yet.</p>}
              <ul>
                {commands.map(({ start, part, live }) => (
                  <li key={start}>
                    <span className={styles.cut}>{part.target}</span>
                    <span className={live ? styles.live : part.failed ? styles.failed : styles.done}>
                      {live ? "running" : part.failed ? "failed" : "done"}
                    </span>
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
