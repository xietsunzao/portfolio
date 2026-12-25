export interface PlayerParts {
  readonly frame: HTMLElement
  readonly play: HTMLButtonElement
  readonly range: HTMLInputElement
  readonly out: HTMLOutputElement
}

/** One scrubbable clock for a scene that is a function of time. It plays once, when most of the frame is on screen,
 *  and never loops. Reduced motion starts on the last frame. Returns a teardown. */
export function mountPlayer(
  { frame, play, range, out }: PlayerParts,
  end: number,
  render: (t: number, dt: number) => void,
): () => void {
  let t = 0
  let playing = false
  let last = 0
  let raf = 0

  const show = (dt: number): void => {
    render(t, dt)
    range.value = String(Math.round((t / end) * 1000))
    out.textContent = `${t.toFixed(1)}s`
  }
  const label = (): void => {
    play.textContent = playing ? "Pause" : t >= end ? "Replay" : "Play"
  }
  function tick(ms: number): void {
    if (!playing) return
    const dt = Math.min(0.1, (ms - last) / 1000)
    t = Math.min(end, t + dt)
    last = ms
    show(dt)
    if (t >= end) {
      setPlaying(false)
      return
    }
    raf = requestAnimationFrame(tick)
  }
  function setPlaying(on: boolean): void {
    if (on && t >= end) t = 0
    playing = on
    label()
    cancelAnimationFrame(raf)
    if (on) {
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
  }
  // A scrub or resize lands everything, twice so the camera reads this frame's positions.
  const land = (): void => {
    show(9)
    show(9)
  }
  const onPlay = (): void => setPlaying(!playing)
  const onScrub = (): void => {
    setPlaying(false)
    t = (Number(range.value) / 1000) * end
    land()
    label()
  }
  play.addEventListener("click", onPlay)
  range.addEventListener("input", onScrub)
  const resize = new ResizeObserver(land)
  resize.observe(frame)

  let seen: IntersectionObserver | null = null
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    t = end
    land()
    label()
  } else {
    land()
    seen = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setPlaying(true)
          seen?.disconnect()
        }
      },
      { threshold: 0.5 },
    )
    seen.observe(frame)
  }

  return () => {
    cancelAnimationFrame(raf)
    seen?.disconnect()
    resize.disconnect()
    play.removeEventListener("click", onPlay)
    range.removeEventListener("input", onScrub)
  }
}
