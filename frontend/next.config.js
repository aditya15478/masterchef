/** @type {import('next').NextConfig} */

const nextConfig = {
  images: {
    domains: ['localhost', 'chefondemand-bucket.s3.amazonaws.com'],
  },

  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: process.env.NEXT_PUBLIC_API_URL + '/api/:path*',
      },
    ]
  },
}

module.exports = nextConfig