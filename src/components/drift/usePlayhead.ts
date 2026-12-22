"use client"

import { type RefObject, useCallback, useEffect, useRef, useState } from "react"

export interface Playhead {
  hostRef: RefObject<HTMLDivElement | null>
  step: number
  playing: boolean
  toggle: () => void
}

/**
 * Steps 0 to count - 1 on a timer and loops, only while the host is on screen.
 * Under prefers-reduced-motion it rests on the last step until the reader presses play.
 */
export function usePlayhead(count: number, stepMs: number, holdMs: number): Playhead {
  const hostRef = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPlaying(false)
      setStep(count - 1)
    }
    const host = hostRef.current
    if (!host) return
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry?.isIntersecting ?? false),
      { threshold: 0.25 },
    )
    observer.observe(host)
    return () => observer.disconnect()
  }, [count])

  useEffect(() => {
    if (!playing || !visible) return
    const last = step === count - 1
    const timer = window.setTimeout(() => setStep(last ? 0 : step + 1), last ? holdMs : stepMs)
    return () => window.clearTimeout(timer)
  }, [playing, visible, step, count, stepMs, holdMs])

  const toggle = useCallback(() => setPlaying((p) => !p), [])

  return { hostRef, step, playing, toggle }
}
