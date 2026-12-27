import { Check } from "lucide-react"
import styles from "./cinema.module.css"
import { LEDGER, passes, RANK, SELF, type Standing, SUBTESTS, sumOf } from "./story"

const initials = (name: string): string => name.slice(0, 2).toUpperCase()

function Row({ row, rank }: { row: Standing; rank: number }): React.JSX.Element {
  const self = row === SELF.before
  const passed = passes(row)
  return (
    <div className={styles.standing} data-standing={self ? "self" : ""} data-passed={passed} {...(self ? { "data-end": "ranking" } : {})}>
      <b data-place>#{rank}</b>
      <p>
        <i>{initials(row.name)}</i>
        <span>
          <strong>{row.name}</strong>
          <small>Formasi Umum</small>
        </span>
      </p>
      {row.scores.map((score, k) => (
        <span key={SUBTESTS[k]?.code} data-short={score < (SUBTESTS[k]?.pass ?? 0)} {...(self && k === 1 ? { "data-self-tiu": "" } : {})}>
          {score}
        </span>
      ))}
      <strong {...(self ? { "data-self-total": "" } : {})}>{sumOf(row)}</strong>
      <em data-state>{passed ? "Memenuhi" : "Belum"}</em>
    </div>
  )
}

/** The product's ranking: everyone who reached all three pass marks is above the line. */
export function Ranking(): React.JSX.Element {
  const line = LEDGER.findIndex((row) => !passes(row))
  const row = (k: number): React.JSX.Element | null => {
    const it = LEDGER[k]
    return it ? <Row key={it.name} row={it} rank={k + 1} /> : null
  }
  return (
    <div className={`${styles.window} ${styles.ranking}`} data-view="ranking" lang="id">
      <div className={styles.rankHead}>
        <div>
          <strong>Peringkat SKD · Paket contoh</strong>
          <div className={styles.swap}>
            <p data-in={RANK.in} data-out={RANK.passed}>
              Untuk masuk zona Memenuhi: TIU kurang 5.
            </p>
            <p data-in={RANK.passed + 0.2}>Selisih {RANK.gap} poin ke peringkat #{RANK.after - 1}.</p>
          </div>
        </div>
        <p>
          <strong data-self-place>#{RANK.before}</strong> dari {LEDGER.length}
        </p>
      </div>
      <div className={styles.ledger}>
        <div className={styles.ledgerHead}>
          <span>Prg</span>
          <span>Peserta</span>
          {SUBTESTS.map(({ code }) => (
            <span key={code}>{code}</span>
          ))}
          <span>Total</span>
          <span>Status</span>
        </div>
        {LEDGER.map((_, k) => k).filter((k) => k < line).map(row)}
        <div className={styles.passLine} data-pass-line>
          <i data-pass-rule />
          <span data-in={RANK.line + 0.15}>
            <Check size={13} />
            Batas ambang: {SUBTESTS.map(({ code, pass }) => `${code} ≥ ${pass}`).join(", ")}
          </span>
        </div>
        {LEDGER.map((_, k) => k).filter((k) => k >= line).map(row)}
      </div>
    </div>
  )
}
