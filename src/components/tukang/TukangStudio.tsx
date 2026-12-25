"use client"

import { ArrowUp, Folder, GitBranch, Lock, PanelLeft, Plus, Server, Shield, ShieldAlert, Square } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { type Mode, type Session, SESSIONS, WORKSPACES, workspaceOf } from "./sessions"
import { DEFAULT_LOOK, type Effort, EFFORTS, type Look, type Model, MODELS, MODES, styleOf } from "./settings"
import { AnswerActions, ApprovalCard, FileChanges, StepList } from "./TukangChat"
import { Logo, Menu, MenuOption } from "./TukangMenu"
import { TukangOverview } from "./TukangOverview"
import { TukangSettings } from "./TukangSettings"
import { TukangSidebar } from "./TukangSidebar"
import { type Answer, editsAt, timelineOf, typedAt, usageAt } from "./timeline"
import styles from "./tukang.module.css"

const STARTERS = ["webhook", "disk", "index"] as const
const MODE_ICONS: Record<Mode, typeof Shield> = { Manual: Lock, Auto: Shield, Bypass: ShieldAlert }
/** About 25 updates a second, plenty for typed text. */
const TICK_MS = 40

export function TukangStudio(): React.JSX.Element {
  const hostRef = useRef<HTMLDivElement>(null)
  const chatRef = useRef<HTMLDivElement>(null)
  /** Follows new output until the reader scrolls up. */
  const followRef = useRef(true)

  const [session, setSession] = useState<Session | null>(SESSIONS[0])
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [note, setNote] = useState("")
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [visible, setVisible] = useState(false)
  /** The visitor touched the question, so the demo stops answering for them. */
  const [held, setHeld] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [review, setReview] = useState(false)
  /** The sidebar, hidden on wide screens. Narrow ones use menuOpen. */
  const [collapsed, setCollapsed] = useState(false)
  const [unread, setUnread] = useState<readonly string[]>(["explain"])

  const settingsRef = useRef<HTMLButtonElement>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [look, setLook] = useState<Look>(DEFAULT_LOOK)
  const [models, setModels] = useState<readonly Model[]>(MODELS)
  const [defaultId, setDefaultId] = useState(MODELS[0].id)
  const [defaultMode, setDefaultMode] = useState<Mode>("Manual")
  const [effort, setEffort] = useState<Effort>("High")
  /** What the visitor picked in the composer, for this session only. */
  const [picked, setPicked] = useState<{ model?: string; mode?: Mode }>({})
  const modelById = (id?: string): Model | undefined => models.find((m) => m.id === id)
  const model = modelById(picked.model ?? session?.model) ?? modelById(defaultId) ?? models[0]
  const mode = picked.mode ?? session?.mode ?? defaultMode
  const ModeIcon = MODE_ICONS[mode]

  const timeline = useMemo(() => (session ? timelineOf(session, answer) : null), [session, answer])
  const end = timeline?.end ?? 0
  const running = session !== null && t < end
  const atAsk = answer === null && timeline?.ask !== undefined && t >= timeline.ask.start && t < timeline.ask.end
  const asking = atAsk && mode !== "Bypass"
  const moving = running && playing && visible && !settingsOpen && !(asking && held)

  const open = useCallback((next: Session | null): void => {
    setSession(next)
    setAnswer(null)
    setT(0)
    setHeld(false)
    setPlaying(true)
    setReview(false)
    setMenuOpen(false)
    setPicked({})
    setUnread((ids) => ids.filter((id) => id !== next?.id))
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

  const decide = (next: Answer, said: string): void => {
    if (!timeline?.ask) return
    setAnswer(next)
    setNote(said)
    setHeld(false)
    setT(timeline.ask.end)
    followRef.current = true
  }

  // Bypass never asks, so a question the visitor switched past counts as allowed.
  useEffect(() => {
    if (!atAsk || asking || !timeline?.ask) return
    setAnswer("yes")
    setT(timeline.ask.end)
  }, [atAsk, asking, timeline])

  const usage = usageAt(session, timeline, t)
  const used = usage.messages + usage.outputs + usage.tools + usage.prompt + usage.memory
  const full = Math.min(100, Math.round((used / model.context) * 100))
  const sent = timeline !== null && t >= timeline.sentAt
  const edits = timeline ? editsAt(timeline.steps, t) : []
  const place = session ? workspaceOf(session) : WORKSPACES[0]
  const pill =
    "btn-press min-h-10 rounded-full border border-border px-4 text-sm font-semibold text-foreground disabled:opacity-50"

  return (
    <div ref={hostRef}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <p className="max-w-[60ch] text-sm leading-[1.6] text-muted-foreground">
          Sample data: the projects, chats and output are made up for this page. Pick another session in the sidebar,
          or change the model, mode and theme.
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

      <div className={styles.window} style={styleOf(look)} data-strong={look.strong}>
        <div className={styles.titleBar} aria-hidden="true">
          <Logo />
          <span>tukang</span>
          <svg className={styles.windowKeys} viewBox="0 0 66 12" fill="none" stroke="currentColor">
            <path d="M1 6h9M29 2h8v8h-8zM56 2l8 8M64 2l-8 8" />
          </svg>
        </div>

        <div className={styles.app} data-menu={menuOpen} data-collapsed={collapsed} inert={settingsOpen}>
          <TukangSidebar
            session={session}
            running={running}
            asking={asking}
            unread={unread}
            settingsRef={settingsRef}
            onOpen={open}
            onClose={() => {
              setMenuOpen(false)
              setCollapsed(true)
            }}
            onSettings={() => setSettingsOpen(true)}
            logo={<Logo />}
          />

          <div className={styles.main}>
            <div className={styles.top}>
              <button
                type="button"
                className={styles.menuButton}
                aria-label="Open the session list"
                onClick={() => {
                  setMenuOpen(true)
                  setCollapsed(false)
                }}
              >
                <PanelLeft size={16} aria-hidden="true" />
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
                  <StepList
                    timeline={timeline}
                    t={t}
                    answer={answer}
                    note={note}
                    workspace={place}
                    verbose={look.verbose}
                    onReview={() => setReview(true)}
                  />
                  {asking && timeline.ask?.part.kind === "ask" && (
                    <ApprovalCard
                      key={session.id}
                      ask={timeline.ask.part}
                      onTouch={() => setHeld(true)}
                      onAnswer={decide}
                    />
                  )}
                  {!running && edits.length > 0 && (
                    <FileChanges edits={edits} reviewing={review} onReview={() => setReview((on) => !on)} />
                  )}
                  {!running && <AnswerActions key={session.id} steps={timeline.steps} />}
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
                {/* tukang shows where it will work only until the chat starts. */}
                {!sent && (
                  <div className={styles.composerPlace}>
                    <span>
                      <Server size={13} aria-hidden="true" />
                      {place.host ?? "This Computer"}
                    </span>
                    <span>
                      <Folder size={13} aria-hidden="true" />
                      {place.name}
                    </span>
                    <span>
                      <GitBranch size={13} aria-hidden="true" />
                      main
                    </span>
                  </div>
                )}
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
                <div className={styles.composerBar}>
                  <Plus size={15} aria-hidden="true" />
                  <Menu
                    up
                    label={`Model: ${model.name}, thinking effort ${effort}`}
                    className={styles.modelMenu}
                    panel={(close) => (
                      <div className={styles.modelPanel}>
                        <div>
                          <p>Model</p>
                          {models.map((m) => (
                            <MenuOption
                              key={m.id}
                              on={m === model}
                              onPick={() => {
                                setPicked({ ...picked, model: m.id })
                                close()
                              }}
                            >
                              <span className={styles.cut}>{m.name}</span>
                            </MenuOption>
                          ))}
                        </div>
                        <div>
                          <p>Thinking effort</p>
                          {EFFORTS.map((e) => (
                            <MenuOption
                              key={e}
                              on={e === effort}
                              onPick={() => {
                                setEffort(e)
                                close()
                              }}
                            >
                              {e}
                            </MenuOption>
                          ))}
                        </div>
                      </div>
                    )}
                  >
                    <span className={styles.cut}>{model.name}</span>
                    <span className={styles.effort}>{effort}</span>
                  </Menu>
                  <Menu
                    up
                    label={`Execution mode: ${mode}`}
                    className={styles.modeMenu}
                    panel={(close) => (
                      <>
                        <p>Execution mode</p>
                        {MODES.map((m) => {
                          const Icon = MODE_ICONS[m.mode]
                          return (
                            <MenuOption
                              key={m.mode}
                              on={m.mode === mode}
                              onPick={() => {
                                setPicked({ ...picked, mode: m.mode })
                                close()
                              }}
                            >
                              <Icon size={14} aria-hidden="true" />
                              <span>
                                {m.name}
                                <small>{m.detail}</small>
                              </span>
                            </MenuOption>
                          )
                        })}
                      </>
                    )}
                  >
                    <ModeIcon size={12} aria-hidden="true" />
                    {mode}
                  </Menu>
                  {sent && (
                    <span className={styles.ring} role="img" aria-label={`${full}% of the context window used`}>
                      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" strokeWidth="2.5">
                        <circle cx="8" cy="8" r="6" stroke="var(--border-strong)" />
                        <circle cx="8" cy="8" r="6" stroke="currentColor" pathLength="100" strokeDasharray={`${full} 100`} />
                      </svg>
                      {full}%
                    </span>
                  )}
                  <span className={styles.send} aria-hidden="true" data-stop={sent && running}>
                    {sent && running ? <Square size={11} fill="currentColor" /> : <ArrowUp size={15} />}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <TukangOverview
            usage={usage}
            used={used}
            window={model.context}
            steps={timeline?.steps ?? []}
            t={t}
            edits={edits}
            reviewing={review}
            onReview={setReview}
          />
        </div>

        {settingsOpen && (
          <TukangSettings
            look={look}
            models={models}
            defaultId={defaultId}
            mode={defaultMode}
            effort={effort}
            onLook={setLook}
            onModels={setModels}
            onDefault={setDefaultId}
            onMode={setDefaultMode}
            onEffort={setEffort}
            onClose={() => {
              // The app is inert until this commits, and an inert button takes no focus.
              flushSync(() => setSettingsOpen(false))
              settingsRef.current?.focus({ preventScroll: true })
            }}
          />
        )}
      </div>
    </div>
  )
}
