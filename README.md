# My Personal Website

This is the source code for my personal website, built with [Next.js](https://nextjs.org).

Feel free to visit my website to learn more about me!

## Features

- Built with Next.js for a modern and high-performance web experience.
- Clean and minimal design to showcase personal information.

## Installation

If you'd like to explore this project, you can clone the repository and run it locally:

```bash
git clone https://github.com/1weiho/1wei.dev.git

cd 1wei.dev

pnpm i

pnpm dev
```

## Analytics

[PostHog](https://posthog.com) is initialized in `instrumentation-client.ts` and stays off unless a project token is set at build time:

```bash
NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=<ph_project_token>
# Optional, defaults to US Cloud. Use https://eu.i.posthog.com for EU Cloud.
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

## Image Optimization

All images in the public folder utilize the [Image Modification](https://www.raycast.com/HelloImSteven/sips) Raycast Extension, using the `Optimize Images` command with a Power 60 parameter.
