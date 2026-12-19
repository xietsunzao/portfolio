"use client"

import { useTheme } from "next-themes"
import { useEffect, useRef, useState } from "react"

export interface IsoThemeState {
  hostRef: React.RefObject<HTMLDivElement | null>
  isDark: boolean
  reducedMotion: boolean
}

/**
 * Pure 60fps direct-DOM requestAnimationFrame loop (ZERO React setState per frame!).
 * Automatically pauses offscreen (IntersectionObserver), pauses on hidden tabs,
 * and paints one clean settled frame under prefers-reduced-motion.
 */
export function useIsoAnimation(
  onFrame: (time: number, dt: number) => void,
  paused = false,
  initialTime = 0.85,
): IsoThemeState {
  const hostRef = useRef<HTMLDivElement>(null)
  const onFrameRef = useRef(onFrame)
  onFrameRef.current = onFrame

  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    setMounted(true)
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  useEffect(() => {
    const el = hostRef.current
    if (!el) return

    // Paint initial frame immediately so first paint is never empty
    onFrameRef.current(initialTime, 0)
    if (paused || reducedMotion) return

    let inView = true
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true
      },
      { threshold: 0.04 },
    )
    io.observe(el)

    let rafId = 0
    let lastNow = performance.now()
    let simTime = initialTime

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick)
      if (!inView || document.hidden) {
        lastNow = now
        return
      }
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000))
      lastNow = now
      simTime += dt
      onFrameRef.current(simTime, dt)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafId)
      io.disconnect()
    }
  }, [paused, reducedMotion, initialTime])

  const isDark = mounted ? resolvedTheme !== "light" : true
  return { hostRef, isDark, reducedMotion }
}
