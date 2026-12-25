// The film's engine. The component renders every line, card and block once; this runs one scrubbable clock over them
// and writes transforms straight to the DOM, so a frame costs no React render.
import { clamp, DRIFT, escapeHtml, expo, mix, smooth, spring, WHIP, WHIP_FOR, whipBlur } from "../../cinema/motion"
import { mountPlayer } from "../../cinema/player"
import {
  ASK,
  CAPTIONS,
  CHAPTER_AT,
  CHAPTERS,
  type ContextRun,
  DIALOG_OUT,
  DRAFTS,
  END,
  ITEMS,
  OFFLINE,
  RETRIES,
  STAGES,
  WINDOW,
} from "./story"

/** The scene's own size in px. The camera scales it into the frame. */
export const WORLD = { w: 1080, h: 720 } as const
/** Where the context column stands: its left edge, floor, width and full height. */
export const COLUMN = { x: 736, floor: 676, w: 190, h: 540 } as const
const DISK = { x: 980, floor: 676 } as const
const PX_PER_TOKEN = COLUMN.h / WINDOW

type View = readonly [x: number, y: number, w: number, h: number]
const WIDE: View = [0, 0, WORLD.w, WORLD.h]
const CONTEXT: View = [700, 34, 380, 662]
/** The filled part of the column and the disk beside it. */
const PILE: View = [360, 206, 720, 480]
const PILE_NARROW: View = [716, 330, 364, 360]
/** The column from its compaction line down. */
const FULL: View = [240, 130, 840, 560]

interface Shot {
  readonly at: number
  /** A fixed view, a part of the window, or the id of the conversation item to keep in the middle. */
  readonly on: View | string
  /** The view on a phone, where the wide one would be too small to read. */
  readonly narrow?: View | string
  readonly pace?: number
  readonly whip?: true
}

const SHOTS: readonly Shot[] = [
  { at: 0, on: WIDE, narrow: "window" },
  { at: 0.5, on: "dialog", pace: 5 },
  { at: 4.2, on: "composer", pace: 6 },
  { at: 7.3, on: "log", pace: 6 },
  { at: 9.7, on: WIDE, narrow: PILE_NARROW, pace: 5 },
  { at: 13, on: "s1", pace: 5 },
  { at: 15.6, on: "edit", pace: 5 },
  { at: 17.3, on: "ask", whip: true },
  { at: 20.3, on: "kill", pace: 6 },
  { at: 21.8, on: "retry", whip: true },
  { at: 27.2, on: "next", pace: 5 },
  { at: 28.5, on: PILE, narrow: PILE_NARROW, pace: 7 },
  { at: 30.4, on: WIDE, narrow: CONTEXT, pace: 6 },
  { at: 33.9, on: "s2", pace: 6 },
  { at: 36.1, on: "composer", pace: 6 },
  { at: 37.9, on: FULL, narrow: CONTEXT, whip: true },
  { at: 40.7, on: "compacted", pace: 6 },
  { at: 43.9, on: "s3", pace: 5 },
  { at: 46, on: WIDE, narrow: "window" },
]
/** Shots that follow the chat show the window's full width and at least this much height. */
const CHAT_SHOT_H = 330

const TYPE_FOR = 2
const FLIGHT = 0.55
const CAPTION_FOR = 6

const kilo = (n: number): string => `${(n / 1000).toFixed(1)}K`

/** Puts the film on the stage. `root` holds the frame and the controls. Returns a teardown. */
export function mountTukangFilm(root: HTMLElement, run: ContextRun): () => void {
  const q = <T extends Element = HTMLElement>(sel: string): T => root.querySelector(sel) as T
  const qa = <T extends Element = HTMLElement>(sel: string): T[] => Array.from(root.querySelectorAll<T>(sel))

  const frame = q("[data-frame]")
  const cam = q("[data-cam]")
  const app = q("[data-app]")
  const chat = q("[data-chat]")
  const dialog = q("[data-dialog]")
  const hostChip = q("[data-host]")
  const stages = qa("[data-stage]")
  const draft = q("[data-draft]")
  const pointer = q("[data-pointer]")
  const ring = q("[data-ring]")
  const full = q("[data-full]")
  const sum = q("[data-sum]")
  const sub = q("[data-sub]")
  const chapter = q("[data-chapter]")
  const lines = qa("[data-line]")
  qa("[data-tick]").forEach((el, k) => el.style.setProperty("--at", String((CHAPTER_AT[k + 1] ?? 0) / END)))

  // Offsets are at the scene's own size: they ignore the camera's transform.
  const at0 = (el: HTMLElement, within: HTMLElement): { x: number; y: number } => {
    let x = 0
    let y = 0
    for (let n: HTMLElement | null = el; n && n !== within; n = n.offsetParent as HTMLElement | null) {
      x += n.offsetLeft
      y += n.offsetTop
    }
    return { x, y }
  }
  const world = q("[data-world]")
  const items = qa("[data-item]").map((el, k) => {
    const item = ITEMS[k] as (typeof ITEMS)[number]
    return { el, item, h: 0, gap: Number(el.dataset.gap), y: 0, shown: 0 }
  })
  const byId = new Map(items.map((i) => [i.item.id, i]))
  const askItem = byId.get("ask")
  const submit = askItem?.el.querySelector<HTMLElement>("[type=submit]")

  const blocks = run.blocks.map((block, k) => ({
    block,
    el: qa("[data-block]")[k] as HTMLElement,
    label: qa("[data-block-label]")[k] as HTMLElement,
    chip: qa("[data-chip]")[k] as HTMLElement,
    file: qa("[data-file]")[k] as HTMLElement,
  }))
  const files = run.blocks.filter((b) => b.maskedAt !== undefined)

  const camera = { x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 1 }
  let scroll = 0
  let vScroll = 0
  let caption = ""
  let shotShown: Shot | undefined

  const text = (el: Element, value: string): void => {
    if (el.textContent !== value) el.textContent = value
  }

  function render(t: number, dt: number): void {
    const w = frame.clientWidth
    const h = frame.clientHeight
    // Read before anything is written, and every frame, since a late web font changes the heights.
    for (const it of items) it.h = it.el.offsetHeight
    const chatAt = at0(chat, world)
    const chipAt = at0(hostChip, world)
    const dialogAt = at0(dialog, world)

    // Connect: the dialog checks off its stages, then shrinks into the host chip at the top of the window.
    stages.forEach((el, k) => {
      const done = STAGES[k]?.done ?? 0
      const before = k === 0 ? 0.4 : (STAGES[k - 1]?.done ?? 0)
      el.dataset.state = t >= done ? "done" : t >= before ? "live" : "next"
    })
    const into = smooth(clamp((t - DIALOG_OUT) / 0.55))
    dialog.style.visibility = into < 1 ? "" : "hidden"
    dialog.style.opacity = String(1 - clamp((into - 0.6) / 0.4))
    dialog.style.transform = `translate(${mix(0, chipAt.x - dialogAt.x, into)}px, ${mix(0, chipAt.y - dialogAt.y, into)}px) scale(${mix(1, 0.18, into)})`
    hostChip.style.opacity = String(clamp((into - 0.7) / 0.3))

    // Composer: the draft types itself, and the place chips go once the chat has started, as in the app.
    const typing = DRAFTS.find((d) => t >= d.at && t < d.sent)
    app.dataset.sent = String(t >= DRAFTS[0].sent)
    draft.dataset.empty = String(!typing)
    const typed = typing ? typing.text.slice(0, Math.ceil(typing.text.length * clamp((t - typing.at) / Math.min(TYPE_FOR, typing.sent - typing.at - 0.3)))) : ""
    text(draft, typing ? typed : "What should tukang do in report-jobs?")

    // Conversation: every item has a height of its own, and folding one closes the gap over it.
    const blurred = clamp((t - OFFLINE[0]) / 0.3) * (1 - clamp((t - OFFLINE[1]) / 0.4))
    let y = 4
    for (const it of items) {
      const { item, el } = it
      const come = expo(clamp((t - item.at) / 0.4))
      const go = item.out === undefined ? 0 : smooth(clamp((t - item.out) / 0.3))
      const shown = come * (1 - go)
      it.shown = shown
      el.style.visibility = shown > 0.001 ? "" : "hidden"
      y += it.gap * shown
      it.y = y
      y += it.h * shown
      el.style.opacity = String(shown)
      el.style.clipPath = go > 0 ? `inset(0 0 ${(1 - shown) * 100}% 0)` : ""
      el.style.filter = blurred > 0 && item.kind !== "retry" ? `blur(${(blurred * 2.5).toFixed(2)}px)` : ""
      if (shown <= 0.001) continue
      if (item.kind === "tool" || item.kind === "head") el.dataset.live = String(t < item.end)
      if (item.kind === "head") {
        const seconds = Math.max(1, Math.round(Math.min(t, item.end) - item.at))
        text(el.querySelector("[data-seconds]") as Element, `${seconds}s`)
      }
      if (item.kind === "terminal") {
        const rows = el.querySelectorAll<HTMLElement>("[data-row]")
        const from = item.at + (item.end - item.at) / 3
        rows.forEach((row, k) => (row.style.visibility = t >= mix(from, item.end, k / rows.length) ? "" : "hidden"))
      }
      if (item.kind === "say") {
        const said = Math.ceil(item.text.length * clamp((t - item.at) / (item.end - item.at)))
        // The rest is there but unseen, so the lines never rewrap.
        text(el.querySelector("[data-said]") as Element, item.text.slice(0, said))
        text(el.querySelector("[data-rest]") as Element, item.text.slice(said))
      }
      if (item.kind === "retry") {
        const r = RETRIES.findLast((x) => t >= x.at) ?? RETRIES[0]
        const left = Math.ceil(r.wait * (1 - clamp((t - r.at) / (r.until - r.at))))
        el.dataset.probing = String(t >= r.until)
        text(el.querySelector("[data-left]") as Element, `${Math.max(1, left)}s`)
        el.querySelectorAll("[data-attempt]").forEach((a) => text(a, `(attempt ${r.attempt}/9)`))
      }
    }
    ;[scroll, vScroll] = spring(scroll, vScroll, Math.max(0, y + 16 - chat.clientHeight), 9, dt)
    for (const it of items) it.el.style.transform = `translateY(${it.y - scroll + (1 - it.shown) * (it.item.out !== undefined && t >= it.item.out ? 0 : 10)}px)`

    // Context: each result flies from its line to the top of the column and becomes a block as tall as its tokens.
    let floor = 0
    let used = 0
    for (const { block, el, label, chip } of blocks) {
      let tokens = 0
      block.keys.forEach((key, k) => {
        const lands = k === 0 && block.kind !== "base" ? key.at + FLIGHT * 0.8 : key.at
        tokens = mix(tokens, key.tokens, key.at === 0 ? 1 : expo(clamp((t - lands) / 0.55)))
      })
      const px = tokens * PX_PER_TOKEN
      el.style.transform = `translateY(${-floor}px) scaleY(${px / COLUMN.h})`
      label.style.transform = `translateY(${-floor - px / 2}px)`
      label.style.opacity = String(clamp((px - 13) / 5))
      const k = block.kind === "base" ? 1 : clamp((t - (block.keys[0]?.at ?? 0)) / FLIGHT)
      const source = byId.get(block.id)
      chip.style.visibility = source && k > 0 && k < 1 ? "" : "hidden"
      if (source && k > 0 && k < 1) {
        const e = smooth(k)
        const x0 = chatAt.x + 200
        const y0 = chatAt.y + source.y - scroll + 14
        const x1 = COLUMN.x + COLUMN.w / 2
        const y1 = COLUMN.floor - floor - px
        chip.style.transform = `translate(${mix(x0, x1, e)}px, ${mix(y0, y1, e) - Math.sin(Math.PI * e) * 60}px)`
      }
      floor += px
      used += tokens
    }
    const share = used / WINDOW
    text(full, `${Math.round(share * 100)}%`)
    text(sum, `${kilo(used)} / ${WINDOW / 1000}K`)
    lines.forEach((el) => (el.dataset.over = String(share > Number(el.dataset.line))))

    // Old results leave the column as files and pile up on the disk.
    for (const { block, file } of blocks) {
      if (block.maskedAt === undefined) {
        file.style.visibility = "hidden"
        continue
      }
      const n = files.indexOf(block)
      const e = smooth(clamp((t - block.maskedAt - (n % 3) * 0.14) / 0.7))
      file.style.visibility = e > 0 ? "" : "hidden"
      const x = mix(COLUMN.x + 40, DISK.x, e)
      const top = mix(COLUMN.floor - 200 - n * 40, DISK.floor - 28 - n * 34, e)
      file.style.transform = `translate(${x}px, ${top - Math.sin(Math.PI * e) * 50}px) scale(${mix(1.25, 1, e)})`
      file.style.opacity = String(clamp(e / 0.15))
    }

    // Ask: the pointer comes in, settles on Submit and presses it.
    if (askItem && submit) {
      const submitAt = at0(submit, askItem.el)
      const move = smooth(clamp((t - ASK.at - 1.1) / 1.2))
      const seen = clamp((t - ASK.at - 0.8) / 0.3) * (1 - clamp((t - ASK.press - 0.1) / 0.25))
      const x = chatAt.x + askItem.el.offsetLeft + submitAt.x + submit.offsetWidth / 2
      const yy = chatAt.y + askItem.y - scroll + submitAt.y + submit.offsetHeight / 2
      const press = clamp((t - ASK.press + 0.12) / 0.4)
      pointer.style.visibility = seen > 0 ? "" : "hidden"
      pointer.style.opacity = String(seen)
      pointer.style.transform = `translate(${mix(x - 170, x, move)}px, ${mix(yy - 150, yy, move)}px) scale(${press > 0 && press < 0.5 ? 0.86 : 1})`
      ring.style.visibility = press > 0 && press < 1 ? "" : "hidden"
      ring.style.transform = `translate(${x}px, ${yy}px) scale(${mix(0.4, 1.6, expo(press))})`
      ring.style.opacity = String(0.9 * (1 - press))
    }

    // Camera: spring toward the shot chosen last frame, then aim at this frame's.
    const shot = SHOTS.findLast((s) => t >= s.at) ?? SHOTS[0]
    const whip = shotShown?.whip && t < shotShown.at + WHIP_FOR
    const stiff = whip ? WHIP : (shotShown?.pace ?? DRIFT)
    ;[camera.z, camera.vz] = spring(camera.z, camera.vz, camera.tz, stiff, dt)
    ;[camera.x, camera.vx] = spring(camera.x, camera.vx, camera.tx, stiff, dt)
    ;[camera.y, camera.vy] = spring(camera.y, camera.vy, camera.ty, stiff, dt)
    cam.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.z})`
    cam.style.filter = whip ? whipBlur(Math.hypot(camera.vx, camera.vy, camera.vz * w * 0.5)) : ""
    shotShown = shot
    // The stylesheet narrows the window on a phone, so its text stays readable there.
    const left = app.offsetLeft - 10
    const wide = app.offsetWidth + 20
    const on = (wide < 600 ? (shot?.narrow ?? shot?.on) : shot?.on) ?? WIDE
    let view: View
    if (on === "window") view = [left, 30, wide, 660]
    else if (on === "dialog") view = [app.offsetLeft + dialog.offsetLeft - 30, 170, dialog.offsetWidth + 60, 300]
    else if (on === "composer") view = [left, 390, wide, 310]
    else if (typeof on === "string") {
      const it = byId.get(on)
      const mid = chatAt.y + (it ? it.y - scroll + it.h / 2 : 0)
      const tall = Math.max(CHAT_SHOT_H, (it?.h ?? 0) + 40, (wide * h) / w)
      view = [left, Math.max(30, Math.min(690 - tall, mid - tall / 2)), wide, tall]
    } else view = on
    const [vx, vy, vw, vh] = view
    camera.tz = Math.min(w / vw, h / vh)
    camera.tx = w / 2 - (vx + vw / 2) * camera.tz
    camera.ty = h / 2 - (vy + vh / 2) * camera.tz

    text(chapter, CHAPTERS[CHAPTER_AT.filter((m) => t >= m).length - 1] ?? "")
    const last = run.compacted
    const captions = [...CAPTIONS, [41.2, `${Math.round(last.before / 1000)}K tokens became ${Math.round(last.after / 1000)}K, and the session goes on.`] as const]
    const said = captions.findLast(([at]) => t >= at && t < at + CAPTION_FOR)?.[1] ?? ""
    if (said !== caption) {
      caption = said
      sub.innerHTML = said
        .split(" ")
        .map((word, k) => `<span data-w style="--k:${k}">${escapeHtml(word)}</span>`)
        .join(" ")
    }
  }

  return mountPlayer({ frame, play: q("[data-play]"), range: q("[data-range]"), out: q("[data-out]") }, END, render)
}
