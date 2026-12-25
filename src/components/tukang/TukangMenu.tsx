import { Check, ChevronDown } from "lucide-react"
import { type ReactNode, useRef, useState } from "react"
import styles from "./tukang.module.css"

export function Logo(): React.JSX.Element {
  return (
    <svg viewBox="0 0 256 256" width="14" height="14" aria-hidden="true">
      <path fill="var(--amber)" d="M 24 34 H 72 L 102 64 L 72 94 H 24 L 54 64 Z" />
      <path fill="currentColor" d="M 104 34 H 230 V 94 H 172 V 222 H 104 V 94 L 134 64 Z" />
    </svg>
  )
}

/** tukang's four pulsing squares for work in progress. */
export function WorkGrid({ label }: { label: string }): React.JSX.Element {
  return (
    <span className={styles.workGrid} role="img" aria-label={label}>
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}

interface MenuProps {
  label: string
  /** What the closed button shows. */
  children: ReactNode
  className?: string
  /** Opens upwards, for the composer. */
  up?: boolean
  panel: (close: () => void) => ReactNode
}

/** A button with a panel that closes on Escape, on a choice, or when focus leaves it. */
export function Menu({ label, children, className = "", up = false, panel }: MenuProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = (): void => {
    setOpen(false)
    trigger.current?.focus()
  }
  return (
    <div
      className={`${styles.menu} ${className}`}
      // Safari does not focus a clicked button. With this, focus lands here instead of leaving the menu.
      tabIndex={-1}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) setOpen(false)
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return
        // Only this menu closes, not the settings dialog around it.
        e.stopPropagation()
        close()
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={styles.menuTrigger}
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((on) => !on)}
      >
        {children}
        <ChevronDown size={12} aria-hidden="true" />
      </button>
      {open && (
        <div className={styles.menuPanel} data-up={up}>
          {panel(close)}
        </div>
      )}
    </div>
  )
}

interface OptionProps {
  on: boolean
  onPick: () => void
  children: ReactNode
}

export function MenuOption({ on, onPick, children }: OptionProps): React.JSX.Element {
  return (
    <button type="button" className={styles.option} aria-pressed={on} onClick={onPick}>
      {children}
      <Check size={14} aria-hidden="true" />
    </button>
  )
}
