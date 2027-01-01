import { experience, type Role } from "@/data/experience"
import { projects, type Project } from "@/data/projects"

export interface OpenSourceItem {
  project: string
  context: string
  fix: string
  prNumber: string
  href: string
}

export interface TelemetryNode {
  id: string
  title: string
  note: string
  detail: string
  metric: string
}

export type OssEcosystem = "NestJS" | "Node.js" | "Go" | "Rust & AI"

export interface OssSnippet {
  id: string
  tab: string
  repo: string
  ecosystem: OssEcosystem
  language: "TypeScript" | "JavaScript" | "Go" | "Rust"
  context: string
  prNumber: string
  shortLabel: string
  filename: string
  prUrl: string
  summary: string
  lines: readonly string[]
}

export interface FaqItem {
  id: string
  category: "Backend" | "Rollout" | "Working together"
  q: string
  a: string
}

export const githubUrl = "https://github.com/xietsunzao"
export const linkedinUrl = "https://linkedin.com/in/jefri-maruli"
export const cvHubUrl = "https://cv.jefrimaruli.dev"
export const resumeUrl = "https://cv.jefrimaruli.dev/resume.pdf"
export const emailAddress = "jefrimaruli@gmail.com"

export const allExperience: readonly Role[] = experience
export const allProjects: readonly Project[] = projects

export function pickProject(title: string): Project {
  const found = projects.find((p) => p.title === title)
  if (!found) throw new Error(`Unknown project: ${title}`)
  return found
}

export const flagshipProject = pickProject("Dalfin Intelligent ICU Care")

export const currentRole = experience.find((r) => r.company === "Stenella Care")!
export const dalfinRole = experience.find((r) => r.company === "Dalfin HealthCare")!
export const contractRole = experience.find((r) => r.company === "Not Boring Company")!

export const icuFacts: readonly string[] = [
  "Built ICU flowsheet PDF exports with a server-drawn vitals graph, intake/output totals, labs and nurse signatures, with the template chosen per hospital license.",
  "Integrated a public hospital's SIMRS on-site: device results posted every few minutes per ICU patient, with more than 1,000 uploads in the first pilot.",
  "Built and maintain the Rust desktop installer and Linux CLI that deploy the platform on hospital servers. The first ICU pilot logged over 1 million device readings.",
]

export const telemetryNodes: readonly TelemetryNode[] = [
  {
    id: "device",
    title: "Bedside medical device",
    note: "monitors, pumps",
    detail:
      "Streams bedside vitals and clinical alarms over the hospital LAN with zero cloud dependency.",
    metric: "1M+ readings in the first pilot",
  },
  {
    id: "webhook",
    title: "Webhook receiver",
    note: "retry with backoff, alarm deduplication",
    detail:
      "Accepts device payloads directly into NestJS with idempotent alarm deduplication and exponential backoff.",
    metric: "Repeat alarms stored once",
  },
  {
    id: "inbox",
    title: "Transactional inbox",
    note: "claimed with FOR UPDATE SKIP LOCKED",
    detail:
      "PostgreSQL row-level locking lets concurrent workers drain incoming readings safely without duplicate processing.",
    metric: "Coverage gate on every PR",
  },
  {
    id: "tsdb",
    title: "TimescaleDB",
    note: "patient vitals per minute",
    detail:
      "Stores continuous per-minute vitals history for ICU flowsheet PDF exports and on-site SIMRS sync every few minutes.",
    metric: "1,000+ SIMRS uploads in the first pilot",
  },
  {
    id: "ws",
    title: "WebSocket gateway",
    note: "live vitals and alarms for each bed",
    detail:
      "Pushes live vitals per bed to the nurses' React dashboard with per-device Off, Shadow, and Primary cutover routing.",
    metric: "Zero-downtime bed migration",
  },
]

export const openSourceItems: readonly OpenSourceItem[] = [
  {
    project: "NestJS",
    context: "Core framework, microservices",
    fix: "Async gRPC client-streaming handlers that awaited the whole request stream never answered. The request buffer now drains when the handler subscribes.",
    prNumber: "#18874",
    href: "https://github.com/nestjs/nest/pull/18874",
  },
  {
    project: "NestJS Swagger",
    context: "Official OpenAPI module",
    fix: "Named enums declared with type: Number or String were emitted inline instead of as a shared $ref, producing duplicate client enum types.",
    prNumber: "#4366",
    href: "https://github.com/nestjs/swagger/pull/4366",
  },
  {
    project: "NestJS Outbox",
    context: "Official transactional outbox (PostgreSQL store)",
    fix: "Requeuing or purging dead letters by more than 65,535 ids failed on PostgreSQL's parameter limit. The ids now travel as one jsonb parameter.",
    prNumber: "#129",
    href: "https://github.com/nestjs/outbox/pull/129",
  },
  {
    project: "NestJS Observe",
    context: "Official observability SDK (LLM token usage)",
    fix: "Streamed Bedrock ConverseStream calls recorded no token usage. Added a reader for AWS's binary event stream that takes usage from the closing metadata event.",
    prNumber: "#97",
    href: "https://github.com/nestjs/observe/pull/97",
  },
  {
    project: "NestJS Workflows",
    context: "Official durable workflow engine",
    fix: "A parent started again under a deleted instance's id waited forever on its child. An old child that already ended now raises an id conflict, and each child's end is deduplicated by a hash of its id and creation time.",
    prNumber: "#149",
    href: "https://github.com/nestjs/workflows/pull/149",
  },
  {
    project: "NestJS Authentication",
    context: "Official authentication module (magic links)",
    fix: "A magic link was spent before its user was looked up, so a brief database error lost the sign-in. The link is now given back when the lookup throws, and the same email works on retry.",
    prNumber: "#189",
    href: "https://github.com/nestjs/authentication/pull/189",
  },
  {
    project: "NestJS HTTP Client",
    context: "Official HTTP client module",
    fix: "A request sent while the app was still starting could leave a class interceptor broken for every later request. The client now resolves its interceptors again once startup finishes.",
    prNumber: "#90",
    href: "https://github.com/nestjs/http-client/pull/90",
  },
  {
    project: "NestJS AI",
    context: "Official AI module (agent loop)",
    fix: "Some OpenAI-compatible servers end a tool call with finish_reason stop. The tool ran, then the agent loop ended with an empty answer. The loop now calls the model again in calls, streams and durable runs.",
    prNumber: "#151",
    href: "https://github.com/nestjs/ai/pull/151",
  },
  {
    project: "NestJS MCP",
    context: "Official MCP server module (shutdown)",
    fix: "An open subscription stream made app.close() wait until the client left, so a deploy could hang. The module now ends those streams first and still lets calls in progress finish.",
    prNumber: "#89",
    href: "https://github.com/nestjs/mcp/pull/89",
  },
  {
    project: "NestJS GraphQL",
    context: "Official GraphQL module (CLI plugin)",
    fix: "With the CLI plugin on, a field like limit = 10 without a type annotation was typed as Object, so the app failed at startup. The plugin now uses the type TypeScript infers, readonly fields included.",
    prNumber: "#4319",
    href: "https://github.com/nestjs/graphql/pull/4319",
  },
  {
    project: "Postgres.js",
    context: "PostgreSQL client for Node.js (logical replication)",
    fix: "Calling unsubscribe twice on a realtime subscription silently cut off a newer subscriber to the same event, so its changes never arrived. The second call now leaves the newer subscription alone.",
    prNumber: "#1445",
    href: "https://github.com/porsager/postgres/pull/1445",
  },
  {
    project: "Postgres.js",
    context: "PostgreSQL client for Node.js (large objects)",
    fix: "Opening a large object failed when the client was set to rename columns to PascalCase, because the rename also hit the library's own queries. Those internal reads now skip the transform.",
    prNumber: "#1446",
    href: "https://github.com/porsager/postgres/pull/1446",
  },
  {
    project: "pg-boss",
    context: "PostgreSQL job queue for Node.js (flows)",
    fix: "In a flow, a job waiting on others kept the expiry set when the flow was sent. If it was released late, cleanup could delete it before a worker ran it. The expiry now moves with the release.",
    prNumber: "#1103",
    href: "https://github.com/timgit/pg-boss/pull/1103",
  },
  {
    project: "pg-boss",
    context: "PostgreSQL job queue for Node.js (test spies)",
    fix: "In batches where each job reports its own result, the test helper marked a job as failed on its first attempt, even with retries left, so a test waiting for a failure stopped too early. It now waits until the retries run out.",
    prNumber: "#1117",
    href: "https://github.com/timgit/pg-boss/pull/1117",
  },
  {
    project: "amqplib",
    context: "RabbitMQ client for Node.js (channels)",
    fix: "When RabbitMQ closed a channel that still had messages queued, opening a new one right away could drop the whole connection. The new channel now waits until the old one has sent its last frame.",
    prNumber: "#892",
    href: "https://github.com/amqp-node/amqplib/pull/892",
  },
  {
    project: "go-redis",
    context: "Official Go client (Sentinel)",
    fix: "Sentinel connections inherited OnConnect, causing SELECT or SCRIPT LOAD hooks to break master discovery. Added a dedicated SentinelOnConnect option.",
    prNumber: "#4554",
    href: "https://github.com/redis/go-redis/pull/4554",
  },
  {
    project: "go-redis",
    context: "Official Go client (Blocking pops)",
    fix: "BLPOP and BZPOPMIN truncated timeouts to whole seconds, so 500ms waited 1s. Now forwards the fractional timeout Redis 6.0+ accepts.",
    prNumber: "#4530",
    href: "https://github.com/redis/go-redis/pull/4530",
  },
  {
    project: "Laravel for Rust",
    context: "Official Rust framework",
    fix: "Fixed search:import silently skipping 700 of 1,200 rows during batched indexing.",
    prNumber: "#912",
    href: "https://github.com/laravel/rust-framework/pull/912",
  },
  {
    project: "nakama",
    context: "Open-source AI agent platform (5 merged PRs)",
    fix: "Closed a remote code execution hole in custom tools by isolating handlers in a subprocess with an environment allowlist.",
    prNumber: "#653",
    href: "https://github.com/ahmadrosid/nakama/pull/653",
  },
]

export const ossSnippets: readonly OssSnippet[] = [
  {
    id: "nestjs",
    tab: "NestJS",
    repo: "nestjs/nest",
    ecosystem: "NestJS",
    language: "TypeScript",
    context: "Core microservices",
    prNumber: "#18874",
    shortLabel: "Async gRPC stream drain",
    filename: "nestjs/nest · PR #18874",
    prUrl: "https://github.com/nestjs/nest/pull/18874",
    summary:
      "Async gRPC client-streaming handlers awaiting the full request stream hung until deadline. Now drains the buffer on subscribe.",
    lines: [
      "// packages/microservices/server/server-grpc.ts",
      "const stream$ = new Observable((observer) => {",
      "  call.on('data', (chunk) => observer.next(chunk));",
      "  call.on('error', (err) => observer.error(err));",
      "  call.on('end', () => observer.complete());",
      "});",
      "// Drain buffered chunks when async handler subscribes",
      "+ const response = await handler(stream$, metadata, call);",
    ],
  },
  {
    id: "nestjs-swagger",
    tab: "NestJS Swagger",
    repo: "nestjs/swagger",
    ecosystem: "NestJS",
    language: "TypeScript",
    context: "Official OpenAPI module",
    prNumber: "#4366",
    shortLabel: "Shared $ref for named enums",
    filename: "nestjs/swagger · PR #4366",
    prUrl: "https://github.com/nestjs/swagger/pull/4366",
    summary:
      "Named enums declared with type: Number or String were emitted inline instead of as a shared $ref, producing duplicate client enum types.",
    lines: [
      "// lib/decorators/api-property.decorator.ts",
      "+ if (",
      "+   options.enum !== undefined &&",
      "+   (options.type === String ||",
      "+     options.type === Number ||",
      "+     options.type === Boolean)",
      "+ ) {",
      "+   // Schema factory reads enumName for string types",
      "+   options.type = options.type.name.toLowerCase();",
      "+ }",
    ],
  },
  {
    id: "nestjs-outbox",
    tab: "NestJS Outbox",
    repo: "nestjs/outbox",
    ecosystem: "NestJS",
    language: "TypeScript",
    context: "PostgreSQL outbox store",
    prNumber: "#129",
    shortLabel: "PG 65k param jsonb fix",
    filename: "nestjs/outbox · PR #129",
    prUrl: "https://github.com/nestjs/outbox/pull/129",
    summary:
      "Requeuing or purging dead letters by more than 65,535 ids failed on PostgreSQL's parameter limit. The ids now travel as one jsonb parameter.",
    lines: [
      "// lib/postgres/postgres-outbox.store.ts",
      "// A PostgreSQL statement takes at most 65,535 parameters",
      "const idIn = (p: SqlParams, col: string, ids: string[]) =>",
      "  `${col} IN (SELECT jsonb_array_elements_text(${p.json(ids)}))`;",
      "",
      "- p.in('d.id', ids)   // one parameter per id",
      "+ idIn(p, 'd.id', ids) // single jsonb parameter",
    ],
  },
  {
    id: "nestjs-observe",
    tab: "NestJS Observe",
    repo: "nestjs/observe",
    ecosystem: "NestJS",
    language: "TypeScript",
    context: "LLM token observability",
    prNumber: "#97",
    shortLabel: "Bedrock binary event stream",
    filename: "nestjs/observe · PR #97",
    prUrl: "https://github.com/nestjs/observe/pull/97",
    summary:
      "Streamed Bedrock ConverseStream calls recorded no token usage. Added a reader for AWS's binary event stream that extracts usage from the closing metadata event.",
    lines: [
      "// src/outgoing/llm/llm-fetch.integration.ts",
      'const ct = response.headers.get("content-type") ?? "";',
      '+ const eventStream = ct.includes("amazon.eventstream");',
      '- const stream = ct.includes("text/event-stream");',
      '+ const stream = eventStream || ct.includes("event-stream");',
      "const reader = eventStream",
      "+   ? new EventStreamUsageReader()",
      "  : stream ? new SseUsageReader() : undefined;",
    ],
  },
  {
    id: "nestjs-workflows",
    tab: "NestJS Workflows",
    repo: "nestjs/workflows",
    ecosystem: "NestJS",
    language: "TypeScript",
    context: "Durable workflow engine",
    prNumber: "#149",
    shortLabel: "Child-ended SHA-256 dedupe",
    filename: "nestjs/workflows · PR #149",
    prUrl: "https://github.com/nestjs/workflows/pull/149",
    summary:
      "A parent restarted under a deleted instance's id waited forever on its child. Old completed children now raise an id conflict, and child completion is deduplicated per instance.",
    lines: [
      "// lib/utils/new-instance.util.ts",
      "// Dedupe CHILD_ENDED_SIGNAL per instance (MySQL 255-char)",
      "+ export function childEndedId(",
      "+   child: Pick<WorkflowInstance, 'id' | 'createdAt'>,",
      "+ ): string {",
      "+   return createHash('sha256')",
      "+     .update(`${child.createdAt}:${child.id}`)",
      "+     .digest('base64url');",
      "+ }",
    ],
  },
  {
    id: "nestjs-authentication",
    tab: "NestJS Authentication",
    repo: "nestjs/authentication",
    ecosystem: "NestJS",
    language: "TypeScript",
    context: "Magic link sign-in",
    prNumber: "#189",
    shortLabel: "Magic link kept on failure",
    filename: "nestjs/authentication · PR #189",
    prUrl: "https://github.com/nestjs/authentication/pull/189",
    summary:
      "A magic link was spent before its user was looked up, so a brief database error lost the sign-in. The link is now given back when the lookup throws, and the same email works on retry.",
    lines: [
      "// lib/magic-link/magic-link.service.ts",
      "+ try {",
      "+   return await this.accountFor(handler, record.email);",
      "+ } catch (error) {",
      "+   // Give the link back, so the same email works again",
      "+   await this.storage.magicLinks.saveMagicLink(record);",
      "+   throw error;",
      "+ }",
    ],
  },
  {
    id: "nestjs-http-client",
    tab: "NestJS HTTP Client",
    repo: "nestjs/http-client",
    ecosystem: "NestJS",
    language: "TypeScript",
    context: "Request interceptors",
    prNumber: "#90",
    shortLabel: "Interceptors after startup",
    filename: "nestjs/http-client · PR #90",
    prUrl: "https://github.com/nestjs/http-client/pull/90",
    summary:
      "A request sent while the app was still starting could leave a class interceptor broken for every later request. The client now resolves its interceptors again once startup finishes.",
    lines: [
      "// lib/http-client.ts",
      "export async function initHttpClient(client: HttpClient): Promise<void> {",
      "+   client['interceptorFns'] = undefined;",
      "  await client['resolveInterceptors']();",
      "}",
    ],
  },
  {
    id: "nestjs-ai",
    tab: "NestJS AI",
    repo: "nestjs/ai",
    ecosystem: "NestJS",
    language: "TypeScript",
    context: "LLM agent loop",
    prNumber: "#151",
    shortLabel: "Agent loop after stop",
    filename: "nestjs/ai · PR #151",
    prUrl: "https://github.com/nestjs/ai/pull/151",
    summary:
      "Some OpenAI-compatible servers end a tool call with finish_reason stop. The tool ran, then the agent loop ended with an empty answer. The loop now calls the model again in calls, streams and durable runs.",
    lines: [
      "// lib/runtime/steps.ts",
      "if (part.type === 'tool-call') {",
      "  toolCalls.push(call);",
      "+ // Some servers end an answer that calls tools with stop",
      "+ if (finishReason === 'stop' && !part.providerExecuted) {",
      "+   finishReason = 'tool-calls';",
      "+ }",
      "}",
    ],
  },
  {
    id: "nestjs-mcp",
    tab: "NestJS MCP",
    repo: "nestjs/mcp",
    ecosystem: "NestJS",
    language: "TypeScript",
    context: "MCP server shutdown",
    prNumber: "#89",
    shortLabel: "Shutdown with open streams",
    filename: "nestjs/mcp · PR #89",
    prUrl: "https://github.com/nestjs/mcp/pull/89",
    summary:
      "An open subscription stream made app.close() wait until the client left, so a deploy could hang. The module now ends those streams first and still lets calls in progress finish.",
    lines: [
      "// lib/http/mcp-http.service.ts",
      "+ async beforeApplicationShutdown() {",
      "+   this.closing = true;",
      "+   await this.subscriptions.close();",
      "+ }",
      "",
      "async onApplicationShutdown() {",
      "  await this.handler.close();",
      "}",
    ],
  },
  {
    id: "nestjs-graphql",
    tab: "NestJS GraphQL",
    repo: "nestjs/graphql",
    ecosystem: "NestJS",
    language: "TypeScript",
    context: "GraphQL CLI plugin",
    prNumber: "#4319",
    shortLabel: "Inferred field types",
    filename: "nestjs/graphql · PR #4319",
    prUrl: "https://github.com/nestjs/graphql/pull/4319",
    summary:
      "With the CLI plugin on, a field like limit = 10 without a type annotation was typed as Object, so the app failed at startup. The plugin now uses the type TypeScript infers, readonly fields included.",
    lines: [
      "// lib/plugin/visitors/model-class.visitor.ts",
      "let type = typeChecker.getTypeAtLocation(node);",
      "if (!type) {",
      "  return undefined;",
      "}",
      "+ if (!ts.isTypeNode(node)) {",
      "+   type = typeChecker.getBaseTypeOfLiteralType(type);",
      "+ }",
    ],
  },
  {
    id: "postgres-js",
    tab: "Postgres.js",
    repo: "porsager/postgres",
    ecosystem: "Node.js",
    language: "JavaScript",
    context: "Logical replication",
    prNumber: "#1445",
    shortLabel: "Safe repeated unsubscribe",
    filename: "porsager/postgres · PR #1445",
    prUrl: "https://github.com/porsager/postgres/pull/1445",
    summary:
      "Calling unsubscribe twice on a realtime subscription silently cut off a newer subscriber to the same event, so its changes never arrived. The second call now leaves the newer subscription alone.",
    lines: [
      "// src/subscribe.js",
      "const unsubscribe = () => {",
      "  fns.delete(subscriber)",
      "  fns.size === 0 &&",
      "+   subscribers.get(event) === fns &&",
      "    subscribers.delete(event)",
      "}",
    ],
  },
  {
    id: "postgres-js-large-object",
    tab: "Postgres.js",
    repo: "porsager/postgres",
    ecosystem: "Node.js",
    language: "JavaScript",
    context: "Large objects",
    prNumber: "#1446",
    shortLabel: "Large objects with transforms",
    filename: "porsager/postgres · PR #1446",
    prUrl: "https://github.com/porsager/postgres/pull/1446",
    summary:
      "Opening a large object failed when the client was set to rename columns to PascalCase, because the rename also hit the library's own queries. Those internal reads now skip the transform.",
    lines: [
      "// src/large.js",
      "!oid && ([{ oid }] = await sql`",
      "  select lo_creat(-1) as oid",
      "+ `.transform(false))",
      "const [{ fd }] = await sql`",
      "  select lo_open(${ oid }, ${ mode }) as fd",
      "+ `.transform(false)",
    ],
  },
  {
    id: "pg-boss",
    tab: "pg-boss",
    repo: "timgit/pg-boss",
    ecosystem: "Node.js",
    language: "TypeScript",
    context: "Job flows",
    prNumber: "#1103",
    shortLabel: "Full retention after release",
    filename: "timgit/pg-boss · PR #1103",
    prUrl: "https://github.com/timgit/pg-boss/pull/1103",
    summary:
      "In a flow, a job waiting on others kept the expiry set when the flow was sent. If it was released late, cleanup could delete it before a worker ran it. The expiry now moves with the release.",
    lines: [
      "// src/plans.ts (SQL shortened)",
      "UPDATE job j SET",
      "  start_after = CASE WHEN last_parent_done",
      "    THEN GREATEST(j.start_after, job_now())",
      "    ELSE j.start_after END,",
      "+ keep_until = CASE WHEN last_parent_done",
      "+   THEN GREATEST(j.start_after, job_now()) + retention",
      "+   ELSE j.keep_until END",
    ],
  },
  {
    id: "pg-boss-spy",
    tab: "pg-boss",
    repo: "timgit/pg-boss",
    ecosystem: "Node.js",
    language: "TypeScript",
    context: "Test spies",
    prNumber: "#1117",
    shortLabel: "Failed means out of retries",
    filename: "timgit/pg-boss · PR #1117",
    prUrl: "https://github.com/timgit/pg-boss/pull/1117",
    summary:
      "In batches where each job reports its own result, the test helper marked a job as failed on its first attempt, even with retries left, so a test waiting for a failure stopped too early. It now waits until the retries run out.",
    lines: [
      "// src/manager.ts (shortened)",
      "if (didFail) {",
      "  await this.#trackJobsFailed(name, jobs, failedError)",
      "+ } else if (perJobResults) {",
      "+   // records a job whose saved state is failed",
      "+   await this.#trackJobsFailed(name, perJobFailed, perJobError)",
      "} else {",
      "  await this.#trackJobsCompleted(name, jobs, result, affected)",
      "}",
    ],
  },
  {
    id: "amqplib",
    tab: "amqplib",
    repo: "amqp-node/amqplib",
    ecosystem: "Node.js",
    language: "JavaScript",
    context: "RabbitMQ channels",
    prNumber: "#892",
    shortLabel: "Safe channel number reuse",
    filename: "amqp-node/amqplib · PR #892",
    prUrl: "https://github.com/amqp-node/amqplib/pull/892",
    summary:
      "When RabbitMQ closed a channel that still had messages queued, opening a new one right away could drop the whole connection. The new channel now waits until the old one has sent its last frame.",
    lines: [
      "// lib/connection.js (shortened)",
      "+ pipeAfterPreviousBuffer(channel, buffer) {",
      "+   const previous = this.unfinishedBuffers.get(channel);",
      "+   if (previous)",
      "+     previous.once('end', () =>",
      "+       this.muxer.pipeFrom(buffer));",
      "+   else this.muxer.pipeFrom(buffer);",
      "+ }",
    ],
  },
  {
    id: "go-redis",
    tab: "go-redis",
    repo: "redis/go-redis",
    ecosystem: "Go",
    language: "Go",
    context: "Sentinel failover",
    prNumber: "#4554",
    shortLabel: "Dedicated SentinelOnConnect",
    filename: "redis/go-redis · PR #4554",
    prUrl: "https://github.com/redis/go-redis/pull/4554",
    summary:
      "Sentinel connections inherited OnConnect, causing SELECT or SCRIPT LOAD hooks to break master discovery. Added a dedicated SentinelOnConnect option.",
    lines: [
      "// failover.go",
      "type FailoverOptions struct {",
      "  MasterName        string",
      "  SentinelAddrs     []string",
      "  OnConnect         func(ctx context.Context, cn *Conn) error",
      "  // Dedicated hook isolated from master OnConnect",
      "+ SentinelOnConnect func(ctx context.Context, cn *Conn) error",
      "}",
    ],
  },
  {
    id: "go-redis-timeout",
    tab: "go-redis",
    repo: "redis/go-redis",
    ecosystem: "Go",
    language: "Go",
    context: "Blocking pop commands",
    prNumber: "#4530",
    shortLabel: "Sub-second BLPOP timeouts",
    filename: "redis/go-redis · PR #4530",
    prUrl: "https://github.com/redis/go-redis/pull/4530",
    summary:
      "BLPOP and BZPOPMIN truncated timeouts to whole seconds, so 500ms waited 1s. Now forwards the fractional timeout Redis 6.0+ accepts.",
    lines: [
      "// list_commands.go · sortedset_commands.go",
      "func (c cmdable) BLPop(ctx, timeout, keys ...string) {",
      "  args := make([]interface{}, 2+len(keys))",
      '  args[0] = "blpop"',
      "- args[len(args)-1] = formatSec(ctx, timeout) // 500ms->1s",
      "+ args[len(args)-1] = timeout.Seconds()       // Redis 6+",
      "  cmd := NewStringSliceCmd(ctx, args...)",
      "  cmd.setReadTimeout(timeout)",
      "}",
    ],
  },
  {
    id: "laravel-rust",
    tab: "Laravel for Rust",
    repo: "laravel/rust-framework",
    ecosystem: "Rust & AI",
    language: "Rust",
    context: "Search indexing CLI",
    prNumber: "#912",
    shortLabel: "search:import batch offset",
    filename: "laravel/rust-framework · PR #912",
    prUrl: "https://github.com/laravel/rust-framework/pull/912",
    summary:
      "Fixed search:import silently dropping 700 out of 1,200 rows during batched indexing.",
    lines: [
      "// crates/search/src/commands/import.rs",
      "let mut offset = 0usize;",
      "while let Some(batch) = fetch_batch(offset, chunk_size).await? {",
      "  if batch.is_empty() { break; }",
      "  index.upsert_documents(&batch).await?;",
      "+ offset += batch.len(); // advance by actual fetched batch size",
      "}",
    ],
  },
  {
    id: "nakama",
    tab: "nakama",
    repo: "ahmadrosid/nakama",
    ecosystem: "Rust & AI",
    language: "TypeScript",
    context: "AI agent platform (5 PRs)",
    prNumber: "#653",
    shortLabel: "Subprocess env allowlist",
    filename: "ahmadrosid/nakama · PR #653",
    prUrl: "https://github.com/ahmadrosid/nakama/pull/653",
    summary:
      "Closed a remote code execution hole in custom tools by isolating handlers in a subprocess with an explicit environment allowlist.",
    lines: [
      "// src/tools/sandbox.ts",
      "const safeEnv = Object.fromEntries(",
      "  ALLOWED_TOOL_ENV.filter((k) => k in process.env)",
      "    .map((k) => [k, process.env[k]!])",
      ");",
      "// Provider API keys never cross into tool child process",
      "+ spawn(cmd, args, { env: safeEnv, stdio: 'pipe' });",
    ],
  },
]

/** Shown before the full list: the range of libraries, not only the largest group. */
const OSS_PICK_IDS: ReadonlySet<string> = new Set([
  "nestjs",
  "nestjs-outbox",
  "postgres-js",
  "go-redis",
  "laravel-rust",
  "nakama",
])

export const ossPicks: readonly OssSnippet[] = ossSnippets.filter((s) =>
  OSS_PICK_IDS.has(s.id)
)

export const ossRepoCount = new Set(ossSnippets.map((s) => s.repo)).size

export const faqItems: readonly FaqItem[] = [
  {
    id: "scope",
    category: "Backend",
    q: "Are you strictly backend, or do you ship frontend interfaces too?",
    a: "Primary strength is backend and distributed systems (TypeScript/NestJS, Go/gRPC, Rust/Tokio, PostgreSQL/TimescaleDB), paired with production React, Next.js, Svelte 5, and Vue frontends so I can own features end to end.",
  },
  {
    id: "icu",
    category: "Rollout",
    q: "What makes hospital on-premises telemetry different from standard cloud SaaS?",
    a: "Patient vitals stay on the hospital's local network with unreliable internet, non-technical hospital IT staff installing updates themselves via a Rust desktop installer, a 30-day offline license grace period, and zero-downtime per-bed cutover.",
  },
  {
    id: "scale",
    category: "Backend",
    q: "What scale and reliability guarantees have you shipped in production?",
    a: "Over 1 million ICU device readings logged in the first ICU pilot, more than 1,000 SIMRS uploads in the first hospital pilot, a test coverage gate on every pull request, 11 real-time Go gRPC microservices, and 3 years on Indonesia's national SIMBG permit APIs.",
  },
  {
    id: "oss-why",
    category: "Backend",
    q: "How did your open-source PRs to NestJS and go-redis happen?",
    a: "I read the code of libraries I work with, look for cases that break in realistic use, and reproduce each one before opening a PR. Every PR listed here includes tests.",
  },
  {
    id: "remote",
    category: "Working together",
    q: "Do you work remotely with international teams?",
    a: "Yes. I currently work remotely for Stenella Care and previously worked on contract for Not Boring Company in Singapore, collaborating asynchronously across architecture specs, code reviews, and on-site/remote rollouts.",
  },
  {
    id: "contact",
    category: "Working together",
    q: "What is the fastest way to reach you about a senior backend or full-stack role?",
    a: "Email jefrimaruli@gmail.com directly or grab the latest PDF resume from the top bar. I reply fastest to email with role scope and engineering team context.",
  },
]

export const backendStack = [
  { group: "Languages & Runtimes", items: "TypeScript, Go, Rust (Tokio), Node.js, PHP" },
  {
    group: "Frameworks & Protocols",
    items: "NestJS, gRPC, Protocol Buffers, FastAPI, Laravel, CodeIgniter, WebSocket",
  },
  {
    group: "Data & Messaging",
    items: "PostgreSQL, TimescaleDB, Prisma, SQLx, Redis, RabbitMQ, MySQL, MongoDB",
  },
  {
    group: "Infrastructure & Delivery",
    items: "Docker Compose, On-Premises Deployment, Tauri Installer, MinIO, CI/CD, GitLab",
  },
] as const
