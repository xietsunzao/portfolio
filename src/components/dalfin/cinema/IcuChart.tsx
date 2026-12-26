import { useId } from "react"
import styles from "./cinema.module.css"
import { CHART, CHART_HOURS, type Series, TRAINS } from "./story"

/** The plot's grid: one column per hour, one row per 10 on the left scale. */
const HOUR_W = 46
const ROW_H = 15
const ROWS = 26
const PLOT = { w: HOUR_W * CHART_HOURS.length, h: ROW_H * ROWS }

const x = (hour: number): number => (hour + 0.5) * HOUR_W
const y = (value: number, [low, high]: readonly [number, number]): number =>
  PLOT.h - ROW_H / 2 - ((value - low) / (high - low)) * (PLOT.h - ROW_H)

/** How much of the plot shows before and after the 2 PM reading lands, in px. */
export const SWEEP_PX = [x(6) + 7, PLOT.w] as const

const GLYPHS: Record<Series["mark"], string> = {
  down: "M0,-3 V2.6 M-2.6,0.2 L0,2.8 L2.6,0.2",
  up: "M0,3 V-2.6 M-2.6,-0.2 L0,-2.8 L2.6,-0.2",
  cross: "M-2,-2 L2,2 M2,-2 L-2,2",
  bigCross: "M-3.8,-3.8 L3.8,3.8 M3.8,-3.8 L-3.8,3.8",
  triangle: "M-2.7,2 L0,-2.6 L2.7,2 Z",
  beat: "M-3.4,0 H-1.9 L-0.9,-2.8 L1,2.8 L1.9,0 H3.4",
  square: "M-2.4,-2.4 H2.4 V2.4 H-2.4 Z",
}

function Mark({ mark }: { mark: Series["mark"] }): React.JSX.Element {
  return (
    <>
      <circle r="5.8" fill="currentColor" />
      <path d={GLYPHS[mark]} className={styles.glyph} />
    </>
  )
}

/** The left half of the dashboard's ICU chart, from the legend down. The 2 PM column arrives from the history above. */
export function IcuChart(): React.JSX.Element {
  const clip = useId()
  return (
    <div className={`${styles.app} ${styles.chart}`} data-in={TRAINS[1].to}>
        <div className={styles.legend}>
          {CHART.map(({ name, mark, colour }) => (
            <span key={name}>
              <svg width="14" height="14" viewBox="-7 -7 14 14" style={{ color: colour }}>
                <Mark mark={mark} />
              </svg>
              {name}
            </span>
          ))}
        </div>
        <p className={styles.day}>Saturday, 26 December 2026</p>
        <div className={styles.view}>
          <p>View</p>
          {CHART.map(({ name }) => (
            <span key={name}>
              <svg width="14" height="14" viewBox="-7 -7 14 14">
                <circle r="7" />
                <path d="M-3,0.2 L-0.9,2.3 L3,-2" className={styles.glyph} />
              </svg>
              {name}
            </span>
          ))}
        </div>
        {[
          { name: "Scale", steps: [250, 200, 150, 100, 50, 0] },
          { name: "Temp", steps: [40, 39, 38, 37, 36, 35] },
        ].map(({ name, steps }) => (
          <div key={name} className={styles.scale}>
            <p>{name}</p>
            {steps.map((step, k) => (
              <span key={step} style={{ top: k * 5 * ROW_H }}>
                {step}
              </span>
            ))}
          </div>
        ))}
        <div className={styles.plot}>
          <p>
            {CHART_HOURS.map((hour) => (
              <span key={hour}>{hour}</span>
            ))}
          </p>
          <svg width={PLOT.w} height={PLOT.h} viewBox={`0 0 ${PLOT.w} ${PLOT.h}`}>
            <path
              className={styles.grid}
              d={
                Array.from({ length: ROWS }, (_, k) => `M0,${k * ROW_H + 0.5} H${PLOT.w}`).join(" ") +
                CHART_HOURS.map((_, k) => `M${x(k)},0 V${PLOT.h}`).join(" ")
              }
            />
            <clipPath id={clip}>
              <rect data-sweep width={SWEEP_PX[0]} height={PLOT.h} />
            </clipPath>
            <g clipPath={`url(#${clip})`}>
              {CHART.map(({ name, mark, colour, range, values }) => (
                <g key={name} style={{ color: colour }}>
                  <polyline points={values.map((v, k) => `${x(k)},${y(v, range)}`).join(" ")} className={styles.curve} />
                  {values.map((v, k) => (
                    <g key={k} transform={`translate(${x(k)} ${y(v, range)})`}>
                      <Mark mark={mark} />
                    </g>
                  ))}
                </g>
              ))}
            </g>
          </svg>
        </div>
    </div>
  )
}
