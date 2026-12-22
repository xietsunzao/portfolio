"use client"

import { ArrowUp, ChevronDown, Menu, Plus, Server, Folder, Shield, Square } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ApprovalCard, FileChanges, StepList } from "./TukangChat"
import { TukangOverview } from "./TukangOverview"
import { TukangSidebar } from "./TukangSidebar"
import { type Session, SESSIONS, WORKSPACES, workspaceOf } from "./sessions"
import { type Answer, editsAt, timelineOf, typedAt, usageAt } from "./timeline"
import styles from "./tukang.module.css"

const STARTERS = ["webhook", "disk", "index"] as const
/** About 25 updates a second, plenty for typed text. */
const TICK_MS = 40

function Logo(): React.JSX.Element {
  return (
    <svg viewBox="0 0 256 256" width="14" height="14" aria-hidden="true">
      <path fill="var(--amber)" d="M 24 34 H 72 L 102 64 L 72 94 H 24 L 54 64 Z" />
      <path fill="currentColor" d="M 104 34 H 230 V 94 H 172 V 222 H 104 V 94 L 134 64 Z" />
    </svg>
  )
}

export function TukangStudio(): React.JSX.Element {
  const hostRef = useRef<HTMLDivElement>(null)
  const chatRef = useRef<HTMLDivElement>(null)
  /** Follows new output until the reader scrolls up. */
  const followRef = useRef(true)

  const [session, setSession] = useState<Session | null>(SESSIONS[0])
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [visible, setVisible] = useState(false)
  /** The visitor touched the question, so the demo stops answering for them. */
  const [held, setHeld] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [review, setReview] = useState(false)

  const timeline = useMemo(() => (session ? timelineOf(session, answer) : null), [session, answer])
  const end = timeline?.end ?? 0
  const running = session !== null && t < end
  const asking = answer === null && timeline?.ask !== undefined && t >= timeline.ask.start && t < timeline.ask.end
  const moving = running && playing && visible && !(asking && held)

  const open = useCallback((next: Session | null): void => {
    setSession(next)
    setAnswer(null)
    setT(0)
    setHeld(false)
    setPlaying(true)
    setReview(false)
    setMenuOpen(false)
    followRef.current = true
  }, [])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    // Reduced motion starts on the finished session. Replay still plays it on request.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setT(timelineOf(SESSIONS[0], null).end)
    const seen = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? false), { threshold: 0.15 })
    seen.observe(host)
    return () => seen.disconnect()
  }, [])

  useEffect(() => {
    if (!moving) return
    let last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      // A background tab wakes up late, and the replay should not jump because of it.
      const passed = Math.min(now - last, 200)
      last = now
      setT((at) => Math.min(end, at + passed))
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [moving, end])

  useEffect(() => {
    const chat = chatRef.current
    if (chat && followRef.current) chat.scrollTop = chat.scrollHeight
  }, [t, session])

  const decide = (next: Answer): void => {
    if (!timeline?.ask) return
    setAnswer(next)
    setHeld(false)
    setT(timeline.ask.end)
    followRef.current = true
  }

  const sent = timeline !== null && t >= timeline.sentAt
  const edits = timeline ? editsAt(timeline.steps, t) : []
  const place = session ? workspaceOf(session) : WORKSPACES[0]
  const pill =
    "btn-press min-h-10 rounded-full border border-border px-4 text-sm font-semibold text-foreground disabled:opacity-50"

  return (
    <div ref={hostRef}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <p className="max-w-[60ch] text-sm leading-[1.6] text-muted-foreground">
          Sample data: the projects, chats and output are made up for this page. Pick another session in the sidebar to
          play it.
        </p>
        <div className="flex gap-1.5">
          <button type="button" className={pill} disabled={!running} onClick={() => setPlaying((on) => !on)}>
            {playing || !running ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            className={pill}
            disabled={!running}
            onClick={() => {
              if (timeline) setT(asking || !timeline.ask || answer || t > timeline.ask.end ? end : timeline.ask.start)
              followRef.current = true
            }}
          >
            Skip ahead
          </button>
          <button type="button" className={pill} disabled={!session} onClick={() => open(session)}>
            Replay
          </button>
        </div>
      </div>

      <div className={styles.window}>
        <div className={styles.titleBar} aria-hidden="true">
          <Logo />
          <span>tukang</span>
          <svg className={styles.windowKeys} viewBox="0 0 66 12" fill="none" stroke="currentColor">
            <path d="M1 6h9M29 2h8v8h-8zM56 2l8 8M64 2l-8 8" />
          </svg>
        </div>

        <div className={styles.app} data-menu={menuOpen}>
          <TukangSidebar session={session} running={running} onOpen={open} onClose={() => setMenuOpen(false)} logo={<Logo />} />

          <div className={styles.main}>
            <div className={styles.top}>
              <button
                type="button"
                className={styles.menuButton}
                aria-label="Open the session list"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
              >
                <Menu size={16} aria-hidden="true" />
              </button>
              {place.host && (
                <span className={styles.host}>
                  <Server size={12} aria-hidden="true" />
                  {place.host}
                </span>
              )}
              <span className={styles.topPlace}>{place.name} /</span>
              <strong className={styles.cut}>{session?.title ?? "New chat"}</strong>
            </div>

            <div
              ref={chatRef}
              className={styles.chat}
              tabIndex={0}
              role="region"
              aria-label="Conversation"
              onScroll={({ currentTarget: el }) => {
                followRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48
              }}
            >
              {session && timeline ? (
                <div className={styles.column}>
                  {sent && <p className={styles.userMessage}>{session.prompt}</p>}
                  <StepList timeline={timeline} t={t} answer={answer} workspace={place} />
                  {asking && timeline.ask?.part.kind === "ask" && (
                    <ApprovalCard
                      key={session.id}
                      ask={timeline.ask.part}
                      workspace={place}
                      onTouch={() => setHeld(true)}
                      onAnswer={decide}
                    />
                  )}
                  {!running && edits.length > 0 && (
                    <FileChanges edits={edits} reviewing={review} onReview={() => setReview((on) => !on)} />
                  )}
                </div>
              ) : (
                <div className={styles.empty}>
                  <h3>What do you want to do in {place.name}?</h3>
                  <div>
                    {SESSIONS.filter(({ id }) => STARTERS.some((s) => s === id)).map((s) => (
                      <button key={s.id} type="button" onClick={() => open(s)}>
                        {s.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={styles.composer}>
              <div>
                <div className={styles.composerPlace}>
                  <span>
                    <Server size={13} aria-hidden="true" />
                    {place.host ?? "This Computer"}
                  </span>
                  <span>
                    <Folder size={13} aria-hidden="true" />
                    {place.name}
                  </span>
                </div>
                <p className={styles.draft} data-empty={!session || sent}>
                  {session && !sent ? (
                    <>
                      {typedAt(session, t)}
                      <i className={styles.caret} />
                    </>
                  ) : (
                    `What should tukang do in ${place.name}?`
                  )}
                </p>
                <div className={styles.composerBar} aria-hidden="true">
                  <Plus size={15} />
                  <span className={styles.cut}>{session?.model ?? "DeepSeek V4.1 Flash"}</span>
                  <ChevronDown size={12} />
                  <span className={styles.mode}>
                    <Shield size={12} />
                    {session?.mode ?? "Manual"}
                    <ChevronDown size={12} />
                  </span>
                  <span className={styles.send} data-stop={sent && running}>
                    {sent && running ? <Square size={11} fill="currentColor" /> : <ArrowUp size={15} />}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <TukangOverview
            usage={usageAt(session, timeline, t)}
            steps={timeline?.steps ?? []}
            t={t}
            edits={edits}
            host={place.host}
            reviewing={review}
            onReview={setReview}
          />
        </div>
      </div>
    </div>
  )
}
