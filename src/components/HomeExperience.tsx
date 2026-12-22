"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Check, Copy } from "lucide-react"
import { AsciiSkyOverlay } from "@/components/AsciiSkyOverlay"
import { ClosingBanner } from "@/components/ClosingBanner"
import {
  ComposerAnswerPanel,
  type ComposerAnswerSource,
  type ComposerPromptAnswer,
} from "@/components/ComposerAnswerPanel"
import {
  IsometricTelemetryStage,
  type TelemetryNodeId,
} from "@/components/IsometricTelemetryStage"
import { PipelineAsciiConduit } from "@/components/PipelineAsciiConduit"
import { ProjectScreenshotFrame, ProjectStackRow } from "@/components/ProjectFrame"
import { TechGlyph } from "@/components/TechGlyph"
import {
  allExperience,
  allProjects,
  backendStack,
  contractRole,
  currentRole,
  dalfinRole,
  emailAddress,
  faqItems,
  githubUrl,
  linkedinUrl,
  ossRepoCount,
  ossSnippets,
  resumeUrl,
  showcaseProjects,
  stenellaFacts,
  telemetryNodes,
  type OssEcosystem,
} from "@/data/portfolio"

type ShowcaseId = "icu" | "routing" | "drift" | "simbg"
type RouteMode = "off" | "shadow" | "primary"
type FocusMode = "systems" | "oss" | "career"
type OssFilter = "All" | OssEcosystem
type FaqCategory = "All" | "Backend" | "Rollout" | "Working together"

const OSS_FILTERS: readonly OssFilter[] = ["All", "NestJS", "Go", "Rust & AI"]

const FAQ_CATEGORIES: readonly FaqCategory[] = [
  "All",
  "Backend",
  "Rollout",
  "Working together",
]

const FOCUS_MODES: ReadonlyArray<{ id: FocusMode; label: string; desc: string }> = [
  { id: "systems", label: "Systems", desc: "ICU telemetry, Go gRPC & Rust architecture" },
  { id: "oss", label: "Open Source", desc: "Merged fixes in NestJS, go-redis & Laravel Rust" },
  { id: "career", label: "Career", desc: "7 years across healthcare, gaming & ministry APIs" },
]

const QUICK_CHIPS = [
  {
    id: "icu",
    label: "ICU telemetry",
    query: "How does your on-premises ICU telemetry pipeline handle bedside vitals?",
  },
  {
    id: "go-rust",
    label: "Go gRPC & Rust",
    query: "Tell me about the 11 Go gRPC microservices and Rust tools you built.",
  },
  {
    id: "oss",
    label: "Open source PRs",
    query: "Which open source bugs did you fix and get merged upstream?",
  },
  {
    id: "simrs",
    label: "Hospital rollout",
    query: "How do hospital IT teams deploy Stenella and sync with SIMRS?",
  },
] as const

const SHOWCASE_TABS: ReadonlyArray<{
  id: ShowcaseId
  title: string
  desc: string
}> = [
  {
    id: "icu",
    title: "ICU telemetry pipeline",
    desc: "Inspect every hop from bedside monitor to transactional inbox, TimescaleDB, and per-bed WebSocket feed.",
  },
  {
    id: "routing",
    title: "Zero-downtime Bed 4 cutover",
    desc: "Toggle Off, Shadow, and Primary routing per device so hospitals migrate without nurses losing the screen.",
  },
  {
    id: "drift",
    title: "Drift desktop AI studio",
    desc: "Rust + Tauri 2 + Svelte 5 studio driving multi-agent vector art through its own MCP server.",
  },
  {
    id: "simbg",
    title: "SIMBG national permit APIs",
    desc: "Three years building licensing exchange APIs between Indonesia's Ministry of Public Works and the national OSS.",
  },
]

const STACK_STRIP: ReadonlyArray<{ label: string; glyph: string }> = [
  { label: "NestJS & TypeScript", glyph: "TypeScript" },
  { label: "Go & gRPC", glyph: "Go" },
  { label: "Rust & Tokio", glyph: "Rust" },
  { label: "TimescaleDB", glyph: "TimescaleDB" },
  { label: "React & Next.js", glyph: "Next.js" },
  { label: "Svelte 5", glyph: "Svelte 5" },
]

function resolveProjectFallback(q: string, isId: boolean): ComposerPromptAnswer | null {
  const matchers: ReadonlyArray<{ rx: RegExp; title: string }> = [
    { rx: /\b(drift(\s+studio)?|vector\s+art|adobe\s+stock|painter\s+agent)\b/i, title: "Drift" },
    { rx: /\b(cpns|latihcpns|skd|tryout|twk|tiu|tkp)\b/i, title: "CAT SKD CPNS" },
    { rx: /\b(tukang|coding[\s-]?agent|ssh\s+worker|hoist)\b/i, title: "tukang" },
    { rx: /\b(job[\s-]?match|jobs\.jefrimaruli|auto[\s-]?apply|outbox)\b/i, title: "Job Match" },
    { rx: /\b(muse(\s+studio)?|multi[\s-]?account|webview2|fingerprint|webrtc)\b/i, title: "Muse Studio" },
    { rx: /\b(simbg|pupr|building\s+permit|oss\s+licensing)\b/i, title: "SIMBG - Building Management System" },
    { rx: /\b(dbss|bank\s+indonesia|digital\s+banking)\b/i, title: "DBSS - Digital Banking Support System" },
    { rx: /\b(ximpli[\s-]?me|docusaurus)\b/i, title: "Ximpli-Me" },
    { rx: /\b(mystarguard|starguard|security\s+guard)\b/i, title: "MyStarguard" },
    { rx: /\b(doorlock|rfid|smart\s+presence)\b/i, title: "Smart Presence Doorlock" },
    { rx: /\b(file\s+explorer|file[\s-]?manager|nuxt)\b/i, title: "File Explorer" },
  ]

  for (const { rx, title } of matchers) {
    if (!rx.test(q)) continue
    const project = allProjects.find((p) => p.title === title)
    if (!project) continue
    const bullets = project.facts?.length
      ? project.facts.slice(0, 3)
      : [
          isId
            ? `Stack utama: ${project.stack.join(", ")}.`
            : `Core stack: ${project.stack.join(", ")}.`,
        ]
    return {
      title: project.title,
      badge: project.stack.slice(0, 3).join(" · "),
      summary: project.description,
      bullets,
      ctaLabel: project.demo
        ? isId
          ? "Buka demo live"
          : "Open live demo"
        : isId
          ? "Lihat di daftar proyek"
          : "Inspect in project directory",
      ctaHref: project.caseStudy ?? project.demo ?? "/projects",
    }
  }

  if (/\b(cv\.jefrimaruli|cv\s+hub|3\s*cv|resume[\s-]?(ai|go)|edisi\s+cv)\b/i.test(q)) {
    return {
      title: isId ? "Interactive CV Hub (3 Edisi)" : "Interactive CV Hub (3 Editions)",
      badge: "Cloudflare Workers · R2 · ASCII",
      summary: isId
        ? "Portal CV interaktif di cv.jefrimaruli.dev yang menyediakan 3 edisi PDF satu halaman (Backend, AI & LLM, Go/Rust & Systems) langsung dari R2."
        : "Interactive resume selector at cv.jefrimaruli.dev serving 3 single-page LaTeX PDF editions (Backend, AI & LLM, Go/Rust & Systems) straight from R2.",
      bullets: [
        "cv.jefrimaruli.dev/resume.pdf: Backend & Full-Stack (NestJS, TypeScript, Go, TimescaleDB, ICU telemetry).",
        "cv.jefrimaruli.dev/ai -> resume-ai.pdf: AI & LLM Engineering (Drift MCP agents, nakama RCE fix, eval harnesses).",
        "cv.jefrimaruli.dev/go -> resume-go.pdf: Go, Rust & Distributed Systems (go-redis PRs, 11 Go gRPC services, OAuth 2.0/JWKS).",
      ],
      ctaLabel: isId ? "Buka CV Hub" : "Open CV Hub",
      ctaHref: "https://cv.jefrimaruli.dev",
    }
  }

  return null
}

function resolveQuery(input: string, focus: FocusMode): ComposerPromptAnswer {
  const q = input.toLowerCase()
  const isId = /\b(apa|siapa|bagaimana|gimana|berapa|bisa|kerja|pengalaman|proyek|projek|kontak|cerita|ceritain|tolong|punya|pakai|buat|untuk|dari|yang|di|ke|itu)\b/i.test(
    q,
  )

  const projectMatch = resolveProjectFallback(q, isId)
  if (projectMatch) return projectMatch

  const isOss =
    /\b(oss|open[\s-]?source|prs?|pull requests?|nestjs|go-redis|redis|nakama|laravel)\b/.test(q)
  const isGoRust =
    /\b(go|grpc|protobuf|rust|tokio|wallet|mcp|microservices?)\b/.test(q)
  const isSimrs =
    /\b(simrs|hospital|rollout|installer|pilot|career|experience|resume)\b/.test(q)
  const isIcu =
    /\b(icu|telemetry|vitals|bedside|webhook|timescaledb|skip locked|bed 4|stenella|dalfin)\b/.test(
      q,
    )

  if (isOss || (focus === "oss" && !isIcu && !isGoRust && !isSimrs)) {
    return {
      title: `${ossSnippets.length} Merged Upstream Open-Source PRs`,
      badge: "NestJS · go-redis · Laravel Rust · nakama",
      summary:
        "Production bugs diagnosed in real systems and fixed upstream across core TypeScript, Go, and Rust libraries.",
      bullets: [
        "NestJS #18874: Fixed async gRPC client-streaming handlers hanging forever by draining the request buffer on subscribe.",
        "go-redis #4554 & #4530: Added SentinelOnConnect option and fixed fractional blocking pop timeouts (BLPOP / BZPOPMIN).",
        "Laravel Rust #912 & nakama #653: Fixed search:import dropping 700/1,200 rows and closed a tool RCE hole via subprocess env allowlist.",
      ],
      ctaLabel: "Jump to Open Source code",
      ctaHref: "#open-source",
    }
  }
  if (isGoRust && !isIcu) {
    return {
      title: "Go gRPC Microservices & Rust Systems",
      badge: "Not Boring Company · Stenella Care · Drift",
      summary:
        "Built 11 real-time Go microservices over gRPC/Protobuf alongside production Rust installers, CLI tooling, and MCP servers.",
      bullets: [
        "11 Go microservices owning auth, user, social, and multiplayer game state over gRPC and Protocol Buffers.",
        "Rust + Tokio wallet automation bots handling secp256k1 keys and BIP39/BIP32 derivation.",
        "Cross-platform Rust + Tauri desktop installer & Linux CLI deploying Stenella across hospital servers, plus Drift (Rust MCP server).",
      ],
      ctaLabel: "Inspect shipped projects",
      ctaHref: "#projects",
    }
  }
  if ((isSimrs && !isIcu) || (focus === "career" && !isIcu && !isGoRust)) {
    return {
      title: "On-Premises Hospital Rollout & SIMRS",
      badge: "Stenella Care · 4 Hospitals",
      summary:
        "Deploying and integrating on-premises ICU monitoring directly inside hospital LANs where patient data cannot leave the building.",
      bullets: [
        "1,221 / 1,221 SIMRS uploads accepted in a 1-week public hospital pilot (vitals + HMAC-signed chart links every 5 minutes).",
        "First 2-bed ICU pilot logged over 1 million device readings in 2 weeks using the Rust desktop installer.",
        "Cloud licensing with a 30-day offline grace period so network outages never interrupt patient monitoring.",
      ],
      ctaLabel: "Read full ICU case study",
      ctaHref: "/projects/dalfin-stenella",
    }
  }
  return {
    title: "Real-Time ICU Telemetry Architecture",
    badge: "Dalfin HealthCare · Stenella",
    summary:
      "Fault-tolerant webhook ingestion and per-bed WebSocket streaming designed for zero-downtime migration off a legacy telemetry service.",
    bullets: [
      "Transactional inbox in PostgreSQL claimed with FOR UPDATE SKIP LOCKED, retry backoff, and idempotent alarm deduplication.",
      "Per-minute vitals written to TimescaleDB with an 85% automated test coverage gate enforced on every pull request.",
      "Per-device Off, Shadow, and Primary cutover routing so hospitals migrate one ICU bed at a time without nurses losing the screen.",
    ],
    ctaLabel: "Try live Bed-4 switch below",
    ctaHref: "#systems",
  }
}

function SignalNodeMark(): React.JSX.Element {
  return (
    <svg
      width="88"
      height="50"
      viewBox="0 0 84 48"
      fill="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Floating quantized pixel sparkles */}
      <g className="signal-spark-a">
        <rect x="6" y="8" width="3" height="3" className="fill-brand" />
        <rect x="7" y="6" width="1" height="7" className="fill-brand" />
        <rect x="4" y="9" width="7" height="1" className="fill-brand" />
      </g>
      <g className="signal-spark-b">
        <rect x="74" y="7" width="3" height="3" className="fill-brand" />
        <rect x="70" y="14" width="2" height="2" className="fill-foreground/60" />
      </g>

      {/* Hover-bobbing flying telemetry core with quantized flapping wings */}
      <g className="signal-flight">
        {/* Left pixel wing (flaps 4 discrete steps) */}
        <g className="signal-wing-l">
          <rect x="10" y="19" width="13" height="3" className="fill-foreground/65" />
          <rect x="14" y="23" width="9" height="3" className="fill-foreground/45" />
          <rect x="18" y="27" width="5" height="2" className="fill-brand/80" />
        </g>

        {/* Right pixel wing (flaps 4 discrete steps) */}
        <g className="signal-wing-r">
          <rect x="61" y="19" width="13" height="3" className="fill-foreground/65" />
          <rect x="61" y="23" width="9" height="3" className="fill-foreground/45" />
          <rect x="61" y="27" width="5" height="2" className="fill-brand/80" />
        </g>

        {/* Tiny pixel telemetry antenna on top of chassis */}
        <rect x="41" y="4" width="2" height="4" className="fill-foreground/75" />
        <rect x="40" y="2" width="4" height="2" className="signal-ecg-pulse fill-brand" />

        {/* Telemetry monitor chassis */}
        <rect x="25" y="9" width="34" height="26" className="fill-foreground" />
        <rect x="28" y="12" width="28" height="20" className="fill-background" />

        {/* Crisp live vermilion ECG waveform */}
        <path
          d="M30 22 H36 L39 15 L43 28 L46 19 L49 22 H54"
          className="signal-ecg-pulse stroke-brand"
          strokeWidth="2.4"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />

        {/* Stabilizer feet */}
        <rect x="33" y="35" width="5" height="4" className="fill-foreground/75" />
        <rect x="46" y="35" width="5" height="4" className="fill-foreground/75" />
      </g>
    </svg>
  )
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function HomeExperience(): React.JSX.Element {
  const [ctaMenuOpen, setCtaMenuOpen] = useState<boolean>(false)
  const [focusMenuOpen, setFocusMenuOpen] = useState<boolean>(false)
  const [focusMode, setFocusMode] = useState<FocusMode>("systems")
  const [query, setQuery] = useState<string>("")
  const [answer, setAnswer] = useState<ComposerPromptAnswer | null>(null)
  const [answerSource, setAnswerSource] = useState<ComposerAnswerSource>("local")
  const [answerLoading, setAnswerLoading] = useState<boolean>(false)
  const [answerRunId, setAnswerRunId] = useState<number>(0)
  const [composerResolving, setComposerResolving] = useState<boolean>(false)
  const [cooldownSec, setCooldownSec] = useState<number>(0)
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseId>("icu")
  const [selectedNodeId, setSelectedNodeId] = useState<TelemetryNodeId>("inbox")
  const [routeMode, setRouteMode] = useState<RouteMode>("shadow")
  const [flowPaused, setFlowPaused] = useState<boolean>(false)
  const [pipelineStage, setPipelineStage] = useState<number>(0)
  const [ossFilter, setOssFilter] = useState<OssFilter>("All")
  const [activeSnippetId, setActiveSnippetId] = useState<string>(ossSnippets[0].id)
  const [ossInstantSwap, setOssInstantSwap] = useState<boolean>(false)
  const [copied, setCopied] = useState<boolean>(false)
  const [faqCategory, setFaqCategory] = useState<FaqCategory>("All")
  const [openFaq, setOpenFaq] = useState<string | null>("scope")
  const [expandedRoles, setExpandedRoles] = useState<Record<string, boolean>>({})

  const toggleRoleStack = (roleKey: string) => {
    setExpandedRoles((prev) => ({ ...prev, [roleKey]: !prev[roleKey] }))
  }

  const ctaRef = useRef<HTMLDivElement>(null)
  const focusRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const copyTimerRef = useRef<number | null>(null)
  const askAbortRef = useRef<AbortController | null>(null)
  const cooldownTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ctaRef.current && !ctaRef.current.contains(e.target as Node)) setCtaMenuOpen(false)
      if (focusRef.current && !focusRef.current.contains(e.target as Node)) setFocusMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCtaMenuOpen(false)
        setFocusMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [])

  const startCooldown = (seconds: number) => {
    if (cooldownTimerRef.current !== null) {
      window.clearInterval(cooldownTimerRef.current)
      cooldownTimerRef.current = null
    }
    const clamped = Math.max(1, Math.min(60, Math.ceil(seconds)))
    setCooldownSec(clamped)
    cooldownTimerRef.current = window.setInterval(() => {
      setCooldownSec((prev) => {
        if (prev <= 1) {
          if (cooldownTimerRef.current !== null) {
            window.clearInterval(cooldownTimerRef.current)
            cooldownTimerRef.current = null
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const dismissAnswer = () => {
    askAbortRef.current?.abort()
    askAbortRef.current = null
    setAnswerLoading(false)
    setAnswer(null)
  }

  const submitQuery = async (text: string) => {
    const clean = text.trim()
    if (!clean) {
      inputRef.current?.focus()
      return
    }
    if (cooldownSec > 0 || answerLoading) return

    askAbortRef.current?.abort()
    const controller = new AbortController()
    askAbortRef.current = controller

    setCtaMenuOpen(false)
    setQuery(clean)
    if (inputRef.current) inputRef.current.scrollTop = 0
    setAnswerLoading(true)

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: clean, focus: focusMode }),
        signal: controller.signal,
      })

      if (controller.signal.aborted) return

      const data = (await res.json().catch(() => ({}))) as {
        source?: ComposerAnswerSource | "fallback"
        fallback?: boolean
        retryAfterSec?: number
        answer?: ComposerPromptAnswer
      }

      if (res.status === 429 && data.answer) {
        setAnswerSource("rate_limited")
        setAnswer(data.answer)
        setAnswerRunId((n) => n + 1)
        startCooldown(data.retryAfterSec ?? 4)
        return
      }

      if (res.ok && data.answer && !data.fallback) {
        const nextSource: ComposerAnswerSource =
          data.source === "llm" ||
          data.source === "cache" ||
          data.source === "guard" ||
          data.source === "rate_limited"
            ? data.source
            : "local"
        setAnswerSource(nextSource)
        setAnswer(data.answer)
        setAnswerRunId((n) => n + 1)
        if (nextSource === "llm") startCooldown(4)
        return
      }

      // Graceful local fallback when router key is unset or upstream times out
      setAnswerSource("local")
      setAnswer(resolveQuery(clean, focusMode))
      setAnswerRunId((n) => n + 1)
    } catch {
      if (controller.signal.aborted) return
      setAnswerSource("local")
      setAnswer(resolveQuery(clean, focusMode))
      setAnswerRunId((n) => n + 1)
    } finally {
      if (askAbortRef.current === controller) {
        askAbortRef.current = null
        setAnswerLoading(false)
      }
    }
  }

  const handleChipClick = (chip: (typeof QUICK_CHIPS)[number]) => {
    askAbortRef.current?.abort()
    askAbortRef.current = null
    setCtaMenuOpen(false)
    setAnswerLoading(false)
    setQuery(chip.query)
    setAnswerSource("local")
    setAnswer(resolveQuery(chip.query, focusMode))
    setAnswerRunId((n) => n + 1)
  }

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      if (cooldownTimerRef.current !== null) window.clearInterval(cooldownTimerRef.current)
      askAbortRef.current?.abort()
    }
  }, [])

  const visibleSnippets =
    ossFilter === "All"
      ? ossSnippets
      : ossSnippets.filter((snippet) => snippet.ecosystem === ossFilter)

  const activeVisibleIdx = Math.max(
    0,
    visibleSnippets.findIndex((snippet) => snippet.id === activeSnippetId)
  )
  const currentSnippet = visibleSnippets[activeVisibleIdx] ?? visibleSnippets[0] ?? ossSnippets[0]

  const selectSnippetById = (id: string, moveFocus = false) => {
    setOssInstantSwap(moveFocus)
    setActiveSnippetId(id)
    setCopied(false)
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
    if (moveFocus) {
      document.getElementById(`oss-tab-${id}`)?.focus()
    }
  }

  const selectOssFilter = (nextFilter: OssFilter) => {
    setOssFilter(nextFilter)
    setOssInstantSwap(false)
    const nextList =
      nextFilter === "All"
        ? ossSnippets
        : ossSnippets.filter((snippet) => snippet.ecosystem === nextFilter)
    if (nextList.length > 0 && !nextList.some((snippet) => snippet.id === activeSnippetId)) {
      setActiveSnippetId(nextList[0].id)
      setCopied(false)
    }
  }

  const stepSnippet = (delta: -1 | 1) => {
    if (visibleSnippets.length <= 1) return
    const nextIdx = (activeVisibleIdx + delta + visibleSnippets.length) % visibleSnippets.length
    selectSnippetById(visibleSnippets[nextIdx].id, false)
  }

  const handleCopySnippet = () => {
    navigator.clipboard?.writeText(currentSnippet.lines.join("\n")).catch(() => undefined)
    setCopied(true)
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false)
      copyTimerRef.current = null
    }, 2000)
  }

  const activeNode = telemetryNodes.find((n) => n.id === selectedNodeId) ?? telemetryNodes[2]
  const currentFocus = FOCUS_MODES.find((m) => m.id === focusMode) ?? FOCUS_MODES[0]
  const hasComposerResponse = answerLoading || Boolean(answer)
  const indexedFaqs = faqItems.map((item, idx) => ({
    ...item,
    num: String(idx + 1).padStart(2, "0"),
  }))
  const visibleFaqs =
    faqCategory === "All"
      ? indexedFaqs
      : indexedFaqs.filter((item) => item.category === faqCategory)

  const selectFaqCategory = (cat: FaqCategory, moveFocus = false) => {
    setFaqCategory(cat)
    const nextVisible =
      cat === "All" ? indexedFaqs : indexedFaqs.filter((item) => item.category === cat)
    if (nextVisible.length > 0 && !nextVisible.some((item) => item.id === openFaq)) {
      setOpenFaq(nextVisible[0].id)
    }
    if (moveFocus) {
      document.getElementById(`faq-cat-${cat.toLowerCase().replace(/\s+/g, "-")}`)?.focus()
    }
  }

  return (
    <div className="bg-background text-foreground">
      {/* 1. Coastal Cliff Observatory Pixel-Art Hero + Live Transparent ASCII Sky */}
      <section id="top" className="relative overflow-hidden bg-background pt-16 sm:pt-[72px]">
        <div className="pointer-events-none absolute inset-0">
          <Image
            src="/scenes/observatory-dark.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="scene-layer object-cover object-bottom opacity-0 dark:opacity-100"
          />
          <Image
            src="/scenes/observatory-light.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="scene-layer object-cover object-bottom opacity-100 dark:opacity-0"
          />
          <div
            className="scene-layer absolute inset-0 opacity-0 dark:opacity-100"
            style={{
              background:
                "linear-gradient(180deg, rgba(22,21,19,0.52) 0%, rgba(22,21,19,0.14) 28%, rgba(22,21,19,0.16) 72%, rgba(22,21,19,0.68) 100%)",
            }}
          />
          <div
            className="scene-layer absolute inset-0 opacity-100 dark:opacity-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(247,245,240,0.48) 0%, rgba(247,245,240,0.12) 30%, rgba(247,245,240,0.12) 74%, rgba(247,245,240,0.62) 100%)",
            }}
          />
        </div>

        <AsciiSkyOverlay scene="observatory" />

        <div className="relative z-10 mx-auto flex h-[calc(100svh-64px)] min-h-[590px] max-w-[760px] flex-col items-center justify-center px-4 py-6 text-center sm:h-[calc(100svh-72px)] sm:min-h-[640px] sm:px-6 sm:py-8">
          {/* Emblem folds smoothly when an answer is active so Hero height stays locked (+0px) */}
          <div
            className="hero-morph-collapse w-full"
            data-collapsed={hasComposerResponse}
            aria-hidden={hasComposerResponse}
          >
            <div className="flex justify-center overflow-hidden">
              <div className="signal-enter mb-4">
                <SignalNodeMark />
              </div>
            </div>
          </div>

          <h1 className="signal-enter text-balance text-[clamp(2.55rem,5.6vw,4.9rem)] font-bold leading-[1.01] tracking-[-0.038em]">
            Backend, end to end.
          </h1>

          {/* Subtitle + CTA fold smoothly into 0fr when prompting, opening inline room inside Hero */}
          <div
            className="hero-morph-collapse w-full"
            data-collapsed={hasComposerResponse}
            aria-hidden={hasComposerResponse}
          >
            <div
              className={`flex flex-col items-center ${
                hasComposerResponse ? "overflow-hidden" : "overflow-visible"
              }`}
            >
              <p className="signal-enter-d1 mt-4 max-w-[660px] text-balance text-[clamp(1rem,1.35vw,1.15rem)] leading-[1.55] text-muted-foreground">
                ICU telemetry, Go gRPC microservices, and Rust tools. Built to stay{" "}
                <span className="relative inline-block font-semibold text-foreground">
                  running
                  <svg
                    className="hero-running-line absolute -bottom-1 left-0 h-[6px] w-full text-brand"
                    viewBox="0 0 64 6"
                    fill="none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M1 4.4C18 1.4 45 1.2 63 3.9"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <svg
                    className="hero-running-spark absolute -right-2.5 -top-1.5 h-2.5 w-2.5 text-brand"
                    viewBox="0 0 8 8"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 0L4.9 3.1L8 4L4.9 4.9L4 8L3.1 4.9L0 4L3.1 3.1L4 0Z"
                      fill="currentColor"
                    />
                  </svg>
                </span>{" "}
                in production.
              </p>

              {/* Split Pill CTA (z-30 paints above frosted composer z-20 and below sticky header z-40) */}
              <div ref={ctaRef} className="signal-enter-d2 relative z-30 mt-7 inline-flex items-center">
            <div className="inline-flex h-12 items-stretch overflow-hidden rounded-full bg-primary text-primary-foreground shadow-lg">
              <Link
                href="/projects/dalfin-stenella"
                className="btn-press inline-flex items-center gap-2.5 whitespace-nowrap px-6 text-[15px] font-semibold hover:opacity-90"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3 4.5H13M3 8H10.5M3 11.5H8"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
                <span>Read ICU Case Study</span>
              </Link>
              <span className="w-px bg-primary-foreground/25" aria-hidden="true" />
              <button
                type="button"
                aria-label="More quick actions"
                aria-expanded={ctaMenuOpen}
                onClick={() => setCtaMenuOpen((o) => !o)}
                className="btn-press inline-flex w-11 items-center justify-center hover:opacity-85"
              >
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M4 6L8 10L12 6"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {ctaMenuOpen && (
              <div
                role="menu"
                style={{ transformOrigin: "top center" }}
                className="absolute left-1/2 top-[calc(100%+10px)] z-50 w-56 -translate-x-1/2 rounded-[14px] border border-border bg-secondary p-1.5 text-left text-sm text-foreground shadow-2xl"
              >
                <a
                  href={resumeUrl}
                  role="menuitem"
                  className="block rounded-[10px] px-3 py-2 font-medium transition-colors hover:bg-background"
                >
                  Download Resume (PDF)
                </a>
                <a
                  href={githubUrl}
                  role="menuitem"
                  className="block rounded-[10px] px-3 py-2 font-medium transition-colors hover:bg-background"
                >
                  GitHub (@xietsunzao)
                </a>
                <a
                  href={linkedinUrl}
                  role="menuitem"
                  className="block rounded-[10px] px-3 py-2 font-medium transition-colors hover:bg-background"
                >
                  LinkedIn Profile
                </a>
                <div className="my-1 h-px bg-border" />
                <a
                  href={`mailto:${emailAddress}`}
                  role="menuitem"
                  className="text-brand-ink block rounded-[10px] px-3 py-2 font-semibold transition-colors hover:bg-background"
                >
                  Email {emailAddress}
                </a>
              </div>
            )}
              </div>
            </div>
          </div>

          {/* Interactive Portfolio Command Composer (Inline Morph-Up, 0px Hero Stretch) */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void submitQuery(query)
            }}
            className={`signal-enter-d3 relative z-20 w-full max-w-[680px] rounded-[20px] border border-border bg-background/90 p-4 text-left shadow-[0_18px_46px_rgba(0,0,0,0.22)] backdrop-blur-md transition-[margin] duration-200 ${
              hasComposerResponse ? "mt-4" : "mt-8"
            }`}
          >
            <label htmlFor="portfolio-composer" className="sr-only">
              Explore Jefri Maruli&apos;s engineering work
            </label>
            <textarea
              id="portfolio-composer"
              ref={inputRef}
              rows={hasComposerResponse ? 1 : 2}
              maxLength={220}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  void submitQuery(query)
                }
              }}
              placeholder="Ask about ICU telemetry, Go gRPC services, Rust tools, or open-source PRs..."
              className={`w-full resize-none bg-transparent text-[15px] leading-[1.45] text-foreground placeholder:text-muted-foreground/80 focus:outline-none sm:text-base ${
                hasComposerResponse ? "overflow-hidden" : ""
              }`}
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div ref={focusRef} className="relative flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFocusMenuOpen((o) => !o)}
                  aria-expanded={focusMenuOpen}
                  className="btn-press inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-border bg-secondary px-3 text-xs font-semibold text-foreground"
                >
                  <span className="text-brand-ink font-mono text-xs font-semibold" aria-hidden="true">
                    +
                  </span>
                  <span>{currentFocus.label}</span>
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M4 6L8 10L12 6"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>

                {focusMenuOpen && (
                  <div
                    role="menu"
                    style={{ transformOrigin: "top left" }}
                    className="absolute left-0 top-[calc(100%+8px)] z-30 w-64 rounded-[14px] border border-border bg-secondary p-1.5 text-foreground shadow-2xl"
                  >
                    {FOCUS_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setFocusMode(m.id)
                          setFocusMenuOpen(false)
                        }}
                        className={`block w-full rounded-[10px] px-3 py-2 text-left transition-colors ${
                          focusMode === m.id ? "bg-background" : "hover:bg-background/60"
                        }`}
                      >
                        <div className="text-xs font-semibold">{m.label}</div>
                        <div className="text-[11px] text-muted-foreground">{m.desc}</div>
                      </button>
                    ))}
                  </div>
                )}

                <a
                  href={githubUrl}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.55-1.14-4.55-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.81 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
                  </svg>
                  <span className="hidden sm:inline">GitHub @xietsunzao</span>
                  <span className="sm:hidden">GitHub</span>
                </a>
              </div>

              <div className="flex items-center gap-2.5">
                {query.length > 160 && (
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {query.length}/220
                  </span>
                )}
                <button
                  type="submit"
                  disabled={answerLoading || cooldownSec > 0}
                  aria-busy={answerLoading}
                  aria-label={
                    cooldownSec > 0
                      ? `Wait ${cooldownSec} seconds before sending another question`
                      : "Inspect engineering proof"
                  }
                  data-resolving={composerResolving}
                  className={`btn-press inline-flex h-9 min-w-9 items-center justify-center rounded-full bg-primary px-2 text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-65 ${
                    composerResolving ? "ring-2 ring-brand ring-offset-2 ring-offset-background" : ""
                  }`}
                >
                  {cooldownSec > 0 ? (
                    <span className="font-mono text-[11px] font-semibold tabular-nums">
                      {cooldownSec}s
                    </span>
                  ) : composerResolving ? (
                    <span className="font-mono text-sm font-bold leading-none" aria-hidden="true">
                      +
                    </span>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M8 12.5V3.5M8 3.5L4.25 7.25M8 3.5L11.75 7.25"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <ComposerAnswerPanel
              answer={answer}
              source={answerSource}
              loading={answerLoading}
              runId={answerRunId}
              onDismiss={dismissAnswer}
              onResolvingChange={setComposerResolving}
            />
          </form>

          {/* 4 Quick Command Prompts (Zero Fake Status Dots) */}
          <div className="signal-enter-d3 relative z-10 mt-4 flex flex-wrap justify-center gap-2">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => handleChipClick(chip)}
                className="btn-press inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-background/85 px-3 py-2 text-xs font-medium text-foreground backdrop-blur-sm hover:border-foreground/35"
              >
                <span className="text-brand-ink font-mono text-[11px]" aria-hidden="true">
                  &gt;
                </span>
                <span>{chip.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Stack & Proof Strip (Inline TechGlyph Ledger, Zero Static Pills) */}
      <section className="border-y border-border bg-background">
        <div className="page-column flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-5">
          <Link href="/projects" className="pencil-link text-sm">
            Explore 11 shipped projects
          </Link>
          <ul
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
            aria-label="Core technologies"
          >
            {STACK_STRIP.map((tech) => (
              <li
                key={tech.label}
                className="inline-flex items-center gap-1.5 font-mono text-xs text-foreground"
              >
                <TechGlyph name={tech.glyph} className="text-muted-foreground" />
                <span>{tech.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. Interactive 4-Tab Systems Showcase */}
      <section id="systems" className="page-column scroll-mt-20 py-20">
        <div className="mx-auto max-w-[600px] text-center">
          <h2 className="text-balance text-[clamp(1.9rem,3.6vw,2.85rem)] font-bold leading-[1.08] tracking-[-0.03em]">
            See the systems in action
          </h2>
          <p className="mt-3 text-base leading-[1.55] text-muted-foreground">
            Inspect real production architecture, live routing cutover, and shipped desktop tools.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,4.5fr)_minmax(0,7.5fr)] lg:items-start">
          <div className="space-y-2.5" role="tablist" aria-label="Shipped systems showcase">
            {SHOWCASE_TABS.map((tab) => {
              const isActive = activeShowcase === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveShowcase(tab.id)}
                  className={`btn-press block w-full rounded-[14px] border p-4 text-left ${
                    isActive
                      ? "border-border bg-secondary"
                      : "border-transparent bg-transparent hover:bg-secondary/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-bold text-foreground">{tab.title}</span>
                    {isActive && (
                      <span
                        className="inline-block h-2 w-2 rounded-full bg-brand"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-[1.55] text-muted-foreground">{tab.desc}</p>
                </button>
              )
            })}
          </div>

          <div className="min-w-0 rounded-[18px] border border-border bg-secondary p-5 sm:p-7">
            {activeShowcase === "icu" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <div className="text-base font-bold text-foreground">
                      Stenella ICU Telemetry Path
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Click any 3D hardware module or stage pill to inspect the hospital data path
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-brand-ink font-mono text-xs font-semibold tabular-nums">
                      85% PR gate · 1M+ readings
                    </span>
                    <button
                      type="button"
                      onClick={() => setFlowPaused((p) => !p)}
                      className="btn-press rounded-full border border-border bg-background px-3 py-1 font-mono text-xs text-muted-foreground hover:text-foreground"
                    >
                      {flowPaused ? "Play" : "Pause"}
                    </button>
                  </div>
                </div>

                <IsometricTelemetryStage
                  variant="pipeline"
                  selectedNodeId={selectedNodeId}
                  onSelectNode={setSelectedNodeId}
                  paused={flowPaused}
                  ariaLabel="3D isometric Stenella ICU telemetry pipeline from Bed 4 monitor through NestJS webhook inbox, TimescaleDB, SIMRS sync, and live WebSocket nurses dashboard"
                />

                <div
                  className="flex flex-wrap gap-1.5"
                  role="tablist"
                  aria-label="ICU telemetry stages"
                >
                  {telemetryNodes.map((node, i) => {
                    const nodeId = node.id as TelemetryNodeId
                    const active = nodeId === selectedNodeId
                    return (
                      <button
                        key={node.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedNodeId(nodeId)}
                        className={`btn-press inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-xs ${
                          active
                            ? "border-brand bg-background font-semibold text-foreground"
                            : "border-border bg-background/60 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                        }`}
                      >
                        <span className={active ? "text-brand-ink" : "opacity-65"}>
                          0{i + 1}
                        </span>
                        <span>{node.title}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-4 rounded-[12px] border border-border bg-background px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-foreground">{activeNode.title}</h3>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {activeNode.note}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-[1.6] text-muted-foreground">
                      {activeNode.detail}
                    </p>
                  </div>
                  <div className="font-mono text-xs font-semibold tabular-nums text-brand-ink">
                    {activeNode.metric}
                  </div>
                </div>
              </div>
            )}

            {activeShowcase === "routing" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <div className="text-base font-bold text-foreground">
                      Bed 4 Per-Device Routing
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Zero-downtime hospital cutover from RabbitMQ/FastAPI to NestJS webhook inbox
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className="inline-flex rounded-full border border-border bg-background p-0.5"
                      role="radiogroup"
                      aria-label="Bed 4 mode"
                    >
                      {(["off", "shadow", "primary"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          role="radio"
                          aria-checked={routeMode === m}
                          onClick={() => setRouteMode(m)}
                          className={`btn-press rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                            routeMode === m
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setFlowPaused((p) => !p)}
                      className="btn-press rounded-full border border-border bg-background px-3 py-1 font-mono text-xs text-muted-foreground hover:text-foreground"
                    >
                      {flowPaused ? "Play" : "Pause"}
                    </button>
                  </div>
                </div>

                <IsometricTelemetryStage
                  variant="cutover"
                  routeMode={routeMode}
                  paused={flowPaused}
                  ariaLabel="3D isometric Bed 4 per-device cutover routing diagram switching between legacy RabbitMQ/FastAPI and NestJS webhook inbox"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border bg-background px-4 py-3 text-xs text-muted-foreground">
                  <span>
                    {routeMode === "off" &&
                      "Legacy RabbitMQ + FastAPI serves Bed 4 while the NestJS webhook inbox stays idle."}
                    {routeMode === "shadow" &&
                      "Bed 4 forks readings to both paths so engineers compare parity while nurses stay on the legacy feed."}
                    {routeMode === "primary" &&
                      "NestJS SKIP LOCKED inbox + TimescaleDB own Bed 4 live WebSocket delivery with zero screen downtime."}
                  </span>
                  <span className="font-mono font-semibold uppercase text-brand-ink">
                    Mode: {routeMode}
                  </span>
                </div>
              </div>
            )}

            {activeShowcase === "drift" && (
              <div>
                <div className="relative aspect-[1529/985] w-full overflow-hidden rounded-[12px] border border-border">
                  <Image
                    src="/projects/drift-canvas.webp"
                    alt="Drift's canvas, where a lead agent and three painters draw a batch of four designs"
                    fill
                    sizes="(min-width: 1024px) 660px, 100vw"
                    className="object-cover object-left-top"
                  />
                </div>
                <p className="mt-4 text-sm leading-[1.6] text-muted-foreground">
                  <strong className="text-foreground">Drift.</strong> Desktop studio written in
                  Rust, Tauri 2, and Svelte 5 with its own MCP server for the drawing agents.{" "}
                  <Link href="/projects/drift" className="pencil-link">
                    Watch a run
                  </Link>
                </p>
              </div>
            )}

            {activeShowcase === "simbg" && (
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[12px] border border-border">
                  <Image
                    src="/projects/project-1.png"
                    alt="SIMBG Building Management System"
                    fill
                    sizes="(min-width: 1024px) 660px, 100vw"
                    className="object-cover object-top"
                  />
                </div>
                <p className="mt-4 text-sm leading-[1.6] text-muted-foreground">
                  <strong className="text-foreground">SIMBG.</strong> National building-permit APIs
                  for Indonesia&apos;s Ministry of Public Works and Housing exchanging licensing
                  requests with OSS.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. Editorial Telemetry Ledger + Live Hero-Style ASCII Signal Conduit */}
      <section id="pipeline" className="surface-band scroll-mt-20 border-y border-border py-20">
        <div className="page-column">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[58ch]">
              <h2 className="section-heading">From bedside monitor to hospital record</h2>
              <p className="mt-3 text-base leading-[1.6] text-muted-foreground">
                Three deterministic stages on hospital hardware: LAN ingest, row-level locking, and
                signed 5-minute SIMRS delivery.
              </p>
            </div>
            <Link
              href="/projects/dalfin-stenella"
              className="pencil-link shrink-0 text-sm"
            >
              Read full Stenella case study →
            </Link>
          </div>

          <div className="mt-8">
            <PipelineAsciiConduit
              activeStage={pipelineStage}
              onSelectStage={setPipelineStage}
            />
          </div>

          <ol className="mt-5 grid border-t border-border md:grid-cols-3">
            {[
              {
                num: "01",
                pill: "POST /webhooks/vitals",
                metric: "1M+",
                unit: "readings / 2 wks",
                title: "Receive bedside streams",
                body: stenellaFacts[2],
              },
              {
                num: "02",
                pill: "FOR UPDATE SKIP LOCKED",
                metric: "85%",
                unit: "PR test gate",
                title: "Claim without duplicates",
                body: "Transactional inbox with exponential retry backoff and idempotent alarm deduplication into TimescaleDB.",
              },
              {
                num: "03",
                pill: "HMAC-signed SIMRS sync",
                metric: "1,221 / 1,221",
                unit: "accepted",
                title: "Live dashboard & SIMRS",
                body: stenellaFacts[1],
              },
            ].map((step, idx) => {
              const active = pipelineStage === idx
              return (
                <li
                  key={step.title}
                  className={`border-border ${
                    idx > 0 ? "border-t md:border-t-0" : ""
                  } ${idx < 2 ? "md:border-r" : ""}`}
                >
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPipelineStage(idx)}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") setPipelineStage(idx)
                    }}
                    className={`pipeline-stage-col flex h-full w-full flex-col justify-start px-5 py-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand ${
                      active ? "bg-background" : "bg-transparent"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3 font-mono text-xs">
                      <span className="font-semibold text-foreground">{step.pill}</span>
                      <span
                        className={`tabular-nums ${
                          active ? "text-brand-ink font-semibold" : "text-muted-foreground"
                        }`}
                      >
                        {step.num}
                      </span>
                    </div>

                    <div className="text-brand-ink mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono tabular-nums">
                      <span className="text-2xl font-bold tracking-[-0.02em]">{step.metric}</span>
                      <span className="text-xs font-medium">{step.unit}</span>
                    </div>

                    <h3 className="mt-4 text-lg font-bold tracking-[-0.015em] text-foreground">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-[40ch] text-sm leading-[1.6] text-muted-foreground">
                      {step.body}
                    </p>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      {/* 5. Open Source Code Proof (Unified PR Ledger + Observatory Diff Frame) */}
      <section id="open-source" className="page-column scroll-mt-20 py-20">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
          <div>
            <h2 className="section-heading">Shipped upstream in open source</h2>
            <p className="mt-3 max-w-[46ch] text-base leading-[1.6] text-muted-foreground">
              When core tools fail under production traffic, I trace the root cause and upstream the
              fix. {ossSnippets.length} merged pull requests across {ossRepoCount} repositories.
            </p>

            {/* Quiet Editorial Ecosystem Filter */}
            <div
              className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-border"
              role="group"
              aria-label="Filter pull requests by ecosystem"
            >
              {OSS_FILTERS.map((filter) => {
                const isSelected = ossFilter === filter
                const count =
                  filter === "All"
                    ? ossSnippets.length
                    : ossSnippets.filter((s) => s.ecosystem === filter).length
                return (
                  <button
                    key={filter}
                    type="button"
                    aria-pressed={isSelected}
                    data-active={isSelected ? "true" : undefined}
                    onClick={() => selectOssFilter(filter)}
                    className={`faq-tab inline-flex min-h-9 items-center gap-1.5 pb-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                      isSelected
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span>{filter}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isSelected ? "text-brand-ink" : "text-muted-foreground/65"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Unified Hairline PR Ledger (all merged PRs inspectable) */}
            <div
              role="tablist"
              aria-label="Merged open source pull requests"
              aria-orientation="vertical"
            >
              {visibleSnippets.map((snippet, idx) => {
                const active = snippet.id === currentSnippet.id
                return (
                  <button
                    key={snippet.id}
                    id={`oss-tab-${snippet.id}`}
                    type="button"
                    role="tab"
                    tabIndex={active ? 0 : -1}
                    aria-selected={active}
                    aria-controls="oss-patch-panel"
                    onClick={() => selectSnippetById(snippet.id, false)}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowDown") {
                        e.preventDefault()
                        const next = visibleSnippets[(idx + 1) % visibleSnippets.length]
                        selectSnippetById(next.id, true)
                      } else if (e.key === "ArrowUp") {
                        e.preventDefault()
                        const prev =
                          visibleSnippets[
                            (idx - 1 + visibleSnippets.length) % visibleSnippets.length
                          ]
                        selectSnippetById(prev.id, true)
                      } else if (e.key === "Home") {
                        e.preventDefault()
                        selectSnippetById(visibleSnippets[0].id, true)
                      } else if (e.key === "End") {
                        e.preventDefault()
                        selectSnippetById(visibleSnippets[visibleSnippets.length - 1].id, true)
                      }
                    }}
                    className={`oss-ledger-row flex min-h-11 w-full items-center justify-between gap-3 border-b border-border px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand lg:min-h-[40px] ${
                      active ? "bg-secondary" : "bg-transparent"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`w-3 shrink-0 font-mono text-xs ${
                          active ? "font-semibold text-brand-ink" : "text-muted-foreground/55"
                        }`}
                        aria-hidden="true"
                      >
                        {active ? "+" : "."}
                      </span>
                      <span className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-2.5">
                        <span
                          className={`shrink-0 text-[13.5px] font-semibold leading-snug ${
                            active ? "text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {snippet.tab}
                        </span>
                        <span className="truncate text-[11.5px] text-muted-foreground/75 sm:text-xs">
                          {snippet.shortLabel}
                        </span>
                      </span>
                    </span>
                    <span
                      className={`shrink-0 font-mono text-xs tabular-nums ${
                        active ? "font-semibold text-brand-ink" : "text-muted-foreground/70"
                      }`}
                    >
                      {snippet.prNumber}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Coastal Observatory Diff Frame */}
          <div
            id="oss-patch-panel"
            role="tabpanel"
            aria-labelledby={`oss-tab-${currentSnippet.id}`}
            className="group relative min-w-0 overflow-hidden rounded-[14px] border border-border bg-secondary lg:sticky lg:top-24"
          >
            <span
              className="project-ascii-corner project-ascii-corner-tl pointer-events-none absolute left-2 top-1.5 z-10 select-none"
              aria-hidden="true"
            >
              +
            </span>
            <span
              className="project-ascii-corner project-ascii-corner-tr pointer-events-none absolute right-2 top-1.5 z-10 select-none"
              aria-hidden="true"
            >
              +
            </span>
            <span
              className="project-ascii-corner project-ascii-corner-bl pointer-events-none absolute bottom-1.5 left-2 z-10 select-none"
              aria-hidden="true"
            >
              +
            </span>
            <span
              className="project-ascii-corner project-ascii-corner-br pointer-events-none absolute bottom-1.5 right-2 z-10 select-none"
              aria-hidden="true"
            >
              +
            </span>

            <div className="project-ascii-mat flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-3.5 text-xs">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="truncate font-mono text-foreground/90">
                  {currentSnippet.filename}
                </span>
                <span className="hidden rounded border border-border/80 bg-background/70 px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground sm:inline">
                  {currentSnippet.language}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-3.5">
                <button
                  type="button"
                  onClick={handleCopySnippet}
                  aria-label={copied ? "Code snippet copied" : "Copy code snippet"}
                  className="btn-press inline-flex min-h-7 w-[68px] items-center justify-start gap-1.5 px-0.5 font-mono text-xs font-medium text-muted-foreground hover:text-foreground sm:justify-end"
                >
                  <span className="relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                    <Copy
                      className={`oss-copy-icon absolute h-3.5 w-3.5 ${
                        copied ? "scale-75 opacity-0" : "scale-100 opacity-100"
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <Check
                      className={`oss-copy-icon absolute h-3.5 w-3.5 text-brand-ink ${
                        copied ? "scale-100 opacity-100" : "scale-75 opacity-0"
                      }`}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </span>
                  <span className={copied ? "text-brand-ink" : ""}>
                    {copied ? "Copied" : "Copy"}
                  </span>
                </button>
                <span className="h-3.5 w-px bg-border" aria-hidden="true" />
                <a
                  href={currentSnippet.prUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="pencil-link text-xs"
                >
                  Inspect {currentSnippet.prNumber}
                </a>
              </div>
            </div>

            <pre
              key={currentSnippet.id}
              className={`${
                ossInstantSwap ? "" : "oss-code-swap"
              } oss-code-scroll min-h-[218px] overflow-x-auto bg-background py-4 font-mono text-[12.5px] leading-[1.68] text-foreground`}
            >
              {currentSnippet.lines.map((line, i) => {
                const trimmed = line.trimStart()
                const isComment = trimmed.startsWith("//")
                const isAdd = line.startsWith("+ ")
                const isDel = line.startsWith("- ")
                const displayLine = isAdd || isDel ? line.slice(2) : line
                const gutterChar = isAdd ? "+" : isDel ? "-" : " "
                const lineClass = isAdd
                  ? "oss-diff-add"
                  : isDel
                    ? "oss-diff-del"
                    : isComment
                      ? "text-muted-foreground/75"
                      : ""
                return (
                  <div key={i} className={`flex gap-3 px-6 py-[1px] ${lineClass}`}>
                    <span className="w-4 shrink-0 select-none text-right tabular-nums text-muted-foreground/50">
                      {i + 1}
                    </span>
                    <span
                      className={`w-2.5 shrink-0 select-none text-center font-semibold ${
                        isAdd || isDel ? "opacity-90" : "opacity-0"
                      }`}
                      aria-hidden="true"
                    >
                      {gutterChar}
                    </span>
                    <span>{displayLine || " "}</span>
                  </div>
                )
              })}
            </pre>

            <div className="flex flex-col gap-3 border-t border-border px-6 py-3.5 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground/80">
                  <span>{currentSnippet.context}</span>
                  <span className="text-border" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-brand-ink">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-brand"
                      aria-hidden="true"
                    />
                    merged
                  </span>
                </div>
                <p className="mt-1 text-xs leading-[1.6] text-muted-foreground">
                  {currentSnippet.summary}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-end">
                <button
                  type="button"
                  onClick={() => stepSnippet(-1)}
                  disabled={visibleSnippets.length <= 1}
                  aria-label="Previous pull request"
                  className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <span className="min-w-[44px] text-center font-mono text-[11px] tabular-nums text-muted-foreground">
                  {String(activeVisibleIdx + 1).padStart(2, "0")}/
                  {String(visibleSnippets.length).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  onClick={() => stepSnippet(1)}
                  disabled={visibleSnippets.length <= 1}
                  aria-label="Next pull request"
                  className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground disabled:opacity-40"
                >
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Selected Projects & Career Record */}
      <section
        id="projects"
        className="page-column scroll-mt-20 border-t border-border py-20"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-balance text-[clamp(1.85rem,3.4vw,2.65rem)] font-bold tracking-[-0.03em]">
              Selected projects &amp; roles
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {currentRole.company} · {dalfinRole.company} · {contractRole.company} · Ministry of
              Public Works
            </p>
          </div>
          <Link href="/projects" className="pencil-link text-sm">
            All {allProjects.length} projects →
          </Link>
        </div>

        {(() => {
          const [leadProject, ...supportingProjects] = showcaseProjects
          return (
            <div className="mt-10 space-y-5">
              {/* Flagship Asymmetric Lead Card (Drift) */}
              {leadProject && (
                <article className="project-card-frame group grid overflow-hidden rounded-[16px] border border-border bg-secondary lg:grid-cols-[1.28fr_1fr]">
                  {leadProject.image && (
                    <ProjectScreenshotFrame
                      src={leadProject.image}
                      alt={leadProject.imageAlt ?? leadProject.title}
                      sizes="(min-width: 1024px) 620px, 100vw"
                      objectPosition="left-top"
                      brightSurface={false}
                      variant="lead"
                      className="border-b border-border lg:border-b-0 lg:border-r"
                    />
                  )}
                  <div className="flex flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-xl font-bold leading-[1.2] tracking-[-0.02em] text-foreground">
                          {leadProject.title}
                        </h3>
                      </div>
                      <p className="mt-2.5 text-sm leading-[1.6] text-muted-foreground">
                        {leadProject.description}
                      </p>
                      {leadProject.facts && leadProject.facts.length > 0 && (
                        <ul className="mt-4 space-y-2 border-t border-border pt-4 text-xs leading-[1.58] text-muted-foreground">
                          {leadProject.facts.map((fact) => (
                            <li key={fact} className="flex gap-2.5">
                              <span
                                aria-hidden="true"
                                className="mt-[0.52em] h-1 w-1 shrink-0 rounded-full bg-brand"
                              />
                              <span>{fact}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
                      <ProjectStackRow stack={leadProject.stack} />
                      <div className="flex items-center gap-4 text-xs">
                        {leadProject.caseStudy && (
                          <Link href={leadProject.caseStudy} className="pencil-link">
                            Case study
                          </Link>
                        )}
                        {leadProject.demo && (
                          <a href={leadProject.demo} className="pencil-link">
                            Live site
                          </a>
                        )}
                        {leadProject.github && (
                          <a href={leadProject.github} className="pencil-link">
                            Code
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              )}

              {/* Supporting Framed Project Plates (3-Column Row) */}
              <div className="grid gap-5 md:grid-cols-3">
                {supportingProjects.map((project) => (
                  <article
                    key={project.title}
                    className="project-card-frame group flex flex-col overflow-hidden rounded-[16px] border border-border bg-secondary"
                  >
                    {project.image && (
                      <ProjectScreenshotFrame
                        src={project.image}
                        alt={project.imageAlt ?? project.title}
                        sizes="(min-width: 768px) 360px, 100vw"
                        objectPosition="top"
                        brightSurface
                        variant="card"
                        className="border-b border-border"
                      />
                    )}
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <h3 className="text-balance text-base font-bold leading-[1.3] tracking-[-0.015em] text-foreground">
                          {project.title}
                        </h3>
                        <p className="mt-2 text-sm leading-[1.58] text-muted-foreground">
                          {project.description}
                        </p>
                      </div>
                      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3.5">
                        <ProjectStackRow stack={project.stack} />
                        <div className="flex items-center gap-4 text-xs">
                          {project.demo && (
                            <a href={project.demo} className="pencil-link">
                              Live site
                            </a>
                          )}
                          {project.github && (
                            <a href={project.github} className="pencil-link">
                              Code
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )
        })()}

        {/* Chronological Editorial Timeline (No Cards: Linear/Stripe Spine Craft) */}
        <div id="about" className="mt-20 scroll-mt-20 border-t border-border pt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-balance text-[clamp(1.85rem,3.4vw,2.65rem)] font-bold leading-[1.08] tracking-[-0.03em] text-foreground">
                Experience
              </h2>
              <p className="mt-2 max-w-[54ch] text-sm leading-[1.6] text-muted-foreground">
                Chronological record across hospital ICU platforms, Go gRPC multiplayer services,
                and Indonesia&apos;s national building-permit APIs.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              2020 to Present · {allExperience.length} roles
            </span>
          </div>

          <ol className="relative mt-10 ml-1.5 border-l border-border pl-6 sm:pl-9">
            {allExperience.map((role, idx) => {
              const isCurrent = idx === 0
              const roleKey = `${role.company}-${role.title}`
              const sentences = splitSentences(role.description)
              const isExpanded = Boolean(expandedRoles[roleKey])
              const visibleStack = isExpanded ? role.stack : role.stack.slice(0, 6)
              const overflowCount = role.stack.length - 6
              return (
                <li
                  key={roleKey}
                  className={`group relative grid gap-x-8 gap-y-3 border-t border-border py-7 transition-colors duration-150 first:border-t-0 first:pt-1 lg:grid-cols-[164px_minmax(0,1fr)_252px] lg:items-baseline ${
                    isCurrent ? "pb-8" : ""
                  }`}
                >
                  {/* Spine Node aligned cleanly on the 1px vertical timeline rail */}
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[30px] h-[11px] w-[11px] rounded-full ring-4 ring-background transition-colors duration-150 sm:-left-[42px] ${
                      idx === 0 ? "top-[7px]" : "top-[33px]"
                    } ${
                      isCurrent
                        ? "bg-brand"
                        : "border-2 border-border bg-background group-hover:border-foreground"
                    }`}
                  />

                  {/* Col 1: Monospace Period & Active Indicator */}
                  <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-start lg:gap-1.5">
                    {role.period && (
                      <span
                        className={`font-mono text-xs tabular-nums transition-colors duration-150 ${
                          isCurrent
                            ? "text-brand-ink font-semibold"
                            : "text-muted-foreground group-hover:text-foreground"
                        }`}
                      >
                        {role.period}
                      </span>
                    )}
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
                        <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
                        Current
                      </span>
                    )}
                  </div>

                  {/* Col 2: Company, Role & Scannable Impact Lines */}
                  <div className="min-w-0">
                    <h3 className="text-base font-bold leading-[1.3] tracking-[-0.015em] text-foreground">
                      <span>{role.company}</span>
                      <span className="font-medium text-muted-foreground"> · {role.title}</span>
                    </h3>

                    {sentences.length > 1 ? (
                      <ul className="mt-3 max-w-[58ch] space-y-2 text-sm leading-[1.62] text-muted-foreground">
                        {sentences.map((line) => (
                          <li key={line} className="flex gap-2.5">
                            <span
                              aria-hidden="true"
                              className={`mt-[0.55em] h-1 w-1 shrink-0 rounded-full ${
                                isCurrent ? "bg-brand" : "bg-muted-foreground/60"
                              }`}
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2.5 max-w-[58ch] text-sm leading-[1.62] text-muted-foreground">
                        {role.description}
                      </p>
                    )}
                  </div>

                  {/* Col 3: Quiet Inline Mini-Icon + Text Stack Ledger (Zero Pill Soup, Tap/Click +N Expand) */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 lg:justify-end lg:pt-0">
                    {visibleStack.map((tech, techIdx) => (
                      <span
                        key={tech}
                        className={`${
                          techIdx >= 6 ? "stack-reveal " : ""
                        }inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors duration-150 group-hover:text-foreground`}
                      >
                        <TechGlyph
                          name={tech}
                          className="opacity-70 transition-opacity duration-150 group-hover:opacity-100"
                        />
                        <span>{tech}</span>
                      </span>
                    ))}
                    {overflowCount > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleRoleStack(roleKey)}
                        aria-expanded={isExpanded}
                        aria-label={
                          isExpanded
                            ? `Show fewer technologies for ${role.company}`
                            : `Show ${overflowCount} more technologies for ${role.company}`
                        }
                        className="btn-press inline-flex min-h-6 touch-manipulation items-center rounded px-1.5 py-0.5 font-mono text-xs tabular-nums text-brand-ink hover:underline"
                      >
                        {isExpanded ? "less" : `+${overflowCount}`}
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>

          {/* Open 4-Column Typographic Core Stack Strip (Zero Card Box Wrapper) */}
          <div className="mt-14 border-t border-border pt-10">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3 className="text-sm font-bold tracking-[-0.01em] text-foreground">
                Core backend stack
              </h3>
              <p className="text-xs text-muted-foreground">
                Backend and distributed systems first, paired with React, Next.js, Svelte 5, and
                Vue frontends.
              </p>
            </div>

            <dl className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
              {backendStack.map((row) => (
                <div key={row.group} className="border-t border-border/70 pt-3.5">
                  <dt className="text-xs font-semibold text-foreground">{row.group}</dt>
                  <dd className="mt-1.5 text-xs leading-[1.65] text-muted-foreground">
                    {row.items}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* 7. Filterable Hiring FAQ (Editorial Numbered Hairline Ledger) */}
      <section id="faq" className="page-column scroll-mt-20 border-t border-border py-20">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,4.5fr)_minmax(0,7.5fr)] lg:items-start">
          <div className="lg:sticky lg:top-24">
            <h2 className="section-heading">Frequently asked questions</h2>
            <p className="mt-3 max-w-[38ch] text-base leading-[1.6] text-muted-foreground">
              Quick answers for recruiters and engineering managers evaluating fit.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-xs">
              <a href={resumeUrl} className="pencil-link text-xs">
                Download resume PDF
              </a>
              <span className="text-border" aria-hidden="true">
                /
              </span>
              <a
                href="#top"
                className="text-muted-foreground transition-colors hover:text-foreground hover:underline hover:decoration-brand hover:underline-offset-4"
              >
                Ask in composer
              </a>
            </div>
            <p className="mt-3 font-mono text-[11px] tabular-nums text-muted-foreground/80">
              {faqItems.length} answers ·{" "}
              <a
                href={`mailto:${emailAddress}`}
                className="text-brand-ink hover:underline hover:underline-offset-4"
              >
                {emailAddress}
              </a>
            </p>
          </div>

          <div className="min-w-0">
            <div
              className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-border"
              role="tablist"
              aria-label="FAQ categories"
            >
              {FAQ_CATEGORIES.map((cat, idx) => {
                const active = faqCategory === cat
                const slug = cat.toLowerCase().replace(/\s+/g, "-")
                const count =
                  cat === "All"
                    ? faqItems.length
                    : faqItems.filter((item) => item.category === cat).length
                return (
                  <button
                    key={cat}
                    id={`faq-cat-${slug}`}
                    type="button"
                    role="tab"
                    tabIndex={active ? 0 : -1}
                    aria-selected={active}
                    aria-controls="faq-list-panel"
                    data-active={active}
                    onClick={() => selectFaqCategory(cat)}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowRight") {
                        e.preventDefault()
                        selectFaqCategory(
                          FAQ_CATEGORIES[(idx + 1) % FAQ_CATEGORIES.length],
                          true
                        )
                      } else if (e.key === "ArrowLeft") {
                        e.preventDefault()
                        selectFaqCategory(
                          FAQ_CATEGORIES[(idx - 1 + FAQ_CATEGORIES.length) % FAQ_CATEGORIES.length],
                          true
                        )
                      } else if (e.key === "Home") {
                        e.preventDefault()
                        selectFaqCategory(FAQ_CATEGORIES[0], true)
                      } else if (e.key === "End") {
                        e.preventDefault()
                        selectFaqCategory(FAQ_CATEGORIES[FAQ_CATEGORIES.length - 1], true)
                      }
                    }}
                    className={`faq-tab btn-press inline-flex min-h-11 items-baseline gap-1.5 py-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand ${
                      active
                        ? "font-semibold text-foreground"
                        : "font-medium text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? "text-brand-ink" : "text-muted-foreground/70"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>

            <div
              id="faq-list-panel"
              role="tabpanel"
              aria-labelledby={`faq-cat-${faqCategory.toLowerCase().replace(/\s+/g, "-")}`}
              className="divide-y divide-border border-b border-border"
            >
              {visibleFaqs.map((item) => {
                const isOpen = openFaq === item.id
                return (
                  <div
                    key={item.id}
                    className={`faq-row ${isOpen ? "bg-secondary/75" : "bg-transparent"}`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-answer-${item.id}`}
                      onClick={() => setOpenFaq(isOpen ? null : item.id)}
                      className="flex min-h-[52px] w-full items-baseline justify-between gap-4 px-3 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
                    >
                      <span className="flex min-w-0 items-baseline gap-3">
                        <span
                          className={`shrink-0 font-mono text-xs tabular-nums ${
                            isOpen ? "text-brand-ink font-semibold" : "text-muted-foreground/65"
                          }`}
                        >
                          {item.num}
                        </span>
                        <span className="text-[15px] font-semibold leading-[1.4] text-foreground">
                          {item.q}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        data-open={isOpen}
                        className={`faq-plus shrink-0 font-mono text-lg leading-none ${
                          isOpen ? "text-brand-ink" : "text-muted-foreground"
                        }`}
                      >
                        +
                      </span>
                    </button>
                    <div
                      id={`faq-answer-${item.id}`}
                      data-open={isOpen}
                      aria-hidden={!isOpen}
                      className="faq-panel"
                    >
                      <div className="overflow-hidden">
                        <p className="max-w-[62ch] pb-4 pl-10 pr-6 text-sm leading-[1.65] text-muted-foreground">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Distinct Lantern Harbor Pier Closing Banner + Live ASCII Sky */}
      <ClosingBanner />
    </div>
  )
}
