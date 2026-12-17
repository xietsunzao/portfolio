"use client"

import { useTheme } from "next-themes"
import { useEffect, useRef, useState } from "react"

type ViewTransitionLike = {
  ready: Promise<void>
  finished: Promise<void>
  skipTransition?: () => void
}

type DocumentWithVT = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike
}

/**
 * Tactile pill switch toggle (Paper Light left <-> Dark Charcoal right) with:
 * - Zero-flicker CSS `.dark` sliding thumb & Sun/Moon icon cross-morph
 * - Native View Transitions API circular reveal expanding directly from the switch (680ms)
 * - Synchronized radial ASCII Bayer-dither wavefront across hero & closing scenes
 * - Graceful smooth CSS fallback & full prefers-reduced-motion compliance.
 */
export function ThemeToggle(): React.JSX.Element {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const fallbackTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setMounted(true)
    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current)
      }
    }
  }, [])

  const isDark = mounted ? resolvedTheme !== "light" : true

  const handleToggle = () => {
    const currentlyDark = document.documentElement.classList.contains("dark")
    const nextTheme = currentlyDark ? "light" : "dark"
    const nextIsDark = nextTheme === "dark"

    const rect = btnRef.current?.getBoundingClientRect()
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth - 120
    const cy = rect ? rect.top + rect.height / 2 : 36

    const dispatchAsciiWave = () => {
      window.dispatchEvent(
        new CustomEvent("theme-ascii-sweep", {
          detail: {
            to: nextTheme,
            clientX: cx,
            clientY: cy,
          },
        }),
      )
    }

    const applyTheme = () => {
      document.documentElement.classList.toggle("dark", nextIsDark)
      document.documentElement.style.colorScheme = nextTheme
      setTheme(nextTheme)
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const doc = document as DocumentWithVT

    if (reducedMotion) {
      applyTheme()
      return
    }

    if (typeof doc.startViewTransition === "function") {
      const endRadius = Math.hypot(
        Math.max(cx, window.innerWidth - cx),
        Math.max(cy, window.innerHeight - cy),
      )

      const transition = doc.startViewTransition(() => {
        applyTheme()
        dispatchAsciiWave()
      })

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${cx}px ${cy}px)`,
                `circle(${endRadius}px at ${cx}px ${cy}px)`,
              ],
            },
            {
              duration: 680,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          )
        })
        .catch(() => undefined)
      return
    }

    // Fallback for browsers without View Transitions API: smooth CSS + ASCII wavefront
    document.documentElement.classList.add("theme-transitioning")
    applyTheme()
    dispatchAsciiWave()
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current)
    }
    fallbackTimerRef.current = window.setTimeout(() => {
      document.documentElement.classList.remove("theme-transitioning")
      fallbackTimerRef.current = null
    }, 620)
  }

  return (
    <button
      ref={btnRef}
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle dark and paper theme"
      title="Switch between Paper Light and Dark Charcoal"
      onClick={handleToggle}
      className="theme-switch relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full border border-border bg-secondary/85 p-[3px] backdrop-blur-md hover:border-foreground/35 sm:h-9 sm:w-[62px]"
    >
      {/* Stationary background slot hints (Sun left, Moon right) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-[3px] flex w-6 items-center justify-center text-muted-foreground/75 sm:w-7"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2" />
          <path d="M12 19.5v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2.5 12h2" />
          <path d="M19.5 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-[3px] flex w-6 items-center justify-center text-muted-foreground/75 sm:w-7"
      >
        <svg
          width="11.5"
          height="11.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3a6.5 6.5 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      </span>

      {/* Tactile sliding circular thumb carrying active Sun/Moon cross-morph icon */}
      <span
        aria-hidden="true"
        className="theme-switch-thumb relative z-10 flex h-6 w-6 items-center justify-center rounded-full bg-foreground text-background shadow-[0_1px_4px_rgba(0,0,0,0.24)] sm:h-7 sm:w-7"
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="theme-toggle-icon theme-toggle-sun"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2" />
          <path d="M12 19.5v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2.5 12h2" />
          <path d="M19.5 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
        <svg
          width="12.5"
          height="12.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="theme-toggle-icon theme-toggle-moon"
        >
          <path d="M12 3a6.5 6.5 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      </span>
    </button>
  )
}
