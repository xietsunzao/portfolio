import { Folder, Pin, Plus, Server, Settings, X } from "lucide-react"
import type { ReactNode } from "react"
import { type Session, SESSIONS, WORKSPACES, workspaceOf } from "./sessions"
import styles from "./tukang.module.css"

interface Props {
  session: Session | null
  running: boolean
  logo: ReactNode
  onOpen: (session: Session | null) => void
  onClose: () => void
}

export function TukangSidebar({ session, running, logo, onOpen, onClose }: Props): React.JSX.Element {
  const row = (s: Session): React.JSX.Element => (
    <li key={s.id}>
      <button type="button" className={styles.chatRow} aria-current={s === session || undefined} onClick={() => onOpen(s)}>
        <span className={styles.cut}>{s.title}</span>
        {s === session && running ? (
          <span className={styles.live}>Working</span>
        ) : (
          <span className={styles.age}>{s.age}</span>
        )}
        {s.pinned && <small>{workspaceOf(s).name}</small>}
      </button>
    </li>
  )

  return (
    <nav className={styles.sidebar} aria-label="Sample sessions">
      <div className={styles.brand}>
        <span>{logo}</span>
        <strong>tukang</strong>
        <button type="button" className={styles.closeMenu} aria-label="Close the session list" onClick={onClose}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <button type="button" className={styles.newChat} onClick={() => onOpen(null)}>
        <Plus size={14} aria-hidden="true" />
        New Conversation
      </button>

      <div className={styles.sessionList}>
        <p className={styles.group}>
          <Pin size={11} aria-hidden="true" />
          Pinned
        </p>
        <ul>{SESSIONS.filter((s) => s.pinned).map(row)}</ul>
        {WORKSPACES.map(({ name, host, sessions }) => (
          <div key={name}>
            <p className={styles.project}>
              {host ? <Server size={13} aria-hidden="true" /> : <Folder size={13} aria-hidden="true" />}
              {name}
              {host && <span>{host}</span>}
            </p>
            <ul className={styles.indented}>{sessions.filter((s) => !s.pinned).map(row)}</ul>
          </div>
        ))}
      </div>

      <p className={styles.settings} aria-hidden="true">
        <Settings size={14} />
        Settings
      </p>
    </nav>
  )
}
