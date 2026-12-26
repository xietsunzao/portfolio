"use client"

import { useTheme } from "next-themes"
import { useEffect, useRef, useState } from "react"
import { buildUp } from "./isoMotion"

export interface IsoThemeState {
  hostRef: React.RefObject<HTMLDivElement | null>
  isDark: boolean
  reducedMotion: boolean
  entered: boolean
}

/** How much of a diagram has to be on screen before it builds up. */
const SEEN = 0.4

/**
 * Pure 60fps direct-DOM requestAnimationFrame loop (ZERO React setState per frame!).
 * Automatically pauses offscreen (IntersectionObserver), pauses on hidden tabs,
 * exposes `entered` once the stage scrolls into view so build-up waves play visibly on screen,
 * and paints one clean settled frame under prefers-reduced-motion.
 */
export function useIsoAnimation(
  onFrame: (time: number, dt: number) => void,
  paused = false,
  initialTime = 0.85,
  triggerKey?: string | number,
): IsoThemeState {
  const hostRef = useRef<HTMLDivElement>(null)
  const onFrameRef = useRef(onFrame)
  onFrameRef.current = onFrame
  const simTimeRef = useRef(initialTime)
  /** Still to be built up, building, or done. A diagram on screen when the page opens is left as it is. */
  const buildRef = useRef<{ startMs?: number; draw?: (ms: number) => boolean } | null>(null)

  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    setMounted(true)
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReducedMotion(mq.matches)
    if (mq.matches) setEntered(true)
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches)
      if (e.matches) setEntered(true)
    }
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  useEffect(() => {
    const el = hostRef.current
    if (!el) return

    // Paint initial frame immediately so first paint is never empty
    onFrameRef.current(simTimeRef.current, 0)
    // The state above still says false on the first run, so the page is asked directly.
    if (reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      buildRef.current?.draw?.(Infinity)
      buildRef.current = null
      el.classList.remove("iso-wait")
      return
    }

    if (!entered) {
      const { top, bottom } = el.getBoundingClientRect()
      const offScreen = top >= window.innerHeight || bottom <= 0
      buildRef.current = offScreen ? {} : null
      el.classList.toggle("iso-wait", offScreen)
    }

    let inView = false
    const io = new IntersectionObserver(
      (entries) => {
        const last = entries.at(-1)
        inView = last?.isIntersecting ?? false
        el.classList.toggle("iso-still", !inView)
        if (last && last.intersectionRatio >= SEEN) {
          setEntered(true)
        }
      },
      { threshold: [0.14, SEEN] },
    )
    io.observe(el)

    let rafId = 0
    let lastNow = performance.now()
    const burstEnd = paused ? lastNow + 2800 : Infinity

    const tick = (now: number) => {
      if (paused && now > burstEnd) {
        onFrameRef.current(simTimeRef.current, 0)
        return
      }
      rafId = requestAnimationFrame(tick)
      if (!inView || document.hidden) {
        lastNow = now
        return
      }
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000))
      lastNow = now
      if (!paused && entered) {
        simTimeRef.current += dt
      }
      const build = buildRef.current
      if (build && entered) {
        build.draw ??= buildUp(el)
        build.startMs ??= now
        if (build.draw(now - build.startMs)) buildRef.current = null
        // The attributes hide what has not dropped yet, so the class that hid everything can go.
        el.classList.remove("iso-wait")
      }
      onFrameRef.current(simTimeRef.current, dt)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafId)
      io.disconnect()
    }
  }, [paused, reducedMotion, triggerKey, entered])

  const isDark = mounted ? resolvedTheme !== "light" : true
  return { hostRef, isDark, reducedMotion, entered }
}
