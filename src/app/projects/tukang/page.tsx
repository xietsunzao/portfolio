import type { Metadata } from "next"
import Link from "next/link"
import { ClosingBanner } from "@/components/ClosingBanner"
import { TukangArchitecture } from "@/components/tukang/TukangArchitecture"
import { TukangCinema } from "@/components/tukang/cinema/TukangCinema"
import { TukangStudio } from "@/components/tukang/TukangStudio"

export const metadata: Metadata = {
  title: "Tukang case study",
  description:
    "How Tukang, a coding agent harness in Rust and Svelte, runs tool calls on a local folder or an SSH server, asks before risky ones and keeps long sessions inside the context window.",
  alternates: { canonical: "/projects/tukang" },
}

const introClass = "mb-7 mt-4 max-w-[62ch] leading-[1.68] text-muted-foreground"

const MODES = [
  {
    name: "Manual",
    runs: "Reading and searching files",
    asks: "Every command, file edit, web request, subagent and child session",
  },
  {
    name: "Auto",
    runs: "Edits inside the project folder, every edit on a server, most commands, web pages and subagents",
    asks: "Commands such as rm -rf, git push --force or DROP TABLE, edits outside a local project's folder, and new child sessions",
  },
  {
    name: "Bypass",
    runs: "Everything, with no questions",
    asks: "Nothing",
  },
] as const

export default function TukangCaseStudy(): React.JSX.Element {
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
          <h1 className="display-heading mt-5">Tukang</h1>
          <p className="mt-4 max-w-[54ch] text-[clamp(1rem,1.4vw,1.15rem)] leading-[1.6] text-muted-foreground">
            A personal desktop harness for coding agents. The model asks for tools, and Tukang runs
            them in a local folder or on a server over SSH.
          </p>

          <section id="long-session" className="mt-10 scroll-mt-24">
            <h2 className="section-heading">One long session</h2>
            <p className={introClass}>
              A stuck worker on a server, fixed over SSH, with the model&apos;s context window filling up beside it.
            </p>
            <TukangCinema />
          </section>

          <section id="run" className="mt-16 scroll-mt-24 border-t border-border pt-14 sm:mt-20 sm:pt-16">
            <h2 className="section-heading">Follow a session</h2>
            <p className={introClass}>
              Tukang&apos;s window, rebuilt here with sample sessions. Commands, diffs and the context
              meter fill in as the agent works. Two of the sessions stop to ask you something, and go on by
              themselves after a few seconds if you leave them.
            </p>
            {/* Wider than the text column, since it is a whole desktop window. */}
            <div className="relative left-1/2 w-[min(1440px,calc(100vw-2.5rem))] -translate-x-1/2">
              <TukangStudio />
            </div>
          </section>
        </div>

        <section id="architecture" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
          <h2 className="section-heading">Architecture</h2>
          <p className={introClass}>
            One Rust process holds the agent loop, the tools and the history. The window shows what that
            process streams, and a project on a remote server gets a small worker of its own.
          </p>
          <TukangArchitecture />
        </section>

        <section id="permissions" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
          <h2 className="section-heading">What needs a yes</h2>
          <p className={introClass}>
            A mode sets how much the agent may do alone. A yes can cover one call, the rest of the
            conversation, or every later call of the same kind. A command like rm -rf asks again each
            time, whatever you said before.
          </p>
          <ul className="divide-y divide-border overflow-hidden rounded-[12px] border border-border bg-secondary">
            {MODES.map(({ name, runs, asks }) => (
              <li key={name} className="grid gap-x-8 gap-y-3 px-5 py-4 md:grid-cols-[1fr_4fr] md:items-baseline">
                <h3 className="text-sm font-bold text-foreground">{name}</h3>
                <dl className="grid gap-x-6 gap-y-3 text-sm leading-[1.55] sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">Runs alone</dt>
                    <dd className="mt-0.5 text-foreground">{runs}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Asks first</dt>
                    <dd className="mt-0.5 text-foreground">{asks}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <ClosingBanner
        heading="Want to discuss this architecture?"
        lead="Happy to walk through the agent loop, the permission check or the SSH worker in detail."
      />
    </main>
  )
}
