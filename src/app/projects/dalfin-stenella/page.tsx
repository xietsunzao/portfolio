import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { AsciiSkyOverlay } from "@/components/AsciiSkyOverlay"
import { ClosingBanner } from "@/components/ClosingBanner"
import { DalfinStenellaArchitecture } from "@/components/DalfinStenellaArchitecture"
import { DalfinStenellaBeforeAfter } from "@/components/DalfinStenellaBeforeAfter"
import { DalfinStenellaTechStack } from "@/components/DalfinStenellaTechStack"
import { ReadingPath } from "@/components/ReadingPath"
import { resumeUrl } from "@/data/portfolio"

export const metadata: Metadata = {
  title: "Dalfin Intelligent ICU Care case study",
  description:
    "How Stenella streams bedside vitals to a live ICU dashboard, runs on-premises in each hospital, and posts device results and HMAC-signed chart links to the hospital's SIMRS.",
  alternates: { canonical: "/projects/dalfin-stenella" },
}

const TOC_ITEMS = [
  { id: "problem", num: "01", label: "The problem" },
  { id: "solution", num: "02", label: "The solution" },
  { id: "architecture", num: "03", label: "Architecture" },
  { id: "one-reading", num: "04", label: "One reading, end to end" },
  { id: "tech-stack", num: "05", label: "Tech stack" },
] as const

const PILOT_FACTS = [
  {
    value: "1M+ readings",
    note: "Logged in the first 2-bed hospital ICU pilot over 2 weeks",
  },
  {
    value: "1,221 / 1,221",
    note: "Hospital SIMRS uploads accepted during a 1-week on-site pilot",
  },
  {
    value: "30-day offline",
    note: "License grace period so network outages never halt monitoring",
  },
] as const

// Diagrams preserve minimum readable SVG width and scroll horizontally on narrow phones.
const diagramFrame =
  "mt-7 overflow-x-auto rounded-[16px] border border-border bg-secondary/50 p-4 sm:p-7"

export default function DalfinStenellaCaseStudy(): React.JSX.Element {
  return (
    <main id="main-content" className="bg-background text-foreground">
      {/* Compact Coastal Observatory Ambient Header */}
      <section className="relative overflow-hidden border-b border-border bg-background">
        <div className="pointer-events-none absolute inset-0">
          <Image
            src="/scenes/observatory-dark.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="scene-layer object-cover object-center opacity-0 dark:opacity-55"
          />
          <Image
            src="/scenes/observatory-light.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="scene-layer object-cover object-center opacity-50 dark:opacity-0"
          />
          <div
            className="scene-layer absolute inset-0 opacity-0 dark:opacity-100"
            style={{
              background:
                "linear-gradient(180deg, rgba(22,21,19,0.72) 0%, rgba(22,21,19,0.88) 70%, rgba(22,21,19,0.98) 100%)",
            }}
          />
          <div
            className="scene-layer absolute inset-0 opacity-100 dark:opacity-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(247,245,240,0.72) 0%, rgba(247,245,240,0.9) 70%, rgba(247,245,240,0.98) 100%)",
            }}
          />
        </div>

        <AsciiSkyOverlay scene="ambient" className="opacity-45" />

        <div className="page-column relative z-10 py-14 sm:py-16">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <span aria-hidden="true">←</span>
            <span>All projects</span>
          </Link>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/85 px-3 py-1 font-semibold text-foreground backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              Case study
            </span>
            <span className="text-muted-foreground">Dalfin HealthCare · Stenella Platform</span>
          </div>

          <h1 className="signal-enter display-heading mt-4 max-w-[780px]">
            Dalfin Intelligent ICU Care
          </h1>
          <p className="signal-enter-d1 mt-4 max-w-[54ch] text-[clamp(1rem,1.4vw,1.15rem)] leading-[1.6] text-muted-foreground">
            Real-time ICU patient monitoring for hospitals, deployed on-premises and built to
            integrate with the hospital&apos;s own SIMRS.
          </p>

          {/* Verified Production Context Strip */}
          <dl className="signal-enter-d2 mt-8 grid gap-3 sm:grid-cols-3">
            {PILOT_FACTS.map((fact) => (
              <div
                key={fact.value}
                className="rounded-[14px] border border-border bg-background/85 p-4 backdrop-blur-sm"
              >
                <dt className="text-brand-ink font-mono text-sm font-semibold tabular-nums">
                  {fact.value}
                </dt>
                <dd className="mt-1 text-xs leading-[1.5] text-muted-foreground">{fact.note}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Two-Column Engineering Monograph */}
      <div className="page-column py-14 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[200px_minmax(0,1fr)] lg:items-start">
          {/* Sticky On-This-Page Rail */}
          <aside className="hidden lg:sticky lg:top-24 lg:block" aria-label="Case study sections">
            <div className="text-xs font-semibold text-foreground">On this page</div>
            <ol className="mt-3 space-y-2 border-l border-border pl-3.5 text-xs">
              {TOC_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="flex items-baseline gap-2 py-0.5 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span className="font-mono text-[11px] tabular-nums opacity-70">
                      {item.num}
                    </span>
                    <span>{item.label}</span>
                  </a>
                </li>
              ))}
            </ol>

            <div className="mt-8 space-y-2.5 border-t border-border pt-5 text-xs">
              <Link href="/projects" className="pencil-link block w-fit">
                All 11 projects
              </Link>
              <a href={resumeUrl} className="block text-muted-foreground hover:text-foreground">
                Download Resume (PDF) ↗
              </a>
            </div>
          </aside>

          {/* Main Engineering Narrative */}
          <div className="min-w-0 space-y-16 sm:space-y-20">
            <section id="problem" className="scroll-mt-24">
              <div className="text-brand-ink font-mono text-xs font-semibold tabular-nums">01</div>
              <h2 className="section-heading mt-1.5">The problem</h2>
              <p className="mt-4 max-w-[62ch] leading-[1.68] text-muted-foreground">
                Before this system, ICU nurses monitored patients the way most hospitals still do:
                walk to each bedside, read the numbers off the patient monitor or ventilator, and
                write them down on a paper chart, roughly once an hour. That works, but it means a
                deterioration between rounds can go unnoticed, transcription errors happen, and
                nobody has a continuous history to spot a trend before it becomes an emergency. On
                top of that, hospital IT environments are the opposite of a clean cloud deployment
                target: unreliable local networks, strict requirements to keep patient data
                on-premises, and non-technical hospital IT staff who need to install and license the
                system themselves, per hospital, without an engineer on site.
              </p>
              <div
                role="region"
                aria-label="Before and after diagram"
                tabIndex={0}
                className={diagramFrame}
              >
                <div className="min-w-[640px]">
                  <DalfinStenellaBeforeAfter />
                </div>
              </div>
            </section>

            <section id="solution" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
              <div className="text-brand-ink font-mono text-xs font-semibold tabular-nums">02</div>
              <h2 className="section-heading mt-1.5">The solution</h2>
              <p className="mt-4 max-w-[62ch] leading-[1.68] text-muted-foreground">
                I designed and built the on-premises deployment architecture: a Docker Compose
                bundle (NestJS backend, React dashboard, FastAPI telemetry service) installed at
                each hospital through a cross-platform desktop installer. Medical devices stream
                vitals through a message broker into a time-series database, and out to the
                dashboard live over WebSocket. Licensing is enforced through contract validation
                against a cloud API, with a 30-day offline grace period so a hospital keeps running
                through a network outage instead of losing monitoring. Stenella&apos;s own scope
                stops at the ICU device dashboard: it posts device results every 5 minutes per ICU
                patient, plus HMAC-signed chart links, to the hospital&apos;s own SIMRS (Sistem
                Informasi Manajemen Rumah Sakit), rather than syncing directly with a national
                health platform.
              </p>
            </section>

            <section
              id="architecture"
              className="scroll-mt-24 border-t border-border pt-14 sm:pt-16"
            >
              <div className="text-brand-ink font-mono text-xs font-semibold tabular-nums">03</div>
              <h2 className="section-heading mt-1.5">Architecture</h2>
              <p className="mt-4 max-w-[62ch] leading-[1.68] text-muted-foreground">
                Simplified view of the deployment: on-premises services at the hospital, talking to
                a small set of cloud services for licensing, and exporting data to the
                hospital&apos;s own SIMRS.
              </p>
              <div
                role="region"
                aria-label="Container diagram"
                tabIndex={0}
                className={diagramFrame}
              >
                <div className="min-w-[680px]">
                  <DalfinStenellaArchitecture />
                </div>
              </div>
            </section>

            <section
              id="one-reading"
              className="scroll-mt-24 border-t border-border pt-14 sm:pt-16"
            >
              <div className="text-brand-ink font-mono text-xs font-semibold tabular-nums">04</div>
              <h2 className="section-heading mt-1.5">One reading, end to end</h2>
              <p className="mt-4 max-w-[62ch] leading-[1.68] text-muted-foreground">
                One heart-rate reading from the bedside monitor to the nurse screens, and on to the
                hospital&apos;s SIMRS as device results and HMAC-signed chart links.
              </p>
              <div className="mt-7 rounded-[16px] border border-border bg-secondary/50 p-4 sm:p-7">
                <ReadingPath />
              </div>
            </section>

            <section
              id="tech-stack"
              className="scroll-mt-24 border-t border-border pt-14 sm:pt-16"
            >
              <div className="text-brand-ink font-mono text-xs font-semibold tabular-nums">05</div>
              <h2 className="section-heading mt-1.5">Tech stack</h2>
              <p className="mb-7 mt-4 max-w-[62ch] leading-[1.68] text-muted-foreground">
                Why this combination, specifically for an on-premises hospital deployment.
              </p>
              <DalfinStenellaTechStack />
            </section>
          </div>
        </div>
      </div>

      <ClosingBanner
        heading="Want to discuss this architecture?"
        lead="Happy to walk through the transactional inbox, SIMRS sync, or on-premises hospital rollout in detail."
      />
    </main>
  )
}
