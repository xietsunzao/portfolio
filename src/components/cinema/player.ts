import { escapeHtml } from "./motion"

export interface PlayerParts {
  readonly frame: HTMLElement
  readonly play: HTMLButtonElement
  readonly range: HTMLInputElement
  /** Holds the current chapter's name, which the scene writes. */
  readonly chapter: HTMLElement
}

/** Seconds one press of an arrow key moves. */
const KEY_STEP = 1

/** One scrubbable clock for a scene that is a function of time. It plays once, when most of the frame is on screen,
 *  waits while the frame is out of sight, and never loops. Reduced motion starts on the last frame. A pause
 *  renders once more with dt 0, so a scene can swap in its still picture. Returns a teardown. */
export function mountPlayer(
  { frame, play, range, chapter }: PlayerParts,
  end: number,
  render: (t: number, dt: number) => void,
): () => void {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const track = range.parentElement
  let t = still ? end : 0
  let playing = false
  /** The next time the frame is in sight, play without being asked. */
  let waiting = !still
  /** Playing when the drag began, so it goes on when the drag ends. */
  let held = false
  let last = 0
  let raf = 0

  const show = (dt: number): void => {
    render(t, dt)
    range.value = String(Math.round((t / end) * 1000))
    track?.style.setProperty("--p", String(t / end))
    const said = `${chapter.textContent ?? ""}, ${Math.floor(t)} of ${Math.round(end)} seconds`
    if (range.getAttribute("aria-valuetext") !== said) range.setAttribute("aria-valuetext", said)
  }
  const label = (): void => {
    const state = playing || held ? "pause" : t >= end ? "replay" : "play"
    play.dataset.state = state
    play.setAttribute("aria-label", state === "pause" ? "Pause" : state === "replay" ? "Replay" : "Play")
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
    } else show(0)
  }
  // A jump or resize lands everything, twice so the camera reads this frame's positions.
  const land = (): void => {
    show(9)
    show(9)
  }
  const onPlay = (): void => {
    waiting = false
    setPlaying(!playing)
  }
  const onScrub = (): void => {
    waiting = false
    held ||= playing
    t = (Number(range.value) / 1000) * end
    setPlaying(false)
    land()
  }
  const onRelease = (): void => {
    const go = held && t < end
    held = false
    if (go) setPlaying(true)
    else label()
  }
  const onKey = (e: KeyboardEvent): void => {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (!way) return
    e.preventDefault()
    waiting = false
    t = Math.min(end, Math.max(0, t + way * KEY_STEP))
    land()
    label()
  }
  frame.addEventListener("click", onPlay)
  play.addEventListener("click", onPlay)
  range.addEventListener("input", onScrub)
  range.addEventListener("change", onRelease)
  range.addEventListener("keydown", onKey)
  frame.style.cursor = "pointer"

  land()
  label()
  const resize = new ResizeObserver(land)
  resize.observe(frame)
  const seen = new IntersectionObserver(
    ([e]) => {
      if (!e) return
      if (waiting && e.intersectionRatio >= 0.5) {
        waiting = false
        setPlaying(true)
      } else if (playing && !e.isIntersecting) {
        setPlaying(false)
        waiting = true
      }
    },
    { threshold: [0, 0.5] },
  )
  seen.observe(frame)

  return () => {
    cancelAnimationFrame(raf)
    seen.disconnect()
    resize.disconnect()
    frame.removeEventListener("click", onPlay)
    play.removeEventListener("click", onPlay)
    range.removeEventListener("input", onScrub)
    range.removeEventListener("change", onRelease)
    range.removeEventListener("keydown", onKey)
  }
}

/** Writes the subtitle line, word by word, only when it changes. */
export function mountSubtitle(sub: HTMLElement): (said: string) => void {
  let now = ""
  return (said) => {
    if (said === now) return
    now = said
    sub.innerHTML = said
      .split(" ")
      .map((word, k) => `<span data-w style="--k:${k}">${escapeHtml(word)}</span>`)
      .join(" ")
  }
}
