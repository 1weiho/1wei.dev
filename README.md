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

[PostHog](https://posthog.com) is initialized in `instrumentation-client.ts` and stays off unless a project token is set at build time. Copy the example file and fill in the token:

```bash
cp .env.example .env.local
```

Events go through the `/yw` rewrites in `next.config.ts`, so they are sent to this site's own domain.

## Image Optimization

All images in the public folder utilize the [Image Modification](https://www.raycast.com/HelloImSteven/sips) Raycast Extension, using the `Optimize Images` command with a Power 60 parameter.
