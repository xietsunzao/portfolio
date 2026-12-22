/**
 * Sample sessions for the tukang window. The projects, chats and output are made up for this page. The tools,
 * permission modes and wording of the interface follow tukang's own source.
 */

export type Mode = "Manual" | "Auto" | "Bypass"

export interface Edit {
  path: string
  /** The first line number the rows cover. */
  from: number
  /** One row per line, starting with "+", "-" or a space. */
  rows: readonly string[]
}

export type Part =
  | { kind: "think"; ms: number; tokens: number }
  | {
      kind: "tool"
      /** The words tukang shows while the call runs, then once it is done. */
      verb: readonly [live: string, done: string]
      target: string
      ms: number
      tokens: number
      command?: string
      output?: readonly string[]
      /** Shown in red after the row, such as a non-zero exit code. */
      failed?: string
      count?: string
      edit?: Edit
    }
  | { kind: "say"; text: string }
  | { kind: "ask"; title: string; detail: string; target: string; scope: string; host?: string; edit?: Edit }

export interface Session {
  id: string
  title: string
  age: string
  pinned?: boolean
  model: string
  mode: Mode
  prompt: string
  parts: readonly Part[]
  /** What happens instead of everything after the question when the visitor says no. */
  refused?: readonly Part[]
}

export interface Workspace {
  name: string
  /** Set for a folder on an SSH host. */
  host?: string
  sessions: readonly Session[]
}

const ANALYZE = ["Analyzing", "Analyzed"] as const
const SEARCH = ["Searching", "Searched"] as const
const RUN = ["Running", "Ran"] as const
const EDIT = ["Editing", "Edited"] as const
const CREATE = ["Creating", "Created"] as const
const VIEW = ["Opening", "Opened"] as const

const ORDER_INDEX: Edit = {
  path: "migrations/0042_orders_shop_created.sql",
  from: 1,
  rows: [
    "+-- Runs outside a transaction, so writes keep going while it builds.",
    "+CREATE INDEX CONCURRENTLY orders_shop_created_idx",
    "+  ON orders (shop_id, created_at DESC);",
  ],
}

export const WORKSPACES: readonly [Workspace, ...Workspace[]] = [
  {
    name: "warung-api",
    sessions: [
      {
        id: "webhook",
        title: "Fix double charge on webhook retry",
        age: "2h",
        pinned: true,
        model: "DeepSeek V4.1 Flash",
        mode: "Bypass",
        prompt:
          "A customer was charged twice when the payment provider sent the same webhook again. Find out why and fix it.",
        parts: [
          { kind: "think", ms: 1300, tokens: 220 },
          { kind: "tool", verb: SEARCH, target: "handlePaid (*.ts)", ms: 700, tokens: 310 },
          { kind: "tool", verb: ANALYZE, target: "webhook.ts", ms: 800, tokens: 1240 },
          {
            kind: "tool",
            verb: RUN,
            target: "Run webhook tests",
            command: "npx vitest run tests/webhook.test.ts",
            ms: 2600,
            tokens: 540,
            output: [
              " FAIL  tests/webhook.test.ts > charges once when two retries arrive together",
              "AssertionError: expected 2 to be 1",
              "",
              " Tests  1 failed | 5 passed (6)",
            ],
            failed: "Exited with code 1",
          },
          {
            kind: "say",
            text: "The handler reads the order, checks `status`, then charges. Two retries that arrive together both read `pending`, so both charge. I'll let the database decide which one came first.",
          },
          {
            kind: "tool",
            verb: CREATE,
            target: "0041_webhook_events.sql",
            ms: 900,
            tokens: 180,
            edit: {
              path: "migrations/0041_webhook_events.sql",
              from: 1,
              rows: [
                "+CREATE TABLE webhook_events (",
                "+  event_id    text PRIMARY KEY,",
                "+  received_at timestamptz NOT NULL DEFAULT now()",
                "+);",
              ],
            },
          },
          {
            kind: "tool",
            verb: EDIT,
            target: "webhook.ts",
            ms: 1300,
            tokens: 460,
            edit: {
              path: "src/payments/webhook.ts",
              from: 18,
              rows: [
                " export async function handlePaid(event: PaidEvent): Promise<void> {",
                "-  const order = await orders.find(db, event.orderId)",
                '-  if (order.status === "paid") return',
                "-  await ledger.add(db, event.orderId, event.amount)",
                "-  await orders.markPaid(db, event.orderId)",
                "+  await db.transaction(async (tx) => {",
                "+    const { rowCount } = await tx.query(",
                '+      "INSERT INTO webhook_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING",',
                "+      [event.id],",
                "+    )",
                "+    if (rowCount === 0) return",
                "+    await ledger.add(tx, event.orderId, event.amount)",
                "+    await orders.markPaid(tx, event.orderId)",
                "+  })",
                " }",
              ],
            },
          },
          {
            kind: "tool",
            verb: RUN,
            target: "Run webhook tests",
            command: "npx vitest run tests/webhook.test.ts",
            ms: 2300,
            tokens: 260,
            output: [" ✓ tests/webhook.test.ts (6 tests) 412ms", "", " Tests  6 passed (6)"],
          },
          {
            kind: "say",
            text: "Fixed. Each webhook now records its event id in the same transaction as the charge, so a second copy stops before it touches the ledger. The test that sends two retries at once failed before and passes now.\n\nRun migration `0041` before you deploy this.",
          },
        ],
      },
      {
        id: "index",
        title: "Speed up the order list",
        age: "1d",
        model: "GLM-5.2",
        mode: "Manual",
        prompt: "The order list is slow for shops with many orders. Add whatever index it needs.",
        parts: [
          { kind: "think", ms: 1000, tokens: 160 },
          { kind: "tool", verb: SEARCH, target: "FROM orders (*.ts)", ms: 700, tokens: 280 },
          { kind: "tool", verb: ANALYZE, target: "order-list.ts", ms: 800, tokens: 690 },
          {
            kind: "say",
            text: "The query filters by `shop_id` and sorts by `created_at`, and `orders` only has an index on its id. One index over both columns covers it.",
          },
          {
            kind: "ask",
            title: "Allow editing this file?",
            detail: "Write proposed changes to this workspace file.",
            target: ORDER_INDEX.path,
            scope: "migrations/",
            edit: ORDER_INDEX,
          },
          {
            kind: "tool",
            verb: CREATE,
            target: "0042_orders_shop_created.sql",
            ms: 900,
            tokens: 170,
            edit: ORDER_INDEX,
          },
          {
            kind: "say",
            text: "The migration is written but not run. It builds the index with `CONCURRENTLY`, so shops can keep taking orders while it runs.",
          },
        ],
        refused: [
          {
            kind: "say",
            text: "No file was written. The query needs an index on `orders (shop_id, created_at DESC)` whenever you want to add it yourself.",
          },
        ],
      },
      {
        id: "explain",
        title: "Explain the retry queue",
        age: "3d",
        model: "GLM-5.2",
        mode: "Manual",
        prompt: "How does the retry queue decide when to give up on a job?",
        parts: [
          { kind: "tool", verb: SEARCH, target: "maxAttempts", ms: 700, tokens: 240 },
          { kind: "tool", verb: ANALYZE, target: "retry-queue.ts", ms: 900, tokens: 880 },
          {
            kind: "say",
            text: "It gives up after 5 attempts. The wait doubles each time, from 30 seconds to 4 minutes, and the last failure moves the job to `dead_jobs` with its error.\n\nA `400` from the other side skips all of that and goes straight to `dead_jobs`, since sending the same request again would fail again.",
          },
        ],
      },
    ],
  },
  {
    name: "log-worker",
    host: "demo-vps",
    sessions: [
      {
        id: "disk",
        title: "Free up disk on demo-vps",
        age: "5h",
        model: "DeepSeek V4.1 Flash",
        mode: "Auto",
        prompt: "The disk on this server is almost full. See what takes the space and clean up what is safe to delete.",
        parts: [
          {
            kind: "tool",
            verb: RUN,
            target: "Check disk usage",
            command: "df -h /",
            ms: 1200,
            tokens: 130,
            output: ["Filesystem  Size  Used Avail Use% Mounted on", "/dev/vda1    40G   37G  1.1G  98% /"],
          },
          {
            kind: "tool",
            verb: RUN,
            target: "Find the largest folders",
            command: "du -sh /srv/log-worker/* | sort -h",
            ms: 2000,
            tokens: 210,
            output: [
              "212M  /srv/log-worker/shared",
              "26G   /srv/log-worker/releases",
            ],
          },
          {
            kind: "tool",
            verb: RUN,
            target: "Check the live release",
            command: "readlink current && ls releases",
            ms: 1100,
            tokens: 190,
            output: ["releases/2026-12-14", "2026-10-02  2026-10-19  2026-11-08  2026-11-27  2026-12-14"],
          },
          {
            kind: "say",
            text: "Old releases fill the disk. The live one is `2026-12-14`. I'd remove the two from October and keep the November ones in case you need to roll back.",
          },
          {
            kind: "ask",
            title: "Allow executing this command?",
            detail: "Remove the October releases",
            target: "rm -rf releases/2026-10-02 releases/2026-10-19",
            scope: "rm",
            host: "demo-vps",
          },
          {
            kind: "tool",
            verb: RUN,
            target: "Remove the October releases",
            command: "rm -rf releases/2026-10-02 releases/2026-10-19",
            ms: 1500,
            tokens: 90,
            output: [],
          },
          {
            kind: "tool",
            verb: RUN,
            target: "Check disk usage",
            command: "df -h /",
            ms: 1000,
            tokens: 130,
            output: ["Filesystem  Size  Used Avail Use% Mounted on", "/dev/vda1    40G   26G   13G  68% /"],
          },
          {
            kind: "say",
            text: "Done. The disk went from 98% to 68% full. The live release and both November ones are still there.\n\nNothing removes old releases yet, so this will come back unless the deploy script does it.",
          },
        ],
        refused: [
          {
            kind: "say",
            text: "Nothing was deleted. The two October releases take about 11 GB, and the disk is still at 98%.",
          },
        ],
      },
    ],
  },
  {
    name: "toko-web",
    sessions: [
      {
        id: "checkout",
        title: "Pay button hides the last field",
        age: "2d",
        model: "DeepSeek V4.1 Flash",
        mode: "Bypass",
        prompt: "On a phone, the pay button covers the last field on the checkout page. Fix it and check it in the browser.",
        parts: [
          { kind: "tool", verb: VIEW, target: "localhost:5173/checkout at 375 × 812", ms: 1800, tokens: 620 },
          { kind: "tool", verb: ANALYZE, target: "checkout.css", ms: 800, tokens: 540 },
          {
            kind: "tool",
            verb: EDIT,
            target: "checkout.css",
            ms: 1100,
            tokens: 210,
            edit: {
              path: "src/routes/checkout/checkout.css",
              from: 12,
              rows: [
                " .checkout {",
                "   display: grid;",
                "   gap: 16px;",
                "-  padding: 16px;",
                "+  /* Room for the fixed pay bar. */",
                "+  padding: 16px 16px calc(88px + env(safe-area-inset-bottom));",
                " }",
              ],
            },
          },
          { kind: "tool", verb: VIEW, target: "localhost:5173/checkout at 375 × 812", ms: 1800, tokens: 620 },
          {
            kind: "say",
            text: "Fixed. The pay bar is fixed to the bottom of the screen and the form left no room for it. The form now ends above the bar, and at 375 px wide the postcode field shows in full.",
          },
        ],
      },
    ],
  },
]

export const SESSIONS: readonly Session[] = WORKSPACES.flatMap((w) => w.sessions)

export const workspaceOf = (session: Session): Workspace =>
  WORKSPACES.find((w) => w.sessions.includes(session)) ?? WORKSPACES[0]

export const nameOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1)

export function countEdit({ rows }: Edit): { add: number; del: number } {
  return { add: rows.filter((r) => r[0] === "+").length, del: rows.filter((r) => r[0] === "-").length }
}
