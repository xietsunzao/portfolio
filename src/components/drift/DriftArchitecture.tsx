const PARTS = [
  {
    name: "Claude models",
    where: "Anthropic",
    role: "One model plans and leads the picture. Another draws the parts the lead hands out.",
    link: "Claude Code",
  },
  {
    name: "Drawing agents",
    where: "Claude Code process",
    role: "One lead and up to 3 painters. They get Drift's drawing tools, with no shell and no file access.",
    link: "MCP over local HTTP, with a new token for each run",
  },
  {
    name: "Studio server",
    where: "Rust, 127.0.0.1",
    role: "Holds the vector document and turns each tool call into shapes. It also runs the batches and serves the Svelte 5 pages in the Tauri 2 window.",
    link: "A saved round",
  },
  {
    name: "forge",
    where: "Rust crate",
    role: "Renders the round and runs the gate: edges at thumbnail size, flat colour, palette and similarity to earlier files. A fail keeps the design out of the batch. A warning lets it through.",
    link: "SVG with an EPS copy, or a JPEG, plus a CSV of metadata",
  },
  {
    name: "Chrome extension",
    where: "Adobe Stock",
    role: "Uploads the batch in a browser that is already signed in. A person presses Submit.",
    link: null,
  },
] as const

export function DriftArchitecture(): React.JSX.Element {
  return (
    <ol>
      {PARTS.map(({ name, where, role, link }) => (
        <li key={name}>
          <div className="grid gap-x-8 gap-y-1.5 rounded-[12px] border border-border bg-secondary px-5 py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,5fr)] md:items-baseline">
            <h3 className="flex flex-wrap items-baseline gap-x-2.5 text-sm font-bold text-foreground">
              {name}
              <span className="font-mono text-[11px] font-normal text-muted-foreground">{where}</span>
            </h3>
            <p className="max-w-[62ch] text-sm leading-[1.65] text-muted-foreground">{role}</p>
          </div>
          {link && (
            <p className="ml-6 border-l-2 border-brand py-3 pl-4 text-xs text-foreground">{link}</p>
          )}
        </li>
      ))}
    </ol>
  )
}
