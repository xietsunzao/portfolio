import {
  Eye,
  EyeOff,
  Key,
  Monitor,
  Moon,
  Palette as PaletteIcon,
  Plus,
  Search,
  Server,
  Sun,
  Terminal,
  Trash2,
  User,
  X,
} from "lucide-react"
import { type ReactNode, useEffect, useRef, useState } from "react"
import type { Mode } from "./sessions"
import {
  DEFAULT_LOOK,
  type Effort,
  EFFORTS,
  FONTS,
  type Look,
  type Model,
  MODES,
  type Palette,
  PRESETS,
  type Shade,
} from "./settings"
import { Menu, MenuOption } from "./TukangMenu"
import styles from "./tukang.module.css"

const TABS = [
  { name: "Model & API Key", icon: Key, detail: "Manage model presets, API endpoints, and the default model." },
  { name: "Web Search", icon: Search, detail: "Let the agent look things up on the web." },
  { name: "Appearance", icon: PaletteIcon, detail: "Theme, font, and how the conversation is displayed." },
  { name: "Agent & Workspace", icon: Terminal, detail: "Defaults for new conversations." },
  { name: "SSH Hosts", icon: Server, detail: "Servers the agent can work on." },
  { name: "Profile & Prompt", icon: User, detail: "What every conversation knows about you." },
] as const
type Tab = (typeof TABS)[number]["name"]

const PROVIDERS = ["Auto (Browser + Open APIs)", "Open Web APIs", "DuckDuckGo", "Bing", "Google"] as const
const SAMPLE_KEY = "sample-key-not-real"

const kilo = (tokens: number): string => `${Math.round(tokens / 1000)}K`

interface Choice<T> {
  value: T
  text: ReactNode
  /** Needed when the text is an icon. */
  label?: string
}

function Segmented<T extends string | number | boolean>({
  label,
  value,
  choices,
  onPick,
}: {
  label: string
  value: T
  choices: readonly Choice<T>[]
  onPick: (value: T) => void
}): React.JSX.Element {
  return (
    <div className={styles.segmented} role="group" aria-label={label}>
      {choices.map((c) => (
        <button
          key={String(c.value)}
          type="button"
          aria-label={c.label}
          aria-pressed={c.value === value}
          onClick={() => onPick(c.value)}
        >
          {c.text}
        </button>
      ))}
    </div>
  )
}

function Select<T extends string>({
  label,
  value,
  options,
  onPick,
}: {
  label: string
  value: string
  options: readonly T[]
  onPick: (value: T) => void
}): React.JSX.Element {
  return (
    <Menu
      label={`${label}: ${value}`}
      className={styles.select}
      panel={(close) =>
        options.map((o) => (
          <MenuOption
            key={o}
            on={o === value}
            onPick={() => {
              onPick(o)
              close()
            }}
          >
            <span className={styles.cut}>{o}</span>
          </MenuOption>
        ))
      }
    >
      <span className={styles.cut}>{value}</span>
    </Menu>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }): React.JSX.Element {
  return (
    <section className={styles.settingGroup}>
      <h4>{title}</h4>
      <div>{children}</div>
    </section>
  )
}

function Row({ name, detail, children }: { name: string; detail?: string; children: ReactNode }): React.JSX.Element {
  return (
    <div className={styles.settingRow}>
      <p>
        {name}
        {detail && <small>{detail}</small>}
      </p>
      {children}
    </div>
  )
}

interface ModelProps {
  models: readonly Model[]
  defaultId: string
  onModels: (models: readonly Model[]) => void
  onDefault: (id: string) => void
}

function ModelPanel({ models, defaultId, onModels, onDefault }: ModelProps): React.JSX.Element {
  const [id, setId] = useState(defaultId)
  const [query, setQuery] = useState("")
  const [shown, setShown] = useState(false)
  const [note, setNote] = useState("")
  const model = models.find((m) => m.id === id) ?? models[0]
  const change = (part: Partial<Model>): void => onModels(models.map((m) => (m === model ? { ...m, ...part } : m)))
  const pick = (next: string): void => {
    setId(next)
    setNote("")
    setQuery("")
  }
  const add = (): void => {
    const next = `new-${Date.now()}`
    onModels([...models, { id: next, name: "New model", url: "", modelId: "", context: 128_000 }])
    pick(next)
  }
  const field = (name: string, value: string, onText: (text: string) => void, hint?: string): React.JSX.Element => (
    <label className={styles.field}>
      {name}
      <input value={value} placeholder={hint} spellCheck={false} onChange={(e) => onText(e.target.value)} />
    </label>
  )

  return (
    <>
      <div className={styles.modelBar}>
        <Menu
          label={`Model preset: ${model.name}`}
          className={styles.select}
          panel={(close) => (
            <>
              <input
                className={styles.menuSearch}
                aria-label="Search models"
                placeholder={`Search ${models.length} models...`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {models
                .filter((m) => m.name.toLowerCase().includes(query.trim().toLowerCase()))
                .map((m) => (
                  <MenuOption
                    key={m.id}
                    on={m === model}
                    onPick={() => {
                      pick(m.id)
                      close()
                    }}
                  >
                    <span className={styles.cut}>{m.name}</span>
                    {m.id === defaultId && <em className={styles.chip}>Default</em>}
                    <span className={styles.optionNote}>{kilo(m.context)}</span>
                  </MenuOption>
                ))}
              <button
                type="button"
                className={styles.addModel}
                onClick={() => {
                  add()
                  close()
                }}
              >
                <Plus size={13} aria-hidden="true" />
                Add new model
              </button>
            </>
          )}
        >
          <span className={styles.cut}>{model.name}</span>
          {model.id === defaultId && <em className={styles.chip}>Default</em>}
          <span className={styles.optionNote}>{models.length}</span>
        </Menu>
        <button
          type="button"
          className={styles.softButton}
          disabled={model.id === defaultId}
          onClick={() => onDefault(model.id)}
        >
          Set Default
        </button>
        <button type="button" className={styles.softButton} onClick={add}>
          <Plus size={13} aria-hidden="true" />
          New
        </button>
        <button
          type="button"
          className={styles.iconButton}
          aria-label={`Delete ${model.name}`}
          disabled={model.id === defaultId}
          onClick={() => {
            onModels(models.filter((m) => m !== model))
            pick(defaultId)
          }}
        >
          <Trash2 size={14} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.fields}>
        {field("Name", model.name, (name) => change({ name }))}
        {field("URL endpoint", model.url, (url) => change({ url }), "https://api.example.com/v1")}
        {field("Model ID", model.modelId, (modelId) => change({ modelId }), "model-name")}
        <label className={styles.field}>
          API key
          <span>
            {/* Read only, so nobody pastes a real key into a portfolio page. */}
            <input type={shown ? "text" : "password"} value={SAMPLE_KEY} autoComplete="off" readOnly />
            <button
              type="button"
              className={styles.iconButton}
              aria-label={shown ? "Hide the API key" : "Show the API key"}
              onClick={() => setShown((on) => !on)}
            >
              {shown ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
            </button>
          </span>
        </label>
        <Row name="Context window" detail="The Overview meter follows this.">
          <Segmented
            label="Context window"
            value={model.context}
            choices={[123_000, 128_000, 200_000].map((value) => ({ value, text: kilo(value) }))}
            onPick={(context) => change({ context })}
          />
        </Row>
      </div>

      <div className={styles.modelFoot}>
        <span role="status">{note || `${models.length} models saved`}</span>
        <button
          type="button"
          className={styles.softButton}
          onClick={() => setNote("This page has no backend, so nothing was sent.")}
        >
          Test connection
        </button>
      </div>
    </>
  )
}

function LookPanel({ look, onLook }: { look: Look; onLook: (look: Look) => void }): React.JSX.Element {
  const set = (part: Partial<Look>): void => onLook({ ...look, ...part })
  const shades: readonly Shade[] = look.theme === "system" ? ["dark", "light"] : [look.theme]
  const colour = (shade: Shade, name: string, key: keyof Palette): React.JSX.Element => (
    <Row name={name}>
      <label className={styles.colour}>
        <input
          type="color"
          aria-label={`${name}, ${shade} theme`}
          value={look[shade][key]}
          onChange={(e) => set({ [shade]: { ...look[shade], [key]: e.target.value } })}
        />
        <code>{look[shade][key]}</code>
      </label>
    </Row>
  )
  return (
    <>
      <Group title="Chat">
        <Row name="Conversation steps" detail="Verbose keeps command output and diffs open.">
          <Segmented
            label="Conversation steps"
            value={look.verbose}
            choices={[
              { value: false, text: "Default" },
              { value: true, text: "Verbose" },
            ]}
            onPick={(verbose) => set({ verbose })}
          />
        </Row>
      </Group>
      <Group title="Appearance">
        <Row name="Theme">
          <Segmented
            label="Theme"
            value={look.theme}
            choices={[
              { value: "system", text: <Monitor size={14} aria-hidden="true" />, label: "System" },
              { value: "light", text: <Sun size={14} aria-hidden="true" />, label: "Light" },
              { value: "dark", text: <Moon size={14} aria-hidden="true" />, label: "Dark" },
            ]}
            onPick={(theme) => set({ theme })}
          />
        </Row>
        <Row name="Contrast">
          <Segmented
            label="Contrast"
            value={look.strong}
            choices={[
              { value: false, text: "Default" },
              { value: true, text: "Strong" },
            ]}
            onPick={(strong) => set({ strong })}
          />
        </Row>
        <Row name="Font">
          <Select label="Font" value={look.font} options={FONTS.map((f) => f.name)} onPick={(font) => set({ font })} />
        </Row>
        <Row name="Font size">
          <Segmented
            label="Font size"
            value={look.size}
            choices={[13, 14, 15, 16].map((value) => ({ value, text: `${value}px` }))}
            onPick={(size) => set({ size })}
          />
        </Row>
      </Group>
      {shades.map((shade) => {
        const { background, foreground, accent } = look[shade]
        const preset = PRESETS[shade].find(
          (p) => p.background === background && p.foreground === foreground && p.accent === accent,
        )
        return (
          <Group key={shade} title={shade === "dark" ? "Dark Theme" : "Light Theme"}>
            <Row name="Preset">
              <Select
                label="Preset"
                value={preset?.name ?? "Custom"}
                options={PRESETS[shade].map((p) => p.name)}
                onPick={(name) => set({ [shade]: PRESETS[shade].find((p) => p.name === name) ?? PRESETS[shade][0] })}
              />
            </Row>
            {colour(shade, "Background", "background")}
            {colour(shade, "Foreground", "foreground")}
            {colour(shade, "Accent", "accent")}
            <div className={styles.settingRow}>
              <button type="button" className={styles.softButton} onClick={() => set({ [shade]: DEFAULT_LOOK[shade] })}>
                Reset preset
              </button>
            </div>
          </Group>
        )
      })}
    </>
  )
}

interface Props extends ModelProps {
  look: Look
  mode: Mode
  effort: Effort
  onLook: (look: Look) => void
  onMode: (mode: Mode) => void
  onEffort: (effort: Effort) => void
  onClose: () => void
}

export function TukangSettings({ look, mode, effort, onLook, onMode, onEffort, onClose, ...models }: Props): React.JSX.Element {
  const [tab, setTab] = useState<Tab>("Model & API Key")
  const [query, setQuery] = useState("")
  const [search, setSearch] = useState({ on: true, provider: PROVIDERS[0] as string, results: 5 })
  const dialogRef = useRef<HTMLDivElement>(null)
  const { detail } = TABS.find((x) => x.name === tab) ?? TABS[0]
  const found = TABS.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => dialogRef.current?.focus({ preventScroll: true }), [])

  return (
    <div
      className={styles.scrim}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className={styles.settingsDialog}
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose()
        }}
      >
        <div className={styles.settingsRail}>
          <h3>Settings</h3>
          <input
            aria-label="Search settings"
            placeholder="Search settings..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <nav aria-label="Settings sections">
            {found.map(({ name, icon: Icon }) => (
              <button
                key={name}
                type="button"
                aria-current={name === tab ? "page" : undefined}
                onClick={() => setTab(name)}
              >
                <Icon size={14} aria-hidden="true" />
                {name}
              </button>
            ))}
            {found.length === 0 && <p>No matching section.</p>}
          </nav>
          <footer>
            <span>tukang</span>
            <span>v0.1.143</span>
          </footer>
        </div>

        <div className={styles.settingsMain}>
          <header>
            <div>
              <h3>{tab}</h3>
              <p>{detail}</p>
            </div>
            <button type="button" className={styles.iconButton} aria-label="Close settings" onClick={onClose}>
              <X size={16} aria-hidden="true" />
            </button>
          </header>
          <div key={tab} className={styles.settingsBody}>
            {tab === "Model & API Key" && <ModelPanel {...models} />}
            {tab === "Appearance" && <LookPanel look={look} onLook={onLook} />}
            {tab === "Web Search" && (
              <Group title="Search">
                <Row name="Web search">
                  <Segmented
                    label="Web search"
                    value={search.on}
                    choices={[
                      { value: true, text: "On" },
                      { value: false, text: "Off" },
                    ]}
                    onPick={(on) => setSearch({ ...search, on })}
                  />
                </Row>
                <Row name="Search provider">
                  <Select
                    label="Search provider"
                    value={search.provider}
                    options={PROVIDERS}
                    onPick={(provider) => setSearch({ ...search, provider })}
                  />
                </Row>
                <Row name="Results per query">
                  <Segmented
                    label="Results per query"
                    value={search.results}
                    choices={[5, 8, 10].map((value) => ({ value, text: value }))}
                    onPick={(results) => setSearch({ ...search, results })}
                  />
                </Row>
              </Group>
            )}
            {tab === "Agent & Workspace" && (
              <Group title="New conversations">
                <Row name="Default permission mode" detail={MODES.find((m) => m.mode === mode)?.detail}>
                  <Segmented
                    label="Default permission mode"
                    value={mode}
                    choices={MODES.map((m) => ({ value: m.mode, text: m.mode }))}
                    onPick={onMode}
                  />
                </Row>
                <Row name="Thinking effort">
                  <Select label="Thinking effort" value={effort} options={EFFORTS} onPick={onEffort} />
                </Row>
              </Group>
            )}
            {tab === "SSH Hosts" && (
              <Group title="From ~/.ssh/config">
                <Row name="demo-vps" detail="deploy@203.0.113.10, port 22">
                  <span className={styles.hostTag}>1 project</span>
                </Row>
              </Group>
            )}
            {tab === "Profile & Prompt" && (
              <div className={styles.fields}>
                <label className={styles.field}>
                  Nickname
                  <input placeholder="What the agent calls you" />
                </label>
                <label className={styles.field}>
                  Extra instructions
                  <textarea rows={5} placeholder="For example: keep answers short and run the tests before you finish." />
                </label>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
