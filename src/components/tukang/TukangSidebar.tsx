import { Folder, PanelLeft, Pin, Plus, Search, Server, Settings, ShieldAlert } from "lucide-react"
import { type ReactNode, type RefObject, useState } from "react"
import { type Session, SESSIONS, WORKSPACES, workspaceOf } from "./sessions"
import { WorkGrid } from "./TukangMenu"
import styles from "./tukang.module.css"

interface Props {
  session: Session | null
  running: boolean
  asking: boolean
  /** Ids of finished sessions the visitor has not opened yet. */
  unread: readonly string[]
  logo: ReactNode
  settingsRef: RefObject<HTMLButtonElement | null>
  onOpen: (session: Session | null) => void
  onClose: () => void
  onSettings: () => void
}

export function TukangSidebar({
  session,
  running,
  asking,
  unread,
  logo,
  settingsRef,
  onOpen,
  onClose,
  onSettings,
}: Props): React.JSX.Element {
  /** null while the search field is closed. */
  const [query, setQuery] = useState<string | null>(null)
  const matches = (s: Session): boolean => s.title.toLowerCase().includes((query ?? "").trim().toLowerCase())
  const pinned = SESSIONS.filter((s) => s.pinned && matches(s))
  const projects = WORKSPACES.map((w) => ({ ...w, sessions: w.sessions.filter((s) => !s.pinned && matches(s)) }))

  const status = (s: Session): ReactNode => {
    if (s === session && asking) {
      return <ShieldAlert size={13} className={styles.waiting} role="img" aria-label="Waiting for approval" />
    }
    if (s === session && running) return <WorkGrid label="Working" />
    if (unread.includes(s.id)) return <span className={styles.unread} role="img" aria-label="Finished, not read yet" />
    return (
      <span className={styles.age}>
        {s.pinned && <Pin size={11} aria-hidden="true" />}
        {s.age}
      </span>
    )
  }
  const row = (s: Session): React.JSX.Element => (
    <li key={s.id}>
      <button type="button" className={styles.chatRow} aria-current={s === session || undefined} onClick={() => onOpen(s)}>
        <span className={styles.cut}>{s.title}</span>
        {status(s)}
        {s.pinned && (
          <small>
            <Folder size={11} aria-hidden="true" />
            {workspaceOf(s).name}
          </small>
        )}
      </button>
    </li>
  )

  return (
    <nav className={styles.sidebar} aria-label="Sample sessions">
      <div className={styles.brand}>
        <span>{logo}</span>
        <strong>tukang</strong>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Search sessions"
          aria-expanded={query !== null}
          onClick={() => setQuery((q) => (q === null ? "" : null))}
        >
          <Search size={14} aria-hidden="true" />
        </button>
        <button type="button" className={styles.iconButton} aria-label="Close the session list" onClick={onClose}>
          <PanelLeft size={14} aria-hidden="true" />
        </button>
      </div>
      {query !== null && (
        <input
          autoFocus
          className={styles.sessionSearch}
          aria-label="Search sessions"
          placeholder="Search sessions..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}
      <button type="button" className={styles.newChat} onClick={() => onOpen(null)}>
        <Plus size={14} aria-hidden="true" />
        New Conversation
      </button>

      <div className={styles.sessionList}>
        {pinned.length > 0 && (
          <>
            <p className={styles.group}>
              <Pin size={11} aria-hidden="true" />
              Pinned
              <span>{pinned.length}</span>
            </p>
            <ul>{pinned.map(row)}</ul>
          </>
        )}
        <p className={styles.group}>Projects</p>
        {projects.map(({ name, host, sessions }) => (
          <div key={name}>
            <p className={styles.project}>
              {host ? <Server size={13} aria-hidden="true" /> : <Folder size={13} aria-hidden="true" />}
              <span className={styles.cut}>{name}</span>
              {host && <span className={styles.hostTag}>{host}</span>}
            </p>
            <ul className={styles.indented}>{sessions.map(row)}</ul>
          </div>
        ))}
      </div>

      <button ref={settingsRef} type="button" className={styles.settings} onClick={onSettings}>
        <Settings size={14} aria-hidden="true" />
        Settings
      </button>
    </nav>
  )
}
