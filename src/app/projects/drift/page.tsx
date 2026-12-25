import type { Metadata } from "next"
import Link from "next/link"
import { ClosingBanner } from "@/components/ClosingBanner"
import { DriftArchitecture } from "@/components/drift/DriftArchitecture"
import { DriftModels } from "@/components/drift/DriftModels"
import { DriftCinema } from "@/components/drift/DriftCinema"
import { DriftStudio } from "@/components/drift/DriftStudio"

export const metadata: Metadata = {
  title: "Drift case study",
  description:
    "How Drift, a Rust and Svelte desktop studio, has a lead AI agent and up to three painters draw one vector picture, through Claude Code, Antigravity CLI, Codex CLI or its own agent loop.",
  alternates: { canonical: "/projects/drift" },
}

const introClass = "mb-7 mt-4 max-w-[62ch] leading-[1.68] text-muted-foreground"

export default function DriftCaseStudy(): React.JSX.Element {
  return (
    <main id="main-content" className="bg-background text-foreground">
      <div className="page-column space-y-16 py-14 sm:space-y-20 sm:py-16">
        <div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <span aria-hidden="true">←</span>
            <span>All projects</span>
          </Link>
          <h1 className="display-heading mt-5">Drift</h1>
          <p className="mt-4 max-w-[54ch] text-[clamp(1rem,1.4vw,1.15rem)] leading-[1.6] text-muted-foreground">
            A personal desktop studio where AI agents draw vector art for Adobe Stock, several of
            them on one picture at a time.
          </p>

          <section id="run" className="mt-10 scroll-mt-24">
            <h2 className="section-heading">Watch the agents draw</h2>
            <p className={introClass}>
              Drift&apos;s canvas page, rebuilt here with three real batches, each drawn through a
              different agent CLI. One design plays back the way Drift replays it: every agent traces
              its shapes first, then colours them. The log and the gate report come from the same run.
            </p>
            {/* Wider than the text column, since it is a whole desktop window. */}
            <div className="relative left-1/2 w-[min(1440px,calc(100vw-2.5rem))] -translate-x-1/2">
              <DriftStudio />
            </div>
          </section>
        </div>

        <section id="stages" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
          <h2 className="section-heading">Four agents, one picture</h2>
          <p className={introClass}>
            Design 2 of batch 313, a desert yard of retired neon signs, played back from its job log.
            The lead looks up its subjects, plans the layout and lays the base. Then it calls three
            painters, and all four draw the picture one shape at a time.
          </p>
          <DriftCinema />
        </section>

        <section id="architecture" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
          <h2 className="section-heading">Architecture</h2>
          <p className={introClass}>
            Everything except the models and Adobe Stock runs on one Windows PC. The agents draw by
            calling tools, and the server keeps the picture.
          </p>
          <DriftArchitecture />
        </section>

        <section id="models" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
          <h2 className="section-heading">Harnesses and models</h2>
          <p className={introClass}>
            The lead&apos;s model is a setting, and it decides which harness runs. The lead sets the
            artboard, draws the base, hands out parts and saves each round. Up to three painters draw
            their parts on the same artboard at the same time.
          </p>
          <DriftModels />
        </section>
      </div>

      <ClosingBanner
        heading="Want to discuss this architecture?"
        lead="Happy to walk through the agent tools, the shared artboard or the quality gate in detail."
      />
    </main>
  )
}
