export type Project = {
  title: string
  description: string
  image?: string
  imageAlt?: string
  stack: readonly string[]
  facts?: readonly string[]
  demo?: string
  github?: string
  caseStudy?: string
}

export const projects: readonly Project[] = [
  {
    title: "Dalfin Intelligent ICU Care",
    description:
      "Real-time ICU patient monitoring, installed on-premises in each hospital. Bedside devices stream vitals to a live dashboard for ICU staff, and device results and chart links go to the hospital's own SIMRS.",
    caseStudy: "/projects/dalfin-stenella",
    stack: ["NestJS", "TypeScript", "PostgreSQL", "TimescaleDB", "Prisma", "RabbitMQ", "FastAPI", "Docker"],
    facts: [
      "Designed the on-premises deployment, a Docker Compose bundle of the NestJS backend, React dashboard and FastAPI telemetry service.",
      "Hospital IT staff install it themselves through a desktop installer, since patient data stays on site and no engineer is there to help.",
      "Licensing checks a cloud API with a 30-day offline grace period, so a network outage never stops monitoring.",
    ],
  },
  {
    title: "Drift",
    description:
      "Personal desktop AI studio (also known as Drift Studio) where AI agents draw vector art for Adobe Stock. A lead agent splits each picture among up to 3 painter agents, and every drawing passes an automated quality gate before upload.",
    image: "/projects/drift.png",
    caseStudy: "/projects/drift",
    imageAlt: "Drift's Batches page, a grid of vector art batches drawn by the agents",
    stack: ["Rust", "Tauri 2", "Svelte 5", "TypeScript", "MCP", "Claude Code", "Codex CLI"],
    facts: [
      "The agents draw through a 7-tool MCP server written in Rust; Claude Code, Antigravity CLI, and Codex CLI all connect to it.",
      "A design that fails the quality gate stays out of the batch folder; Adobe Stock approval rose from 65% to 87% after batches moved to Drift.",
      "Enforces a 300-line per-file architecture cap in both cargo test and ESLint.",
    ],
  },
  {
    title: "CAT SKD CPNS",
    description:
      "Full 110-question civil-service exam simulator and AI study workspace built to help family prepare for Indonesia's CPNS exam without paywalled tryout packs. Pairs a clean layered Go API with interactive visual step-by-step tutoring.",
    image: "/projects/cpns.png",
    imageAlt: "CAT SKD CPNS practice mode showing synchronized question highlights and guided AI visual breakdown",
    demo: "https://dev.latihcpns.web.id",
    stack: ["Go", "SQLite", "SvelteKit 5", "TypeScript", "KaTeX", "Gemini API", "OpenAI API", "Playwright"],
    facts: [
      "Clean layered Go backend (domain, service, HTTP API, SQLite repository) with per-module unit tests, golangci-lint and coverage gates.",
      "Multi-provider AI Mentor (Gemini + OpenAI) with voice TTS explanations, daily per-user quota limits, and cross-pane text highlighting.",
      "Simulates official 110-question BKN SKD scoring (TWK, TIU, TKP) with KaTeX math rendering, option elimination, and threshold rankings.",
    ],
  },
  {
    title: "tukang",
    description:
      "Personal coding-agent harness built in Rust (axum) and Svelte 5. Runs tool-calling sessions across local workspaces or persistent remote SSH workers, streaming live terminal output, inline file diffs, and token context budgets.",
    image: "/projects/tukang.png",
    imageAlt: "tukang coding-agent harness showing before/after hoist benchmark metrics, inline Rust diff, and context budget inspector",
    stack: ["Rust", "axum", "Tauri 2", "Svelte 5", "TypeScript", "SSH"],
    facts: [
      "Hoisted prompt and tool-spec serialization from 100 rebuilds to 1 per turn (1.67 MB to 16.7 KB serialized JSON, ~20.5 ms to 178.7 us).",
      "Works with any OpenAI-compatible provider (DeepSeek, GLM, OpenRouter, Ollama) and manages persistent remote SSH workers from ~/.ssh/config.",
      "Ships with a live context budget breakdown, background task runner, and an automated test suite for its harness guardrails.",
    ],
  },
  {
    title: "Job Match",
    description:
      "Private remote-job ranking, email-synced application pipeline, auto-apply outbox, and CV bullet auditor running on Cloudflare Workers and D1. Scores postings against real CV evidence, tracks stage transitions on a chronological timeline, and screens email leads with Aria Router (DeepSeek Flash).",
    image: "/projects/job-match.png",
    imageAlt: "Job Match pipeline view showing ranked roles, stage workflow stepper, and chronological email activity timeline",
    stack: ["TypeScript", "Cloudflare Workers", "D1 (SQLite)", "React 19", "Web Crypto API", "Apps Script", "DeepSeek Flash"],
    facts: [
      "Zero-framework pure TypeScript Worker (1 ms cold start) with PBKDF2-SHA256 login, rate-limited auth, and strict self-only CSP.",
      "Aggregates 600+ remote engineering postings from 10 sources: Himalayas, Remote OK, Jobicy, Remotive, We Work Remotely, Working Nomads, Arbeitnow, Jobspresso, Hacker News, and direct Ashby/Greenhouse/Lever ATS boards.",
      "Gmail Apps Script bridge syncs interview/offer/rejection replies every 5 minutes into a read-only D1 timeline and runs a daily-5 auto-apply workflow with live CV PDF availability checks and anti-LLM honeypot filtering.",
    ],
  },
  {
    title: "Muse Studio",
    description:
      "Isolated multi-account desktop workspace built with Rust, Tauri 2, and Svelte 5. Keeps each account inside its own WebView2 data directory with fail-closed global network routing and per-profile privacy hardening.",
    image: "/projects/muse-studio.png",
    imageAlt: "Muse Studio multi-account isolated desktop workspace with active forwarder route and account switcher",
    stack: ["Rust", "Tauri 2", "Svelte 5", "TypeScript", "WebView2"],
    facts: [
      "Strict per-account WebView2 profile isolation with zero Tauri IPC capabilities exposed to child webviews.",
      "Fail-closed Rust forward proxy routing with WebRTC local-IP leak blocking and exit-IP timezone/locale matching.",
      "Configurable fingerprint hardening profiles (Standard, Balanced, Strict) plus built-in leak test and diagnostics.",
    ],
  },
  {
    title: "SIMBG - Building Management System",
    description:
      "Building permit system for Indonesia's Ministry of Public Works and Housing, including the APIs that exchange licensing requests and results with the national OSS system.",
    image: "/projects/project-1.png",
    imageAlt: "SIMBG landing page, Sistem Informasi Manajemen Bangunan Gedung",
    demo: "https://simbg.pu.go.id",
    stack: ["PHP", "CodeIgniter", "MySQL", "Bootstrap"],
  },
  {
    title: "DBSS - Digital Banking Support System",
    description:
      "Internal system for Bank Indonesia that supports the implementation of the Digital Banking System.",
    image: "/projects/project-2.png",
    stack: ["PHP", "CodeIgniter", "MySQL", "Bootstrap"],
  },
  {
    title: "Ximpli-Me",
    description: "Work platform that puts team chat and project management in one app.",
    image: "/projects/project-3.png",
    demo: "https://app.ximpli-me.com",
    stack: ["Laravel", "NestJS", "MongoDB", "Node.js", "TypeScript"],
  },
  {
    title: "Smart Presence Doorlock",
    description: "Door lock that checks a person's RFID card before it opens the room.",
    image: "/projects/project-4.png",
    stack: ["Node.js", "MySQL", "Laravel", "JavaScript", "Bootstrap"],
  },
  {
    title: "Ximpli-Me API Documentation",
    description:
      "Docusaurus site documenting the Ximpli-Me API, with authentication guides, endpoint references and interactive examples.",
    image: "/projects/project-5.png",
    imageAlt: "Ximpli-Me API documentation home page",
    github: "https://github.com/xietsunzao/ximpli-documentation/",
    stack: ["React", "TypeScript", "Docusaurus", "MDX", "CSS", "Webpack"],
  },
  {
    title: "Ximpli-Me Developer",
    description:
      "Developer portal where Ximpli-Me integrators manage API access and track key usage and integration metrics.",
    image: "/projects/project-6.png",
    stack: ["React", "Next.js", "TypeScript", "Tailwind CSS"],
  },
  {
    title: "MyStarguard",
    description:
      "Staff system for security guard teams. Guards clock in by scanning a QR code, and supervisors see each guard's GPS location live.",
    image: "/projects/project-7.png",
    imageAlt: "MyStarguard admin page assigning guards to a site, with clock-in and clock-out times",
    demo: "https://mystarguard.com/",
    stack: ["PHP", "CodeIgniter", "MySQL", "Bootstrap"],
  },
  {
    title: "File Explorer",
    description:
      "Web file manager with nested folders and drag-and-drop uploads, built on Nuxt with an Express API.",
    image: "/projects/project-8.png",
    github: "https://github.com/xietsunzao/file-manager",
    stack: ["Vue.js", "Nuxt", "Tailwind CSS", "Express"],
  },
]
