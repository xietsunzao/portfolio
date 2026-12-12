import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { RoutingSwitch } from "@/components/RoutingSwitch"
import { SystemsScene } from "@/components/SystemsScene"
import "@/components/systems-scene.css"
import { experience } from "@/data/experience"
import { projects, type Project } from "@/data/projects"
import { siteUrl } from "@/lib/site"

export const metadata: Metadata = {
  alternates: { canonical: "/" },
}

function pick(title: string): Project {
  const project = projects.find((p) => p.title === title)
  if (!project) throw new Error(`Unknown project: ${title}`)
  return project
}

const featured = pick("Dalfin Stenella Intelligent Care")
const more = [
  "SIMBG - Building Management System",
  "DBSS - Digital Banking Support System",
  "MyStarguard",
].map(pick)
const currentRole = experience.find((role) => role.company === "Stenella Care")
const dalfinRole = experience.find((role) => role.company === "Dalfin HealthCare")
const contractRole = experience.find((role) => role.company === "Not Boring Company")
const stenellaFacts = [
  "Built ICU flowsheet PDF exports with a server-drawn vitals graph, intake/output totals, labs and nurse signatures, with the template chosen per hospital license.",
  "Integrated a public hospital's SIMRS on-site: device results and HMAC-signed chart links posted every 5 minutes per ICU patient, with 1,221 uploads in a 1-week pilot, all accepted.",
  "Built and maintain the Rust desktop installer and Linux CLI that deploy the platform on hospital servers. The first 2-bed ICU pilot logged over 1 million device readings in 2 weeks.",
] as const
const factClass =
  "relative pl-[22px] leading-[1.55] before:absolute before:left-0 before:top-[0.55em] before:h-2 before:w-2 before:border-[1.5px] before:border-foreground before:content-['']"
const github = "https://github.com/xietsunzao"
const linkedin = "https://linkedin.com/in/jefri-maruli"

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Jefri Maruli",
  url: siteUrl,
  jobTitle: "Senior Back End Engineer",
  worksFor: currentRole && { "@type": "Organization", name: currentRole.company },
  sameAs: [github, linkedin],
}

const backendStack = [
  {
    group: "Languages & Runtimes",
    items: "TypeScript, Go, Rust (Tokio), Node.js, PHP",
  },
  {
    group: "Frameworks & Protocols",
    items: "NestJS, gRPC, Protocol Buffers, FastAPI, Laravel, CodeIgniter, FHIR R4, HL7, WebSocket",
  },
  {
    group: "Data & Messaging",
    items: "PostgreSQL, TimescaleDB, Prisma, SQLx, Redis, RabbitMQ, MySQL, MongoDB",
  },
  {
    group: "Infrastructure & Delivery",
    items: "Docker Compose, On-Premises Deployment, Tauri Installer, MinIO, CI/CD, GitLab",
  },
] as const

const openSource = [
  {
    project: "NestJS",
    context: "Core framework, microservices package",
    fix: "Async gRPC client-streaming handlers that awaited the whole request stream never answered, so calls hung until the deadline with nothing logged. The request buffer now drains when the handler subscribes.",
    href: "https://github.com/nestjs/nest/pull/18874",
  },
  {
    project: "NestJS Swagger",
    context: "Official OpenAPI module for NestJS",
    fix: "Named enums declared with type: Number or type: String, including lazy enums, were emitted inline instead of as a shared $ref, so client generators produced duplicate enum types.",
    href: "https://github.com/nestjs/swagger/pull/4366",
  },
  {
    project: "Laravel for Rust",
    context: "Laravel's official Rust framework",
    fix: "search:import silently skipped 700 of 1,200 rows.",
    href: "https://github.com/laravel/rust-framework/pull/912",
  },
  {
    project: "nakama",
    context: "Open-source AI agent platform, 5 merged PRs",
    fix: "Closed a remote code execution hole in custom tools. Handlers now run in a subprocess with an environment allowlist, so provider API keys never reach tool code.",
    href: "https://github.com/ahmadrosid/nakama/pull/653",
  },
] as const

const sectionHeading = "spine-node section-heading"
const sectionSpacing = "pt-[clamp(48px,7vw,104px)]"

export default function Home(): React.JSX.Element {
  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        // Escaping "<" stops a string in the data from closing the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }}
      />
      <section className="page-column pb-[clamp(48px,6vw,88px)] pt-[clamp(40px,7vw,112px)]">
        <h1 className="hero-heading">I build the backends hospitals run on.</h1>
        <div className="mt-[clamp(28px,3vw,44px)] flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
          <p className="max-w-[48ch] text-[clamp(1.125rem,1.5vw,1.35rem)] leading-[1.5]">
            Jefri Maruli, Senior Back End Engineer at Stenella Care. Below, one heart-rate
            reading crosses the on-premises ICU platform I architect.
          </p>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link
              href="/projects/dalfin-stenella"
              className="inline-flex min-h-12 items-center bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Read the case study
            </Link>
            <Link href="/projects" className="pencil-link">
              All work
            </Link>
          </div>
        </div>
      </section>

      <div className="page-column">
        <div className="spine">
          <SystemsScene />
          <RoutingSwitch />
          <section id="work" className={sectionSpacing}>
            <h2 className={sectionHeading}>Work</h2>

            {currentRole && (
              <article className="grid gap-x-[clamp(32px,5vw,72px)] gap-y-5 lg:grid-cols-2">
                <div>
                  <p className="meta-label">
                    {[currentRole.company, currentRole.period].filter(Boolean).join(" · ")}
                  </p>
                  <h3 className="mt-2 text-[clamp(1.25rem,2vw,1.75rem)] font-bold leading-[1.15] tracking-[-0.015em]">
                    ICU Platform Rollout and SIMRS Integration
                  </h3>
                  <p className="mt-3 max-w-[60ch] leading-[1.65]">
                    Remote role deploying the ICU monitoring platform at 4 hospitals in trial or
                    onboarding: hospital-specific flowsheet exports, on-site SIMRS integration, and
                    the installer that puts the platform on hospital servers.
                  </p>
                </div>
                <div>
                  <ul className="grid max-w-[60ch] gap-2.5">
                    {stenellaFacts.map((fact) => (
                      <li key={fact} className={factClass}>
                        {fact}
                      </li>
                    ))}
                  </ul>
                  <p className="meta-label mt-5">{currentRole.stack.join(" · ")}</p>
                </div>
              </article>
            )}

            <article className="mt-12 grid gap-x-[clamp(32px,5vw,72px)] gap-y-5 border-t border-border pt-[26px] lg:grid-cols-2">
              <div>
                {dalfinRole && (
                  <p className="meta-label">
                    {[dalfinRole.company, dalfinRole.period].filter(Boolean).join(" · ")}
                  </p>
                )}
                <h3 className="mt-2 text-[clamp(1.4rem,2.4vw,2.1rem)] font-bold leading-[1.1] tracking-[-0.015em]">
                  {featured.title}
                </h3>
                <p className="mt-4 max-w-[60ch] leading-[1.65]">{featured.description}</p>
              </div>
              <div>
                {featured.facts && (
                  <ul className="grid max-w-[60ch] gap-2.5">
                    {featured.facts.map((fact) => (
                      <li
                        key={fact}
                        className="relative pl-[22px] leading-[1.55] before:absolute before:left-0 before:top-[0.55em] before:h-2 before:w-2 before:border-[1.5px] before:border-foreground before:content-['']"
                      >
                        {fact}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="meta-label mt-5">{featured.stack.join(" · ")}</p>
                {featured.caseStudy && (
                  <Link href={featured.caseStudy} className="pencil-link mt-4">
                    Read the full case study
                  </Link>
                )}
              </div>
            </article>

            {contractRole && (
              <article className="mt-12 grid gap-x-[clamp(32px,5vw,72px)] gap-y-5 border-t border-border pt-[26px] lg:grid-cols-2">
                <div>
                  <p className="meta-label">
                    {[contractRole.company, contractRole.period].filter(Boolean).join(" · ")}
                  </p>
                  <h3 className="mt-2 text-[clamp(1.25rem,2vw,1.75rem)] font-bold leading-[1.15] tracking-[-0.015em]">
                    Real-Time Multiplayer Microservices &amp; Rust Wallet Bots
                  </h3>
                  <p className="mt-3 max-w-[60ch] leading-[1.65]">{contractRole.description}</p>
                </div>
                <div>
                  <ul className="grid max-w-[60ch] gap-2.5">
                    <li className="relative pl-[22px] leading-[1.55] before:absolute before:left-0 before:top-[0.55em] before:h-2 before:w-2 before:border-[1.5px] before:border-foreground before:content-['']">
                      Built 11 Go microservices communicating over gRPC and Protocol Buffers for
                      real-time multiplayer gameplay state, owning auth, user, social and server.
                    </li>
                    <li className="relative pl-[22px] leading-[1.55] before:absolute before:left-0 before:top-[0.55em] before:h-2 before:w-2 before:border-[1.5px] before:border-foreground before:content-['']">
                      Built Rust + Tokio automation bots managing wallets with secp256k1 keys and
                      BIP39/BIP32 derivation.
                    </li>
                  </ul>
                  <p className="meta-label mt-5">{contractRole.stack.join(" · ")}</p>
                </div>
              </article>
            )}

            <ul className="mt-14">
              {more.map((project) => (
                <li
                  key={project.title}
                  className="grid gap-[clamp(18px,3vw,40px)] border-t border-border py-[26px] sm:grid-cols-[220px_minmax(0,1fr)]"
                >
                  {project.image && (
                    <div className="relative aspect-[16/10] border border-border">
                      <Image
                        src={project.image}
                        alt={project.imageAlt ?? project.title}
                        fill
                        sizes="(min-width: 640px) 220px, 100vw"
                        className="object-cover object-top"
                      />
                    </div>
                  )}
                  <div>
                    <h3 className="text-[clamp(1.15rem,1.7vw,1.45rem)] font-bold leading-[1.15] tracking-[-0.015em]">
                      {project.title}
                    </h3>
                    <p className="mt-2 max-w-[60ch] leading-[1.65]">{project.description}</p>
                    <p className="meta-label mt-3">{project.stack.join(" · ")}</p>
                    <div className="mt-2 flex flex-wrap gap-x-6">
                      {project.demo && (
                        <a href={project.demo} className="pencil-link">
                          Live site
                        </a>
                      )}
                      {project.github && (
                        <a href={project.github} className="pencil-link">
                          Code
                        </a>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Link href="/projects" className="pencil-link mt-4">
              All projects
            </Link>
          </section>

          <section id="open-source" className={sectionSpacing}>
            <h2 className={sectionHeading}>Open Source</h2>
            <ul>
              {openSource.map((item) => (
                <li key={item.href} className="border-t border-border py-[22px]">
                  <p className="meta-label">{item.context}</p>
                  <h3 className="mt-1 text-[clamp(1.15rem,1.7vw,1.45rem)] font-bold leading-[1.15] tracking-[-0.015em]">
                    {item.project}
                  </h3>
                  <p className="mt-2 max-w-[60ch] leading-[1.65]">{item.fix}</p>
                  <a href={item.href} className="pencil-link mt-2">
                    Merged pull request
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section id="about" className={sectionSpacing}>
            <h2 className={sectionHeading}>About</h2>
            <div className="grid gap-[clamp(32px,5vw,72px)] lg:grid-cols-2">
              <ol className="grid content-start gap-[22px]">
                {experience.map((role) => (
                  <li key={`${role.company} ${role.title}`} className="spine-tick leading-[1.55]">
                    {role.period && <span className="meta-label block">{role.period}</span>}
                    <b className="font-bold">{role.title}</b>, {role.company}
                    <p className="mt-1 max-w-[54ch] text-[0.9375rem] leading-[1.58] text-muted-foreground">
                      {role.description}
                    </p>
                  </li>
                ))}
              </ol>
              <div className="max-w-[60ch] space-y-4 leading-[1.65]">
                <p>
                  I&apos;m a Senior Back End Engineer specializing in high-reliability distributed
                  systems, on-premises healthcare telemetry, and national-scale API integrations.
                  From February 2025 to October 2026 I led backend architecture at Dalfin
                  HealthCare on Stenella, an on-premises ICU monitoring platform that streams
                  bedside vitals into hospital ICUs. Since November 2026 I work remotely for
                  Stenella Care, deploying the platform in hospital ICU pilots and integrating it
                  with each hospital&apos;s SIMRS.
                </p>
                <p>
                  From August 2025 to July 2026 I also worked on contract for Not Boring Company in
                  Singapore, building the Go microservices over gRPC and Protocol Buffers and the
                  Rust wallet automation bots behind a real-time multiplayer Web3 game.
                </p>
                <p>
                  Before that I spent three years at Indonesia&apos;s Ministry of Public Works and
                  Housing building the APIs behind its national SIMBG building-permit licensing, and
                  a year at Melkhior Teknologi shipping NestJS and Laravel backend services.
                </p>

                <dl className="mt-6 grid gap-3 border-t border-border pt-5">
                  {backendStack.map((row) => (
                    <div key={row.group}>
                      <dt className="font-bold">{row.group}</dt>
                      <dd className="text-muted-foreground">{row.items}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>

          <section id="contact" className={`${sectionSpacing} pb-[clamp(56px,8vw,104px)]`}>
            <h2 className={sectionHeading}>Contact</h2>
            <a
              href="mailto:jefrimaruli@gmail.com"
              className="inline-block border-b-[3px] border-brand text-[clamp(1.5rem,4vw,3.4rem)] font-bold leading-[1.15] tracking-[-0.02em] [overflow-wrap:anywhere] hover:border-foreground"
            >
              jefrimaruli@gmail.com
            </a>
            <p className="mt-4 text-muted-foreground">Email is the fastest way to reach me.</p>
            <div className="mt-3 flex flex-wrap gap-x-6">
              <a href={github} className="pencil-link">
                GitHub
              </a>
              <a href={linkedin} className="pencil-link">
                LinkedIn
              </a>
              <a href="https://cv.jefrimaruli.dev/resume.pdf" className="pencil-link">
                Resume (PDF)
              </a>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
