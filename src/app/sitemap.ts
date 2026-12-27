import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/projects", "/projects/dalfin-icucare", "/projects/drift", "/projects/tukang", "/projects/cpns"].map((path) => ({ url: `${siteUrl}${path}` }))
}
