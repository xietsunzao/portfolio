"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { ThemeToggle } from "@/components/ThemeToggle"
import { resumeUrl } from "@/data/portfolio"

const navLinks = [
  { name: "Systems", href: "/#systems" },
  { name: "Pipeline", href: "/#pipeline" },
  { name: "Open Source", href: "/#open-source" },
  { name: "Projects", href: "/projects" },
  { name: "FAQ", href: "/#faq" },
] as const

export function Navbar(): React.JSX.Element {
  const pathname = usePathname()
  const isHome = pathname === "/"
  const inProjects = pathname.startsWith("/projects")
  const [scrolled, setScrolled] = useState<boolean>(false)

  useEffect(() => {
    if (!isHome) {
      setScrolled(false)
      return
    }
    const update = () => {
      const next = window.scrollY >= 24
      setScrolled((prev) => (prev === next ? prev : next))
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [isHome])

  return (
    <header
      className={
        isHome
          ? `site-header fixed inset-x-0 top-0 z-40 border-b md:absolute md:border-transparent md:bg-transparent md:backdrop-blur-none ${
              scrolled
                ? "border-border bg-background/85 backdrop-blur-md"
                : "border-transparent bg-transparent"
            }`
          : "site-header sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md md:static md:bg-background md:backdrop-blur-none"
      }
    >
      <div className="page-column flex h-16 items-center justify-between gap-3 sm:h-[72px]">
        <Link
          href="/"
          className="btn-press flex shrink-0 items-center gap-2.5 whitespace-nowrap py-1"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] bg-foreground text-xs font-bold tracking-tight text-background"
          >
            JM
          </span>
          <span className="text-[15px] font-bold tracking-[-0.015em] text-foreground">
            Jefri Maruli
          </span>
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-7 text-sm font-medium">
            {navLinks.map((link) => {
              const isCurrent = link.href === "/projects" && inProjects
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={isCurrent ? "page" : undefined}
                    className="nav-link"
                  >
                    {link.name}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <Link
            href={inProjects ? "/" : "/projects"}
            className="btn-press inline-flex h-8 items-center whitespace-nowrap rounded-full border border-border bg-background/75 px-2.5 text-xs font-medium text-foreground backdrop-blur-sm md:hidden"
          >
            {inProjects ? "Home" : "Projects"}
          </Link>
          <ThemeToggle />
          <a
            href={resumeUrl}
            className="btn-press inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:h-9 sm:px-4 sm:text-sm"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="hidden sm:inline-block"
            >
              <path
                d="M8 2.5V10.5M8 10.5L4.75 7.25M8 10.5L11.25 7.25M3 13H13"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Resume</span>
          </a>
        </div>
      </div>
    </header>
  )
}
