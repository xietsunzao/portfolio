const stack = [
  {
    name: "NestJS",
    layer: "Backend API",
    role: "Structures the backend API, covering auth, business logic and the license and contract validation flow, as modules a team can extend.",
  },
  {
    name: "TypeScript",
    layer: "Data contracts",
    role: "Type safety across the backend and the telemetry pipeline's data contracts, so a device-payload shape mismatch fails at compile time instead of silently corrupting a patient's vitals record.",
  },
  {
    name: "PostgreSQL + TimescaleDB",
    layer: "Time-series store",
    role: "The core database, extended with TimescaleDB for the vitals time series. Hypertables handle the sustained write-and-query pattern of continuous ICU monitoring far better than plain relational tables.",
  },
  {
    name: "Prisma",
    layer: "Shared schema",
    role: "One schema and migration history shared between the backend and telemetry service, so the two can't silently drift apart on what a table looks like.",
  },
  {
    name: "Redis",
    layer: "License cache",
    role: "Caches the license/contract check so every request doesn't re-validate against the cloud API, keeping the dashboard responsive even on a slow hospital network.",
  },
  {
    name: "RabbitMQ",
    layer: "Device queue",
    role: "Decouples medical devices from the app. Devices publish vitals to a queue, and the telemetry service consumes at its own pace instead of every device call blocking on a live database write.",
  },
  {
    name: "MinIO",
    layer: "Local object store",
    role: "S3-compatible object storage for uploaded documents and images, running on the same on-premises box as everything else, since patient files can't leave the hospital network.",
  },
  {
    name: "FastAPI",
    layer: "Telemetry service",
    role: "Powers the telemetry microservice on its own. Python's data-processing ecosystem was the better fit there, kept as a separate service instead of forcing the NestJS backend to do both jobs.",
  },
  {
    name: "Docker Compose",
    layer: "Packaging",
    role: "All nine services ship as one Compose bundle, so hospital IT installs the stack with a single command instead of provisioning each service by hand.",
  },
  {
    name: "Tauri",
    layer: "Desktop installer",
    role: "The desktop installer that wraps the Compose bundle into a native app hospital IT can double-click. It is far lighter than Electron for a tool that only runs a handful of install steps.",
  },
] as const

export function DalfinStenellaTechStack(): React.JSX.Element {
  return (
    <dl className="divide-y divide-border overflow-hidden rounded-[16px] border border-border bg-secondary">
      {stack.map(({ name, layer, role }) => (
        <div
          key={name}
          className="grid gap-x-8 gap-y-1.5 px-5 py-4 sm:px-6 md:grid-cols-[minmax(0,2.2fr)_minmax(0,5fr)] md:items-baseline"
        >
          <dt className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span className="text-sm font-bold text-foreground">{name}</span>
            <span className="font-mono text-[11px] text-muted-foreground">{layer}</span>
          </dt>
          <dd className="max-w-[62ch] text-sm leading-[1.65] text-muted-foreground">{role}</dd>
        </div>
      ))}
    </dl>
  )
}
