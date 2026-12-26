import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { AsciiSkyOverlay } from "@/components/AsciiSkyOverlay"
import { ClosingBanner } from "@/components/ClosingBanner"
import { DalfinIcuCareArchitecture } from "@/components/DalfinIcuCareArchitecture"
import { DalfinIcuCareBeforeAfter } from "@/components/DalfinIcuCareBeforeAfter"
import { DalfinIcuCareTechStack } from "@/components/DalfinIcuCareTechStack"
import { DalfinCinema } from "@/components/dalfin/cinema/DalfinCinema"
import { allProjects, resumeUrl } from "@/data/portfolio"

export const metadata: Metadata = {
  title: "Dalfin Intelligent ICU Care case study",
  description:
    "How Dalfin Intelligent ICU Care streams bedside vitals to a live ICU dashboard, runs on-premises in each hospital, and posts device results to the hospital's SIMRS.",
  alternates: { canonical: "/projects/dalfin-icucare" },
}

const TOC_ITEMS = [
  { id: "problem", label: "The problem" },
  { id: "solution", label: "The solution" },
  { id: "one-reading", label: "One reading, end to end" },
  { id: "architecture", label: "Architecture" },
  { id: "tech-stack", label: "Tech stack" },
] as const

const PILOT_FACTS = [
  {
    value: "1M+ readings",
    note: "Logged in the first hospital ICU pilot",
  },
  {
    value: "1,000+ uploads",
    note: "Sent to one public hospital's SIMRS in its first pilot",
  },
  {
    value: "30-day offline",
    note: "A hospital can run this long without reaching the license server",
  },
] as const

const proseClass = "max-w-[62ch] leading-[1.68] text-muted-foreground"

export default function DalfinIcuCareCaseStudy(): React.JSX.Element {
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

          <h1 className="signal-enter display-heading mt-4 max-w-[780px]">
            Dalfin Intelligent ICU Care
          </h1>
          <p className="signal-enter-d1 mt-4 max-w-[54ch] text-pretty text-[clamp(1rem,1.4vw,1.15rem)] leading-[1.6] text-muted-foreground">
            Live ICU patient monitoring from Dalfin HealthCare. It runs inside each hospital and
            sends results to the hospital&apos;s own record system.
          </p>

          <dl className="signal-enter-d2 mt-9 grid gap-x-10 gap-y-5 sm:grid-cols-3">
            {PILOT_FACTS.map((fact) => (
              <div key={fact.value}>
                <dt className="text-xl font-bold tabular-nums text-foreground">{fact.value}</dt>
                <dd className="mt-1 max-w-[34ch] text-sm leading-[1.55] text-muted-foreground">{fact.note}</dd>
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
            <div className="text-sm font-semibold text-foreground">On this page</div>
            <ol className="mt-3 space-y-2 border-l border-border pl-3.5 text-sm">
              {TOC_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="block py-0.5 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ol>

            <div className="mt-8 space-y-2.5 border-t border-border pt-5 text-sm">
              <Link href="/projects" className="pencil-link block w-fit">
                All {allProjects.length} projects
              </Link>
              <a href={resumeUrl} className="block text-muted-foreground hover:text-foreground">
                Download resume (PDF)
              </a>
            </div>
          </aside>

          {/* Main Engineering Narrative */}
          <div className="min-w-0 space-y-16 sm:space-y-20">
            <section id="problem" className="scroll-mt-24">
              <h2 className="section-heading">The problem</h2>
              <div className="mt-6 grid gap-x-12 gap-y-8 sm:grid-cols-2">
                <div>
                  <h3 className="font-bold text-foreground">At the bed</h3>
                  <p className={`mt-2 ${proseClass}`}>
                    About once an hour, a nurse walked to each bed, read the monitor or ventilator and wrote
                    the numbers on paper. A patient could get worse between two rounds without anyone seeing
                    it, numbers were copied wrong, and there was no continuous history to show a trend.
                  </p>
                </div>
                <div>
                  <h3 className="font-bold text-foreground">In the server room</h3>
                  <p className={`mt-2 ${proseClass}`}>
                    Local networks drop. Patient data has to stay in the building. And the hospital&apos;s own
                    IT staff must be able to install and license the system without an engineer on site.
                  </p>
                </div>
              </div>
              <div
                role="region"
                aria-label="Before and after diagram"
                className="mt-7"
              >
                <DalfinIcuCareBeforeAfter />
              </div>
            </section>

            <section id="solution" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
              <h2 className="section-heading">The solution</h2>
              <div className={`mt-4 space-y-4 ${proseClass}`}>
                <p>
                  Everything runs inside the hospital. I designed and built that setup: a Docker Compose
                  bundle with the NestJS backend, the React dashboard and the FastAPI telemetry service,
                  put in place by a desktop installer.
                </p>
                <p>
                  At the bed, a small box reads the devices and passes each reading to a hub. The hub posts
                  it to the backend, which saves it and then sends it to the dashboard over WebSocket. If
                  the box loses the hub, it keeps the readings and sends them later. The saved readings
                  also fill the ICU chart, the hourly sheet nurses used to write by hand.
                </p>
                <p>
                  The license is checked against a cloud API, and monitoring goes on for 30 days without it.
                  Every few minutes the backend also posts device results to the hospital&apos;s record system,
                  SIMRS (Sistem Informasi Manajemen Rumah Sakit). It does not sync with a national health
                  platform.
                </p>
              </div>
            </section>

            <section
              id="one-reading"
              className="scroll-mt-24 border-t border-border pt-14 sm:pt-16"
            >
              <h2 className="section-heading">One reading, end to end</h2>
              <p className="mb-7 mt-4 max-w-[62ch] leading-[1.68] text-muted-foreground">
                A heart rate of 96 on its way from the monitor at Bed 4 to the nurses&apos; dashboard.
              </p>
              <DalfinCinema />
            </section>

            <section
              id="architecture"
              className="scroll-mt-24 border-t border-border pt-14 sm:pt-16"
            >
              <h2 className="section-heading">Architecture</h2>
              <p className="mt-4 max-w-[62ch] leading-[1.68] text-muted-foreground">
                What runs inside the hospital, and the few things it talks to outside. Pick a part to
                read what it does.
              </p>
              <div
                role="region"
                aria-label="Container diagram"
                className="mt-7"
              >
                <DalfinIcuCareArchitecture />
              </div>
            </section>

            <section
              id="tech-stack"
              className="scroll-mt-24 border-t border-border pt-14 sm:pt-16"
            >
              <h2 className="section-heading">Tech stack</h2>
              <p className="mb-7 mt-4 max-w-[62ch] leading-[1.68] text-muted-foreground">
                What each part does in a system that has to run inside a hospital.
              </p>
              <DalfinIcuCareTechStack />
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
