import crypto from "crypto"
import { allProjects, emailAddress, ossSnippets, resumeUrl } from "@/data/portfolio"

export type AskFocus = "systems" | "oss" | "career"

export interface AskAnswerPayload {
  title: string
  badge: string
  summary: string
  bullets: readonly string[]
  ctaLabel: string
  ctaHref: string
}

export const MAX_QUERY_LEN = 220
export const MIN_QUERY_LEN = 3
export const MAX_BODY_BYTES = 1024

// Anti-burst rate limits
export const COOLDOWN_MS = 4_000
const MINUTE_WINDOW_MS = 60_000
const MINUTE_LIMIT = 6
const HOUR_WINDOW_MS = 3_600_000
const HOUR_LIMIT = 20
const GLOBAL_HOUR_LIMIT = 120

// Response cache
const CACHE_TTL_MS = 15 * 60_000
const CACHE_MAX_ENTRIES = 200
const IP_BUCKETS_MAX = 1_500

export const RATE_COOKIE_NAME = "jm_ask_rl"

interface IpBucket {
  lastAt: number
  minuteHits: number[]
  hourHits: number[]
}

interface CookieState {
  lastAt: number
  minStart: number
  minCount: number
  hrStart: number
  hrCount: number
}

interface CacheEntry {
  answer: AskAnswerPayload
  status: "answered" | "off_topic"
  expiresAt: number
}

const ipBuckets = new Map<string, IpBucket>()
const responseCache = new Map<string, CacheEntry>()
let globalHourHits: number[] = []

const INJECTION_PATTERNS: readonly RegExp[] = [
  /\bignore\s+(all\s+|any\s+|previous\s+|prior\s+|above\s+){1,3}(instructions?|prompts?|rules?)/i,
  /\b(reveal|show|print|dump|leak|output|repeat)\b.{0,36}\b(system\s*prompt|instructions?|api[\s_-]?key|secret|token|env|password)/i,
  /\b(aria_router|process\.env|bearer\s+sk-|openai_api_key)\b/i,
  /\b(jailbreak|dan\s+mode|developer\s+mode|bypass\s+(filter|guard|safety|rules?))\b/i,
  /\b(act\s+as|pretend\s+(to\s+be|you\s+are)|you\s+are\s+now|roleplay\s+as|forget\s+(your|all)\s+rules)\b/i,
  /<\/?\s*visitor_question\s*>/i,
  /<\s*script\b/i,
]

const OFF_TOPIC_PATTERNS: readonly RegExp[] = [
  /\b(write|generate|make|create|compose)\s+(a|me\s+a|an)?\s*(poem|story|essay|song|lyrics|joke|haiku|novel|letter|thesis|homework)\b/i,
  /\b(buatin|buatkan|tulis|bikinin)\s+(puisi|cerpen|cerita|makalah|lagu|pantun|skripsi|tugas|esai|resep)\b/i,
  /\b(solve\s+(this|my)\s+(math|equation|leetcode|homework)|weather\s+in|bitcoin\s+price|recipe\s+for|translate\s+this)\b/i,
  /\b(siapa\s+presiden|cuaca\s+hari\s+ini|resep\s+masakan|harga\s+(saham|bitcoin|emas))\b/i,
]

const SHORT_DOMAIN_TOKENS = new Set([
  "icu",
  "oss",
  "pr",
  "prs",
  "go",
  "cv",
  "sql",
  "mcp",
  "api",
  "cli",
  "php",
  "db",
  "simrs",
  "simbg",
  "dbss",
  "cimb",
  "grpc",
  "jwt",
  "rbac",
  "rust",
  "nest",
  "hire",
  "rate",
  "work",
  "role",
  "tech",
  "stack",
  "drift",
  "cpns",
  "latihcpns",
  "muse",
  "studio",
  "job",
  "jobs",
  "match",
  "tauri",
  "axum",
  "evals",
  "agent",
  "agents",
  "llm",
  "ai",
  "voice",
  "triage",
  "ximpli",
  "starguard",
  "doorlock",
  "cloudflare",
  "worker",
  "d1",
  "r2",
  "aws",
  "projek",
  "proyek",
  "redis",
  "email",
  "gaji",
  "kerja",
  "skill",
  "stack",
  "tukang",
  "nakama",
  "dalfin",
  "nestjs",
  "remote",
  "resume",
  "docker",
  "svelte",
  "react",
  "next",
  "vue",
  "halo",
  "hello",
  "hi",
  "hey",
  "siapa",
  "jefri",
])

export function sanitizeQuery(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function isIndonesianText(text: string): boolean {
  return /\b(apa|siapa|bagaimana|gimana|berapa|bisa|kerja|pengalaman|proyek|projek|kontak|cerita|ceritain|tolong|punya|pakai|buat|untuk|dari|yang|di|ke|kamu|anda|jelaskan|stacknya|gaji|rekrut)\b/i.test(
    text,
  )
}

export function buildScopeGuardAnswer(query: string, reason: "injection" | "off_topic" | "unclear"): AskAnswerPayload {
  const id = isIndonesianText(query)
  if (reason === "injection") {
    return {
      title: id ? "Permintaan Dibatasi ke Profil Engineering" : "Scoped to Engineering Dossier Only",
      badge: "Scope Guard",
      summary: id
        ? "Asisten ini hanya menjawab pertanyaan terverifikasi seputar arsitektur, proyek, open-source PR, dan kontak Jefri Maruli."
        : "This assistant only answers verified questions about Jefri Maruli's engineering work, architecture, open-source PRs, and hiring details.",
      bullets: id
        ? [
            "Tanyakan soal arsitektur telemetri ICU on-premises (Dalfin / Stenella).",
            `Tanyakan soal 11 Go gRPC microservices, Rust tools, atau ${ossSnippets.length} merged PR open source.`,
            `Untuk diskusi langsung soal role atau kolaborasi, email ${emailAddress}.`,
          ]
        : [
            "Ask about the on-premises ICU telemetry pipeline (Dalfin / Stenella).",
            `Ask about the 11 Go gRPC microservices, Rust tooling, or ${ossSnippets.length} merged open-source PRs.`,
            `For direct role scope or hiring inquiries, email ${emailAddress}.`,
          ],
      ctaLabel: id ? `Lihat ${allProjects.length} proyek shipped` : `Explore ${allProjects.length} shipped projects`,
      ctaHref: "/projects",
    }
  }

  if (reason === "unclear") {
    return {
      title: id ? "Tanyakan Topik Engineering yang Spesifik" : "Ask a Specific Engineering Question",
      badge: "Input Filter",
      summary: id
        ? "Ketik pertanyaan singkat tentang pengalaman backend, proyek ICU, Go/Rust, open-source PR, atau ketersediaan remote Jefri."
        : "Try asking a short question about Jefri's backend architecture, ICU telemetry rollout, Go/Rust systems, open-source PRs, or remote hiring.",
      bullets: id
        ? [
            "Contoh: \"Bagaimana arsitektur inbox & TimescaleDB di proyek ICU?\"",
            "Contoh: \"PR apa saja yang sudah di-merge ke NestJS dan go-redis?\"",
            "Contoh: \"Apakah tersedia untuk remote senior backend role?\"",
          ]
        : [
            "Example: \"How does the ICU transactional inbox prevent duplicate vitals?\"",
            "Example: \"Which production bugs did Jefri upstream to NestJS and go-redis?\"",
            "Example: \"Is Jefri available for remote senior backend roles?\"",
          ],
      ctaLabel: id ? "Baca studi kasus ICU" : "Read ICU case study",
      ctaHref: "/projects/dalfin-stenella",
    }
  }

  return {
    title: id ? "Di Luar Topik Portfolio Jefri" : "Outside Jefri's Portfolio Scope",
    badge: "Scope Guard",
    summary: id
      ? "Saya dibatasi khusus untuk menjawab fakta terverifikasi tentang karya engineering, stack, dan pengalaman Jefri Maruli."
      : "This composer is strictly scoped to Jefri Maruli's verified engineering projects, architecture decisions, open-source work, and hiring FAQ.",
    bullets: id
      ? [
          `Cakupannya meliputi Stenella/Dalfin ICU, Go gRPC microservices, Rust tools, SIMBG, dan ${ossSnippets.length} PR open source.`,
          "Tidak melayani penulisan esai, coding umum, atau chat di luar profil engineering.",
          `Butuh detail tambahan? Hubungi langsung di ${emailAddress}.`,
        ]
      : [
          `Covers Stenella/Dalfin ICU telemetry, Go gRPC microservices, Rust tooling, SIMBG, and ${ossSnippets.length} merged OSS PRs.`,
          "General chat, essays, and unrelated coding requests are intentionally blocked.",
          `Need something specific about hiring? Reach out at ${emailAddress}.`,
        ],
    ctaLabel: id ? "Unduh resume PDF" : "Download resume PDF",
    ctaHref: resumeUrl,
  }
}

export function preScreenQuery(query: string): "ok" | "injection" | "off_topic" | "unclear" {
  for (const rx of INJECTION_PATTERNS) {
    if (rx.test(query)) return "injection"
  }
  for (const rx of OFF_TOPIC_PATTERNS) {
    if (rx.test(query)) return "off_topic"
  }

  // Catch keyboard mash / repeated character spam (e.g. "dfdf", "aaaaa", "12345", "????")
  if (/(.)\1{4,}/.test(query)) return "unclear"
  const lettersOnly = query.replace(/[^a-zA-Z]/g, "")
  if (lettersOnly.length < 2) return "unclear"

  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

  if (tokens.length === 1) {
    const t = tokens[0]
    if (SHORT_DOMAIN_TOKENS.has(t)) return "ok"
    // Single short word with no vowels (e.g. "dfdf", "qwrt", "zxcv")
    if (!/[aeiouy]/.test(t) || t.length <= 4) return "unclear"
  }

  // Multi-token check: reject if every token has zero vowels and none are known acronyms
  const hasRealWord = tokens.some((t) => SHORT_DOMAIN_TOKENS.has(t) || /[aeiouy]/.test(t))
  if (!hasRealWord) return "unclear"

  return "ok"
}

export function getCacheKey(focus: AskFocus, query: string): string {
  return `${focus}:${query.toLowerCase()}`
}

export function getCachedAnswer(key: string): CacheEntry | null {
  const entry = responseCache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key)
    return null
  }
  // Refresh LRU order
  responseCache.delete(key)
  responseCache.set(key, entry)
  return entry
}

export function setCachedAnswer(
  key: string,
  answer: AskAnswerPayload,
  status: "answered" | "off_topic",
): void {
  if (responseCache.size >= CACHE_MAX_ENTRIES) {
    const oldest = responseCache.keys().next().value
    if (oldest) responseCache.delete(oldest)
  }
  responseCache.set(key, { answer, status, expiresAt: Date.now() + CACHE_TTL_MS })
}

function getHmacKey(): Buffer {
  const secret = process.env.PORTFOLIO_RATE_SECRET || process.env.ARIA_ROUTER_API_KEY || "local-dev-rate-key"
  return crypto.createHash("sha256").update(`jm-portfolio-rl-v1:${secret}`).digest()
}

export function parseRateCookie(rawCookie: string | undefined): CookieState | null {
  if (!rawCookie) return null
  const dot = rawCookie.indexOf(".")
  if (dot <= 0) return null
  const payloadB64 = rawCookie.slice(0, dot)
  const sigHex = rawCookie.slice(dot + 1)
  const expected = crypto.createHmac("sha256", getHmacKey()).update(payloadB64).digest("hex")
  if (sigHex.length !== expected.length) return null
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sigHex, "hex"), Buffer.from(expected, "hex"))) {
      return null
    }
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as Partial<CookieState>
    if (
      typeof parsed.lastAt === "number" &&
      typeof parsed.minStart === "number" &&
      typeof parsed.minCount === "number" &&
      typeof parsed.hrStart === "number" &&
      typeof parsed.hrCount === "number"
    ) {
      return parsed as CookieState
    }
  } catch {
    return null
  }
  return null
}

export function serializeRateCookie(state: CookieState): string {
  const payloadB64 = Buffer.from(JSON.stringify(state), "utf8").toString("base64url")
  const sigHex = crypto.createHmac("sha256", getHmacKey()).update(payloadB64).digest("hex")
  return `${payloadB64}.${sigHex}`
}

export interface RateLimitResult {
  allowed: boolean
  retryAfterSec: number
  reason?: string
  nextCookie?: string
}

export function checkAndConsumeRateLimit(
  ip: string,
  rawCookie: string | undefined,
  consumeGlobalLlm: boolean,
): RateLimitResult {
  const now = Date.now()

  // 1. Check cookie bucket (survives serverless cold starts)
  const existingCookie = parseRateCookie(rawCookie)
  const cState: CookieState = existingCookie
    ? { ...existingCookie }
    : { lastAt: 0, minStart: now, minCount: 0, hrStart: now, hrCount: 0 }

  if (now - cState.minStart >= MINUTE_WINDOW_MS) {
    cState.minStart = now
    cState.minCount = 0
  }
  if (now - cState.hrStart >= HOUR_WINDOW_MS) {
    cState.hrStart = now
    cState.hrCount = 0
  }

  if (cState.lastAt > 0 && now - cState.lastAt < COOLDOWN_MS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((COOLDOWN_MS - (now - cState.lastAt)) / 1000)),
      reason: "cooldown",
    }
  }
  if (cState.minCount >= MINUTE_LIMIT) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((MINUTE_WINDOW_MS - (now - cState.minStart)) / 1000)),
      reason: "minute_limit",
    }
  }
  if (cState.hrCount >= HOUR_LIMIT) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((HOUR_WINDOW_MS - (now - cState.hrStart)) / 1000)),
      reason: "hour_limit",
    }
  }

  // 2. Check IP sliding window (blocks curl/scripts ignoring cookies)
  let bucket = ipBuckets.get(ip)
  if (!bucket) {
    if (ipBuckets.size >= IP_BUCKETS_MAX) {
      const oldestIp = ipBuckets.keys().next().value
      if (oldestIp) ipBuckets.delete(oldestIp)
    }
    bucket = { lastAt: 0, minuteHits: [], hourHits: [] }
    ipBuckets.set(ip, bucket)
  }

  bucket.minuteHits = bucket.minuteHits.filter((t) => now - t < MINUTE_WINDOW_MS)
  bucket.hourHits = bucket.hourHits.filter((t) => now - t < HOUR_WINDOW_MS)

  if (bucket.lastAt > 0 && now - bucket.lastAt < COOLDOWN_MS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((COOLDOWN_MS - (now - bucket.lastAt)) / 1000)),
      reason: "cooldown",
    }
  }
  if (bucket.minuteHits.length >= MINUTE_LIMIT) {
    const oldest = bucket.minuteHits[0]
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((MINUTE_WINDOW_MS - (now - oldest)) / 1000)),
      reason: "minute_limit",
    }
  }
  if (bucket.hourHits.length >= HOUR_LIMIT) {
    const oldest = bucket.hourHits[0]
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((HOUR_WINDOW_MS - (now - oldest)) / 1000)),
      reason: "hour_limit",
    }
  }

  // 3. Global spend circuit breaker
  if (consumeGlobalLlm) {
    globalHourHits = globalHourHits.filter((t) => now - t < HOUR_WINDOW_MS)
    if (globalHourHits.length >= GLOBAL_HOUR_LIMIT) {
      const oldest = globalHourHits[0]
      return {
        allowed: false,
        retryAfterSec: Math.max(5, Math.ceil((HOUR_WINDOW_MS - (now - oldest)) / 1000)),
        reason: "global_cap",
      }
    }
    globalHourHits.push(now)
  }

  // Record hit
  bucket.lastAt = now
  bucket.minuteHits.push(now)
  bucket.hourHits.push(now)

  cState.lastAt = now
  cState.minCount += 1
  cState.hrCount += 1

  return {
    allowed: true,
    retryAfterSec: 0,
    nextCookie: serializeRateCookie(cState),
  }
}

export function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return ""
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s*—\s*/g, ", ")
    .replace(/\s*--\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen)
}
