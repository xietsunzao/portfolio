import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { AsciiSkyOverlay } from "@/components/AsciiSkyOverlay"
import { allProjects } from "@/data/portfolio"

export const metadata: Metadata = { title: "Page not found" }

export default function NotFound(): React.JSX.Element {
  return (
    <main
      id="main-content"
      className="relative flex min-h-[calc(100svh-140px)] items-center justify-center overflow-hidden bg-background text-foreground"
    >
      <div className="pointer-events-none absolute inset-0">
        <Image
          src="/scenes/pier-dark.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="scene-layer object-cover object-bottom opacity-0 dark:opacity-100"
        />
        <Image
          src="/scenes/pier-light.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="scene-layer object-cover object-bottom opacity-100 dark:opacity-0"
        />
        <div
          className="scene-layer absolute inset-0 opacity-0 dark:opacity-100"
          style={{
            background:
              "linear-gradient(180deg, rgba(22,21,19,0.72) 0%, rgba(22,21,19,0.44) 52%, rgba(22,21,19,0.78) 100%)",
          }}
        />
        <div
          className="scene-layer absolute inset-0 opacity-100 dark:opacity-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(247,245,240,0.82) 0%, rgba(247,245,240,0.48) 52%, rgba(247,245,240,0.74) 100%)",
          }}
        />
      </div>

      <AsciiSkyOverlay scene="pier" />

      <div className="relative z-10 mx-auto max-w-[540px] px-5 py-20 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/85 px-3.5 py-1 font-mono text-xs font-semibold tabular-nums text-foreground backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
          404 · Route not found
        </span>
        <h1 className="display-heading mt-5">This page doesn&apos;t exist.</h1>
        <p className="mx-auto mt-3 max-w-[42ch] text-sm leading-[1.6] text-muted-foreground sm:text-base">
          The route you requested has moved or was never published. Head back to the main systems
          overview or browse all {allProjects.length} projects.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="btn-press inline-flex min-h-11 items-center rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg hover:bg-primary/90"
          >
            Back to home
          </Link>
          <Link
            href="/projects"
            className="btn-press inline-flex min-h-11 items-center rounded-full border border-border bg-background/85 px-6 py-2.5 text-sm font-semibold text-foreground backdrop-blur-sm hover:border-foreground/35"
          >
            Explore all projects
          </Link>
        </div>
      </div>
    </main>
  )
}
