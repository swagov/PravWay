/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  
  // Image optimization
  images: {
    domains: ['localhost'],
    formats: ['image/webp'],
  },

  // Environment variables exposed to the browser
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  },

  // Redirects from old site (SEO migration)
  async redirects() {
    return [
      {
        source: '/index.html',
        destination: '/',
        permanent: true,
      },
      {
        source: '/o-nas.html',
        destination: '/team',
        permanent: true,
      },
      {
        source: '/o-nas',
        destination: '/team',
        permanent: true,
      },
      {
        source: '/uslugi.html',
        destination: '/services',
        permanent: true,
      },
      {
        source: '/uslugi',
        destination: '/services',
        permanent: true,
      },
      {
        source: '/bankrotstvo-fizicheskih-lic',
        destination: '/services/bankruptcy-individual',
        permanent: true,
      },
      {
        source: '/bankrotstvo-ip',
        destination: '/services/bankruptcy-ip',
        permanent: true,
      },
      {
        source: '/kontakty.html',
        destination: '/contacts',
        permanent: true,
      },
      {
        source: '/kontakty',
        destination: '/contacts',
        permanent: true,
      },
      {
        source: '/price',
        destination: '/services#pricing',
        permanent: true,
      },
      {
        source: '/price.html',
        destination: '/services#pricing',
        permanent: true,
      },
      {
        source: '/otzyvy',
        destination: '/cases#reviews',
        permanent: true,
      },
    ];
  },

  // Headers for security and SEO
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          }
        ],
      },
    ];
  },
};

module.exports = nextConfig;
