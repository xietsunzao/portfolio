# Jefri Maruli Portfolio

Personal engineering portfolio built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v3**, and **next-themes**.

The interface pairs two distinct bespoke 16-bit warm coastal scenes (**Coastal Cliff Observatory** hero + **Lantern Harbor Pier** closing horizon) and a transparent Canvas 2D **Live ASCII Sky & Bayer-Dither Theme Transition** with real interactive architecture proof (`/`), a filterable project catalog (`/projects`), and the **Dalfin Intelligent ICU Care** engineering monograph (`/projects/dalfin-stenella`).

---

## Local Development

```bash
npm install
npm run dev       # Development server on http://localhost:3000
npm run build     # Optimized static production build + Next.js lint/type validation
npm run start     # Production server on http://localhost:3000
npx tsc --noEmit  # Standalone TypeScript check
```

Key project files:
- `DESIGN.md` — Source of truth for OKLCH color tokens, typography ramp, radii, spacing, and motion rules.
- `PRODUCT.md` — Product principles, factual boundaries, and anti-references.
- `src/data/portfolio.ts`, `src/data/projects.ts`, `src/data/experience.ts` — Verified production facts only.
- `src/components/AsciiSkyOverlay.tsx` — Transparent Canvas 2D ASCII sky + interruptible 820ms radial Bayer-dither theme wavefront.
- `src/components/ThemeToggle.tsx` — Tactile pill switch (`role="switch"`, Sun/Moon sliding thumb) driving a 680ms View Transitions circular reveal + synchronized ASCII wavefront.

---

## Anti-Slop UI Standard (Mandatory for Future UI Refines & Refactors)

Every future UI update, section addition, or visual refactor in this repository **must** follow the 6-skill anti-slop workflow installed globally across all Antigravity profiles. Do not improvise generic SaaS/AI layouts or bypass the verification gates below.

### 1. Required 6-Skill Stack & Responsibilities

| # | Skill Pack | Installed Skill(s) | Responsibility in UI Refines & Refactors |
| --- | --- | --- | --- |
| 1 | **ThinkUI** (`Dionisselami/thinkui`) | `thinkui`, `thinkui-anti-slop` | Settle layout/component decisions with real product evidence instead of inventing median AI templates. Enforce all 4 UI states (**Empty, Loading, Error, Overflow**), real content, clear hierarchy ("one element wins"), and the 6-point finish gate. *(Optional remote MCP at `https://thinkui.xyz/mcp` via API key or OAuth.)* |
| 2 | **Outclass** (`outclass.design`) | `outclass-design` | High-fidelity visual exploration, system consistency checks, and Figma-grade visual refinement across desktop and mobile screens. *(Optional remote MCP at `https://outclass.design/mcp` for Outclass Pro/Team.)* |
| 3 | **Impeccable** (`pbakaus/impeccable`) | `impeccable` (`v4.13.16`, engine `0.1.51`) | Design critique, contrast/craft floor auditing, `DESIGN.md` token enforcement, and **mandatory static anti-slop detection** (`impeccable detect --json --changed` must return `[]`). |
| 4 | **Taste Skill** (`Leonxlnx/taste-skill`) | `design-taste-frontend` (`v2.5.1`) | Enforce editorial visual hierarchy, equal column edges (`max-w-[1152px]`), plain specific copy, bespoke visual craft (distinct top vs bottom horizons), and zero generic AI landing-page tropes. |
| 5 | **Emil Design Engineering** (`emilkowalski/skills`) | 22 skills (`emil-design-eng`, `prototype`, `animate`, `review-animations`, `improve-animations`, `remove-animations`, `choreograph`, `fix-layout-shift`, `interrupt-ui`, `break-ui`, `mobile-native`, `apple-design`, `gestures`, etc.) | Govern every animation, micro-interaction, prototype exploration, and touch/mobile detail: GPU-only properties, custom `cubic-bezier(0.23, 1, 0.32, 1)`, interruptibility, hover pointer gating, layout-shift prevention, and worst-case data stress testing. |
| 6 | **PrettySites Web Builder** (`prettysites/web-builder`) | `prettysites-web-builder` | Reference library for motion-led landing craft (`depth-and-interaction.md`, `type-and-text-motion.md`, `scroll.md`, `surfaces-and-buttons.md`, `3d-and-webgl.md`) and live pointer-driven atmosphere choreography. |

---

### 2. Non-Negotiable Anti-Slop Design Rules

1. **No Generic Card Soup or Bento Boxes for Chronological/List Data**
   - Chronological records (such as **Experience** and **Tech Stack**) use an open **editorial hairline spine timeline** and clean typographic grids — never 2x2 grids of identical dark rounded boxes with uneven dead vertical gaps.
   - Reserve framed surfaces (`bg-secondary`, `rounded-[16px]`) strictly for interactive workspaces, code viewers, diagrams, and visual screenshot cards.
2. **Strict `DESIGN.md` Token & Type Ramp Adherence**
   - Use only the semantic OKLCH variables defined in `src/app/globals.css` (`bg-background`, `bg-secondary`, `surface-band`, `text-foreground`, `text-muted-foreground`, `border-border`, `text-brand`, `.text-brand-ink`).
   - Never use raw Tailwind indigo/purple/violet gradients, neon glows, or gradient headlines.
   - Keep every arbitrary font size aligned to `DESIGN.md` (`impeccable detect` enforces zero off-ramp sizes).
   - Never place small body/meta text on light paper using `--brand` directly (`4.01:1`); always use `.text-brand-ink` (`>= 5.3:1` in Paper Light, `>= 6.8:1` in Warm Charcoal).
3. **Emil Kowalski Motion & Interaction Floor**
   - Animate **only** `transform`, `opacity`, or Canvas 2D draws; never use `transition: all` or animate layout geometry (`width`, `height`, `top`, `left`).
   - Use `--ease-out-strong` (`cubic-bezier(0.23, 1, 0.32, 1)`), keep standard UI transitions under `300ms` (press `100-160ms`, toggles/icons `200-220ms`), and never start scales from `scale(0)` (use `>= 0.55` for icon swaps, `>= 0.9` for surfaces).
   - Every continuous or theme-triggered transition (such as the **ASCII Bayer-dither hero sweep**) must be **interruptible** on rapid repeat clicks and degrade cleanly under `@media (prefers-reduced-motion: reduce)`.
   - Gate all decorative hover transforms (`scale`, image zoom) behind `@media (hover: hover) and (pointer: fine)` so touch devices never get stuck hover states.
4. **Real Engineering Data & Plain Copy Only**
   - **Zero fabricated metrics**, fake testimonials, lorem ipsum, or placeholder dates. Leave unknown dates out cleanly rather than inventing them.
   - **Zero em dashes (`—` or `--`)** in rendered UI copy (use colons, commas, periods, or parentheses).
   - Cap prose reading columns at `58ch-62ch` and apply `tabular-nums` on all numeric metrics, dates, and counters.
5. **States Before Happy Path (ThinkUI Gate)**
   - Any searchable/filterable view (`/projects`, composer, tabs) must ship with a real **Empty state** offering a single unambiguous recovery action, zero duplicate native/custom input icons, and clean **Overflow** handling on `390px` phones.

---

### 3. Mandatory Pre-Ship Verification Gate

Before considering any UI refine or refactor complete, run every check below and confirm zero regressions:

```bash
# 1. TypeScript static check (0 errors)
npx tsc --noEmit

# 2. ESLint check across app, components, and data (0 errors, 0 warnings)
npx eslint src/app src/components src/data

# 3. Impeccable static anti-slop detector (must return [])
impeccable detect --json --changed

# 4. Full production static build
npm run build
```

5. **Live Browser Visual & Interactive QA (Desktop `1440x900` + Mobile `390x844`)**
   - Inspect **both** `Dark Charcoal` and `Paper Light` themes across `/`, `/projects`, `/projects/dalfin-stenella`, and `/does-not-exist`.
   - Verify **0 console errors**, **0 failed network requests**, and **0 horizontal overflow** (`document.documentElement.scrollWidth <= window.innerWidth`).
   - Verify single-row mobile header at `390px`, smooth Sun/Moon + ASCII hero theme transition, interactive composer/tabs/filters/empty states, and unclipped desktop SVG architecture diagrams.
   - Delete any temporary `/prototypes/*` routes and assets before finishing (per `emilkowalski/skills/prototype`).
