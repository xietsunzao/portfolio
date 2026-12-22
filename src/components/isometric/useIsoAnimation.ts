"use client"

import { useTheme } from "next-themes"
import { useEffect, useRef, useState } from "react"

export interface IsoThemeState {
  hostRef: React.RefObject<HTMLDivElement | null>
  isDark: boolean
  reducedMotion: boolean
  entered: boolean
}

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
    if (reducedMotion) return

    let inView = false
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries[0]?.isIntersecting ?? false
        inView = hit
        el.classList.toggle("iso-still", !hit)
        if (hit) {
          setEntered((prev) => (prev ? prev : true))
        }
      },
      { threshold: 0.14 },
    )
    io.observe(el)

    let rafId = 0
    let lastNow = performance.now()
    const burstEnd = paused ? lastNow + 1400 : Infinity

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
      if (!paused) {
        simTimeRef.current += dt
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
