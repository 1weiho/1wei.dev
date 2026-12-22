export const POSTHOG_HOST =
  process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com'

// Kept neutral on purpose: ad blockers match names like /analytics or /posthog.
export const POSTHOG_PROXY_PATH = '/yw'
