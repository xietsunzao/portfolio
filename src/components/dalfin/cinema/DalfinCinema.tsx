"use client"

import { Check, Power, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { More, Transport } from "../../cinema/Transport"
import styles from "./cinema.module.css"
import { BEAT, mountDalfinFilm, WORLD } from "./engine"
import { IcuChart } from "./IcuChart"
import {
  ALARM_BED,
  ALARM_SCREEN,
  ALARM_TEXT,
  type Bed,
  BEDS,
  CAPTIONS,
  CHAPTERS,
  CUT,
  DOT_GAP,
  DRAWN,
  FLIGHTS,
  GAP_AT,
  HELD,
  HISTORY,
  HOLD,
  JOINED_AT,
  KEY,
  MINUTE,
  PATHS,
  ROOM,
  SAVED_AT,
  STORED_AT,
  TRAINS,
  TRIES,
} from "./story"

const BEATS = 6
/** One heartbeat after another: a flat line, the P wave, the spike and the T wave. */
const TRACE = Array.from({ length: BEATS }, (_, k) => {
  const x = k * BEAT
  return `L${x + 14},40 Q${x + 20},32 ${x + 26},40 L${x + 34},40 L${x + 38},46 L${x + 44},6 L${x + 50},58 L${x + 54},40 L${x + 64},40 Q${x + 74},26 ${x + 84},40 L${x + BEAT},40`
}).join(" ")

/** The history's scale, in beats per minute. */
const LOWEST = 90
const SPAN = 45
/** One dash per kept reading, then a gap longer than any line. */
const TRAIN = `${Array.from({ length: HELD - 1 }, () => `0.01 ${DOT_GAP - 0.01}`).join(" ")} 0.01 5000`

function Monitor(): React.JSX.Element {
  return (
    <>
      <div className={styles.monitor}>
        <p className={styles.monitorBed}>Bed 4</p>
        <p className={styles.monitorAlarm} data-in={ALARM_BED[0]} data-out={ALARM_BED[1]}>
          {ALARM_TEXT}
        </p>
        <div className={styles.screen}>
          <svg width={BEAT * BEATS} height="64" viewBox={`0 0 ${BEAT * BEATS} 64`} data-trace>
            <path d={`M0,40 ${TRACE}`} />
          </svg>
        </div>
        <dl className={styles.numbers}>
          <div data-vital="hr">
            <dt>HR</dt>
            <dd data-hr-bed>96</dd>
          </div>
          <div data-vital="spo2">
            <dt>SpO2</dt>
            <dd>97</dd>
          </div>
          <div data-vital="bp">
            <dt>NIBP</dt>
            <dd>118/76</dd>
          </div>
        </dl>
      </div>
      <div className={styles.message} data-in={1} data-out={27}>
        <code>
          <b>OBX|1|NM|HR||96|bpm</b>
          {"\nOBX|2|NM|SpO2||97|%\nOBX|3|NM|RR||18|/min"}
        </code>
        <p>and 10 more values</p>
      </div>
    </>
  )
}

function Pipeline(): React.JSX.Element {
  return (
    <>
      <div className={`${styles.card} ${styles.box}`}>
        <h3>Bedside box</h3>
        <p data-in={3.1} data-out={40.5}>
          Heart rate 96
          <small>and 12 more</small>
        </p>
        <p className={styles.state} data-in={HOLD[0]} data-out={CUT[1]}>
          Hub lost
        </p>
        <p className={styles.state} data-in={CUT[1] + 0.2}>
          Hub is back
        </p>
      </div>
      <div className={`${styles.card} ${styles.held}`} data-in={HOLD[0]} data-out={TRAINS[1].to}>
        <h3>
          Kept on the box <b data-held>0</b>
        </h3>
        <div className={styles.cells}>
          {Array.from({ length: HELD }, (_, k) => (
            <i key={k} data-held-cell data-full="false" />
          ))}
        </div>
      </div>

      <div className={`${styles.card} ${styles.hub}`}>
        <h3>Hub</h3>
        <p className={styles.pair} data-in={5.3} data-out={40.5}>
          <span>Heart rate 96</span>
          <span>key {KEY}</span>
        </p>
        <ul>
          <li data-in={TRIES.first} data-out={40.5}>
            <span>First try</span>
            <b data-tone="bad" data-in={TRIES.silent}>
              No answer
            </b>
          </li>
          <li data-in={TRIES.second} data-out={40.5}>
            <span>Second try</span>
            <b data-tone="good" data-in={TRIES.answered}>
              Already stored
            </b>
          </li>
        </ul>
        <p className={styles.note} data-in={TRIES.silent + 0.3} data-out={TRIES.second}>
          Next try in 1 s
        </p>
        <p className={styles.state} data-in={CUT[0]} data-out={TRAINS[0].from}>
          Nothing since 14:09
        </p>
        <p className={styles.state} data-in={TRAINS[0].from + 0.4}>
          {HELD} readings, oldest first
        </p>
      </div>

      <div className={`${styles.card} ${styles.history}`} data-in={CUT[1]}>
        <h3>
          Heart rate by minute <small>Bed 4</small>
        </h3>
        <div className={styles.bars}>
          {HISTORY.map(([low, high], k) => (
            <i
              key={k}
              data-history
              data-full={k < GAP_AT}
              style={{ "--low": (low - LOWEST) / SPAN, "--high": (high - LOWEST) / SPAN } as React.CSSProperties}
            />
          ))}
        </div>
        <p>
          <span>14:00</span>
          <span>14:30</span>
        </p>
      </div>

      <div className={`${styles.card} ${styles.chart}`} data-in={TRAINS[1].to}>
        <h3>
          ICU chart <small>One point per hour</small>
        </h3>
        <IcuChart />
      </div>

      <div className={`${styles.card} ${styles.inbox}`}>
        <h3>API inbox</h3>
        <ul>
          <li>
            <span>Heart rate 94</span>
            <span>key 7f38</span>
          </li>
          <li>
            <span>Heart rate 97</span>
            <span>key 7f39</span>
          </li>
          <li data-in={STORED_AT} data-now>
            <span>Heart rate 96</span>
            <span>key {KEY}</span>
          </li>
        </ul>
      </div>

      <div className={`${styles.card} ${styles.minute}`}>
        <h3>
          TimescaleDB <small>Bed 4, 14:05</small>
        </h3>
        <dl>
          {(["newest", "lowest", "highest", "readings"] as const).map((name) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd data-minute={name}>{MINUTE.before[name]}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.saved} data-in={SAVED_AT}>
          <Check size={16} strokeWidth={3} />
          Saved
        </p>
      </div>

      <div className={`${styles.card} ${styles.live}`}>
        <h3>Live gateway</h3>
        <p data-in={JOINED_AT}>One screen in {ROOM}</p>
      </div>
    </>
  )
}

function Vital({ label, value, tone, live }: { label: string; value: string | number; tone: string; live?: true }): React.JSX.Element {
  return (
    <div data-vital={tone} data-live={live}>
      <dt>{label}</dt>
      <dd data-hr={live}>{value}</dd>
    </div>
  )
}

function BedCard({ bed, first }: { bed: Bed; first: boolean }): React.JSX.Element {
  const { vitals } = bed
  return (
    <section className={styles.bed} data-bed data-alarm="false">
      <p className={styles.who}>
        <strong>{bed.name}</strong>
        <span>{bed.patient}</span>
        <small>LOS: {bed.days} Days</small>
      </p>
      {vitals ? (
        <>
          {first && (
            <p className={styles.banner} data-in={ALARM_SCREEN[0]} data-out={ALARM_SCREEN[1]}>
              Mon : <b>{ALARM_TEXT}</b>
            </p>
          )}
          <dl className={styles.vitals}>
            <Vital label="BP" value={vitals.bp} tone="bp" />
            <Vital label="T1" value={vitals.temp} tone="temp" />
            <Vital label="PR" value={vitals.hr} tone="pr" live />
            <Vital label="Fluid In" value={vitals.fluidIn} tone="fluid" />
            <Vital label="SpO2" value={vitals.spo2} tone="spo2" />
            <Vital label="RR" value={vitals.rr} tone="rr" />
            <Vital label="HR" value={vitals.hr} tone="hr" live />
            <Vital label="Fluid Out" value={vitals.fluidOut} tone="fluid" />
          </dl>
        </>
      ) : (
        <p className={styles.empty}>
          <Power size={22} />
          Patient monitor is not connected
        </p>
      )}
    </section>
  )
}

/** One heart rate reading as a film, from the monitor at the bed to the nurses' dashboard. */
export function DalfinCinema(): React.JSX.Element {
  const root = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const stop = mountDalfinFilm(el)
    setReady(true)
    return stop
  }, [])

  return (
    <div ref={root} className={styles.root}>
      <figure className="min-w-0">
        <div
          data-frame
          className={styles.frame}
          data-ready={ready}
          role="img"
          aria-label="A heart rate of 96 goes from a bedside monitor through a small box and a hub to the API. The first answer is lost, the hub sends the reading again and it is stored once. After the save it reaches Bed 4 on the dashboard. An alarm follows and turns the card red. Then the connection drops, and comes back. Last, the box loses the hub for 20 minutes, keeps 40 readings and sends them later, and the gap in the history closes. The first reading of the hour then becomes the 2 PM point on the ICU chart."
        >
          <div className={styles.cam} data-cam aria-hidden="true" inert>
            <div className={styles.world} style={{ width: WORLD.w, height: WORLD.h }}>
              <svg className={styles.lines} width={WORLD.w} height={WORLD.h} viewBox={`0 0 ${WORLD.w} ${WORLD.h}`}>
                {DRAWN.map((name) => (
                  <path key={name} d={PATHS[name]} data-path={name} />
                ))}
                {(["alarm", "hour"] as const).map((name) => (
                  <path key={name} d={PATHS[name]} data-path={name} className={styles.route} />
                ))}
                {TRAINS.map(({ on }) => (
                  <path key={on} d={PATHS[on]} data-train={on} className={styles.train} strokeDasharray={TRAIN} />
                ))}
              </svg>
              <span className={styles.lineName} style={{ left: 720, top: 350 }}>
                RabbitMQ
              </span>
              <span className={styles.lineName} style={{ left: 1200, top: 330 }}>
                Webhook
              </span>
              <span className={styles.lineName} style={{ left: 1870, top: 540 }}>
                WebSocket
              </span>

              <Monitor />
              <Pipeline />

              <div className={`${styles.app} ${styles.dashboard}`}>
                <header>
                  <h3>Sample Hospital</h3>
                  <p>
                    <span>ICU 1</span>
                    <span data-on>{ROOM}</span>
                  </p>
                </header>
                <div className={styles.beds}>
                  {BEDS.map((bed, k) => (
                    <BedCard key={bed.name} bed={bed} first={k === 0} />
                  ))}
                </div>
              </div>

              <p className={styles.dropped}>
                <X size={16} strokeWidth={3} />
                <span data-socket>Next try in 1 s</span>
              </p>
              <p className={styles.cut}>
                <X size={16} strokeWidth={3} />
                Offline
              </p>
              {FLIGHTS.map((f) => (
                <span key={`${f.on}-${f.from}`} className={styles.packet} data-flight data-tone={f.tone}>
                  {f.text}
                </span>
              ))}
            </div>
          </div>
        </div>
        <Transport chapters={CHAPTERS} ready={ready} />
        <figcaption className="mt-4 max-w-[62ch] text-sm leading-[1.55] text-muted-foreground">
          The hospital, patients and numbers are made up, and the timing is changed so each step can be seen. The order
          of events and the waits between tries come from the product&apos;s code. The 30 seconds between readings come
          from a test system.
          <More title="Transcript">
            <ol className="mt-3 grid gap-3">
              {CAPTIONS.map(([at, line]) => (
                <li key={at}>{line}</li>
              ))}
            </ol>
          </More>
        </figcaption>
      </figure>
    </div>
  )
}
