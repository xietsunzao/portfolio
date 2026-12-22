/** @type {import('next').NextConfig} */
const nextConfig = {
  // The About page became a section of the home page.
  async redirects() {
    return [
      { source: '/about', destination: '/#about', permanent: true },
      // The old address is in emails and CVs already sent.
      { source: '/projects/dalfin-stenella', destination: '/projects/dalfin-icucare', permanent: true },
    ]
  },
}

module.exports = nextConfig
