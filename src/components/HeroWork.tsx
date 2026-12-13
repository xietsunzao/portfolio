"use client"

import Link from "next/link"
import { useEffect, useRef } from "react"

interface Clip {
  slug: string
  title: string
  note: string
  href: string
}

const clips: readonly Clip[] = [
  {
    slug: "icu-telemetry",
    title: "Dalfin Intelligent ICU Care",
    note: "real-time ICU monitoring, NestJS, TimescaleDB and a React dashboard",
    href: "/projects/dalfin-stenella",
  },
  {
    slug: "drift",
    title: "Drift",
    note: "desktop studio for AI drawing agents, Rust, Tauri and Svelte",
    href: "/projects",
  },
  {
    slug: "tukang",
    title: "tukang",
    note: "coding-agent harness, Rust axum backend and a Svelte terminal view",
    href: "/projects",
  },
  {
    slug: "simbg",
    title: "SIMBG",
    note: "national building permit APIs for a government ministry",
    href: "/projects",
  },
]

// Each clip ends on its poster frame, so a video that never plays still shows the finished slide.
function ClipVideo({ slug, theme }: { slug: string; theme: "light" | "dark" }): React.JSX.Element {
  return (
    <video
      className={`aspect-video w-full object-cover ${theme === "dark" ? "hidden dark:block" : "dark:hidden"}`}
      poster={`/clips/${slug}-${theme}.webp`}
      src={`/clips/${slug}-${theme}.mp4`}
      muted
      playsInline
      preload="none"
      aria-hidden="true"
    />
  )
}

export function HeroWork(): React.JSX.Element {
  const panels = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !panels.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const video = entry.target as HTMLVideoElement
          if (!entry.isIntersecting) continue
          video.currentTime = 0
          video.play().catch(() => undefined)
        }
      },
      { threshold: 0.6 },
    )
    panels.current.querySelectorAll("video").forEach((video) => observer.observe(video))
    return () => observer.disconnect()
  }, [])

  return (
    <section className="page-column grid gap-x-[clamp(24px,4vw,64px)] lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
      <div className="flex flex-col justify-center py-[clamp(40px,6vw,72px)] lg:sticky lg:top-0 lg:h-svh lg:py-0">
        <h1 className="text-balance text-[clamp(2.5rem,1.4rem+3.4vw,5.5rem)] font-bold leading-[0.95] tracking-[-0.04em]">
          Software, end to end.
        </h1>
        <p className="mt-5 max-w-[40ch] text-[clamp(1.05rem,1.3vw,1.25rem)] leading-[1.5]">
          Jefri Maruli, software engineer. APIs and data underneath, React, Svelte and Vue on
          top. Scroll the work.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
          <Link
            href="/projects/dalfin-stenella"
            className="inline-flex min-h-12 items-center bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Read the case study
          </Link>
          <Link href="/projects" className="pencil-link">
            All projects
          </Link>
        </div>
      </div>
      <div ref={panels}>
        {clips.map((clip) => (
          <figure key={clip.slug} className="grid content-center py-4 lg:min-h-svh lg:py-0">
            <ClipVideo slug={clip.slug} theme="light" />
            <ClipVideo slug={clip.slug} theme="dark" />
            <figcaption className="mt-3 leading-[1.5]">
              <Link href={clip.href} className="font-bold hover:underline">
                {clip.title}
              </Link>
              <span className="text-muted-foreground">, {clip.note}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
