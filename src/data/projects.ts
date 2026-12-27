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
      "Real-time ICU patient monitoring, installed on-premises in each hospital. Bedside devices stream vitals to a live dashboard for ICU staff, and device results go to the hospital's own SIMRS.",
    caseStudy: "/projects/dalfin-icucare",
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
      "The agents draw through an MCP server written in Rust; Claude Code, Antigravity CLI, and Codex CLI all connect to it.",
      "A design that fails the quality gate stays out of the batch folder.",
      "Enforces a 300-line per-file architecture cap in both cargo test and ESLint.",
    ],
  },
  {
    title: "CAT SKD CPNS",
    description:
      "Full 110-question civil-service exam simulator and AI study workspace built to help family prepare for Indonesia's CPNS exam without paywalled tryout packs. A Go API keeps the clock and the scores, and an AI mentor explains each question step by step.",
    image: "/projects/cpns.png",
    imageAlt: "CAT SKD CPNS practice mode showing synchronized question highlights and guided AI visual breakdown",
    demo: "https://dev.latihcpns.web.id",
    caseStudy: "/projects/cpns",
    stack: ["Go", "SQLite", "SvelteKit", "Svelte 5", "TypeScript", "KaTeX", "Gemini API", "Playwright"],
    facts: [
      "Clean layered Go backend (domain, service, HTTP API, SQLite repository) with per-module unit tests, golangci-lint and coverage gates.",
      "The AI mentor works with Gemini or any OpenAI-compatible API. Each lesson must match the official answer key, or a rule-based one replaces it.",
      "Scores 110 questions in three parts, each with its own pass mark: TWK 65, TIU 80 and TKP 166. The ranking puts everyone who passed all three first, then goes by total score.",
    ],
  },
  {
    title: "Tukang",
    description:
      "Personal coding-agent harness built in Rust (axum) and Svelte 5. Runs tool-calling sessions across local workspaces or persistent remote SSH workers, streaming live terminal output, inline file diffs, and token context budgets.",
    image: "/projects/tukang-window.webp",
    caseStudy: "/projects/tukang",
    imageAlt: "Tukang asks before it edits a file: the diff, the possible answers and the context meter, in a sample session",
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
      "Private tool that ranks remote backend jobs against my CV and tracks each application. Every score shows which skills counted, and job emails move an application to interview, offer or rejected.",
    image: "/projects/job-match-pipeline.webp",
    imageAlt: "Job Match pipeline with sample companies: scored roles on the left, one application's timeline on the right",
    stack: ["TypeScript", "Cloudflare Workers", "D1 (SQLite)", "React 19", "Web Crypto API", "Apps Script", "DeepSeek Flash"],
    facts: [
      "One Cloudflare Worker with a D1 database serves the React app and the API, behind a login with rate limits and a strict CSP.",
      "Collects over 600 remote postings from 10 sources, including the public Ashby, Greenhouse and Lever job board APIs.",
      "Reads job emails from Gmail every 5 minutes and shows each status change on a timeline.",
      "Email applications are capped at five a day, and a posting with special instructions waits as a draft for review.",
    ],
  },
  {
    title: "Muse Studio",
    description:
      "Desktop workspace for the Muse assistant that keeps separate profiles apart. Each profile has its own cookies and storage, and network traffic goes through one Rust service that blocks everything until the connection is verified.",
    image: "/projects/muse-studio-window.webp",
    imageAlt: "Muse Studio with sample profiles on the left and the Muse assistant open in one of them",
    stack: ["Rust", "Tauri 2", "Svelte 5", "TypeScript", "WebView2"],
    facts: [
      "Each profile runs in its own WebView2 data directory, and the web pages inside get no access to Tauri commands.",
      "If the tunnel or its health check fails, pages stay hidden instead of falling back to an open connection.",
      "Private keys and passwords stay in the operating system's keyring and never reach the frontend.",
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
      "Internal system for CIMB Niaga that supports the implementation of the Digital Banking System.",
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
