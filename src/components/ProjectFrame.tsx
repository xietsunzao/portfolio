"use client"

import Image from "next/image"
import type React from "react"
import { TechGlyph } from "@/components/TechGlyph"

export interface ProjectScreenshotFrameProps {
  src: string
  alt: string
  sizes: string
  objectPosition?: "left-top" | "top"
  /** Bright light-UI screenshots receive a whisper-subtle dark-mode glare veil that clears on hover. */
  brightSurface?: boolean
  /** Lead cards get slightly wider mat breathing room and taller viewport framing. */
  variant?: "lead" | "card"
  className?: string
}

/**
 * Coastal Observatory Matte Frame:
 * Wraps real product UI screenshots inside a subtle Bayer dot-grid drafting mat
 * with four quiet ASCII `+` corner reticles that warm to vermilion on desktop pointer hover.
 * Never overlays animated noise on top of the product UI itself.
 */
export function ProjectScreenshotFrame({
  src,
  alt,
  sizes,
  objectPosition = "top",
  brightSurface = true,
  variant = "card",
  className = "",
}: ProjectScreenshotFrameProps): React.JSX.Element {
  const matPad = variant === "lead" ? "p-3.5 sm:p-4" : "p-2.5 sm:p-3"
  const viewportAspect = variant === "lead" ? "aspect-[16/10] lg:h-full lg:aspect-auto lg:min-h-[260px]" : "aspect-[16/10]"

  return (
    <div className={`project-ascii-mat relative ${matPad} ${className}`}>
      <span
        aria-hidden="true"
        className="project-ascii-corner project-ascii-corner-tl pointer-events-none absolute left-1.5 top-1 select-none"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="project-ascii-corner project-ascii-corner-tr pointer-events-none absolute right-1.5 top-1 select-none"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="project-ascii-corner project-ascii-corner-bl pointer-events-none absolute bottom-1 left-1.5 select-none"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="project-ascii-corner project-ascii-corner-br pointer-events-none absolute bottom-1 right-1.5 select-none"
      >
        +
      </span>

      <div
        className={`relative w-full overflow-hidden rounded-[10px] border border-border/90 bg-background shadow-sm ${viewportAspect}`}
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className={`card-img-zoom object-cover ${
            objectPosition === "left-top" ? "object-left-top" : "object-top"
          }`}
        />
        {brightSurface && (
          <div aria-hidden="true" className="project-glare-veil pointer-events-none absolute inset-0" />
        )}
      </div>
    </div>
  )
}

export interface ProjectStackRowProps {
  stack: readonly string[]
  className?: string
}

/**
 * Unified Mini Monochrome Icon + Text stack row matching the Experience timeline (Opsi 4).
 * Quiet muted ink at rest, brightening smoothly on card/item hover with zero pill borders.
 */
export function ProjectStackRow({ stack, className = "" }: ProjectStackRowProps): React.JSX.Element {
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 ${className}`}>
      {stack.map((tech) => (
        <span
          key={tech}
          className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors duration-150 group-hover:text-foreground"
        >
          <TechGlyph
            name={tech}
            className="opacity-70 transition-opacity duration-150 group-hover:opacity-100"
          />
          <span>{tech}</span>
        </span>
      ))}
    </div>
  )
}
