import { Check, ChevronRight, Copy, FileDiff, Lock, Server, Terminal, ThumbsDown, ThumbsUp } from "lucide-react"
import { type ReactNode, useId, useState } from "react"
import { countEdit, type Edit, nameOf, type Part, type Workspace } from "./sessions"
import { type Answer, linesAt, saidAt, type Step, type Timeline } from "./timeline"
import styles from "./tukang.module.css"

type Tool = Extract<Part, { kind: "tool" }>
type Ask = Extract<Part, { kind: "ask" }>

const seconds = (ms: number): string => `${Math.max(1, Math.round(ms / 1000))}s`

/** Text with `code` spans. An unclosed one, half streamed, already reads as code. */
function Prose({ text }: { text: string }): React.JSX.Element {
  return (
    <div className={styles.prose}>
      {text.split("\n\n").map((paragraph, i) => (
        <p key={i}>
          {paragraph.split("`").map((piece, j): ReactNode => (j % 2 === 1 ? <code key={j}>{piece}</code> : piece))}
        </p>
      ))}
    </div>
  )
}

export function Changes({ edit }: { edit: Edit }): React.JSX.Element {
  const { add, del } = countEdit(edit)
  return (
    <span className={styles.changes}>
      <span className={styles.add}>+{add}</span>
      {del > 0 && <span className={styles.del}>-{del}</span>}
    </span>
  )
}

export function DiffView({ edit }: { edit: Edit }): React.JSX.Element {
  let before = edit.from
  let after = edit.from
  return (
    <div className={styles.diff} tabIndex={0} role="region" aria-label={`Changes in ${edit.path}`}>
      <pre>
        {edit.rows.map((row, i) => {
          const kind = row[0]
          const line = kind === "-" ? before : after
          if (kind !== "+") before++
          if (kind !== "-") after++
          return (
            <code key={i} className={kind === "+" ? styles.rowAdd : kind === "-" ? styles.rowDel : undefined}>
              <span>{line}</span>
              <span>{kind}</span>
              {row.slice(1)}
              {"\n"}
            </code>
          )
        })}
      </pre>
    </div>
  )
}

interface ToolRowProps {
  step: Step
  part: Tool
  t: number
  workspace: Workspace
  verbose: boolean
}

function ToolRow({ step, part, t, workspace, verbose }: ToolRowProps): React.JSX.Element {
  /** null until the visitor opens or closes the row, so it follows the setting. */
  const [toggled, setToggled] = useState<boolean | null>(null)
  const closed = toggled ?? !verbose
  const live = t < step.end
  const { command, output, edit } = part
  const words = (
    <>
      <span className={live ? styles.sheen : undefined}>{part.verb[live ? 0 : 1]}</span>
      <code className={styles.cut}>{part.target}</code>
      {!live && edit && <Changes edit={edit} />}
      {!live && part.failed && <span className={styles.failed}>{part.failed}</span>}
    </>
  )
  const opens = command !== undefined || (edit !== undefined && !live)
  return (
    <li>
      {opens ? (
        <button type="button" className={styles.toolRow} aria-expanded={!closed} onClick={() => setToggled(!closed)}>
          {words}
          <ChevronRight size={11} aria-hidden="true" />
        </button>
      ) : (
        <div className={styles.toolRow}>{words}</div>
      )}
      {!closed && command !== undefined && (
        <pre className={styles.terminal}>
          <span>
            <i>{workspace.host ? `${workspace.name} $ ` : `…\\${workspace.name} $ `}</i>
            {command}
          </span>
          {output && linesAt(output, step, t).map((line, i) => <code key={i}>{line || " "}</code>)}
        </pre>
      )}
      {!closed && !live && edit && <DiffView edit={edit} />}
    </li>
  )
}

/** Tool calls and thoughts between two messages, under one heading. */
interface ActivityProps {
  steps: readonly Step[]
  t: number
  workspace: Workspace
  verbose: boolean
}

function Activity({ steps, t, workspace, verbose }: ActivityProps): React.JSX.Element {
  const [open, setOpen] = useState(true)
  const first = steps[0]
  const last = steps[steps.length - 1]
  const live = t < last.end
  return (
    <div>
      <button type="button" className={styles.activityHead} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className={live ? styles.sheen : undefined}>{live ? "Working" : "Worked for"}</span>
        <span>{seconds(Math.min(t, last.end) - first.start)}</span>
        <ChevronRight size={12} aria-hidden="true" />
      </button>
      {open && (
        <ul className={styles.activity}>
          {steps
            .filter((s) => s.start <= t)
            .map((s, i) =>
              s.part.kind === "tool" ? (
                <ToolRow key={i} step={s} part={s.part} t={t} workspace={workspace} verbose={verbose} />
              ) : (
                <li key={i} className={styles.toolRow}>
                  <span className={t < s.end ? styles.sheen : undefined}>
                    {t < s.end ? "Thinking" : `Thought for ${seconds(s.end - s.start)}`}
                  </span>
                </li>
              ),
            )}
        </ul>
      )}
    </div>
  )
}

export function StepList({
  timeline,
  t,
  answer,
  workspace,
  verbose,
}: {
  timeline: Timeline
  t: number
  answer: Answer | null
  workspace: Workspace
  /** Command output and diffs start open. */
  verbose: boolean
}): React.JSX.Element {
  // Neighbouring tool calls and thoughts share one block. Messages and questions stand alone.
  const blocks: Step[][] = []
  for (const step of timeline.steps) {
    if (step.start > t) break
    const block = blocks[blocks.length - 1]
    const joins = (s?: Step): boolean => s?.part.kind === "tool" || s?.part.kind === "think"
    if (block && joins(step) && joins(block[0])) block.push(step)
    else blocks.push([step])
  }
  return (
    <>
      {blocks.map((block) => {
        const [step] = block
        const { part, start, end } = step
        if (part.kind === "say") return <Prose key={start} text={saidAt(part.text, step, t)} />
        if (part.kind === "ask") {
          return t < end ? null : (
            <p key={start} className={styles.answered}>
              {answer === "no" ? "Not allowed" : "Allowed"} <code>{part.target}</code>
            </p>
          )
        }
        return <Activity key={start} steps={block} t={t} workspace={workspace} verbose={verbose} />
      })}
    </>
  )
}

/** The row under a finished answer. */
export function AnswerActions({ steps }: { steps: readonly Step[] }): React.JSX.Element {
  const [copied, setCopied] = useState(false)
  const [vote, setVote] = useState<"up" | "down" | null>(null)
  const last = steps.findLast((s) => s.part.kind === "say")?.part
  const copy = async (): Promise<void> => {
    if (last?.kind !== "say") return
    try {
      await navigator.clipboard.writeText(last.text)
      setCopied(true)
    } catch {
      // The browser refused the clipboard, so the icon stays as it was.
    }
  }
  return (
    <div className={styles.answerActions}>
      <button type="button" className={styles.iconButton} aria-label={copied ? "Copied" : "Copy the answer"} onClick={copy}>
        {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
      </button>
      <button
        type="button"
        className={styles.iconButton}
        aria-label="Good answer"
        aria-pressed={vote === "up"}
        onClick={() => setVote(vote === "up" ? null : "up")}
      >
        <ThumbsUp size={13} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={styles.iconButton}
        aria-label="Bad answer"
        aria-pressed={vote === "down"}
        onClick={() => setVote(vote === "down" ? null : "down")}
      >
        <ThumbsDown size={13} aria-hidden="true" />
      </button>
    </div>
  )
}

export function ApprovalCard({
  ask,
  workspace,
  onTouch,
  onAnswer,
}: {
  ask: Ask
  workspace: Workspace
  onTouch: () => void
  onAnswer: (answer: Answer) => void
}): React.JSX.Element {
  const name = useId()
  const [choice, setChoice] = useState(0)
  const scope = <strong>{ask.scope}</strong>
  const options: readonly ReactNode[] = [
    "Yes, allow this time",
    <>Yes, allow {scope} in this conversation</>,
    <>Yes, always allow {scope}</>,
    "No",
  ]
  return (
    <form
      className={styles.approval}
      onPointerDown={onTouch}
      onFocus={onTouch}
      onSubmit={(e) => {
        e.preventDefault()
        onAnswer(choice === 3 ? "no" : "yes")
      }}
    >
      <p className={styles.approvalWhere}>
        <Terminal size={13} aria-hidden="true" />
        {workspace.name}
        {ask.host && (
          <span className={styles.host}>
            <Server size={11} aria-hidden="true" />
            Target: {ask.host}
          </span>
        )}
      </p>
      <h3>
        <Lock size={14} aria-hidden="true" />
        {ask.title}
      </h3>
      <p className={styles.muted}>{ask.detail}</p>
      <code className={styles.approvalTarget}>{ask.target}</code>
      {ask.edit && <DiffView edit={ask.edit} />}
      <fieldset>
        <legend className="sr-only">Your answer</legend>
        {options.map((label, i) => (
          <label key={i} data-on={i === choice}>
            <input type="radio" name={name} className="sr-only" checked={i === choice} onChange={() => setChoice(i)} />
            <kbd>{i + 1}</kbd>
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <div className={styles.approvalKeys}>
        <button type="button" onClick={() => onAnswer("no")}>
          Skip
        </button>
        <button type="submit">Submit</button>
      </div>
    </form>
  )
}

export function FileChanges({
  edits,
  reviewing,
  onReview,
}: {
  edits: readonly Edit[]
  reviewing: boolean
  onReview: () => void
}): React.JSX.Element {
  return (
    <section className={styles.files} aria-label="Changed files">
      <div>
        <span>{edits.length === 1 ? "1 file changed" : `${edits.length} files changed`}</span>
        <button type="button" aria-pressed={reviewing} onClick={onReview}>
          <FileDiff size={12} aria-hidden="true" />
          Review
        </button>
      </div>
      <ul>
        {edits.map((edit) => (
          <li key={edit.path}>
            <code>{nameOf(edit.path)}</code>
            <span className={styles.cut}>{edit.path.slice(0, edit.path.lastIndexOf("/"))}</span>
            <Changes edit={edit} />
          </li>
        ))}
      </ul>
    </section>
  )
}
