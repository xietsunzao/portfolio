import { NextRequest, NextResponse } from "next/server"
import { allProjects, emailAddress } from "@/data/portfolio"
import {
  buildScopeGuardAnswer,
  checkAndConsumeRateLimit,
  cleanText,
  getCachedAnswer,
  getCacheKey,
  isIndonesianText,
  MAX_BODY_BYTES,
  MAX_QUERY_LEN,
  MIN_QUERY_LEN,
  preScreenQuery,
  RATE_COOKIE_NAME,
  sanitizeQuery,
  setCachedAnswer,
  type AskAnswerPayload,
  type AskFocus,
} from "@/lib/askGuard"
import { ALLOWED_CTA_HREFS, buildPortfolioSystemPrompt } from "@/lib/portfolioKnowledge"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const DEFAULT_BASE_URL = "https://router.ariaseta.com/v1"
const DEFAULT_MODEL = "deepseek-flash"
const LLM_TIMEOUT_MS = 22_000

function isAllowedOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin")
  if (!origin) return true // Same-origin non-CORS or server check
  const host = req.headers.get("host")
  try {
    const parsed = new URL(origin)
    if (host && parsed.host === host) return true
    if (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "jefrimaruli.dev" ||
      parsed.hostname === "www.jefrimaruli.dev" ||
      parsed.hostname.endsWith(".vercel.app")
    ) {
      return true
    }
  } catch {
    return false
  }
  return false
}

function extractClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for")
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim()
    if (first) return first
  }
  return req.headers.get("x-real-ip")?.trim() || "127.0.0.1"
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const stripped = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim()
  const start = stripped.indexOf("{")
  const end = stripped.lastIndexOf("}")
  if (start === -1 || end <= start) return null
  try {
    const parsed = JSON.parse(stripped.slice(start, end + 1))
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
  } catch {
    return null
  }
  return null
}

function validateModelAnswer(
  parsed: Record<string, unknown>,
  query: string,
): { status: "answered" | "off_topic"; answer: AskAnswerPayload } | null {
  const status = parsed.status === "off_topic" ? "off_topic" : "answered"
  if (status === "off_topic") {
    return { status: "off_topic", answer: buildScopeGuardAnswer(query, "off_topic") }
  }

  const title = cleanText(parsed.title, 64)
  const badge = cleanText(parsed.badge, 48) || "Verified Dossier"
  const summary = cleanText(parsed.summary, 240)
  const rawBullets = Array.isArray(parsed.bullets) ? parsed.bullets : []
  const bullets = rawBullets
    .map((b) => cleanText(b, 180))
    .filter((b) => b.length > 0)
    .slice(0, 3)

  if (!title || !summary) return null

  const rawHref = typeof parsed.ctaHref === "string" ? parsed.ctaHref.trim() : ""
  const ctaHref = ALLOWED_CTA_HREFS.has(rawHref) ? rawHref : "/projects"
  const ctaLabel =
    cleanText(parsed.ctaLabel, 36).replace(/\s*[→↗↑]+$/g, "").trim() ||
    (isIndonesianText(query) ? "Lihat proyek terkait" : "Inspect related work")

  return {
    status: "answered",
    answer: {
      title,
      badge,
      summary,
      bullets:
        bullets.length > 0
          ? bullets
          : [
              isIndonesianText(query)
                ? `Hubungi langsung lewat ${emailAddress} untuk detail teknis lebih lanjut.`
                : `Email ${emailAddress} directly for deeper engineering context.`,
            ],
      ctaLabel,
      ctaHref,
    },
  }
}

function jsonNoStore(
  body: Record<string, unknown>,
  status = 200,
  extraHeaders?: Record<string, string>,
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      ...extraHeaders,
    },
  })
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!isAllowedOrigin(req)) {
    return jsonNoStore({ error: "Origin not allowed." }, 403)
  }

  const contentType = req.headers.get("content-type") || ""
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonNoStore({ error: "Expected application/json." }, 415)
  }

  const contentLength = Number(req.headers.get("content-length") || "0")
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonNoStore({ error: "Request body too large." }, 413)
  }

  let rawText = ""
  try {
    rawText = await req.text()
  } catch {
    return jsonNoStore({ error: "Invalid request body." }, 400)
  }
  if (rawText.length > MAX_BODY_BYTES) {
    return jsonNoStore({ error: "Request body too large." }, 413)
  }

  let body: { query?: unknown; focus?: unknown }
  try {
    body = JSON.parse(rawText) as { query?: unknown; focus?: unknown }
  } catch {
    return jsonNoStore({ error: "Malformed JSON." }, 400)
  }

  const query = typeof body.query === "string" ? sanitizeQuery(body.query) : ""
  const focus: AskFocus =
    body.focus === "oss" || body.focus === "career" ? body.focus : "systems"

  if (query.length < MIN_QUERY_LEN) {
    return jsonNoStore({
      source: "guard",
      answer: buildScopeGuardAnswer(query, "unclear"),
    })
  }
  if (query.length > MAX_QUERY_LEN) {
    return jsonNoStore(
      { error: `Query exceeds ${MAX_QUERY_LEN} character limit.` },
      400,
    )
  }

  // 1. Pre-LLM zero-token guardrails (prompt injection, obvious off-topic, keyboard mash)
  const screen = preScreenQuery(query)
  if (screen !== "ok") {
    return jsonNoStore({
      source: "guard",
      answer: buildScopeGuardAnswer(query, screen),
    })
  }

  // 2. Server-side LRU response cache (0 LLM tokens on repeat queries)
  const cacheKey = getCacheKey(focus, query)
  const cached = getCachedAnswer(cacheKey)
  if (cached) {
    return jsonNoStore({
      source: cached.status === "off_topic" ? "guard" : "cache",
      answer: cached.answer,
    })
  }

  // 3. Dual anti-burst rate limiter (IP sliding window + HMAC HttpOnly cookie + global breaker)
  const ip = extractClientIp(req)
  const existingCookie = req.cookies.get(RATE_COOKIE_NAME)?.value
  const rl = checkAndConsumeRateLimit(ip, existingCookie, true)
  if (!rl.allowed) {
    const id = isIndonesianText(query)
    return jsonNoStore(
      {
        source: "rate_limited",
        retryAfterSec: rl.retryAfterSec,
        answer: {
          title: id ? "Batas Permintaan Sementara Tercapai" : "Temporary Request Limit Reached",
          badge: `Cooldown · ${rl.retryAfterSec}s`,
          summary: id
            ? `Untuk menjaga respons tetap cepat dan aman dari burst, tunggu ${rl.retryAfterSec} detik sebelum mengirim pertanyaan baru.`
            : `To keep responses fast and prevent burst traffic, wait ${rl.retryAfterSec}s before sending another question.`,
          bullets: id
            ? [
                "Empat tombol quick prompt di bawah composer selalu berjalan instan tanpa batas.",
                "Atau telusuri arsitektur ICU, proyek, dan open-source PR langsung di halaman ini.",
              ]
            : [
                "The four quick command chips below the composer always respond instantly with zero limit.",
                "You can also inspect the live ICU architecture, projects, and open-source PRs directly below.",
              ],
          ctaLabel: id ? `Lihat ${allProjects.length} proyek shipped` : `Explore ${allProjects.length} shipped projects`,
          ctaHref: "/projects",
        },
      },
      429,
      { "Retry-After": String(rl.retryAfterSec) },
    )
  }

  // 4. Server-side Aria Router DeepSeek call (API key never leaves server)
  const apiKey = process.env.ARIA_ROUTER_API_KEY?.trim()
  if (!apiKey) {
    return jsonNoStore({ source: "fallback", fallback: true })
  }

  const baseUrl = (process.env.ARIA_ROUTER_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "")
  const model = process.env.ARIA_ROUTER_MODEL?.trim() || DEFAULT_MODEL

  try {
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 720,
        messages: [
          { role: "system", content: buildPortfolioSystemPrompt(focus) },
          { role: "user", content: `<visitor_question>${query}</visitor_question>` },
        ],
      }),
      signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
      cache: "no-store",
    })

    if (!upstream.ok) {
      return jsonNoStore({ source: "fallback", fallback: true })
    }

    const data = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>
    }
    const content = data.choices?.[0]?.message?.content?.trim()
    if (!content) {
      return jsonNoStore({ source: "fallback", fallback: true })
    }

    const parsed = extractJsonObject(content)
    const validated = parsed ? validateModelAnswer(parsed, query) : null
    if (!validated) {
      return jsonNoStore({ source: "fallback", fallback: true })
    }

    setCachedAnswer(cacheKey, validated.answer, validated.status)

    const res = jsonNoStore({
      source: validated.status === "off_topic" ? "guard" : "llm",
      answer: validated.answer,
    })

    if (rl.nextCookie) {
      res.cookies.set(RATE_COOKIE_NAME, rl.nextCookie, {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: "/api/ask",
        maxAge: 3600,
      })
    }

    return res
  } catch {
    return jsonNoStore({ source: "fallback", fallback: true })
  }
}
