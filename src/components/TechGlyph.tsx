"use client"

import type React from "react"

export interface TechGlyphProps {
  name: string
  className?: string
}

const ICON_PROPS = {
  width: 13,
  height: 13,
  viewBox: "0 0 16 16",
  fill: "none",
  "aria-hidden": true as const,
}

/**
 * Consistent 13px monochrome line glyphs (1.35px stroke, currentColor) for
 * concrete languages, frameworks, databases, and developer tools.
 * General concepts (OOP, REST API, Microservices, CI/CD, Protocol Buffers)
 * intentionally return null so plain text speaks without decorative icons.
 */
export function TechGlyph({ name, className = "" }: TechGlyphProps): React.JSX.Element | null {
  const key = name.trim().toLowerCase()
  const cls = `h-[13px] w-[13px] shrink-0 ${className}`

  switch (key) {
    case "typescript":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2.2" stroke="currentColor" strokeWidth="1.35" />
          <path d="M4.5 7h3.8M6.4 7v4.7M11.7 7.6c-.4-.45-1.1-.6-1.65-.35-.55.25-.65 1-.1 1.4l1.15.55c.65.35.65 1.35-.1 1.7-.6.3-1.35.2-1.8-.3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )

    case "javascript":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2.2" stroke="currentColor" strokeWidth="1.35" />
          <path d="M6.8 6.8v3.9c0 .9-.6 1.4-1.45 1.4-.5 0-.95-.2-1.25-.55M11.6 7.5c-.4-.45-1.05-.6-1.6-.35-.55.25-.65 1-.1 1.4l1.1.55c.65.35.65 1.35-.1 1.7-.6.3-1.35.2-1.8-.3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )

    case "nestjs":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M8 2.2c-3 0-5.4 2.3-5.4 5.2 0 2.5 1.8 4.7 4.2 5.2.8.2 1.2-.4 1-1-.3-.8.3-1.5 1.1-1.5 1.7 0 3.1-1.3 3.1-3 0-2.7-1.7-4.9-4-4.9Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
          <circle cx="6.3" cy="6.6" r="0.9" fill="currentColor" />
          <circle cx="9.6" cy="6.6" r="0.9" fill="currentColor" />
        </svg>
      )

    case "prisma":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M7.6 2.2 2.8 11.4a.8.8 0 0 0 .5 1.1l3.6 1.2c.3.1.6.1.9 0l4.9-1.6a.8.8 0 0 0 .5-1L8.9 2.3a.7.7 0 0 0-1.3-.1Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M7.9 2.8 7.3 13.4" stroke="currentColor" strokeWidth="1.15" />
        </svg>
      )

    case "postgresql":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <ellipse cx="8" cy="4.2" rx="4.7" ry="1.9" stroke="currentColor" strokeWidth="1.35" />
          <path d="M3.3 4.2v7.3c0 1.05 2.1 1.9 4.7 1.9s4.7-.85 4.7-1.9V4.2M3.3 7.8c0 1.05 2.1 1.9 4.7 1.9s4.7-.85 4.7-1.9" stroke="currentColor" strokeWidth="1.35" />
        </svg>
      )

    case "timescaledb":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.35" />
          <path d="M8 4.8V8l2.4 1.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    case "rust":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <circle cx="8" cy="8" r="5" stroke="currentColor" strokeWidth="1.35" strokeDasharray="2.2 1.4" />
          <path d="M6.2 10.2V5.8h2.15c.9 0 1.45.48 1.45 1.2s-.55 1.2-1.45 1.2H6.2M8.3 8.2l1.65 2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    case "go":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M2 6.2h2.4M1.6 8.1h2.1M2.4 10h2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
          <circle cx="7.4" cy="8.1" r="2.15" stroke="currentColor" strokeWidth="1.35" />
          <circle cx="12.1" cy="8.1" r="2.15" stroke="currentColor" strokeWidth="1.35" />
        </svg>
      )

    case "tokio":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M9.1 2.2 4.3 8.6h3.6l-1 5.2 4.8-6.4H8.1l1-5.2Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
        </svg>
      )

    case "sqlx":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <ellipse cx="7" cy="4.4" rx="4" ry="1.6" stroke="currentColor" strokeWidth="1.3" />
          <path d="M3 4.4v6.4c0 .9 1.8 1.6 4 1.6M11 4.4v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          <path d="m10 9.6 3.5 3.5m0-3.5L10 13.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      )

    case "tauri":
    case "tauri 2":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <circle cx="5.7" cy="6" r="2.2" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="10.3" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.3" />
          <path d="M9.4 3.4c2.1.5 3.6 2.4 3.6 4.6M6.6 12.6C4.5 12.1 3 10.2 3 8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )

    case "svelte":
    case "svelte 5":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M11.6 4.7c-.8-1.4-2.6-1.9-4.1-1.1L4.6 5.2c-1.1.6-1.6 2-.9 3.1.3.5.7.9 1.2 1.1-.6.8-.7 1.9-.2 2.8.8 1.4 2.6 1.9 4.1 1.1l2.9-1.6c1.1-.6 1.6-2 .9-3.1-.3-.5-.7-.9-1.2-1.1.6-.8.7-1.9.2-2.8Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        </svg>
      )

    case "mcp":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <circle cx="3.5" cy="4.5" r="1.4" stroke="currentColor" strokeWidth="1.25" />
          <circle cx="3.5" cy="11.5" r="1.4" stroke="currentColor" strokeWidth="1.25" />
          <circle cx="12.5" cy="8" r="1.4" stroke="currentColor" strokeWidth="1.25" />
          <path d="M4.9 4.9 11.1 7.5M4.9 11.1 11.1 8.5M3.5 5.9v4.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )

    case "claude code":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M8 2.4v11.2M2.4 8h11.2M4.1 4.1l7.8 7.8M11.9 4.1l-7.8 7.8" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
      )

    case "fastapi":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.3" />
          <path d="M8.7 4.4 5.9 8.4h2.2l-.8 3.2 2.8-4H7.9l.8-3.2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      )

    case "axum":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M8 2.3 13 5.2v5.6L8 13.7 3 10.8V5.2L8 2.3Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="m5.8 10.2 2.2-4.6 2.2 4.6M6.6 8.8h2.8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    case "vue.js":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M2.4 3.6 8 13.1l5.6-9.5h-2.4L8 9.1 4.8 3.6H2.4Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        </svg>
      )

    case "nuxt":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M2.2 12.2 6.6 4.6l4.4 7.6H2.2Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M8.2 12.2 11 7.2l2.8 5H8.2Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        </svg>
      )

    case "express":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M3 5.5h5.2M3 8h4.2M3 10.5h5.2M10.2 6.2l3 4.3m0-4.3-3 4.3" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
      )

    case "docusaurus":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M3.2 3.4h4.2c1.1 0 1.8.6 2.1 1.4.3-.8 1-1.4 2.1-1.4h1.2v9.2h-1.8c-.9 0-1.5.4-1.5 1V4.8m0 8.8c0-.6-.6-1-1.5-1H3.2V3.4Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        </svg>
      )

    case "mdx":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M2.4 10.6V5.4l2.4 2.7 2.4-2.7v5.2M9.8 5.4l3.8 5.2m0-5.2-3.8 5.2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    case "webpack":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M8 2.2 13 5.1v5.8L8 13.8 3 10.9V5.1L8 2.2Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M8 5.5 10.5 7v2.8L8 11.2 5.5 9.8V7L8 5.5Z" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round" />
        </svg>
      )

    case "redis":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M8 2.6 13.4 5.4 8 8.2 2.6 5.4 8 2.6Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M2.6 8.1 8 10.9l5.4-2.8M2.6 10.7 8 13.5l5.4-2.8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    case "rabbitmq":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <rect x="3" y="6.2" width="10" height="6.8" rx="1.4" stroke="currentColor" strokeWidth="1.3" />
          <path d="M5 6.2V3M8 6.2V3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          <rect x="9.3" y="8.7" width="1.9" height="1.9" rx="0.4" fill="currentColor" />
        </svg>
      )

    case "bullmq":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <rect x="2.4" y="4.5" width="3.2" height="7" rx="0.8" stroke="currentColor" strokeWidth="1.25" />
          <rect x="6.4" y="4.5" width="3.2" height="7" rx="0.8" stroke="currentColor" strokeWidth="1.25" />
          <path d="M11.4 8h2.4M12.6 6.3 14.2 8l-1.6 1.7" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    case "docker":
    case "docker compose":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M2.4 8.8h11.2c-.4 2.4-2.3 3.9-5.4 3.9-3.2 0-5.4-1.5-5.8-3.9Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M4.8 6.4h1.7v1.7H4.8zM7.2 6.4h1.7v1.7H7.2zM9.6 6.4h1.7v1.7H9.6zM7.2 4h1.7v1.7H7.2z" stroke="currentColor" strokeWidth="1.15" />
        </svg>
      )

    case "websocket":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M2.8 5.8h10.2M10.4 3.4 13 5.8l-2.6 2.4M13.2 10.2H3M5.6 7.8 3 10.2l2.6 2.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    case "grpc":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <circle cx="3.5" cy="8" r="1.6" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="12.5" cy="4.4" r="1.6" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="12.5" cy="11.6" r="1.6" stroke="currentColor" strokeWidth="1.3" />
          <path d="M5 7.4 11 5M5 8.6l6 2.4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
      )

    case "python":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M8 2.4c-2.2 0-2.6.9-2.6 2v1.4h4.4v.8H4.2c-1.1 0-1.8.8-1.8 2.2 0 1.4.7 2.2 1.8 2.2h1.2V9.6c0-1 .8-1.8 1.8-1.8h3c.9 0 1.6-.7 1.6-1.6V4.4c0-1.1-.8-2-2.6-2H8Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
          <path d="M8 13.6c2.2 0 2.6-.9 2.6-2v-1.4H6.2v-.8h5.6c1.1 0 1.8-.8 1.8-2.2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
      )

    case "node.js":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M8 2.2 13 5.1v5.8L8 13.8 3 10.9V5.1L8 2.2Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M6.4 9.7V6.3l3.2 3.4V6.3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    case "laravel":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M3 4.6 5.6 3.1 8.2 4.6v4.6l2.6-1.5 2.4 1.4v2.6l-5 2.8-5.2-3V4.6Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      )

    case "php":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <ellipse cx="8" cy="8" rx="6" ry="3.8" stroke="currentColor" strokeWidth="1.3" />
          <path d="M5.4 9.5V6.6h1.3c.6 0 .95.35.95.9s-.35.9-.95.9H5.4M9.4 9.5V6.6h1.3c.6 0 .95.35.95.9s-.35.9-.95.9H9.4" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    case "codeigniter":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M8.6 2.3c.6 2.3-1.4 3.2-1.4 5 0 .7.5 1.2 1.1 1.2.8 0 1.4-.7 1.4-1.7 1.7 1 2.6 2.4 2.6 4a4.3 4.3 0 0 1-8.6 0c0-2.8 2.1-4.8 4.9-8.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      )

    case "react":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <circle cx="8" cy="8" r="1.2" fill="currentColor" />
          <ellipse cx="8" cy="8" rx="5.8" ry="2.2" stroke="currentColor" strokeWidth="1.2" />
          <ellipse cx="8" cy="8" rx="5.8" ry="2.2" transform="rotate(60 8 8)" stroke="currentColor" strokeWidth="1.2" />
          <ellipse cx="8" cy="8" rx="5.8" ry="2.2" transform="rotate(120 8 8)" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      )

    case "next.js":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <circle cx="8" cy="8" r="5.6" stroke="currentColor" strokeWidth="1.35" />
          <path d="M5.7 10.6V5.5l5.4 6.6M10.3 5.5v3.2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    case "tailwind css":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M4.2 6.8c.5-1.6 1.6-2.4 3.1-2.4 1.9 0 2.4 1.3 3.4 1.6.7.2 1.4 0 2-.7-.5 1.6-1.6 2.4-3.1 2.4-1.9 0-2.4-1.3-3.4-1.6-.7-.2-1.4 0-2 .7ZM2.4 10.6c.5-1.6 1.6-2.4 3.1-2.4 1.9 0 2.4 1.3 3.4 1.6.7.2 1.4 0 2-.7-.5 1.6-1.6 2.4-3.1 2.4-1.9 0-2.4-1.3-3.4-1.6-.7-.2-1.4 0-2 .7Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        </svg>
      )

    case "bootstrap":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <rect x="2.6" y="2.4" width="10.8" height="11.2" rx="2.2" stroke="currentColor" strokeWidth="1.3" />
          <path d="M6.2 10.6V5.4h2.1c.8 0 1.3.4 1.3 1.1 0 .5-.3.9-.8 1.1.7.15 1.1.6 1.1 1.3 0 .9-.6 1.7-1.6 1.7H6.2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      )

    case "mysql":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <ellipse cx="8" cy="4.4" rx="4.5" ry="1.8" stroke="currentColor" strokeWidth="1.3" />
          <path d="M3.5 4.4v7.2c0 1 2 1.8 4.5 1.8s4.5-.8 4.5-1.8V4.4" stroke="currentColor" strokeWidth="1.3" />
          <path d="M6 8.3h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )

    case "mongodb":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M8 2.2c2.5 2.4 3.4 4.6 3.4 6.6 0 2-1.3 3.5-3.4 4.4-2.1-.9-3.4-2.4-3.4-4.4 0-2 .9-4.2 3.4-6.6Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M8 6.4v7.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )

    case "git":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <circle cx="5" cy="4.2" r="1.4" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="5" cy="11.8" r="1.4" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="11.2" cy="7.8" r="1.4" stroke="currentColor" strokeWidth="1.3" />
          <path d="M5 5.6v4.8M6.2 4.8l3.8 2.4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
      )

    case "github":
    case "github actions":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M6.4 12.6c-2.5.8-2.5-1.2-3.5-1.5m7 2.4v-2c0-.6-.2-1.1-.6-1.4 2-.2 4-1 4-4.3 0-.9-.3-1.7-.9-2.3.1-.6.1-1.6-.2-2.2 0 0-.8-.2-2.3.9a7.6 7.6 0 0 0-3.8 0C4.6 1.1 3.8 1.3 3.8 1.3c-.3.6-.3 1.6-.2 2.2-.6.6-.9 1.4-.9 2.3 0 3.3 2 4.1 4 4.3-.4.3-.6.8-.6 1.4v2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    case "gitlab":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M8 13.3 2.5 9.1l1.5-5.6 1.7 4.4h4.6L12 3.5l1.5 5.6L8 13.3Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      )

    default:
      return null
  }
}
