"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ThemeToggle } from "@/components/ThemeToggle"

const links = [
  { name: "Work", href: "/#work" },
  { name: "Open Source", href: "/#open-source" },
  { name: "About", href: "/#about" },
  { name: "Contact", href: "/#contact" },
] as const

export function Navbar(): React.JSX.Element {
  const pathname = usePathname()
  // No scroll-spy on the home page; Work is marked only while inside the projects pages.
  const inProjects = pathname.startsWith("/projects")

  return (
    <header className="border-b border-border">
      <div className="page-column flex items-center justify-between gap-4 py-1.5">
        <Link href="/" className="flex items-center gap-2.5 py-2.5 font-bold">
          {/* Small cut of the JM mark: heavier strokes hold up at 24px. */}
          <svg viewBox="32 40 192 176" fill="currentColor" aria-hidden="true" className="hidden h-6 w-auto min-[400px]:block">
            <path d="M32 132H68V180H96V40H138L160 104L182 40H224V216H188V124L172 168H148L132 124V216H32Z" />
          </svg>
          <span>Jefri Maruli</span>
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-x-4 sm:gap-x-8">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={link.name === "Work" && inProjects ? "true" : undefined}
                  className="nav-link"
                >
                  {link.name}
                </Link>
              </li>
            ))}
            <li>
              <ThemeToggle />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
