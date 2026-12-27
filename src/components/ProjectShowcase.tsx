"use client"

import Image from "next/image"
import Link from "next/link"
import { type KeyboardEvent, useRef, useState } from "react"
import { ProjectStackRow } from "@/components/ProjectFrame"
import { pickProject } from "@/data/portfolio"
import type { Project } from "@/data/projects"
import styles from "./ProjectShowcase.module.css"

interface Shot {
  src: string
  /** The dark theme's version, for pictures that were taken from this site. */
  dark?: string
  width: number
  height: number
  alt: string
}

interface Slide {
  project: Project
  tab: string
  heading: string
  line: string
  /** The main picture, then an optional one that sits behind it. */
  shots: readonly [Shot, Shot?]
}

/** Projects with a case study come first. */
const SLIDES: readonly Slide[] = [
  {
    project: pickProject("Dalfin Intelligent ICU Care"),
    tab: "ICU Care",
    heading: "Live ICU monitoring inside the hospital",
    line: "Bedside devices stream vitals to a live dashboard for ICU staff, and results go to the hospital's own SIMRS.",
    shots: [
      {
        src: "/projects/icu-journey-light.webp",
        dark: "/projects/icu-journey-dark.webp",
        width: 1158,
        height: 707,
        alt: "Drawing from the case study: one heart-rate reading travels from the bedside monitor to the nurse screens and the hospital SIMRS",
      },
    ],
  },
  {
    project: pickProject("Drift"),
    tab: "Drift",
    heading: "Drift, a studio where AI agents draw",
    line: "A lead agent splits each picture among up to 3 painters, and a quality gate checks every round.",
    shots: [
      {
        src: "/projects/drift-canvas.webp",
        width: 1529,
        height: 985,
        alt: "Drift's canvas with four drawings of one batch, some still being drawn by agents",
      },
      { src: "/projects/drift.png", width: 1600, height: 960, alt: "Drift's Batches page" },
    ],
  },
  {
    project: pickProject("Tukang"),
    tab: "Tukang",
    heading: "Tukang, a coding agent harness in Rust",
    line: "It runs tool-calling sessions in local workspaces or on SSH workers, and streams terminal output and file diffs live.",
    shots: [
      {
        src: "/projects/tukang-window.webp",
        width: 1860,
        height: 1143,
        alt: "Tukang asks before it edits a file: the diff, the possible answers and the context meter, in a sample session",
      },
    ],
  },
  {
    project: pickProject("CAT SKD CPNS"),
    tab: "CAT SKD",
    heading: "A full civil-service exam simulator",
    line: "110 questions scored on a Go API against three pass marks, and an AI mentor that marks up the question as it explains.",
    shots: [
      {
        src: "/projects/cpns.png",
        width: 1024,
        height: 463,
        alt: "Practice question with its key figures highlighted next to the AI mentor's explanation",
      },
    ],
  },
  {
    project: pickProject("SIMBG - Building Management System"),
    tab: "SIMBG",
    heading: "Indonesia's building permit system",
    line: "For the Ministry of Public Works and Housing, with the APIs that exchange licensing requests with the national OSS system.",
    shots: [{ src: "/projects/project-1.png", width: 1358, height: 1006, alt: "SIMBG landing page" }],
  },
  {
    project: pickProject("DBSS - Digital Banking Support System"),
    tab: "DBSS",
    heading: "Digital Banking Support System",
    line: "Internal system for CIMB Niaga that supports the implementation of the Digital Banking System.",
    shots: [{ src: "/projects/project-2.png", width: 1920, height: 922, alt: "DBSS sign-in page" }],
  },
  {
    project: pickProject("MyStarguard"),
    tab: "MyStarguard",
    heading: "Attendance for security guard teams",
    line: "Guards clock in by scanning a QR code, and supervisors see each guard's GPS location live.",
    shots: [
      {
        src: "/projects/project-7.png",
        width: 1366,
        height: 881,
        alt: "MyStarguard admin page assigning guards to a site, with clock-in and clock-out times",
      },
    ],
  },
]

const tabId = (i: number): string => `project-tab-${i}`
const panelId = (i: number): string => `project-panel-${i}`

function ShotImage({ shot, className }: { shot: Shot; className: string }): React.JSX.Element {
  const { src, dark, alt, width, height } = shot
  const common = { width, height, quality: 90, sizes: "(min-width: 1024px) 680px, 92vw" }
  if (!dark) return <Image {...common} alt={alt} src={src} className={className} />
  return (
    <>
      <Image {...common} alt={alt} src={src} className={`${className} dark:hidden`} />
      <Image {...common} alt={alt} src={dark} className={`${className} hidden dark:block`} />
    </>
  )
}

/** One stage for the main projects. The track is a native scroller, so swipe, trackpad and tabs all move the same thing. */
export function ProjectShowcase(): React.JSX.Element {
  const trackRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [active, setActive] = useState(0)

  const go = (i: number, behavior: ScrollBehavior): void => {
    const track = trackRef.current
    track?.scrollTo({ left: i * track.clientWidth, behavior })
  }

  const onScroll = (): void => {
    const track = trackRef.current
    if (!track) return
    const at = Math.round(track.scrollLeft / track.clientWidth)
    if (at === active) return
    setActive(at)
    // On a phone the names do not all fit, so the current one is brought into view.
    const tab = tabRefs.current[at]
    tab?.parentElement?.scrollTo({ left: tab.offsetLeft - 48 })
  }

  // Arrow keys jump without the slide, since a keyboard user is already looking at the result.
  const onKeyDown = (e: KeyboardEvent): void => {
    const last = SLIDES.length - 1
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    go(next, "instant")
    tabRefs.current[next]?.focus({ preventScroll: true })
  }

  return (
    <div className="mt-8">
      <div role="tablist" aria-label="Selected projects" className={styles.tabs} onKeyDown={onKeyDown}>
        {SLIDES.map(({ tab }, i) => (
          <button
            key={tab}
            ref={(el) => {
              tabRefs.current[i] = el
            }}
            type="button"
            role="tab"
            id={tabId(i)}
            aria-controls={panelId(i)}
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            onClick={() =>
              go(i, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth")
            }
            className={`btn-press ${styles.tab}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div ref={trackRef} className={styles.track} onScroll={onScroll}>
        {SLIDES.map(({ project, heading, line, shots: [front, back] }, i) => (
          <div
            key={project.title}
            id={panelId(i)}
            role="tabpanel"
            aria-labelledby={tabId(i)}
            inert={i !== active}
            data-active={i === active}
            className={styles.slide}
          >
            <div className={styles.copy}>
              <h3 className={styles.heading}>{heading}</h3>
              <p className={styles.line}>{line}</p>
              <ProjectStackRow stack={project.stack.slice(0, 4)} className={styles.stack} />
              {project.caseStudy && (
                <Link
                  href={project.caseStudy}
                  className={`${styles.action} btn-press inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90`}
                >
                  Read the case study
                </Link>
              )}
              {project.demo && (
                <a href={project.demo} className={`${styles.action} pencil-link text-[15px]`}>
                  Open the live site
                </a>
              )}
            </div>
            <div className={back ? styles.pair : styles.single}>
              {back && <ShotImage shot={back} className={styles.shot} />}
              <ShotImage shot={front} className={styles.shot} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
