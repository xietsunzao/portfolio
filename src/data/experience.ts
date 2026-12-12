export type Role = {
  title: string
  company: string
  // Left out when unknown, never guessed.
  period?: string
  description: string
  stack: readonly string[]
}

export const experience: readonly Role[] = [
  {
    title: "Senior Back End Engineer (Remote)",
    company: "Stenella Care",
    period: "Nov 2026 - Present",
    description:
      "Built ICU flowsheet PDF exports for 4 hospitals in trial or onboarding, with the template chosen per hospital license. Integrated a public hospital's SIMRS on-site: MRN lookup, admission, and device results posted every 5 minutes per ICU patient, with 1,221 uploads in a 1-week pilot, all accepted. Built and maintain the Rust desktop installer and Linux CLI that deploy the platform on hospital servers; the first 2-bed ICU pilot logged over 1 million device readings in 2 weeks.",
    stack: ["TypeScript", "NestJS", "Prisma", "PostgreSQL", "Rust", "Go", "Tauri", "RabbitMQ", "Docker Compose", "CI/CD"],
  },
  {
    title: "Senior Back End Engineer",
    company: "Dalfin HealthCare",
    period: "Feb 2025 - Oct 2026",
    description:
      "Built the medical device webhook receiver for ICU telemetry: a transactional inbox claimed with FOR UPDATE SKIP LOCKED, retry with backoff, and idempotent alarm deduplication, writing per-minute vitals into TimescaleDB. Built a WebSocket gateway for live vitals and alarms per bed, with per-device routing so hospitals move off the legacy telemetry service without downtime. Designed the OAuth 2.0 authorization service with JWKS key rotation, and RBAC that gates hospital access by contract and payment status.",
    stack: [
      "NestJS",
      "TypeScript",
      "Prisma",
      "PostgreSQL",
      "TimescaleDB",
      "Redis",
      "BullMQ",
      "WebSocket",
      "Docker",
      "GitHub Actions",
    ],
  },
  {
    title: "Back End Engineer (Contract)",
    company: "Not Boring Company",
    period: "Aug 2025 - Jul 2026",
    description:
      "Built Go gRPC microservices for a real-time multiplayer game: 11 services, owning auth, user, social and server. Built Rust automation bots that manage wallets with secp256k1 keys and BIP39/BIP32 derivation.",
    stack: ["Go", "gRPC", "Protocol Buffers", "Rust", "Tokio", "SQLx", "PostgreSQL", "Redis", "TypeScript"],
  },
  {
    title: "Full Stack Engineer",
    company: "Melkhior Teknologi",
    period: "Jan 2024 - Dec 2024",
    description:
      "Migrated Ximpli-Me from a Laravel monolith to NestJS microservices. Built CIMB Niaga's branch publishing module (banner and TV content) and reconciliation module in Python and Node.js.",
    stack: [
      "Python",
      "Node.js",
      "JavaScript",
      "TypeScript",
      "NestJS",
      "Laravel",
      "Bootstrap",
      "MongoDB",
      "Websocket",
      "Docker",
      "Microservices",
      "Next.js",
      "Tailwind CSS",
      "React",
      "Prisma",
      "MySQL",
      "Git",
      "GitLab",
      "CI/CD",
    ],
  },
  {
    title: "Back End Developer",
    company: "Ministry of Public Works and Housing",
    period: "Aug 2020 - Dec 2023",
    description:
      "Developed and maintained the APIs that receive licensing requests from the national OSS system and send processed results back to it.",
    stack: ["PHP", "CodeIgniter", "OOP", "REST API", "MySQL", "Git", "GitLab"],
  },
  {
    title: "Mentor Back End Developer",
    company: "STMIK Mardira Indonesia",
    description:
      "Mentored students in the backend developer program on REST API design, databases and server-side code.",
    stack: ["MySQL", "PHP", "OOP", "REST API", "Git", "GitHub", "Slack"],
  },
  {
    title: "Mentor Programming",
    company: "Creative Student Association",
    period: "Sep 2019 - Dec 2020",
    description:
      "Mentored a student team building an IoT smart presence system, and wrote project-based learning modules.",
    stack: ["HTML/CSS", "JavaScript", "Node.js", "PHP", "MySQL", "Laravel", "Git", "GitHub"],
  },
]
