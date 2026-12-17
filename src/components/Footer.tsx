import { emailAddress, githubUrl, linkedinUrl, resumeUrl } from "@/data/portfolio"

const links = [
  { name: "Email", href: `mailto:${emailAddress}` },
  { name: "GitHub", href: githubUrl },
  { name: "LinkedIn", href: linkedinUrl },
  { name: "Resume", href: resumeUrl },
] as const

export function Footer(): React.JSX.Element {
  return (
    <footer className="border-t border-border bg-background">
      <div className="page-column flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-6 text-xs text-muted-foreground sm:text-sm">
        <p>© {new Date().getFullYear()} Jefri Maruli</p>
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-1 font-medium">
          {links.map((link) => (
            <li key={link.name}>
              <a
                href={link.href}
                className="transition-colors duration-150 hover:text-foreground hover:underline hover:decoration-brand hover:decoration-2 hover:underline-offset-4"
              >
                {link.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
