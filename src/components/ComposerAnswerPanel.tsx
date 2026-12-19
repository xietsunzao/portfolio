"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"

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
  askedQuery: string
  source: ComposerAnswerSource
  loading: boolean
  cooldownSec: number
  runId: number
  onSubmitFollowUp: (nextQuery: string) => void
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
  askedQuery,
  source,
  loading,
  cooldownSec,
  runId,
  onSubmitFollowUp,
  onDismiss,
  onResolvingChange,
}: ComposerAnswerPanelProps): React.JSX.Element | null {
  const [displayTitle, setDisplayTitle] = useState<string>(answer?.title ?? "")
  const [signalText, setSignalText] = useState<string>(lockedLabel(source))
  const [followUp, setFollowUp] = useState<string>("")
  const followUpRef = useRef<HTMLInputElement>(null)

  const isOpen = loading || Boolean(answer)

  // Close sheet on Escape key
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

  if (!isOpen) return null

  const submitFollowUp = () => {
    const clean = followUp.trim()
    if (!clean || loading || cooldownSec > 0) return
    setFollowUp("")
    onSubmitFollowUp(clean)
  }

  return (
    <div
      className="composer-scrim fixed inset-0 z-50 flex items-center justify-center bg-background/60 p-4 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Engineering dossier answer"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onDismiss()
      }}
    >
      <div className="composer-sheet-enter group relative flex max-h-[min(560px,calc(100svh-48px))] w-full max-w-[660px] flex-col overflow-hidden rounded-[16px] border border-border bg-secondary text-left shadow-[0_24px_64px_rgba(0,0,0,0.34)]">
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
        <div className="project-ascii-mat flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-3 font-mono text-[11px]">
          <span className="text-brand-ink tabular-nums">{signalText}</span>
          <div className="flex items-center gap-2.5">
            <span className="rounded-[6px] border border-border bg-background/90 px-2 py-0.5 text-muted-foreground">
              {loading ? "Portfolio Dossier" : answer?.badge}
            </span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close dossier panel"
              className="btn-press inline-flex min-h-7 items-center rounded-[6px] px-1.5 font-mono text-[11px] font-medium text-muted-foreground hover:text-foreground"
            >
              {loading ? "Cancel" : "Esc"}
            </button>
          </div>
        </div>

        {/* Scrollable answer body (never stretches Hero or clips below viewport) */}
        <div
          key={loading ? "loading" : `ans-${runId}`}
          role="status"
          aria-live="polite"
          className="flex-1 overflow-y-auto overscroll-contain bg-background px-6 py-5"
        >
          {askedQuery && (
            <p className="mb-3 truncate border-b border-border/70 pb-2.5 font-mono text-[11.5px] text-muted-foreground">
              <span className="text-brand-ink mr-1.5" aria-hidden="true">
                &gt;
              </span>
              {askedQuery}
            </p>
          )}

          {loading ? (
            <p className="py-2 font-mono text-xs text-muted-foreground">
              Checking verified engineering dossier and scope guard...
            </p>
          ) : (
            answer && (
              <div className="composer-answer-enter">
                <h3 className="text-base font-bold tracking-[-0.015em] text-foreground">
                  <span aria-hidden="true">{displayTitle}</span>
                  <span className="sr-only">{answer.title}</span>
                </h3>
                <p className="composer-line-1 mt-2 max-w-[60ch] text-sm leading-[1.6] text-muted-foreground">
                  {answer.summary}
                </p>
                <ul className="mt-3.5 space-y-2 text-xs leading-[1.58] text-foreground">
                  {answer.bullets.map((b, idx) => (
                    <li
                      key={b}
                      className={`composer-line-${Math.min(idx + 2, 4)} flex gap-2.5`}
                    >
                      <span className="text-brand-ink shrink-0 font-mono" aria-hidden="true">
                        &gt;
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>

                <div className="composer-line-4 mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-3">
                  {answer.ctaHref.startsWith("/") ? (
                    <Link
                      href={answer.ctaHref}
                      onClick={onDismiss}
                      className="pencil-link text-xs"
                    >
                      {answer.ctaLabel}
                    </Link>
                  ) : (
                    <a
                      href={answer.ctaHref}
                      onClick={answer.ctaHref.startsWith("#") ? onDismiss : undefined}
                      target={answer.ctaHref.startsWith("http") ? "_blank" : undefined}
                      rel={answer.ctaHref.startsWith("http") ? "noreferrer" : undefined}
                      className="pencil-link text-xs"
                    >
                      {answer.ctaLabel}
                    </a>
                  )}
                  <span className="font-mono text-[11px] text-muted-foreground/75">
                    verified portfolio facts only
                  </span>
                </div>
              </div>
            )
          )}
        </div>

        {/* Compact follow-up bar inside sheet */}
        <div className="flex items-center gap-2 border-t border-border bg-secondary px-5 py-2.5">
          <span className="text-brand-ink shrink-0 font-mono text-xs" aria-hidden="true">
            &gt;
          </span>
          <input
            ref={followUpRef}
            type="text"
            maxLength={220}
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                submitFollowUp()
              }
            }}
            placeholder="Ask a follow-up about Jefri's projects, stack, or hiring..."
            aria-label="Ask a follow-up question"
            className="min-w-0 flex-1 bg-transparent py-1 text-xs text-foreground placeholder:text-muted-foreground/75 focus:outline-none"
          />
          <button
            type="button"
            disabled={loading || cooldownSec > 0 || !followUp.trim()}
            onClick={submitFollowUp}
            className="btn-press inline-flex min-h-7 shrink-0 items-center rounded-[7px] border border-border bg-background px-2.5 font-mono text-[11px] font-semibold text-foreground hover:border-foreground/35 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {cooldownSec > 0 ? `${cooldownSec}s` : loading ? "..." : "Ask"}
          </button>
        </div>
      </div>
    </div>
  )
}
