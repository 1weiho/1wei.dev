import { POSTHOG_HOST, POSTHOG_PROXY_PATH } from '@/lib/posthog'
import posthog from 'posthog-js'

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN

// Builds without a token send nothing.
if (token) {
  posthog.init(token, {
    api_host: POSTHOG_PROXY_PATH,
    ui_host: POSTHOG_HOST.replace('.i.posthog.com', '.posthog.com'),
    defaults: '2026-08-30',
  })
}
