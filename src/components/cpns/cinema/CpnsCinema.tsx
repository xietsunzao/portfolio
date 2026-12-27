"use client"

import { ArrowLeft, ArrowRight, Check, Cloud, HardDrive, Key, Strikethrough, WifiOff, X } from "lucide-react"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { More, Transport } from "../../cinema/Transport"
import styles from "./cinema.module.css"
import { mountCpnsFilm } from "./engine"
import { Ranking } from "./Ranking"
import {
  API,
  BOARD_AT,
  CAPTIONS,
  CHAPTERS,
  CHECK,
  CHECK_ERROR,
  CHECKS,
  FLIGHTS,
  FLUSHED_AT,
  LESSON,
  MAX_TOTAL,
  NAMED_AT,
  type OptionKey,
  Q110,
  Q47,
  QUESTIONS,
  RESULT,
  STEPS,
  STORED_AT,
  SUBTESTS,
  topOf,
  totalOf,
} from "./story"

const LINES = ["send", "store", "score", "result", "lesson", "rank"] as const
/** The answers saved before question 47. */
const EARLIER = [
  [45, "D"],
  [46, "A"],
] as const
const CLOCK_RING = 8.2

function Letter({ children }: { children: OptionKey }): React.JSX.Element {
  return <span className={styles.letter} data-letter>
      {children}
    </span>
}

function Head({ number, total, subtest, topic }: { number: React.ReactNode; total?: boolean; subtest: string; topic: string }): React.JSX.Element {
  return (
    <p className={styles.head}>
      <strong>Nomor {number}</strong>
      {total && <span>/ {QUESTIONS}</span>}
      <b>{subtest}</b>
      <span>{topic}</span>
    </p>
  )
}

function ExamRoom(): React.JSX.Element {
  return (
    <div className={`${styles.window} ${styles.exam}`} data-view="exam" lang="id">
      <div className={styles.mast}>
        <strong>CAT CPNS</strong>
        <span className={styles.clock}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="12" cy="12" r={CLOCK_RING} strokeWidth="1.75" opacity="0.25" />
            <circle
              cx="12"
              cy="12"
              r={CLOCK_RING}
              strokeWidth="2.25"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              transform="rotate(-90 12 12)"
              data-clock-ring
            />
          </svg>
          <span data-clock>00:41:26</span>
        </span>
        <span className={styles.place}>Paket contoh</span>
      </div>

      <div className={styles.pane} data-view="pane">
        <div className={styles.papers} data-view="question">
          <div className={styles.paper} data-paper="47">
            <Head number={Q47.number} total subtest="TIU" topic={Q47.topic} />
            <p className={styles.stem}>
              {Q47.stem.map(({ text, trap }) =>
                trap ? (
                  <span key={text} className={styles.trap}>
                    <i data-trap />
                    {text}
                  </span>
                ) : (
                  text
                ),
              )}
            </p>
            <ul className={styles.options}>
              {Q47.options.map(({ key, text }) => (
                <li
                  key={key}
                  {...(key === Q47.picked ? { "data-click": "pick" } : {})}
                  {...(key === Q47.crossedOut ? { "data-crossed": "false" } : {})}
                >
                  <Letter>{key}</Letter>
                  <span>
                    <b className={styles.struck}>
                      {text}
                      {key === Q47.crossedOut && <u data-strike />}
                    </b>
                  </span>
                  <i {...(key === Q47.crossedOut ? { "data-click": "cross" } : {})}>
                    <Strikethrough size={15} />
                  </i>
                  {key === Q47.picked && <u className={styles.wash} data-wash />}
                </li>
              ))}
            </ul>
          </div>
          <div className={styles.waiting} data-waiting lang="en">
            <HardDrive size={30} strokeWidth={1.75} />
            <strong data-unsent>0</strong>
            <p>
              answers waiting
              <br />
              in this browser
            </p>
          </div>
          <div className={styles.paper} data-paper="110">
            <Head number={Q110.number} total subtest="TKP" topic={Q110.topic} />
            <p className={styles.stem}>{Q110.stem}</p>
            <ul className={styles.options}>
              {Q110.options.map(({ key, text }) => (
                <li key={key} data-picked={key === Q110.picked}>
                  <Letter>{key}</Letter>
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className={styles.bar} data-view="bar" data-end="bar">
        <span className={styles.button}>
          <ArrowLeft size={14} />
          Sebelumnya
        </span>
        <span className={styles.sync}>
          <Cloud size={15} />
          <span data-sync>Tersinkron DB</span>
        </span>
        <span className={`${styles.button} ${styles.primary}`}>
          Simpan
          <ArrowRight size={14} />
        </span>
      </div>

      <div className={styles.rail} data-view="rail">
        <p className={styles.railHead}>
          <strong>Navigasi soal</strong>
          <span>
            Soal <b data-number>{Q47.number}</b>
          </span>
        </p>
        {SUBTESTS.map(({ code, from, points }) => (
          <div key={code} className={styles.block}>
            <p>
              <strong>{code}</strong>
              <span>
                {from} - {from + points.length - 1}
              </span>
            </p>
            <div className={styles.tiles}>
              {Array.from({ length: points.length }, (_, k) => (
                <i key={k} data-tile>
                  {from + k}
                </i>
              ))}
            </div>
          </div>
        ))}
        <div className={styles.railFoot} data-view="submit">
          <p>
            <span>
              <b data-answered="done">46</b> dijawab
            </span>
            <span>
              <b data-answered="left">64</b> sisa
            </span>
          </p>
          <span className={styles.submit} data-click="submit" data-ready="false">
            <Check size={15} />
            Kumpulkan ujian
            <small>
              <span data-answered="done">46</span>/{QUESTIONS}
            </small>
          </span>
        </div>
      </div>
    </div>
  )
}

function Server(): React.JSX.Element {
  return (
    <div className={styles.server} data-view="server" data-end="server">
      <div className={styles.card} data-view="api" data-end="api">
        <h4>Go API</h4>
        <div className={styles.swap}>
          <div data-in={API.patch} data-out={API.cleared}>
            <code>PATCH /attempts/…/answers</code>
            <ul className={styles.ticks}>
              <li data-in={API.owner}>
                <Check size={16} />
                This attempt belongs to the caller
              </li>
              <li data-in={API.time}>
                <Check size={16} />
                Its time is not up yet
              </li>
            </ul>
          </div>
          <div data-in={API.all}>
            <code>PATCH /attempts/…/answers</code>
            <code data-in={API.submit}>POST /attempts/…/submit</code>
            <p data-in={API.closed}>The attempt is closed. No answer can change now.</p>
          </div>
        </div>
      </div>
      <div className={styles.card} data-view="database" data-end="database">
        <h4>SQLite</h4>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>question_number</th>
              <th>option_key</th>
            </tr>
          </thead>
          <tbody>
            {EARLIER.map(([number, key]) => (
              <tr key={number}>
                <td>{number}</td>
                <td>{key}</td>
              </tr>
            ))}
            <tr data-in={STORED_AT} className={styles.fresh}>
              <td>{Q47.number}</td>
              <td>{Q47.picked}</td>
            </tr>
          </tbody>
        </table>
        <p className={styles.more} data-in={FLUSHED_AT + 0.2}>
          and 107 more rows
        </p>
      </div>
    </div>
  )
}

/** The scoring, drawn: one bar per answer. */
function Sheet(): React.JSX.Element {
  return (
    <div className={`${styles.card} ${styles.sheet}`} data-view="sheet" data-end="sheet">
      <h4>Scoring on the server</h4>
      {SUBTESTS.map((s) => (
        <div key={s.code} className={styles.score} data-subtest={s.code} data-verdict="open">
          <p>
            <strong>{s.code}</strong>
            <span>
              {s.label}, {s.rule} points
            </span>
          </p>
          <div className={styles.bars}>
            {[...s.points].map((p, k) => (
              <i key={k} data-bar data-zero={p === "0"} style={{ gridColumn: k + 1 }} />
            ))}
            {s.code === "TIU" && (
              <b data-in={NAMED_AT} style={{ gridColumn: Q47.number - s.from + 1 }}>
                {Q47.number}
              </b>
            )}
          </div>
          <p className={styles.sum}>
            <b data-total>0</b>
            <span>
              pass mark {s.pass}
              <br />
              <em data-word />
            </span>
          </p>
        </div>
      ))}
    </div>
  )
}

function Result(): React.JSX.Element {
  const short = SUBTESTS.filter((s) => totalOf(s) < s.pass)
  return (
    <div className={`${styles.window} ${styles.result}`} data-view="result" data-end="result" lang="id">
      <p className={styles.soft}>Ringkasan evaluasi sesi terakhir</p>
      <p className={styles.grand}>
        <strong data-grand>0</strong> / {MAX_TOTAL} poin
      </p>
      <p className={styles.fail} data-in={RESULT.short}>
        Belum memenuhi ambang batas: {short.map((s) => `${s.code} kurang ${s.pass - totalOf(s)}`).join(", ")}.
      </p>
      {SUBTESTS.map((s) => {
        const gap = totalOf(s) - s.pass
        const top = topOf(s)
        return (
          <div key={s.code} className={styles.gauge} data-pass={gap >= 0}>
            <p>
              <strong>{s.code}</strong>
              <span>{s.code === "TKP" ? `${top} optimal` : `${top} benar, ${s.points.length - top} salah`}</span>
              <b>
                {totalOf(s)} <small>/ {s.max}</small>
              </b>
              <em>{gap >= 0 ? `+${gap} aman` : `Kurang ${-gap}`}</em>
            </p>
            <div className={styles.track}>
              <i className={styles.zone} style={{ left: `${(s.pass / s.max) * 100}%` }} />
              <i className={styles.fill} data-fill={s.code} />
              <i className={styles.pass} style={{ left: `${(s.pass / s.max) * 100}%` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Mentor(): React.JSX.Element {
  return (
    <div className={`${styles.window} ${styles.mentor}`} data-view="mentor" lang="id">
      <div className={styles.outcome} data-view="outcome">
        <div data-view="stem">
          <Head number={Q47.number} total subtest="TIU" topic={Q47.topic} />
          <p className={styles.stem}>
            {Q47.stem.map(({ text, clue, keyword }) => {
              if (clue !== undefined)
                return (
                  <mark key={text} data-mark data-role={LESSON.clues[clue]?.role}>
                    <i>{clue + 1}</i>
                    {text}
                  </mark>
                )
              if (keyword)
                return (
                  <mark key={text} data-mark data-role="warn">
                    <Key size={12} />
                    {text}
                  </mark>
                )
              return text
            })}
          </p>
        </div>
        <ul className={styles.options}>
          {Q47.options.map(({ key, text }) => (
            <li key={key} data-outcome={key === Q47.answer ? "best" : key === Q47.picked ? "wrong" : undefined}>
              <Letter>{key}</Letter>
              <span>{text}</span>
              {key === Q47.answer && (
                <em>
                  <Check size={14} />
                  Kunci
                </em>
              )}
              {key === Q47.picked && (
                <em>
                  <X size={14} />
                  Pilihan Anda
                </em>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.side} data-view="board">
        <div className={styles.board} data-right data-end="board">
          <div className={styles.boardHead}>
            <strong>Mentor AI</strong>
            <span>Bedah Visual</span>
            <div>
              {STEPS.map(({ at }) => (
                <i key={at} data-step-bar data-state="next" />
              ))}
            </div>
          </div>
          <div className={styles.boardBody}>
            <div className={styles.guideRail}>
              <div className={styles.guide} data-guide>
                <Image src="/projects/cpns-mentor.webp" alt="" width={352} height={360} sizes="120px" loading="eager" />
                <strong>Kak Naya</strong>
                <div className={styles.swap}>
                  {STEPS.map(({ at, cue }, k) => (
                    <span key={at} data-in={k === 0 ? BOARD_AT : at} data-out={STEPS[k + 1]?.at}>
                      {cue}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className={styles.rows}>
              <div className={`${styles.narration} ${styles.swap}`}>
                {STEPS.map(({ at, pill, speech }, k) => (
                  <div key={at} data-in={at} data-out={STEPS[k + 1]?.at}>
                    <strong>{pill}</strong>
                    <p>{speech}</p>
                  </div>
                ))}
              </div>
              <div data-view="bank">
                <div className={styles.row} data-step data-state="next">
                  <h5>Data &amp; kata kunci dari soal</h5>
                  <div className={styles.bank}>
                    {LESSON.clues.map(({ phrase, label, role }, k) => (
                      <span key={phrase} data-pill data-role={role}>
                        <i>{k + 1}</i>
                        {phrase}
                        <small>{label}</small>
                      </span>
                    ))}
                    <span data-pill data-role="warn">
                      <Key size={12} />
                      {LESSON.keyword}
                      <small>({LESSON.operator})</small>
                    </span>
                  </div>
                </div>
                <div className={styles.row} data-step data-state="next">
                  <h5>
                    Pola inti: <strong>{LESSON.rule}</strong>
                  </h5>
                  <div className={styles.formula}>
                    {LESSON.clues.map(({ phrase, label, role }, k) => (
                      <div key={phrase}>
                        {k > 0 && <b>{LESSON.operator}</b>}
                        <span data-slot data-role={role} data-filled="false">
                          <small>{label}</small>
                          <em>{phrase}</em>
                          <u>?</u>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div data-view="answer">
                <div className={styles.row} data-step data-state="next">
                  <h5>Evaluasi &amp; efisiensi CAT</h5>
                  <p>{LESSON.explanation}</p>
                </div>
                <div className={styles.row} data-step data-state="next">
                  <h5>Verifikasi kunci resmi</h5>
                  <span className={styles.final} data-final data-verified="false">
                    <Check size={15} />
                    {LESSON.result}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function LessonCheck(): React.JSX.Element {
  return (
    <div className={styles.check} data-view="check" data-end="check">
      <h4>Before the lesson is shown</h4>
      <div className={styles.lessons}>
        <div className={styles.lesson} data-lesson="model" data-bad>
          <strong>Lesson from the model</strong>
          <p>
            25% + 20% = 45% off
            <br />
            Answer B, Rp330.000
          </p>
        </div>
        <div className={styles.lesson} data-lesson="rules">
          <strong>Lesson built from rules</strong>
          <p>
            × 0.75, then × 0.80
            <br />
            Answer C, Rp360.000
          </p>
        </div>
      </div>
      <div className={styles.swap}>
        <div data-checking>
          <ul className={styles.checks}>
            {CHECKS.map((text) => (
              <li key={text} data-check data-state="next">
                <X size={16} />
                {text}
              </li>
            ))}
          </ul>
          <p className={styles.error} data-in={CHECK.failed + 0.2} lang="id">
            {CHECK_ERROR}
          </p>
        </div>
        <p className={styles.built} data-in={CHECK.rules + 0.4}>
          The API writes this one itself, from the question and its official answer. This is the lesson the mentor gives.
        </p>
      </div>
    </div>
  )
}

/** One exam question as a film: answered, saved, scored, reviewed and explained. */
export function CpnsCinema(): React.JSX.Element {
  const root = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const stop = mountCpnsFilm(el)
    setReady(true)
    return stop
  }, [])

  return (
    <div ref={root} className={`max-w-[60rem] ${styles.root}`} data-urgency="normal">
      <figure className="min-w-0">
        <div
          data-frame
          className={styles.frame}
          data-ready={ready}
          role="img"
          aria-label="A sample exam question is answered wrongly, saved on the server, and kept in the browser while the connection is down. The server scores all 110 answers: the reasoning part misses its pass mark by one question. The mentor then explains that question step by step. On the next attempt it is right, and the person moves from seventh to fourth in the ranking."
        >
          <div className={styles.cam} data-cam aria-hidden="true" inert>
            <div className={styles.world} data-world>
              <svg className={styles.lines}>
                {LINES.map((name) => (
                  <path key={name} data-line={name} />
                ))}
              </svg>
              <ExamRoom />
              <Server />
              <Sheet />
              <Result />
              <div className={styles.lastStop}>
                <Mentor />
                <LessonCheck />
              </div>
              <Ranking />

              {FLIGHTS.map(({ on, from, text, tone }) => (
                <span key={`${on}${from}`} className={styles.packet} data-flight data-tone={tone}>
                  {text}
                </span>
              ))}
              {LESSON.clues.map(({ phrase, role }, k) => (
                <span key={phrase} className={styles.mover} data-mover data-role={role}>
                  {k + 1}: {phrase}
                </span>
              ))}
              <span className={styles.offline} data-offline>
                <WifiOff size={18} />
                No connection
              </span>
              <span className={styles.sum45} data-sum>
                25% + 20% = 45%?
              </span>
              <i className={styles.press} data-press />
              <svg className={styles.pointer} viewBox="0 0 16 20" width="20" height="25" data-pointer>
                <path d="M1.5 1.5v14.2l3.9-3.6 2.6 6.1 2.6-1.1-2.6-6h5.5z" />
              </svg>
            </div>
          </div>
        </div>
        <Transport chapters={CHAPTERS} ready={ready} />
        <figcaption className="mt-4 max-w-[62ch] text-sm leading-[1.55] text-muted-foreground">
          The questions, scores and people in the ranking are samples made up for this page, and waits are shortened. The
          scoring, the lesson, the check and the ranking order follow the product&apos;s code. Its interface is in Indonesian, as in the app.
          <More title="The question in English, and the transcript">
            <p className="mt-3">
              A backpack priced at Rp600,000 is sold at 25% off. Buyers with a coupon get another 20% off, counted from the
              price after the first discount. What does a buyer with a coupon pay? A 270,000. B 330,000. C 360,000. D 450,000.
              E 480,000. The answer is C.
            </p>
            <ol className="mt-3 grid gap-1.5">
              {CAPTIONS.map(([at, text]) => (
                <li key={at}>{text}</li>
              ))}
            </ol>
          </More>
        </figcaption>
      </figure>
    </div>
  )
}
