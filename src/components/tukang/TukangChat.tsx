import { Check, ChevronRight, Copy, FileDiff, FilePen, Lock, Server, Terminal, ThumbsDown, ThumbsUp } from "lucide-react"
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

/** Added and removed lines over every changed file. */
export function Total({ edits }: { edits: readonly Edit[] }): React.JSX.Element {
  return <Changes edit={{ path: "", from: 0, rows: edits.flatMap((e) => e.rows) }} />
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
  onReview: () => void
}

function ToolRow({ step, part, t, workspace, onReview }: ToolRowProps): React.JSX.Element {
  const live = t < step.end
  /** null until the visitor opens or closes the row. This demo shows a command's output while it runs. */
  const [toggled, setToggled] = useState<boolean | null>(null)
  const open = toggled ?? live
  const { command, output, edit } = part
  const words = (
    <>
      <span className={live ? styles.sheen : undefined}>{part.verb[live ? 0 : 1]}</span>
      <code className={styles.cut}>{part.target}</code>
      {!live && edit && <Changes edit={edit} />}
      {!live && part.failed && <span className={styles.failed}>{part.failed}</span>}
    </>
  )
  return (
    <li>
      {command !== undefined ? (
        <button type="button" className={styles.toolRow} aria-expanded={open} onClick={() => setToggled(!open)}>
          {words}
          <ChevronRight size={11} aria-hidden="true" />
        </button>
      ) : edit && !live ? (
        <button type="button" className={styles.toolRow} title="Open the diff in the side panel" onClick={onReview}>
          {words}
        </button>
      ) : (
        <div className={styles.toolRow}>{words}</div>
      )}
      {open && command !== undefined && (
        <pre className={styles.terminal}>
          <span>
            <i>{workspace.host ? `${workspace.name} $ ` : `…\\${workspace.name} $ `}</i>
            {command}
          </span>
          {output && linesAt(output, step, t).map((line, i) => <code key={i}>{line || " "}</code>)}
        </pre>
      )}
    </li>
  )
}

/** Tool calls and thoughts between two messages, under one heading. */
interface ActivityProps {
  steps: readonly Step[]
  /** The block is still working, or more of its calls are to come. */
  live: boolean
  t: number
  workspace: Workspace
  verbose: boolean
  onReview: () => void
}

function Activity({ steps, live, t, workspace, verbose, onReview }: ActivityProps): React.JSX.Element {
  /** null until the visitor opens or closes the block, which folds to its "Worked for" line when it is done. */
  const [toggled, setToggled] = useState<boolean | null>(null)
  const open = toggled ?? live
  const first = steps[0]
  const last = steps[steps.length - 1]
  return (
    <div>
      <button type="button" className={styles.activityHead} aria-expanded={open} onClick={() => setToggled(!open)}>
        <span className={live ? styles.sheen : undefined}>{live ? "Working" : "Worked for"}</span>
        <span>{seconds(Math.min(t, last.end) - first.start)}</span>
        <ChevronRight size={12} aria-hidden="true" />
      </button>
      {open && (
        <ul className={styles.activity}>
          {steps
            .filter((s) => s.start <= t && (verbose || s.part.kind === "tool" || t < s.end))
            .map((s) =>
              s.part.kind === "tool" ? (
                <ToolRow key={s.start} step={s} part={s.part} t={t} workspace={workspace} onReview={onReview} />
              ) : (
                <li key={s.start} className={styles.toolRow}>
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
  note,
  workspace,
  verbose,
  onReview,
}: {
  timeline: Timeline
  t: number
  answer: Answer | null
  /** What the visitor told the agent to do instead, with a no. */
  note: string
  workspace: Workspace
  /** Finished thoughts stay in the list. */
  verbose: boolean
  onReview: () => void
}): React.JSX.Element {
  // Neighbouring tool calls and thoughts share one block. Messages and questions stand alone.
  const joins = (s?: Step): boolean => s?.part.kind === "tool" || s?.part.kind === "think"
  const blocks: Step[][] = []
  for (const step of timeline.steps) {
    if (step.start > t) break
    const block = blocks[blocks.length - 1]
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
          // A yes shows as the call itself. A no leaves the call in the list, marked.
          return t < end || answer !== "no" ? null : (
            <div key={start} className={styles.toolRow}>
              <span>{part.edit ? "Edit" : "Run"}</span>
              <code className={styles.cut}>{part.target}</code>
              <span className={styles.failed}>Rejected</span>
              {note && <span className={styles.cut}>{note}</span>}
            </div>
          )
        }
        const last = block[block.length - 1]
        return (
          <Activity
            key={start}
            steps={block}
            live={t < last.end || joins(timeline.steps[timeline.steps.indexOf(last) + 1])}
            t={t}
            workspace={workspace}
            verbose={verbose}
            onReview={onReview}
          />
        )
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
  onTouch,
  onAnswer,
}: {
  ask: Ask
  onTouch: () => void
  onAnswer: (answer: Answer, note: string) => void
}): React.JSX.Element {
  const name = useId()
  const [choice, setChoice] = useState(0)
  const [note, setNote] = useState("")
  const [diffOpen, setDiffOpen] = useState(false)
  const scope = <strong>{ask.scope}</strong>
  const options: readonly ReactNode[] = [
    "Yes, allow this time",
    <>Yes, allow {scope} in this conversation</>,
    <>Yes, always allow {scope}</>,
    <>
      No <span className={styles.muted}>(tell the agent what to do instead)</span>
    </>,
  ]
  return (
    <form
      className={styles.approval}
      onPointerDown={onTouch}
      onFocus={onTouch}
      onSubmit={(e) => {
        e.preventDefault()
        onAnswer(choice === 3 ? "no" : "yes", note.trim())
      }}
    >
      <p className={styles.approvalWhere}>
        {ask.edit ? <FilePen size={13} aria-hidden="true" /> : <Terminal size={13} aria-hidden="true" />}
        {ask.edit ? "Workspace File" : "Terminal Command"}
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
      <div className={styles.approvalTarget}>
        <code>{ask.target}</code>
        {ask.edit && (
          <button type="button" aria-expanded={diffOpen} onClick={() => setDiffOpen((on) => !on)}>
            {diffOpen ? "Hide diff" : "Preview diff"}
            <ChevronRight size={11} aria-hidden="true" />
          </button>
        )}
      </div>
      {ask.edit && diffOpen && <DiffView edit={ask.edit} />}
      <fieldset>
        <legend className="sr-only">Your answer</legend>
        {options.map((label, i) => (
          <label key={i} data-on={i === choice}>
            <input type="radio" name={name} className="sr-only" checked={i === choice} onChange={() => setChoice(i)} />
            <kbd>{i + 1}</kbd>
            <span>{label}</span>
          </label>
        ))}
        {choice === 3 && (
          <input
            type="text"
            className={styles.approvalNote}
            aria-label="What the agent should do instead"
            placeholder="Tell the agent what to do instead…"
            autoComplete="off"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        )}
      </fieldset>
      <div className={styles.approvalKeys}>
        <button type="button" onClick={() => onAnswer("no", "")}>
          Skip
        </button>
        <button type="submit">Submit ↵</button>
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
        <span>
          {edits.length === 1 ? "1 file changed" : `${edits.length} files changed`} <Total edits={edits} />
        </span>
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
