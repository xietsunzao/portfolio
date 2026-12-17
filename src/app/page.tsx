import type { Metadata } from "next"
import { HomeExperience } from "@/components/HomeExperience"
import { currentRole, githubUrl, linkedinUrl } from "@/data/portfolio"
import { siteUrl } from "@/lib/site"

export const metadata: Metadata = {
  alternates: { canonical: "/" },
}

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Jefri Maruli",
  url: siteUrl,
  jobTitle: "Software Engineer",
  worksFor: currentRole && { "@type": "Organization", name: currentRole.company },
  sameAs: [githubUrl, linkedinUrl],
}

export default function Home(): React.JSX.Element {
  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        // Escaping "<" prevents any data string from closing the JSON-LD script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }}
      />
      <HomeExperience />
    </main>
  )
}
