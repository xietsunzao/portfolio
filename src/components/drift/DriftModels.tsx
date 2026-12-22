const HARNESSES = [
  {
    name: "Claude Code",
    lead: "Claude Opus 5.6, Opus 5.5 or Sonnet 5.5",
    painters: "Claude Sonnet 5.5",
    tools: "MCP",
  },
  {
    name: "Antigravity CLI",
    lead: "Gemini 4 Neon, Carbon or Hydrogen",
    painters: "Gemini 4 Hydrogen",
    tools: "MCP",
  },
  {
    name: "Codex CLI",
    lead: "GPT-6.3 Astra, GPT-6.2 Astra or Sol, GPT-6.1 Terra",
    painters: "The lead's model, at Medium effort or lower",
    tools: "MCP",
  },
  {
    name: "Drift's own loop",
    lead: "GLM-5.4 or DeepSeek Flash",
    painters: "The lead's model",
    tools: "Direct calls inside the server",
  },
] as const

export function DriftModels(): React.JSX.Element {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-[12px] border border-border bg-secondary">
      {HARNESSES.map(({ name, lead, painters, tools }) => (
        <li key={name} className="grid gap-x-8 gap-y-3 px-5 py-4 md:grid-cols-[1.1fr_3fr] md:items-baseline">
          <h3 className="text-sm font-bold text-foreground">{name}</h3>
          <dl className="grid gap-x-6 gap-y-3 text-sm leading-[1.55] sm:grid-cols-3">
            {[
              ["Lead", lead],
              ["Painters", painters],
              ["Drawing tools", tools],
            ].map(([term, value]) => (
              <div key={term}>
                <dt className="text-xs text-muted-foreground">{term}</dt>
                <dd className="mt-0.5 text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  )
}
