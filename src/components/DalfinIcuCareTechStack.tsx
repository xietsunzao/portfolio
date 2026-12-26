const STACK = [
  { name: "NestJS", role: "The backend: sign-in, business rules and license checks." },
  { name: "TypeScript", role: "Strict types in the backend and the dashboard." },
  { name: "PostgreSQL with TimescaleDB", role: "One database on site, with vitals stored as a time series." },
  { name: "Prisma", role: "The database schema and its migrations." },
  { name: "Redis", role: "Remembers the license check, so requests do not wait for the cloud." },
  { name: "RabbitMQ", role: "Queues readings, so a slow database never blocks a device." },
  { name: "FastAPI", role: "The telemetry service, kept apart from the backend to use Python's data tools." },
  { name: "MinIO", role: "Stores documents and images on site, since patient files must stay in the hospital." },
  { name: "Docker Compose", role: "Ships the whole stack as one bundle that starts with one command." },
  { name: "Tauri", role: "A small desktop installer that hospital IT can run without an engineer." },
] as const

export function DalfinIcuCareTechStack(): React.JSX.Element {
  return (
    <dl className="grid gap-x-12 gap-y-7 sm:grid-cols-2">
      {STACK.map(({ name, role }) => (
        <div key={name}>
          <dt className="font-bold text-foreground">{name}</dt>
          <dd className="mt-1 max-w-[46ch] leading-[1.6] text-muted-foreground">{role}</dd>
        </div>
      ))}
    </dl>
  )
}
