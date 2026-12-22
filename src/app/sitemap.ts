import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/projects", "/projects/dalfin-stenella", "/projects/drift"].map((path) => ({ url: `${siteUrl}${path}` }))
}
