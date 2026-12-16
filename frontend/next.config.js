/** @type {import('next').NextConfig} */

const nextConfig = {
  images: {
    // Comma-separated hostnames in NEXT_PUBLIC_IMAGE_DOMAINS (e.g. your S3 bucket host)
    domains: (process.env.NEXT_PUBLIC_IMAGE_DOMAINS ?? '')
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean),
  },

  async rewrites() {
    const api = process.env.NEXT_PUBLIC_API_URL
    if (!api) return []
    return [
      {
        source: '/api/:path*',
        destination: api.replace(/\/$/, '') + '/api/:path*',
      },
    ]
  },
}

module.exports = nextConfig