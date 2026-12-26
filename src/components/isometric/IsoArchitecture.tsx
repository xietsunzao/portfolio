"use client"

import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react"
import {
  getIsoPalette,
  iso,
  IsoDefs,
  IsoFaceText,
  IsoPadTicks,
  type IsoPalette,
  IsoPingRing,
  IsoPipe,
  IsoPrism,
  IsoRoundedShadow,
  measureIsoPath,
  type Pt3,
  sampleBurstPath,
  setPipeDrawProgress,
  updatePingRing,
} from "./isoPrimitives"
import { aimPipes, blockAt, isoAt, landsAt, newPipes, packetAlpha, stepPipe } from "./isoMotion"
import { useIsoAnimation } from "./useIsoAnimation"

export interface ArchPart<Id extends string> {
  id: Id
  title: string
  where: string
  detail: string
  /** Floor area on the isometric grid: x0, y0, x1, y1. */
  pad: readonly [number, number, number, number]
}

export interface ArchLink<Id extends string> {
  from: Id
  to: Id
  pts: readonly Pt3[]
  label: string
  cycleSec: number
  delaySec: number
  /** The link leaves this computer. */
  outside?: boolean
}

export interface PartDrawing<Id extends string> {
  part: ArchPart<Id>
  prefix: string
  palette: IsoPalette
  paused: boolean
}

interface Props<Id extends string> {
  name: string
  /** The part in the middle, picked at first. */
  hub: Id
  parts: readonly ArchPart<Id>[]
  links: readonly ArchLink<Id>[]
  renderPart: (drawing: PartDrawing<Id>) => ReactNode
}

const touches = <Id extends string>(link: ArchLink<Id>, id: Id): boolean => link.from === id || link.to === id

interface BlockProps {
  prefix: string
  palette: IsoPalette
}

/** A pad with its name on the front wall, and whatever stands on it. */
export function Island({
  prefix,
  palette,
  part,
  label,
  children,
}: BlockProps & { part: Pick<ArchPart<string>, "pad">; label: string; children: ReactNode }): React.JSX.Element {
  const [x0, y0, x1, y1] = part.pad
  return (
    <>
      <IsoPadTicks x0={x0} y0={y0} x1={x1} y1={y1} z1={18} stroke={palette.tickStroke} />
      <IsoPrism
        prefix={prefix}
        x0={x0}
        y0={y0}
        x1={x1}
        y1={y1}
        z0={0}
        z1={18}
        tone={palette.pad}
        stroke={palette.ink}
        spec={palette.spec}
      />
      <g className="iso-sub iso-sub-1">
        <g className="iso-part-1">{children}</g>
      </g>
      <IsoFaceText
        x={(x0 + x1) / 2}
        y={y1}
        z={9}
        plane="left"
        text={label}
        fill={palette.wallText}
        fontSize={12.5}
      />
    </>
  )
}

/** An isometric map of a system. Picking a part explains it and shows its links. The hub shows every link. */
export function IsoArchitecture<Id extends string>({ name, hub, parts, links, renderPart }: Props<Id>): React.JSX.Element {
  const uid = useId().replace(/:/g, "")
  const measured = useMemo(() => links.map((link) => measureIsoPath(link.pts)), [links])
  /** Blocks nearer the viewer are painted later. */
  const backToFront = [...parts].sort((a, b) => a.pad[0] + a.pad[1] - b.pad[0] - b.pad[1])
  const [selected, setSelected] = useState<Id>(hub)
  const [paused, setPaused] = useState(false)
  const packetRefs = useRef<(SVGGElement | null)[]>([])
  const pipeRefs = useRef<(SVGGElement | null)[]>([])
  const pingRefs = useRef<(SVGPathElement | null)[]>([])
  const pipes = useRef(newPipes(links.length))
  const order = (id: Id): number => backToFront.findIndex((part) => part.id === id)

  const { hostRef, isDark, reducedMotion, entered } = useIsoAnimation(
    (time) => {
      const now = performance.now()
      links.forEach((link, i) => {
        const pipe = pipes.current[i]
        stepPipe(pipe, now, time, reducedMotion)
        setPipeDrawProgress(pipeRefs.current[i], measured[i], pipe.current)

        const packet = packetRefs.current[i]
        const seen = reducedMotion ? 0 : packetAlpha(pipe)
        const s = sampleBurstPath(measured[i], time - (pipe.openedAt ?? time), 172, link.cycleSec, link.delaySec, 14, 0.58)
        packet?.setAttribute("opacity", s.traveling ? (s.alpha * seen).toFixed(3) : "0")
        packet?.setAttribute("transform", `translate(${s.x.toFixed(2)} ${s.y.toFixed(2)})`)

        const [x0, y0, x1, y1] = parts.find((p) => p.id === link.to)!.pad
        const [cx, cy] = iso((x0 + x1) / 2, (y0 + y1) / 2, 2)
        updatePingRing(pingRefs.current[i], cx, cy, seen > 0 ? s.arriveT : -1)
      })
    },
    paused,
    0.05,
    selected,
  )

  useEffect(() => {
    if (!entered) return
    const now = performance.now()
    links.forEach((link, i) => {
      pipes.current[i].readyMs = now + Math.max(landsAt(order(link.from)), landsAt(order(link.to)))
    })
    // The blocks keep their places, so their order never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entered, links])

  // The server is the hub, so picking it shows every link. Any other part shows only its own.
  useEffect(() => {
    if (!entered) return
    aimPipes(pipes.current, links.map((link) => selected === hub || touches(link, selected)))
    // No frame follows this one under reduced motion.
    if (reducedMotion) pipes.current.forEach((pipe, i) => setPipeDrawProgress(pipeRefs.current[i], measured[i], pipe.to))
  }, [selected, entered, reducedMotion, hub, links, measured])

  const palette = getIsoPalette(isDark)
  const active = parts.find((p) => p.id === selected)!
  const stateOf = (id: Id): string => {
    if (id === selected) return "iso-ent-active"
    const near = links.some((link) => touches(link, id) && touches(link, selected))
    return selected === hub || near ? "iso-ent-traversed" : "iso-ent-dim"
  }

  return (
    <div ref={hostRef} className="rounded-[16px] border border-border bg-secondary p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Pick a part to see what it does.</p>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="btn-press min-h-9 rounded-full border border-border bg-background px-3.5 text-xs font-semibold text-foreground"
        >
          {paused ? "Play" : "Pause"}
        </button>
      </div>

      <div className="mt-4 overflow-hidden rounded-[14px] border border-border bg-background">
        {/* The buttons below are the keyboard and screen reader way in, so the drawing stays out of both. */}
        <svg viewBox="-366 -206 664 430" className="iso-stage-mask block h-auto w-full select-none" aria-hidden="true">
          <IsoDefs prefix={uid} palette={palette} />
          <rect x="-1200" y="-700" width="2400" height="1400" fill={`url(#${uid}-grid)`} mask={`url(#${uid}-grid-mask)`} />
          {parts.map(({ id, pad: [x0, y0, x1, y1] }) => (
            <IsoRoundedShadow key={id} prefix={uid} palette={palette} x0={x0} y0={y0} x1={x1} y1={y1} at={blockAt(order(id))} />
          ))}
          {links.map((link, i) => {
            const [x0, y0, x1, y1] = parts.find((p) => p.id === link.to)!.pad
            return (
              <g key={`${link.from}-${link.to}`}>
                <IsoPingRing ringRef={(el) => { pingRefs.current[i] = el }} x0={x0} y0={y0} x1={x1} y1={y1} stroke={palette.accent} />
                <IsoPipe
                  pipeRef={(el) => { pipeRefs.current[i] = el }}
                  pts3D={link.pts}
                  palette={palette}
                  kind={link.outside ? "gate" : "wire"}
                  paused={paused}
                  progressive
                />
              </g>
            )
          })}
          {backToFront.map((part) => (
            <g key={part.id} className={`iso-ent ${stateOf(part.id)}`} onClick={() => setSelected(part.id)}>
              <g className="iso-ent-body">
                <g className="iso-seq" {...isoAt(blockAt(order(part.id)))}>
                  {renderPart({ part, prefix: uid, palette, paused })}
                </g>
              </g>
            </g>
          ))}
          <g className="pointer-events-none">
            {links.map((link, i) => {
              const width = link.label.length * 5.6 + 12
              return (
                <g key={`${link.from}-${link.to}`} ref={(el) => { packetRefs.current[i] = el }} opacity={0}>
                  {link.label ? (
                    <>
                      <rect x={-width / 2} y={-8.5} width={width} height={17} rx={8.5} fill={palette.accentPill} stroke="#fff" strokeWidth={1.35} />
                      <text fill="#fff" fontSize={8.2} fontWeight={700} textAnchor="middle" dominantBaseline="central" className="font-mono">
                        {link.label}
                      </text>
                    </>
                  ) : (
                    <circle r={3.6} fill="#fff" stroke={palette.accentPill} strokeWidth={1.8} />
                  )}
                </g>
              )
            })}
          </g>
        </svg>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label={`Parts of ${name}`}>
        {parts.map(({ id, title }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === selected}
            onClick={() => setSelected(id)}
            className={`btn-press min-h-9 rounded-full border px-3.5 text-xs font-semibold ${
              id === selected
                ? "border-brand bg-background text-foreground"
                : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {title}
          </button>
        ))}
      </div>

      <div className="mt-4 min-h-[9.5rem] rounded-[12px] border border-border bg-background px-4 py-3.5 sm:min-h-[7rem]" aria-live="polite">
        <h3 className="flex flex-wrap items-baseline gap-x-2.5 text-sm font-bold text-foreground">
          {active.title}
          <span className="font-mono text-[11px] font-normal text-muted-foreground">{active.where}</span>
        </h3>
        <p className="mt-1.5 max-w-[72ch] text-sm leading-[1.6] text-muted-foreground">{active.detail}</p>
      </div>
    </div>
  )
}
