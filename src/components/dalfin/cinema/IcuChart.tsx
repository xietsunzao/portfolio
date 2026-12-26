import { useId } from "react"
import styles from "./cinema.module.css"
import { CHART, CHART_HOURS, type Series } from "./story"

const PLOT = { w: 398, h: 192, left: 50, hour: 40, floor: 162, per: 1.02 } as const
const x = (hour: number): number => PLOT.left + hour * PLOT.hour
const y = (value: number): number => PLOT.floor - value * PLOT.per

/** How much of the plot shows before and after the last hour lands, in px. */
export const SWEEP_PX = [x(CHART_HOURS.length - 2) + 8, PLOT.w] as const

/** The marks the dashboard's chart gives each vital. */
const GLYPHS: Record<Series["mark"], string> = {
  down: "M0,-3 V2.6 M-2.6,0.2 L0,2.8 L2.6,0.2",
  beat: "M-3.4,0 H-1.9 L-0.9,-2.8 L1,2.8 L1.9,0 H3.4",
  square: "M-2.4,-2.4 H2.4 V2.4 H-2.4 Z",
}

/** The day so far, one point per hour. The last hour arrives from the history above it. */
export function IcuChart(): React.JSX.Element {
  const clip = useId()
  return (
    <svg width={PLOT.w} height={PLOT.h} viewBox={`0 0 ${PLOT.w} ${PLOT.h}`} className={styles.plot}>
      {[150, 100, 50, 0].map((v) => (
        <g key={v}>
          <path d={`M36,${y(v)} H${x(CHART_HOURS.length - 1) + 14}`} />
          <text x="28" y={y(v)} textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      {CHART_HOURS.map((hour, k) =>
        k % 2 ? (
          <text key={hour} x={x(k)} y={PLOT.h - 10} textAnchor="middle">
            {hour}
          </text>
        ) : null,
      )}
      <clipPath id={clip}>
        <rect data-sweep width={SWEEP_PX[0]} height={PLOT.h} />
      </clipPath>
      {CHART.map(({ name, vital, mark, values }) => (
        <g key={name} data-vital={vital}>
          <text x={x(values.length - 1) + 14} y={y(values.at(-1) ?? 0)}>
            {name}
          </text>
          <g clipPath={`url(#${clip})`}>
            <polyline points={values.map((v, k) => `${x(k)},${y(v)}`).join(" ")} />
            {values.map((v, k) => (
              <g key={k} transform={`translate(${x(k)} ${y(v)}) scale(1.25)`}>
                <circle r="5.8" />
                <path d={GLYPHS[mark]} className={styles.glyph} />
              </g>
            ))}
          </g>
        </g>
      ))}
    </svg>
  )
}
