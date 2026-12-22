import styles from "./drift.module.css"

/** Icons and labels from Drift's own top bar and tool rail. They are part of the picture here, so none of them is a control. */
const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const

const VIEWS = [
  { name: "Canvas", d: "M3.7 2.8h8.6a1.5 1.5 0 011.5 1.5v7.4a1.5 1.5 0 01-1.5 1.5H3.7a1.5 1.5 0 01-1.5-1.5V4.3a1.5 1.5 0 011.5-1.5zM5.2 10.6l2.1-4.8 3.5 3.2" },
  { name: "Batches", d: "M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" },
  { name: "Recent", d: "M2.4 8a5.6 5.6 0 1011.2 0A5.6 5.6 0 102.4 8M8 5v3.2l2.2 1.3" },
  { name: "Discover", d: "M2.4 8a5.6 5.6 0 1011.2 0A5.6 5.6 0 102.4 8M10.4 5.6L9.1 9.1l-3.5 1.3 1.3-3.5z" },
  { name: "Verdicts", d: "M8 2.2l4.8 1.9v3.6c0 3.1-2 5.3-4.8 6.2-2.8-.9-4.8-3.1-4.8-6.2V4.1zM5.8 8.1l1.5 1.5 3-3" },
] as const

const TOOLS = [
  "M6 3.5l12 9-5.6 1.1L9.6 19z",
  "M8 12.5V6a1.5 1.5 0 013 0v5.5M11 6V4.5a1.5 1.5 0 013 0v7M14 6.5a1.5 1.5 0 013 0V14a6 6 0 01-6 6h-.6a6 6 0 01-5-2.7l-1.6-2.5a1.5 1.5 0 012.5-1.6L8 14.5",
  "M5 10.5a5.5 5.5 0 1011 0 5.5 5.5 0 10-11 0M14.7 14.7L19.5 19.5M8.5 10.5h4M10.5 8.5v4",
  "M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0113 0c0 4.8-6.5 11-6.5 11zM9.8 10a2.2 2.2 0 104.4 0 2.2 2.2 0 10-4.4 0",
  "M19.5 4.5a2.1 2.1 0 00-3 0l-2.5 2.5-1-1-1.4 1.4 1.2 1.2-6.6 6.6-.7 3.3 3.3-.7 6.6-6.6 1.2 1.2 1.4-1.4-1-1 2.5-2.5a2.1 2.1 0 000-3z",
  "M4 16L16 4l4 4L8 20zM9 11l2 2M12 8l1.5 1.5M6.5 13.5l1.5 1.5",
] as const

const TOGGLES = [
  "M5.5 4h13A1.5 1.5 0 0120 5.5v13a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 18.5v-13A1.5 1.5 0 015.5 4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16",
  "M5 4l9.5 7-4.4.9-2.2 4.6zM14.5 14.5l5 5M19.5 14.5l-5 5",
  "M4 12a8 8 0 1016 0 8 8 0 10-16 0M9.8 9.4a2.3 2.3 0 014.3 1.1c0 1.4-2.1 1.8-2.1 3M12 16.5h.01",
] as const

export function TitleBar(): React.JSX.Element {
  return (
    <div className={styles.titleBar} aria-hidden="true">
      <Logo />
      Drift
      <svg viewBox="0 0 66 12" {...stroke} strokeWidth="1.1" className={styles.windowKeys}>
        <path d="M1 6h9M29 3.5h7v7h-7zM31 3.500V1.500h7v7h-2M56 1.500l9 9M65 1.500l-9 9" />
      </svg>
    </div>
  )
}

function Logo(): React.JSX.Element {
  return (
    <svg viewBox="0 0 256 256" className={styles.logo}>
      <path d="M56 200C56 120 200 136 200 56" fill="none" stroke="currentColor" strokeWidth="24" strokeLinecap="round" />
      <rect x="36" y="180" width="40" height="40" rx="6" />
      <rect x="180" y="36" width="40" height="40" rx="6" />
    </svg>
  )
}

export function BarViews(): React.JSX.Element {
  return (
    <div className={styles.views} aria-hidden="true">
      <span className={styles.file}>
        <Logo />
        File
      </span>
      {VIEWS.map(({ name, d }, i) => (
        <span key={name} className={i === 0 ? styles.viewOn : undefined}>
          <svg viewBox="0 0 16 16" {...stroke} strokeWidth="1.45">
            <path d={d} />
          </svg>
          <b>{name}</b>
        </span>
      ))}
    </div>
  )
}

export function BarActions(): React.JSX.Element {
  return (
    <div className={styles.actions} aria-hidden="true">
      <span>
        <svg viewBox="0 0 24 24" {...stroke} strokeWidth="1.6">
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 104 0 2 2 0 10-4 0M7 17a2 2 0 104 0 2 2 0 10-4 0" />
        </svg>
        Agents
      </span>
      <span className={styles.upload}>
        <svg viewBox="0 0 16 16" {...stroke} strokeWidth="1.45">
          <path d="M2.5 12.2h11M8 10V2.8M5.2 5.5L8 2.8l2.800 2.700" />
        </svg>
        Upload
      </span>
    </div>
  )
}

export function ToolRail(): React.JSX.Element {
  return (
    <div className={styles.rail} aria-hidden="true">
      {[TOOLS, TOGGLES].map((group, g) => (
        <div key={g}>
          {group.map((d, i) => (
            <span key={d} className={g === 0 && i === 0 ? styles.toolOn : undefined}>
              <svg viewBox="0 0 24 24" {...stroke} strokeWidth="1.6">
                <path d={d} />
              </svg>
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
