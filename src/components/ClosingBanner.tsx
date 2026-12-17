"use client"

import Image from "next/image"
import { AsciiSkyOverlay } from "@/components/AsciiSkyOverlay"
import { emailAddress, resumeUrl } from "@/data/portfolio"

export interface ClosingBannerProps {
  heading?: string
  lead?: string
}

export function ClosingBanner({
  heading = "What shall we build?",
  lead = "Available for senior backend, distributed systems, and full-stack engineering roles.",
}: ClosingBannerProps): React.JSX.Element {
  return (
    <section
      id="contact"
      className="relative overflow-hidden border-t border-border bg-background"
    >
      {/* Distinct Lantern Harbor Pier Pixel-Art Scene (smooth opacity crossfade under ASCII sweep) */}
      <div className="pointer-events-none absolute inset-0">
        <Image
          src="/scenes/pier-dark.jpg"
          alt=""
          fill
          sizes="100vw"
          className="scene-layer object-cover object-bottom opacity-0 dark:opacity-100"
        />
        <Image
          src="/scenes/pier-light.jpg"
          alt=""
          fill
          sizes="100vw"
          className="scene-layer object-cover object-bottom opacity-100 dark:opacity-0"
        />
        <div
          className="scene-layer absolute inset-0 opacity-0 dark:opacity-100"
          style={{
            background:
              "linear-gradient(180deg, rgba(22,21,19,0.82) 0%, rgba(22,21,19,0.34) 52%, rgba(22,21,19,0.72) 100%)",
          }}
        />
        <div
          className="scene-layer absolute inset-0 opacity-100 dark:opacity-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(247,245,240,0.74) 0%, rgba(247,245,240,0.22) 48%, rgba(247,245,240,0.34) 100%)",
          }}
        />
        <div
          className="scene-layer absolute inset-0 opacity-100 dark:opacity-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 60% at 50% 48%, rgba(247,245,240,0.78) 0%, rgba(247,245,240,0.35) 58%, rgba(247,245,240,0) 100%)",
          }}
        />
      </div>

      <AsciiSkyOverlay scene="pier" />

      <div className="relative z-10 mx-auto max-w-[600px] px-5 py-24 text-center sm:py-28">
        <h2 className="text-balance text-[clamp(2rem,4vw,3.1rem)] font-bold leading-[1.06] tracking-[-0.035em]">
          {heading}
        </h2>
        <p className="mx-auto mt-3 max-w-[44ch] text-balance text-base leading-[1.55] text-muted-foreground">
          {lead}
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <a
            href={`mailto:${emailAddress}`}
            className="btn-press inline-flex min-h-12 items-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg hover:bg-primary/90"
          >
            Email {emailAddress}
          </a>
          <a
            href={resumeUrl}
            className="btn-press inline-flex min-h-12 items-center rounded-full border border-foreground/25 bg-background/95 px-6 py-3 text-sm font-semibold text-foreground shadow-sm hover:border-foreground/50 hover:bg-background"
          >
            Resume PDF
          </a>
        </div>
      </div>
    </section>
  )
}
