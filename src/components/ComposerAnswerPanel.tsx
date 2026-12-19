"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

export interface ComposerPromptAnswer {
  title: string
  badge: string
  summary: string
  bullets: readonly string[]
  ctaLabel: string
  ctaHref: string
}

interface ComposerAnswerPanelProps {
  answer: ComposerPromptAnswer | null
  runId: number
  onDismiss: () => void
  onResolvingChange?: (resolving: boolean) => void
}

const ASCII_GLYPHS = ".:+-=/*#"
const SIGNAL_CELLS = 10
const RESOLVE_MS = 240

function scrambleTitle(target: string, progress: number, frame: number): string {
  const locked = Math.floor(progress * target.length)
  let out = ""
  for (let i = 0; i < target.length; i++) {
    const ch = target[i]
    if (i < locked || ch === " " || ch === "-" || ch === "&") {
      out += ch
    } else if (i < locked + 4) {
      out += ASCII_GLYPHS[(i * 7 + frame * 3) % ASCII_GLYPHS.length]
    } else {
      out += "."
    }
  }
  return out
}

function buildSignalRail(progress: number): string {
  if (progress >= 1) return "+ signal locked"
  const head = Math.floor(progress * SIGNAL_CELLS)
  let bar = ""
  for (let i = 0; i < SIGNAL_CELLS; i++) {
    if (i === head) bar += "+"
    else if (Math.abs(i - head) === 1) bar += ":"
    else bar += "."
  }
  return `${bar} tracing`
}

export function ComposerAnswerPanel({
  answer,
  runId,
  onDismiss,
  onResolvingChange,
}: ComposerAnswerPanelProps): React.JSX.Element {
  const [renderedAnswer, setRenderedAnswer] = useState<ComposerPromptAnswer | null>(answer)
  const [displayTitle, setDisplayTitle] = useState<string>(answer?.title ?? "")
  const [signalText, setSignalText] = useState<string>("+ signal locked")

  useEffect(() => {
    if (answer) {
      setRenderedAnswer(answer)
      return
    }
    const timer = window.setTimeout(() => setRenderedAnswer(null), 240)
    return () => window.clearTimeout(timer)
  }, [answer])

  useEffect(() => {
    if (!answer) {
      onResolvingChange?.(false)
      return
    }

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (reduced) {
      setDisplayTitle(answer.title)
      setSignalText("+ signal locked")
      onResolvingChange?.(false)
      return
    }

    let rafId = 0
    let frame = 0
    const start = performance.now()
    onResolvingChange?.(true)

    const tick = (now: number) => {
      const elapsed = now - start
      const raw = Math.min(elapsed / RESOLVE_MS, 1)
      // Ease-out cubic for snappy lock-in
      const eased = 1 - Math.pow(1 - raw, 3)
      frame += 1

      if (raw >= 1) {
        setDisplayTitle(answer.title)
        setSignalText("+ signal locked")
        onResolvingChange?.(false)
        return
      }

      setDisplayTitle(scrambleTitle(answer.title, eased, frame))
      setSignalText(buildSignalRail(raw))
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
      onResolvingChange?.(false)
    }
  }, [answer, runId, onResolvingChange])

  const isOpen = Boolean(answer)
  const shown = answer ?? renderedAnswer

  return (
    <div
      className="composer-drawer"
      data-open={isOpen}
      aria-hidden={!isOpen}
    >
      <div className="overflow-hidden">
        {shown && (
          <div
            key={runId}
            role="status"
            aria-live="polite"
            className="composer-answer-enter group relative mt-4 overflow-hidden rounded-[14px] border border-border bg-secondary/85 text-left"
          >
            {/* 4 Coastal Observatory ASCII corner reticles */}
            <span
              className="project-ascii-corner project-ascii-corner-tl pointer-events-none absolute left-2 top-1.5 z-10 select-none"
              aria-hidden="true"
            >
              +
            </span>
            <span
              className="project-ascii-corner project-ascii-corner-tr pointer-events-none absolute right-2 top-1.5 z-10 select-none"
              aria-hidden="true"
            >
              +
            </span>
            <span
              className="project-ascii-corner project-ascii-corner-bl pointer-events-none absolute bottom-1.5 left-2 z-10 select-none"
              aria-hidden="true"
            >
              +
            </span>
            <span
              className="project-ascii-corner project-ascii-corner-br pointer-events-none absolute bottom-1.5 right-2 z-10 select-none"
              aria-hidden="true"
            >
              +
            </span>

            {/* Bayer dot-mat ASCII signal header */}
            <div className="project-ascii-mat flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-2.5 text-[11px] font-mono">
              <span className="text-brand-ink tabular-nums">{signalText}</span>
              <span className="rounded-[6px] border border-border bg-background/85 px-2 py-0.5 text-muted-foreground">
                {shown.badge}
              </span>
            </div>

            {/* Choreographed proof body */}
            <div className="bg-background/95 px-6 py-4">
              <h3 className="text-sm font-bold tracking-[-0.01em] text-foreground">
                <span aria-hidden="true">{displayTitle}</span>
                <span className="sr-only">{shown.title}</span>
              </h3>
              <p className="composer-line-1 mt-1.5 max-w-[60ch] text-xs leading-[1.6] text-muted-foreground">
                {shown.summary}
              </p>
              <ul className="mt-3 space-y-1.5 text-xs leading-[1.55] text-foreground">
                {shown.bullets.map((b, idx) => (
                  <li
                    key={b}
                    className={`composer-line-${Math.min(idx + 2, 4)} flex gap-2`}
                  >
                    <span className="text-brand-ink shrink-0 font-mono" aria-hidden="true">
                      &gt;
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Footer action strip */}
            <div className="composer-line-4 flex items-center justify-between border-t border-border px-6 py-2.5">
              {shown.ctaHref.startsWith("/") ? (
                <Link href={shown.ctaHref} className="pencil-link text-xs">
                  {shown.ctaLabel}
                </Link>
              ) : (
                <a href={shown.ctaHref} className="pencil-link text-xs">
                  {shown.ctaLabel}
                </a>
              )}
              <button
                type="button"
                onClick={onDismiss}
                className="btn-press inline-flex min-h-7 items-center px-1.5 font-mono text-[11px] font-medium text-muted-foreground hover:text-foreground"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
