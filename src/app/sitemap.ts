import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/projects", "/projects/dalfin-stenella", "/projects/drift", "/projects/tukang"].map((path) => ({ url: `${siteUrl}${path}` }))
}
