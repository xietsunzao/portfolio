import { AgentFace } from "./AgentCursor"
import { HANDS, type Hand, PAINTERS } from "./driftRun"
import styles from "./drift.module.css"

interface Role {
  title: string
  model: string
  hands: readonly Hand[]
  effort: string
  tools: number
  job: string
}

const ROLES: readonly Role[] = [
  {
    title: "Lead",
    model: HANDS.lead.model,
    hands: ["lead"],
    effort: "High",
    tools: 10,
    job: "Sets the artboard, draws the base, splits the rest into parts, checks the painters' work and saves each round.",
  },
  {
    title: "Painters",
    model: HANDS.p1.model,
    hands: PAINTERS,
    effort: "Low",
    tools: 7,
    job: "Each draws one part on the same artboard, at the same time as the others. Painters cannot change the artboard or save a round.",
  },
]

export function DriftModels(): React.JSX.Element {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {ROLES.map(({ title, model, hands, effort, tools, job }) => (
        <article
          key={title}
          className="flex flex-col rounded-[12px] border border-border bg-secondary p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-foreground">{title}</h3>
            <span className="flex gap-1" aria-hidden="true">
              {hands.map((hand) => (
                <span key={hand} className={styles.chip} style={{ background: HANDS[hand].color }}>
                  <AgentFace mood="colour" />
                </span>
              ))}
            </span>
          </div>
          <p className="mt-3 text-xl font-bold tracking-[-0.02em] text-foreground">{model}</p>
          <p className="mb-4 mt-2 text-sm leading-[1.65] text-muted-foreground">{job}</p>
          <dl className="mt-auto flex gap-8 border-t border-border pt-4 text-sm">
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Effort</dt>
              <dd className="font-semibold text-foreground">{effort}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Drawing tools</dt>
              <dd className="font-semibold tabular-nums text-foreground">{tools}</dd>
            </div>
          </dl>
        </article>
      ))}
    </div>
  )
}
