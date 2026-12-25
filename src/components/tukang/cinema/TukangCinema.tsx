"use client"

import { Check, ChevronRight, FileText, Folder, GitBranch, Server } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { More, Transport } from "../../cinema/Transport"
import { DEFAULT_LOOK, styleOf } from "../settings"
import { ApprovalCard, Changes, FileChanges } from "../TukangChat"
import { Logo, WorkGrid } from "../TukangMenu"
import tk from "../tukang.module.css"
import styles from "./cinema.module.css"
import { COLUMN, mountTukangFilm, WORLD } from "./engine"
import { CHAPTERS, COMPACT_START, HOST, type Item, ITEMS, MASK_START, PLACE, runContext, STAGES, TITLE, WINDOW } from "./story"

const RUN = runContext()
const kilo = (n: number): string => `${(n / 1000).toFixed(1)}K`
const none = (): void => undefined

function Line({ item }: { item: Item }): React.JSX.Element {
  switch (item.kind) {
    case "user":
      return <p className={tk.userMessage}>{item.text}</p>
    case "head":
      return (
        <p className={tk.activityHead}>
          <span className={styles.whileLive}>Working</span>
          <span className={styles.whenDone}>Worked for</span>
          <span data-seconds>1s</span>
          <ChevronRight size={12} />
        </p>
      )
    case "tool":
      return (
        <p className={`${tk.toolRow} ${styles.call}`}>
          <span className={styles.whileLive}>{item.verb[0]}</span>
          <span className={styles.whenDone}>{item.verb[1]}</span>
          <code>{item.target}</code>
          {item.edit && (
            <span className={styles.whenDone}>
              <Changes edit={item.edit} />
            </span>
          )}
        </p>
      )
    case "terminal":
      return (
        <pre className={tk.terminal}>
          <span>
            <i>{PLACE} $ </i>
            {item.command}
          </span>
          {item.output.map((row) => (
            <code key={row} data-row>
              {row}
            </code>
          ))}
        </pre>
      )
    case "say":
      return (
        <div className={tk.prose}>
          <p>
            <span data-said />
            <span data-rest className={styles.rest}>
              {item.text}
            </span>
          </p>
        </div>
      )
    case "ask":
      return (
        <ApprovalCard
          ask={{
            kind: "ask",
            title: "Allow executing this command?",
            detail: "Stop the stuck worker",
            target: "pkill -f report_worker",
            scope: "pkill",
            host: HOST,
          }}
          onTouch={none}
          onAnswer={none}
        />
      )
    case "retry":
      return (
        <p className={styles.retry}>
          <span className={styles.waiting}>
            <strong>Connection lost</strong>, retrying in <span data-left>2s</span> <span data-attempt />
          </span>
          <span className={styles.probing}>
            Reconnecting… <span data-attempt />
          </span>
          <b>Retry now</b>
        </p>
      )
    case "compacting":
      return <p className={`${tk.activityHead} ${tk.sheen}`}>Compacting context…</p>
    case "compacted":
      return (
        <p className={`${tk.activityHead} ${styles.compacted}`}>
          Context summarized: {kilo(RUN.compacted.before)} to {kilo(RUN.compacted.after)} tokens
          <ChevronRight size={12} />
        </p>
      )
    case "files":
      return <FileChanges edits={[item.edit]} reviewing={false} onReview={none} />
  }
}

/** Space above an item: calls sit close together, everything else gets a paragraph's room. */
const gapOf = (kind: Item["kind"]): number => (kind === "tool" ? 0 : kind === "terminal" ? 2 : 14)

/** One long session as a film: the tukang window beside the model's context window, which fills, sheds old output
 *  and is summed up as the session runs. */
export function TukangCinema(): React.JSX.Element {
  const root = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const stop = mountTukangFilm(el, RUN)
    setReady(true)
    return stop
  }, [])

  return (
    <div ref={root} className="max-w-[60rem]">
      <figure className="min-w-0">
        <div
          data-frame
          className={styles.frame}
          data-ready={ready}
          style={styleOf(DEFAULT_LOOK)}
          role="img"
          aria-label="Tukang connects to a server over SSH and fixes a stuck worker. Its results pile up in the context window, a pkill waits for a yes, a dropped connection comes back, old output moves to files, and a summary makes room to go on."
        >
          <div className={styles.cam} data-cam aria-hidden="true" inert>
            <div className={styles.world} data-world style={{ width: WORLD.w, height: WORLD.h }}>
              <div className={`${tk.window} ${styles.window}`} data-app>
                <div className={tk.titleBar}>
                  <Logo />
                  <span>tukang</span>
                </div>
                <div className={`${tk.top} ${styles.top}`}>
                  <span className={tk.host} data-host>
                    <Server size={12} />
                    {HOST}
                  </span>
                  <span className={tk.topPlace}>{PLACE} /</span>
                  <strong className={tk.cut}>{TITLE}</strong>
                </div>
                <div className={styles.chat} data-chat>
                  {ITEMS.map((item) => (
                    <div key={item.id} className={styles.item} data-item data-gap={gapOf(item.kind)} data-kind={item.kind}>
                      <Line item={item} />
                    </div>
                  ))}
                </div>
                <div className={`${tk.composer} ${styles.composer}`}>
                  <div>
                    <div className={tk.composerPlace}>
                      <span>
                        <Server size={13} />
                        {HOST}
                      </span>
                      <span>
                        <Folder size={13} />
                        {PLACE}
                      </span>
                      <span>
                        <GitBranch size={13} />
                        main
                      </span>
                    </div>
                    <p className={tk.draft} data-draft />
                  </div>
                </div>
                <div className={styles.dialog} data-dialog>
                  <h3>Connect to {HOST}</h3>
                  <ul>
                    {STAGES.map(({ label }) => (
                      <li key={label} data-stage data-state="next">
                        <i>
                          <WorkGrid label="Working" />
                          <Check size={12} strokeWidth={3} />
                        </i>
                        {label}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className={styles.head} style={{ left: COLUMN.x, width: COLUMN.w }}>
                <span>Context</span>
                <strong data-full>0%</strong>
                <small data-sum />
              </div>
              <div
                className={styles.column}
                style={{ left: COLUMN.x, top: COLUMN.floor - COLUMN.h, width: COLUMN.w, height: COLUMN.h }}
              >
                {RUN.blocks.map((b) => (
                  <i key={b.id} data-block data-kind={b.kind} style={{ background: b.color }} />
                ))}
                {RUN.blocks.map((b) => (
                  <span key={b.id} data-block-label>
                    {b.label}
                  </span>
                ))}
              </div>
              {[MASK_START, COMPACT_START].map((share) => (
                <div
                  key={share}
                  className={styles.limit}
                  data-line={share}
                  style={{ left: COLUMN.x - 8, top: COLUMN.floor - COLUMN.h * share, width: COLUMN.w + 16 }}
                >
                  <span>{share * 100}%</span>
                </div>
              ))}
              {RUN.blocks.map((b) => (
                <i key={b.id} className={styles.chip} data-chip style={{ background: b.color }} />
              ))}
              {RUN.blocks.map((b) => (
                <span key={b.id} className={styles.file} data-file>
                  <FileText size={14} />
                  File
                </span>
              ))}

              <i className={styles.ring} data-ring />
              <svg className={styles.pointer} viewBox="0 0 16 20" width="18" height="22" data-pointer>
                <path d="M1.5 1.5v14.2l3.9-3.6 2.6 6.1 2.6-1.1-2.6-6h5.5z" />
              </svg>
            </div>
          </div>
        </div>
        <Transport chapters={CHAPTERS} ready={ready} />
        <figcaption className="mt-4 max-w-[62ch] text-sm leading-[1.55] text-muted-foreground">
          The session is made up and its waits are shortened. The limits, the order of events and the wording come from
          Tukang&apos;s code, for a model set to a {WINDOW / 1000}K window.
          <More title="Transcript">
            <ol className="mt-3 grid gap-3">
              {ITEMS.flatMap((item) =>
                item.kind === "user" || item.kind === "say"
                  ? [
                      <li key={item.id}>
                        <b className="font-semibold text-foreground">{item.kind === "user" ? "You" : "Tukang"}</b>
                        <br />
                        {item.text}
                      </li>,
                    ]
                  : item.kind === "tool"
                    ? [
                        <li key={item.id}>
                          {item.verb[1]} {item.target}
                        </li>,
                      ]
                    : [],
              )}
            </ol>
          </More>
        </figcaption>
      </figure>
    </div>
  )
}
