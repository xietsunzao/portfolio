---
name: Jefri Maruli
description: Portfolio of a backend-strong full-stack engineer, pairing bespoke 16-bit warm coastal scenes and a live ASCII sky with crisp engineering architecture views.
colors:
  paper: "oklch(0.972 0.008 90)"
  ink: "oklch(0.235 0.008 85)"
  graphite: "oklch(0.46 0.01 85)"
  hairline: "oklch(0.855 0.01 88)"
  wash: "oklch(0.945 0.009 88)"
  vermilion: "oklch(0.59 0.18 35)"
  vermilion-ink: "oklch(0.48 0.17 34)"
  ground-dark: "oklch(0.195 0.005 85)"
  ink-dark: "oklch(0.935 0.008 90)"
  graphite-dark: "oklch(0.71 0.01 85)"
  hairline-dark: "oklch(0.305 0.006 85)"
  wash-dark: "oklch(0.232 0.005 85)"
  vermilion-dark: "oklch(0.68 0.17 36)"
  vermilion-ink-dark: "oklch(0.72 0.16 36)"
typography:
  hero:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(2.55rem, 5.6vw, 4.9rem)"
    fontWeight: 700
    lineHeight: 1.01
    letterSpacing: "-0.038em"
  display:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(2.15rem, 4.4vw, 3.6rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3vw, 2.45rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "normal"
  ui:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  label:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "normal"
  mono:
    fontFamily: "Martian Mono, ui-monospace, monospace"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "normal"
  micro:
    fontFamily: "Martian Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "normal"
rounded:
  pill: "9999px"
  card: "16px"
  composer: "20px"
  inner: "12px"
spacing:
  gutter: "clamp(20px, 4vw, 32px)"
  maxColumn: "1152px"
  section: "80px"
---

# Design System: Jefri Maruli

## 1. Overview

**Creative North Star: "Coastal Observatory & Live Systems Proof"**

The portfolio pairs a serene, atmospheric 16-bit coastal pixel-art world rendered strictly in our Warm Charcoal Dark (`#161513`) and Warm Paper Light (`#f7f5f0`) palette with a live transparent Canvas 2D ASCII sky (`AsciiSkyOverlay.tsx`) and real interactive engineering proof underneath.

Two distinct bespoke pixel-art landscapes anchor the vertical journey so top and bottom horizons never repeat:
- **Opening Hero (`public/scenes/observatory-dark.jpg`, `observatory-light.jpg`):** Coastal cliff observatory overlooking calm sea with a vermilion dome band and radio mast.
- **Closing Banner & 404 (`public/scenes/pier-dark.jpg`, `pier-light.jpg`):** Quiet volcanic shore and timber harbor pier lit by warm vermilion-amber lantern posts.

Below the hero, every section aligns to a single `1152px` (`72rem`) column rail, separating interactive telemetry diagrams, real code snippets, project cards, career record, and hiring FAQ with calm whitespace and hairline rules.

## 2. Colors

Warm Charcoal Dark is the default experience, with an instant zero-flash `Paper` / `Dark` pill toggle powered by `next-themes`. Values live in `src/app/globals.css` as bare OKLCH triplets wrapped by `tailwind.config.ts`.

### Accent
- **Vermilion (`--brand` / `--ring`):** `oklch(0.59 0.18 35)` light / `oklch(0.68 0.17 36)` dark. Used strictly for marks, telemetry flow lines, status dots, focus rings, link underlines, and ASCII comet sparks.
- **Vermilion Ink (`--brand-ink` / `.text-brand-ink`):** `oklch(0.48 0.17 34)` light (`>=5.3:1` on Paper) / `oklch(0.72 0.16 36)` dark (`>=6.8:1` on Charcoal). Used whenever vermilion carries small text labels so both themes clear WCAG AA `4.5:1`.

### Neutrals
- **Ground (`--background`, `--card`):** Warm Paper `oklch(0.972 0.008 90)` / Warm Charcoal `oklch(0.195 0.005 85)`.
- **Surface (`--secondary`, `--muted`, `--accent`):** Warm Stone `oklch(0.945 0.009 88)` / Charcoal Surface `oklch(0.232 0.005 85)`.
- **Band (`--band` / `.surface-band`):** Subtle alternating editorial section wash (`0.954` light / `0.212` dark).
- **Ink (`--foreground`, `--primary`):** `oklch(0.235 0.008 85)` light / `oklch(0.935 0.008 90)` dark.
- **Graphite (`--muted-foreground`):** `oklch(0.46 0.01 85)` light / `oklch(0.71 0.01 85)` dark.
- **Hairline (`--border`, `--input`):** `oklch(0.855 0.01 88)` light / `oklch(0.305 0.006 85)` dark.

## 3. Typography

- **Sans (`--font-sans`):** `Hanken Grotesk` for headlines, navigation, UI controls, and prose (`max-w-[62ch]` reading measure).
- **Mono (`--font-mono`):** `Martian Mono` (`wdth: 87.5`) for diagrams, code snippets, PR badges, stack indices, and `tabular-nums` metrics.

## 4. Motion & Accessibility Craft

- **Curves:** `--ease-out-strong: cubic-bezier(0.23, 1, 0.32, 1)` for entrances (`260ms`, `45ms` stagger), icon cross-morphs (`220ms`), and tactile button press (`.btn-press:active { transform: scale(0.97) }`). Specific-property transitions only; never `transition: all`.
- **Theme Switch & ASCII Sweep:** The header uses a tactile sliding pill switch (`ThemeToggle.tsx`, Paper Light left / Dark Charcoal right with GPU thumb slide + Sun/Moon cross-morph) that triggers a `680ms` native View Transitions circular reveal originating from the switch alongside an `820ms` interruptible radial **ASCII Bayer-dither wavefront** across `AsciiSkyOverlay.tsx` and `680ms` `.scene-layer` crossfade fallback.
- **Editorial Timeline (No Cards):** Chronological experience (`#about`) and core stack use an open hairline vertical spine timeline and a 4-column typographic strip rather than boxed card grids.
- **Hover Gating:** Image zoom (`.card-img-zoom`) and decorative hover transforms are strictly wrapped in `@media (hover: hover) and (pointer: fine)`.
- **Ambient ASCII Canvas (`AsciiSkyOverlay.tsx`):** Pre-baked glyph atlas, capped at 24fps during calm ambient sky (60fps strictly during the 520ms theme sweep), automatically paused offscreen via `IntersectionObserver` and on hidden tabs, and frozen cleanly under `prefers-reduced-motion: reduce`.
- **Zero Em Dashes & Real Facts Only:** All copy uses real verified engineering facts from `src/data/projects.ts`, `src/data/experience.ts`, and `src/data/portfolio.ts`, with zero fabricated metrics or placeholder text.
