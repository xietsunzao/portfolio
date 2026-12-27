import type { Metadata } from "next"
import Link from "next/link"
import { ClosingBanner } from "@/components/ClosingBanner"
import { CpnsArchitecture } from "@/components/cpns/CpnsArchitecture"
import { CpnsCinema } from "@/components/cpns/cinema/CpnsCinema"
import { pickProject } from "@/data/portfolio"

export const metadata: Metadata = {
  title: "CAT SKD CPNS case study",
  description:
    "How CAT SKD CPNS, a practice site for Indonesia's civil-service exam, saves answers through a dropped connection, scores 110 questions on a Go API and checks its AI mentor's lessons.",
  alternates: { canonical: "/projects/cpns" },
}

const introClass = "mb-7 mt-4 max-w-[62ch] leading-[1.68] text-muted-foreground"

const PARTS = [
  { code: "TWK", tests: "Civic knowledge", questions: 30, points: "5 or 0", pass: 65, max: 150 },
  { code: "TIU", tests: "Language, numbers and logic", questions: 35, points: "5 or 0", pass: 80, max: 175 },
  { code: "TKP", tests: "Behaviour at work", questions: 45, points: "1 to 5", pass: 166, max: 225 },
] as const

const DECISIONS = [
  {
    title: "The server keeps the time",
    detail:
      "Starting an exam stores its start and end time on the server. The clock on screen only shows what is left. Once the end has passed, the API takes no more answers and scores the ones it has.",
  },
  {
    title: "The mentor waits outside",
    detail:
      "During an exam, the API refuses lessons and mentor questions for that package. They open again when the exam is handed in or its time is up.",
  },
  {
    title: "The answer key has the last word",
    detail:
      "A lesson written by a model must reach the official answer, and every phrase it marks must be in the question. If not, the API builds a lesson from rules, so there is always one to show.",
  },
  {
    title: "Passing comes before points",
    detail:
      "The ranking puts everyone who reached all three pass marks above everyone who missed one, even with a lower total. It keeps one attempt per person, the best. Equal totals are settled by TKP, then TIU, then TWK, then the faster finish.",
  },
  {
    title: "The same questions in another order",
    detail:
      "Each account gets its own order within each part. It is computed from the account, so it stays the same after a reload, until they shuffle it again.",
  },
] as const

const STACK = [
  { name: "SvelteKit 3, Svelte 5", role: "The exam room, practice, study material and ranking pages." },
  { name: "TypeScript", role: "Strict mode, and the linter rejects the any type." },
  { name: "Go", role: "The API, on the standard library's HTTP server." },
  { name: "SQLite", role: "All data in one file, so the server runs no separate database." },
  { name: "KaTeX", role: "Formulas in questions and explanations." },
  { name: "Playwright", role: "Browser tests for sign-in, exams and the admin pages." },
] as const

export default function CpnsCaseStudy(): React.JSX.Element {
  const { demo } = pickProject("CAT SKD CPNS")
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
          <h1 className="display-heading mt-5">CAT SKD CPNS</h1>
          <p className="mt-4 max-w-[54ch] text-[clamp(1rem,1.4vw,1.15rem)] leading-[1.6] text-muted-foreground">
            A practice site for Indonesia&apos;s civil-service exam, with full timed exams and a mentor that explains each
            question on the question itself. I built it so my family could prepare without paying for practice tests.
          </p>
          {demo && (
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a
                href={demo}
                className="btn-press inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Open the live site
              </a>
              <p className="text-sm text-muted-foreground">In Indonesian. It asks you to sign in first.</p>
            </div>
          )}

          <section id="one-question" className="mt-14 scroll-mt-24">
            <h2 className="section-heading">One question, five points</h2>
            <p className={introClass}>
              A sample exam that fails by a single question, from the wrong answer to the lesson that explains it and the next attempt in the ranking.
            </p>
            <CpnsCinema />
          </section>
        </div>

        <section id="exam" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
          <h2 className="section-heading">The exam it copies</h2>
          <p className={introClass}>
            110 questions in 100 minutes, in three parts. A high total is not enough: each part has its own pass mark, and
            all three must be reached in the same attempt.
          </p>
          <table className="w-full max-w-[48rem] border-collapse text-left text-sm tabular-nums">
            <thead className="text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="py-2.5 pr-3 font-medium">Part</th>
                <th scope="col" className="hidden py-2.5 pr-3 font-medium sm:table-cell">What it tests</th>
                <th scope="col" className="py-2.5 pr-3 text-right font-medium">Questions</th>
                <th scope="col" className="py-2.5 pr-3 text-right font-medium">Points each</th>
                <th scope="col" className="py-2.5 text-right font-medium">Pass mark</th>
              </tr>
            </thead>
            <tbody>
              {PARTS.map(({ code, tests, questions, points, pass, max }) => (
                <tr key={code} className="border-b border-border align-baseline">
                  <th scope="row" className="py-3.5 pr-3 font-bold text-foreground">
                    {code}
                    <span className="block font-normal text-muted-foreground sm:hidden">{tests}</span>
                  </th>
                  <td className="hidden py-3.5 pr-3 text-muted-foreground sm:table-cell">{tests}</td>
                  <td className="py-3.5 pr-3 text-right">{questions}</td>
                  <td className="py-3.5 pr-3 text-right">{points}</td>
                  <td className="whitespace-nowrap py-3.5 text-right">
                    <strong>{pass}</strong> <span className="text-muted-foreground">of {max}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section id="architecture" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
          <h2 className="section-heading">Architecture</h2>
          <p className={introClass}>
            Two containers on one small server: the SvelteKit site and the Go API, which keeps its data in a single SQLite
            file. Only the AI model is somewhere else.
          </p>
          <CpnsArchitecture />
        </section>

        <section id="decisions" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
          <h2 className="section-heading">Decisions behind it</h2>
          <dl className="mt-7 max-w-[58rem]">
            {DECISIONS.map(({ title, detail }) => (
              <div key={title} className="grid gap-x-10 gap-y-1.5 border-t border-border py-5 md:grid-cols-[17rem_1fr]">
                <dt className="font-bold text-foreground">{title}</dt>
                <dd className="max-w-[62ch] leading-[1.65] text-muted-foreground">{detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="tech-stack" className="scroll-mt-24 border-t border-border pt-14 sm:pt-16">
          <h2 className="section-heading">Tech stack</h2>
          <dl className="mt-7 grid gap-x-12 gap-y-7 sm:grid-cols-2">
            {STACK.map(({ name, role }) => (
              <div key={name}>
                <dt className="font-bold text-foreground">{name}</dt>
                <dd className="mt-1 max-w-[46ch] leading-[1.6] text-muted-foreground">{role}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <ClosingBanner
        heading="Want to discuss this architecture?"
        lead="Happy to walk through the exam clock, the scoring or the lesson check in detail."
      />
    </main>
  )
}
