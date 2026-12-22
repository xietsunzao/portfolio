"use client"

import Image from "next/image"
import Link from "next/link"
import { useMemo, useState } from "react"
import { AsciiSkyOverlay } from "@/components/AsciiSkyOverlay"
import { ClosingBanner } from "@/components/ClosingBanner"
import { ProjectScreenshotFrame, ProjectStackRow } from "@/components/ProjectFrame"
import { allProjects } from "@/data/portfolio"
import type { Project } from "@/data/projects"

type Category = "All" | "Healthcare & ICU" | "Rust & AI Tools" | "Enterprise & Gov" | "Web & Docs"

const CATEGORIES: readonly Category[] = [
  "All",
  "Healthcare & ICU",
  "Rust & AI Tools",
  "Enterprise & Gov",
  "Web & Docs",
]

function getCategory(project: Project): Exclude<Category, "All"> {
  if (project.title.includes("ICU")) return "Healthcare & ICU"
  if (project.title === "Drift" || project.title === "tukang" || project.title === "Muse Studio") return "Rust & AI Tools"
  if (
    project.title.startsWith("SIMBG") ||
    project.title.startsWith("DBSS") ||
    project.title === "MyStarguard" ||
    project.title === "Smart Presence Doorlock"
  ) {
    return "Enterprise & Gov"
  }
  return "Web & Docs"
}

export function ProjectsDirectory(): React.JSX.Element {
  const [activeCategory, setActiveCategory] = useState<Category>("All")
  const [search, setSearch] = useState<string>("")

  const categoryCounts = useMemo(() => {
    const counts: Record<Category, number> = {
      All: allProjects.length,
      "Healthcare & ICU": 0,
      "Rust & AI Tools": 0,
      "Enterprise & Gov": 0,
      "Web & Docs": 0,
    }
    for (const p of allProjects) {
      counts[getCategory(p)] += 1
    }
    return counts
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allProjects.filter((project) => {
      if (activeCategory !== "All" && getCategory(project) !== activeCategory) return false
      if (!q) return true
      const haystack = [
        project.title,
        project.description,
        ...project.stack,
        ...(project.facts ?? []),
      ]
        .join(" ")
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [activeCategory, search])

  const flagship = filtered.find((p) => p.caseStudy === "/projects/dalfin-stenella")
  const gridProjects = filtered.filter((p) => p !== flagship)
  const hasFilters = activeCategory !== "All" || search.trim().length > 0

  const resetFilters = () => {
    setActiveCategory("All")
    setSearch("")
  }

  return (
    <div className="bg-background text-foreground">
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
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <span aria-hidden="true">←</span>
            <span>Back to home</span>
          </Link>

          <div className="mt-5 max-w-[680px]">
            <h1 className="signal-enter display-heading">All projects</h1>
            <p className="signal-enter-d1 mt-4 max-w-[58ch] text-base leading-[1.6] text-muted-foreground">
              {allProjects.length} shipped systems spanning on-premises hospital ICU telemetry, Rust AI desktop
              tools, national building-permit APIs, and internal enterprise software.
            </p>
          </div>

          {/* Filter Pills & Search */}
          <div className="signal-enter-d2 mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Project categories">
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(cat)}
                    className={`btn-press inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background/85 text-muted-foreground backdrop-blur-sm hover:border-foreground/35 hover:text-foreground"
                    }`}
                  >
                    <span>{cat}</span>
                    <span className="font-mono text-[11px] tabular-nums opacity-75">
                      {categoryCounts[cat]}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <label htmlFor="project-search" className="sr-only">
                Filter projects by title or technology
              </label>
              <input
                id="project-search"
                type="text"
                role="searchbox"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by title or stack..."
                className="h-10 w-full rounded-full border border-border bg-background/90 pl-4 pr-9 text-sm text-foreground placeholder:text-muted-foreground/75 backdrop-blur-sm focus:border-brand focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Directory Content */}
      <section className="page-column py-14 sm:py-16">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <p className="tabular-nums">
            Showing <strong className="font-semibold text-foreground">{filtered.length}</strong> of{" "}
            {allProjects.length} projects
          </p>
          {hasFilters && filtered.length > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="pencil-link text-xs text-foreground"
            >
              Reset filters
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[18px] border border-border bg-secondary p-10 text-center">
            <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              No matching systems
            </p>
            <h2 className="mt-2 text-xl font-bold text-foreground">
              No projects match &ldquo;{search.trim() || activeCategory}&rdquo;
            </h2>
            <p className="mx-auto mt-2 max-w-[44ch] text-sm leading-[1.6] text-muted-foreground">
              Try a broader technology keyword such as Rust, NestJS, PostgreSQL, or PHP, or clear
              the current filters to view all {allProjects.length} projects.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="btn-press mt-6 inline-flex min-h-10 items-center rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Flagship Case Study Spotlight */}
            {flagship && (
              <article className="group rounded-[20px] border border-border bg-secondary p-6 sm:p-8">
                <div className="grid gap-8 lg:grid-cols-[minmax(0,6.5fr)_minmax(0,5.5fr)] lg:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-foreground">
                        <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
                        Flagship case study
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Dalfin HealthCare · Stenella
                      </span>
                    </div>

                    <h2 className="mt-4 text-[clamp(1.5rem,2.6vw,2.2rem)] font-bold leading-[1.1] tracking-[-0.025em] text-foreground">
                      {flagship.title}
                    </h2>
                    <p className="mt-3 max-w-[58ch] text-sm leading-[1.65] text-muted-foreground sm:text-[15px]">
                      {flagship.description}
                    </p>

                    <div className="mt-5">
                      <ProjectStackRow stack={flagship.stack} />
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-4">
                      <Link
                        href={flagship.caseStudy!}
                        className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                      >
                        Read full case study →
                      </Link>
                    </div>
                  </div>

                  {flagship.facts && (
                    <div className="rounded-[14px] border border-border bg-background p-5">
                      <div className="text-brand-ink text-xs font-semibold">
                        Production architecture highlights
                      </div>
                      <ul className="mt-3.5 space-y-3 text-sm leading-[1.58] text-foreground">
                        {flagship.facts.map((fact) => (
                          <li key={fact} className="flex gap-2.5">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                            <span>{fact}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </article>
            )}

            {/* 2-Column Project Cards */}
            {gridProjects.length > 0 && (
              <div className="grid gap-6 md:grid-cols-2">
                {gridProjects.map((project) => {
                  const category = getCategory(project)
                  return (
                    <article
                      key={project.title}
                      className="project-card-frame group flex flex-col overflow-hidden rounded-[16px] border border-border bg-secondary"
                    >
                      {project.image ? (
                        <ProjectScreenshotFrame
                          src={project.image}
                          alt={project.imageAlt ?? project.title}
                          sizes="(min-width: 768px) 540px, 100vw"
                          objectPosition={
                            project.image === "/projects/drift.png" ? "left-top" : "top"
                          }
                          brightSurface={project.image !== "/projects/drift.png"}
                          variant="card"
                          className="border-b border-border"
                        />
                      ) : (
                        <div className="project-ascii-mat relative border-b border-border p-2.5 sm:p-3">
                          <span
                            aria-hidden="true"
                            className="project-ascii-corner project-ascii-corner-tl pointer-events-none absolute left-1.5 top-1 select-none"
                          >
                            +
                          </span>
                          <span
                            aria-hidden="true"
                            className="project-ascii-corner project-ascii-corner-tr pointer-events-none absolute right-1.5 top-1 select-none"
                          >
                            +
                          </span>
                          <span
                            aria-hidden="true"
                            className="project-ascii-corner project-ascii-corner-bl pointer-events-none absolute bottom-1 left-1.5 select-none"
                          >
                            +
                          </span>
                          <span
                            aria-hidden="true"
                            className="project-ascii-corner project-ascii-corner-br pointer-events-none absolute bottom-1 right-1.5 select-none"
                          >
                            +
                          </span>
                          <div className="flex aspect-[16/10] flex-col justify-between rounded-[10px] border border-border/90 bg-background p-5 font-mono shadow-sm">
                            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                              <span>{project.title} · cli / agent harness</span>
                              <span className="text-brand-ink font-semibold">Rust + axum</span>
                            </div>
                            <div className="space-y-1.5 text-xs text-foreground">
                              <div>$ tukang run --provider openrouter</div>
                              <div className="text-muted-foreground">
                                &gt; streaming workspace tool calls to browser terminal
                              </div>
                              <div className="text-brand-ink">
                                ✓ adversarial guardrail test suite verified
                              </div>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {project.stack.join(" · ")}
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-brand-ink text-[11px] font-semibold">
                              {category}
                            </span>
                          </div>
                          <h2 className="mt-1.5 text-lg font-bold leading-[1.2] tracking-[-0.015em] text-foreground">
                            {project.title}
                          </h2>
                          <p className="mt-2 text-sm leading-[1.6] text-muted-foreground">
                            {project.description}
                          </p>

                          {project.facts && project.facts.length > 0 && (
                            <ul className="mt-3.5 space-y-1.5 border-t border-border pt-3.5 text-xs leading-[1.55] text-foreground">
                              {project.facts.map((fact) => (
                                <li key={fact} className="flex gap-2">
                                  <span className="text-brand" aria-hidden="true">
                                    ›
                                  </span>
                                  <span>{fact}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
                          <ProjectStackRow stack={project.stack} />
                          <div className="flex items-center gap-4 text-xs">
                            {project.caseStudy && (
                              <Link href={project.caseStudy} className="pencil-link">
                                Case study
                              </Link>
                            )}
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
                            {!project.caseStudy && !project.demo && !project.github && (
                              <span className="text-[11px] text-muted-foreground">
                                Private production deployment
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </section>

      <ClosingBanner
        heading="Have a system to build?"
        lead="From on-premises healthcare telemetry to Go microservices, Rust tools, and full-stack interfaces."
      />
    </div>
  )
}
