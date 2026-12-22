import type { Metadata } from "next"
import Link from "next/link"
import { ClosingBanner } from "@/components/ClosingBanner"
import { DriftArchitecture } from "@/components/drift/DriftArchitecture"
import { DriftModels } from "@/components/drift/DriftModels"
import { DriftReplay } from "@/components/drift/DriftReplay"

export const metadata: Metadata = {
  title: "Drift case study",
  description:
    "How Drift, a Rust and Svelte desktop studio, has a lead AI agent and up to three painters draw one vector picture, and which Claude models do the work.",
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
            <h2 className="section-heading">One run, replayed</h2>
            <p className={introClass}>
              This is a real picture from batch 304, rebuilt from its job log. The agents took 12
              minutes and 41 seconds. The replay takes about 20 seconds.
            </p>
            <DriftReplay />
          </section>
        </div>

        <section id="architecture" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
          <h2 className="section-heading">Architecture</h2>
          <p className={introClass}>
            Everything except the models and Adobe Stock runs on one Windows PC. The agents never
            write files. They call drawing tools, and the server keeps the picture.
          </p>
          <DriftArchitecture />
        </section>

        <section id="models" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
          <h2 className="section-heading">Models</h2>
          <p className={introClass}>
            The run above used two Claude models. The stronger one plans and checks, and the
            painters run at low effort because their parts are already planned.
          </p>
          <DriftModels />
          <p className="mt-6 max-w-[62ch] text-sm leading-[1.65] text-muted-foreground">
            The lead is a setting: Claude Opus 5.6, Opus 5.5 or Sonnet 5.5. Drift can also draw with
            Gemini, GLM, DeepSeek and GPT models.
          </p>
        </section>
      </div>

      <ClosingBanner
        heading="Want to discuss this architecture?"
        lead="Happy to walk through the agent tools, the shared artboard or the quality gate in detail."
      />
    </main>
  )
}
