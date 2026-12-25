import { Geist, Inter, Plus_Jakarta_Sans } from "next/font/google"
import type { CSSProperties } from "react"
import type { Mode } from "./sessions"

// Not preloaded: a face is fetched only when the window uses it.
const inter = Inter({ subsets: ["latin"], preload: false })
const geist = Geist({ subsets: ["latin"], preload: false })
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], preload: false })

export const FONTS = [
  { name: "Inter", stack: inter.style.fontFamily },
  { name: "Geist", stack: geist.style.fontFamily },
  { name: "Plus Jakarta Sans", stack: jakarta.style.fontFamily },
  { name: "System UI", stack: "system-ui, sans-serif" },
] as const

export const EFFORTS = ["Off", "Low", "Medium", "High", "Extra High"] as const
export type Effort = (typeof EFFORTS)[number]

export const MODES: readonly { mode: Mode; name: string; detail: string }[] = [
  { mode: "Manual", name: "Manual", detail: "Asks for every command and file edit" },
  { mode: "Auto", name: "Auto", detail: "Automatic, asks on sensitive commands" },
  { mode: "Bypass", name: "Bypass permissions", detail: "Runs everything without confirmation" },
]

export interface Model {
  /** The sample sessions name their model by this id. */
  id: string
  name: string
  url: string
  modelId: string
  /** Context window in tokens. */
  context: number
}

export const MODELS: readonly Model[] = [
  {
    id: "DeepSeek V4.1 Flash",
    name: "DeepSeek V4.1 Flash",
    url: "https://api.deepseek.com/v1",
    modelId: "deepseek-v4.1-flash",
    context: 123_000,
  },
  { id: "GLM-5.2", name: "GLM-5.2", url: "https://api.z.ai/api/paas/v4", modelId: "glm-5.2", context: 200_000 },
  { id: "GLM-5.3", name: "GLM-5.3", url: "https://api.z.ai/api/paas/v4", modelId: "glm-5.3", context: 200_000 },
  {
    id: "Qwen3 Coder (local)",
    name: "Qwen3 Coder (local)",
    url: "http://localhost:11434/v1",
    modelId: "qwen3-coder:30b",
    context: 128_000,
  },
]

export interface Palette {
  background: string
  foreground: string
  accent: string
}
export type Shade = "dark" | "light"

/** tukang's own presets. The first of each shade is the default. */
export const PRESETS: Record<Shade, readonly [Preset, ...Preset[]]> = {
  dark: [
    { name: "Default Dark", background: "#0a0a0c", foreground: "#ededf0", accent: "#5893f8" },
    { name: "Pitch OLED", background: "#050507", foreground: "#f4f4f6", accent: "#5893f8" },
    { name: "Graphite Slate", background: "#121318", foreground: "#e6e8ee", accent: "#38bdf8" },
    { name: "Midnight Ink", background: "#0b0f17", foreground: "#ebf0f7", accent: "#60a5fa" },
  ],
  light: [
    { name: "Paper Crisp", background: "#f7f8fa", foreground: "#14161b", accent: "#2259d4" },
    { name: "Warm Stone", background: "#f6f4f0", foreground: "#1c1917", accent: "#2259d4" },
    { name: "Cool Mist", background: "#f1f5f9", foreground: "#0f172a", accent: "#1b48b2" },
  ],
}
interface Preset extends Palette {
  name: string
}

export interface Look {
  theme: "system" | Shade
  strong: boolean
  font: string
  size: number
  verbose: boolean
  dark: Palette
  light: Palette
}

export const DEFAULT_LOOK: Look = {
  theme: "dark",
  strong: false,
  font: "Inter",
  size: 14,
  verbose: false,
  dark: PRESETS.dark[0],
  light: PRESETS.light[0],
}

/**
 * The font, the scale and every colour that differs per theme. These are inline because the CSS build rewrites
 * light-dark() in stylesheets into a form that ignores a color-scheme set here.
 */
export function styleOf({ theme, strong, font, size, dark, light }: Look): CSSProperties {
  const vars: Record<`--${string}`, string | number> = {
    "--ground": `light-dark(${light.background}, ${dark.background})`,
    "--ink": `light-dark(${light.foreground}, ${dark.foreground})`,
    "--action": `light-dark(${light.accent}, ${dark.accent})`,
    "--on-action": "light-dark(#f4f6fa, #090b10)",
    "--surface": `light-dark(#fcfcfd, color-mix(in srgb, ${dark.background}, ${dark.foreground} 3.8%))`,
    "--soft": strong ? "light-dark(#262b36, #c9c9d4)" : "light-dark(#434957, #a3a3ae)",
    // A step stronger than tukang's own, so small text passes AA here.
    "--muted": strong ? "light-dark(#454d5e, #a9a9b6)" : "light-dark(#5b6373, #8b8b98)",
    "--amber": "light-dark(#b86d09, #e8a33d)",
    "--good": "light-dark(#0a7651, #34d399)",
    "--bad": "light-dark(#c9323f, #f87171)",
    "--zoom": size / 14,
  }
  return {
    ...vars,
    colorScheme: theme === "system" ? "light dark" : theme,
    fontFamily: FONTS.find((f) => f.name === font)?.stack,
  }
}
