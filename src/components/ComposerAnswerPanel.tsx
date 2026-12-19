"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

export type ComposerAnswerSource = "local" | "llm" | "cache" | "guard" | "rate_limited"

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
  source: ComposerAnswerSource
  loading: boolean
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

function buildSweepBar(head: number, suffix: string): string {
  let bar = ""
  for (let i = 0; i < SIGNAL_CELLS; i++) {
    if (i === head) bar += "+"
    else if (Math.abs(i - head) === 1) bar += ":"
    else bar += "."
  }
  return `${bar} ${suffix}`
}

function lockedLabel(source: ComposerAnswerSource): string {
  switch (source) {
    case "llm":
      return "+ verified brief"
    case "cache":
      return "+ cached brief"
    case "guard":
      return "+ scope guard"
    case "rate_limited":
      return "+ cooldown active"
    default:
      return "+ instant brief"
  }
}

export function ComposerAnswerPanel({
  answer,
  source,
  loading,
  runId,
  onDismiss,
  onResolvingChange,
}: ComposerAnswerPanelProps): React.JSX.Element {
  const [renderedAnswer, setRenderedAnswer] = useState<ComposerPromptAnswer | null>(answer)
  const [displayTitle, setDisplayTitle] = useState<string>(answer?.title ?? "")
  const [signalText, setSignalText] = useState<string>(lockedLabel(source))

  const isOpen = loading || Boolean(answer)

  useEffect(() => {
    if (answer) {
      setRenderedAnswer(answer)
      return
    }
    if (loading) return
    const timer = window.setTimeout(() => setRenderedAnswer(null), 240)
    return () => window.clearTimeout(timer)
  }, [answer, loading])

  // Escape collapses back to idle Hero cleanly
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        onDismiss()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isOpen, onDismiss])

  // Live ASCII signal sweep while resolving server query (no provider/model branding)
  useEffect(() => {
    if (!loading) return

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    onResolvingChange?.(true)
    if (reduced) {
      setSignalText("+ tracing dossier")
      return () => onResolvingChange?.(false)
    }

    let step = 0
    setSignalText(buildSweepBar(0, "tracing dossier"))
    const id = window.setInterval(() => {
      step = (step + 1) % (SIGNAL_CELLS * 2 - 2)
      const head = step < SIGNAL_CELLS ? step : SIGNAL_CELLS * 2 - 2 - step
      setSignalText(buildSweepBar(head, "tracing dossier"))
    }, 68)

    return () => {
      window.clearInterval(id)
      onResolvingChange?.(false)
    }
  }, [loading, onResolvingChange])

  // One-shot 240ms deterministic ASCII title lock-in once answer arrives
  useEffect(() => {
    if (loading || !answer) {
      if (!loading) onResolvingChange?.(false)
      return
    }

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const settledText = lockedLabel(source)

    if (reduced) {
      setDisplayTitle(answer.title)
      setSignalText(settledText)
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
      const eased = 1 - Math.pow(1 - raw, 3)
      frame += 1

      if (raw >= 1) {
        setDisplayTitle(answer.title)
        setSignalText(settledText)
        onResolvingChange?.(false)
        return
      }

      setDisplayTitle(scrambleTitle(answer.title, eased, frame))
      setSignalText(buildSweepBar(Math.floor(raw * SIGNAL_CELLS), "locking"))
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
      onResolvingChange?.(false)
    }
  }, [answer, source, loading, runId, onResolvingChange])

  const shown = answer ?? renderedAnswer

  return (
    <div className="composer-drawer" data-open={isOpen} aria-hidden={!isOpen}>
      <div className="overflow-hidden">
        {(loading || shown) && (
          <div
            key={loading ? "loading" : `ans-${runId}`}
            role="status"
            aria-live="polite"
            className="composer-answer-enter group relative mt-3 overflow-hidden rounded-[12px] border border-border bg-secondary/85 text-left"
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
            <div className="project-ascii-mat flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-2 font-mono text-[11px]">
              <span className="text-brand-ink tabular-nums">{signalText}</span>
              <div className="flex items-center gap-2.5">
                <span className="rounded-[6px] border border-border bg-background/90 px-2 py-0.5 text-muted-foreground">
                  {loading ? "Portfolio Dossier" : shown?.badge}
                </span>
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label="Close answer"
                  className="btn-press inline-flex min-h-6 items-center px-1 font-mono text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  {loading ? "Cancel" : "Close"}
                </button>
              </div>
            </div>

            {/* Scroll-capped body so Hero NEVER stretches vertically */}
            {loading ? (
              <div className="bg-background/95 px-6 py-4">
                <p className="font-mono text-xs text-muted-foreground">
                  <span className="text-brand-ink mr-2" aria-hidden="true">
                    &gt;
                  </span>
                  Checking verified engineering dossier and scope guard...
                </p>
              </div>
            ) : (
              shown && (
                <div className="max-h-[min(215px,calc(100svh-430px))] overflow-y-auto overscroll-contain bg-background/95 px-6 py-3.5 sm:max-h-[min(245px,calc(100svh-395px))]">
                  <h3 className="text-sm font-bold tracking-[-0.01em] text-foreground">
                    <span aria-hidden="true">{displayTitle}</span>
                    <span className="sr-only">{shown.title}</span>
                  </h3>
                  <p className="composer-line-1 mt-1 max-w-[60ch] text-xs leading-[1.58] text-muted-foreground">
                    {shown.summary}
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-[1.52] text-foreground">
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
              )
            )}

            {/* Footer action strip */}
            <div className="composer-line-4 flex items-center justify-between border-t border-border px-6 py-2">
              {loading ? (
                <span className="font-mono text-[11px] text-muted-foreground/80">
                  verified portfolio facts only
                </span>
              ) : (
                shown &&
                (shown.ctaHref.startsWith("/") ? (
                  <Link href={shown.ctaHref} className="pencil-link text-xs">
                    {shown.ctaLabel}
                  </Link>
                ) : (
                  <a
                    href={shown.ctaHref}
                    target={shown.ctaHref.startsWith("http") ? "_blank" : undefined}
                    rel={shown.ctaHref.startsWith("http") ? "noreferrer" : undefined}
                    className="pencil-link text-xs"
                  >
                    {shown.ctaLabel}
                  </a>
                ))
              )}
              <span className="font-mono text-[10.5px] text-muted-foreground/70">
                {loading ? "Esc to cancel" : "Esc to reset"}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
