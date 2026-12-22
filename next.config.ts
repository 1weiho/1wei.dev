import { POSTHOG_HOST, POSTHOG_PROXY_PATH } from './lib/posthog'
import createMDX from '@next/mdx'
import type { NextConfig } from 'next'

const posthogAssetsHost = POSTHOG_HOST.replace(
  '.i.posthog.com',
  '-assets.i.posthog.com',
)

const nextConfig: NextConfig = {
  pageExtensions: ['ts', 'tsx', 'mdx'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'qpsypezomogp2dxq.public.blob.vercel-storage.com',
      },
    ],
  },
  // PostHog endpoints end in a slash, so the built-in redirect has to be off.
  // The redirect below restores it for every other path. It only matches paths
  // starting with a word character, so `//host/` cannot redirect off-site.
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      {
        source: `/:path((?!${POSTHOG_PROXY_PATH.slice(1)}/)\\w.*)/`,
        destination: '/:path',
        permanent: true,
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: `${POSTHOG_PROXY_PATH}/static/:path*`,
        destination: `${posthogAssetsHost}/static/:path*`,
      },
      {
        source: `${POSTHOG_PROXY_PATH}/array/:path*`,
        destination: `${posthogAssetsHost}/array/:path*`,
      },
      {
        source: `${POSTHOG_PROXY_PATH}/:path*`,
        destination: `${POSTHOG_HOST}/:path*`,
      },
    ]
  },
  experimental: {
    mcpServer: true,
  },
}

const withMDX = createMDX({})

export default withMDX(nextConfig)
