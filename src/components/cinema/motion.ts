export const clamp = (x: number): number => Math.min(1, Math.max(0, x))
export const expo = (x: number): number => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x))
export const smooth = (x: number): number => x * x * (3 - 2 * x)
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k

/** One frame of a critically damped spring, solved exactly (Drift's viewport.ts): it eases from rest and settles
 *  without overshoot at any frame rate, and a long step, as from a scrub, lands on the goal. */
export function spring(x: number, v: number, to: number, w: number, dt: number): [number, number] {
  const d = x - to
  const k = (v + w * d) * dt
  const e = Math.exp(-w * dt)
  return [to + (d + k) * e, (v - w * k) * e]
}

// Camera stiffness: a drift between shots, or a whip on a cut, which settles in about 0.3 s.
export const DRIFT = 3.4
export const WHIP = 16
export const WHIP_FOR = 0.35
// Motion blur grows with camera speed during a whip, in px of blur per px/s, up to BLUR_MAX.
const BLUR_PER = 1 / 900
const BLUR_MAX = 2

export function whipBlur(speed: number): string {
  const blur = Math.min(BLUR_MAX, speed * BLUR_PER)
  return blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : ""
}

export const escapeHtml = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c)
