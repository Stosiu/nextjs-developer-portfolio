<div align="center">

<img alt="nextjs-developer-portfolio" src="public/screenshot.jpg" width="90%">

# nextjs-developer-portfolio

A developer portfolio that doesn't look like every other developer portfolio.

[![Build](https://github.com/Stosiu/nextjs-developer-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/Stosiu/nextjs-developer-portfolio/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Stosiu/nextjs-developer-portfolio?color=10B981&label=version)](https://github.com/Stosiu/nextjs-developer-portfolio/releases/latest)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981)](LICENSE)

[Live demo](https://stosiu.dev) · [Deploy](#deploy) · [Personalizing](#personalizing) · [Environment variables](#environment-variables)

</div>

Dark theme only. There is no light mode, and that's a feature. Ships with i18n (English, Polish, Arabic with full RTL), a live stats dashboard pulling from GitHub, Claude Code and Spotify, and a few Easter eggs for people who like right-clicking. Fork it, swap the config files, deploy.

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FStosiu%2Fnextjs-developer-portfolio&env=NEXT_PUBLIC_SITE_URL&envDescription=Your%20deployed%20site%20URL%20(optional%20-%20used%20for%20SEO)&envLink=https%3A%2F%2Fgithub.com%2FStosiu%2Fnextjs-developer-portfolio%23environment-variables&project-name=developer-portfolio&repository-name=developer-portfolio)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Stosiu/nextjs-developer-portfolio)
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Stosiu/nextjs-developer-portfolio)

Vercel is the recommended host, because the template uses Vercel Cron to keep the stats cache warm. Anywhere else, point your own cron at `/api/cron/stats` ([details](docs/stats.md#warming-the-cache)).

## What's on the page

### Terminal hero

The page opens on a headline and a terminal that types out `whoami`, a short bio and a booking command. The replay button runs it again. Behind it a dithered particle planet with a ring and drifting dust keeps orbiting; the cursor pushes particles aside, a click sends a shockwave and holding the button pulls them into a gravity well. A pixel UFO patrols the left side of the hero and now and then hovers to beam particles up. When the cursor is in the hero it turns its eye towards it and follows at a distance, darts away if the cursor gets too close and gets knocked back by shockwaves; catching it with a click sends it off in a warp streak until it flies back in. Right under the hero, a two-row grid of past clients swaps one logo at a time.

### Open source

Each repository in `src/config/open-source.ts` shows its live star count, your latest merged pull requests and weekly npm downloads, fetched from GitHub and npm and cached for a day.

<img alt="Open source section" src="public/screenshots/open-source.jpg" width="100%">

### Experience timeline

The work history line fills as you scroll and highlights the entry in view. Long descriptions collapse behind Read more, and a location can fly the travel globe to its pin.

<img alt="Experience timeline" src="public/screenshots/experience.jpg" width="100%">

### Live stats dashboard

A bento grid of GitHub contributions, Claude Code spend and token usage (via [ccusage](https://github.com/ryoppippi/ccusage)), busiest day, current streak, top languages and what is playing on Spotify. Every card falls back to bundled data when its source is not configured.

<img alt="Stats dashboard" src="public/screenshots/stats.jpg" width="100%">

### Travel globe

A WebGL globe with a push-pin per place you have been. Pins open sticky notes with a photo, the visit dates and a caption, the globe tours captioned places while idle, and satellites, a space station, rockets and meteors orbit it. Click empty space to send a meteor.

<img alt="Travel globe" src="public/screenshots/travel.jpg" width="100%">

### Thoughts

A Markdown blog with search, tag filters, pagination, a table of contents, related posts and generated Open Graph images.

<img alt="Thoughts blog" src="public/screenshots/thoughts.jpg" width="100%">

### Everything else

The site ships in English, Polish and Arabic with full RTL. Analytics are opt-in behind a GDPR consent banner with a generated privacy policy, and every external integration disables itself when its env var is missing.

Built with Next.js 16, React 19, TypeScript, Tailwind CSS v4, shadcn/ui, next-intl, Framer Motion, three.js, Vitest and oxlint. There are Easter eggs: try <kbd>⌘</kbd> <kbd>,</kbd>, right-click, and the console.

## Getting Started

```bash
pnpm install
cp .env.example .env   # every variable is optional
pnpm dev
```

## Personalizing

| File | What to change |
|---|---|
| `src/config/site.ts` | Name, email, social links, booking URL, agency, nav sections |
| `src/config/experience.ts` | Work history |
| `src/config/open-source.ts` | Repositories you contribute to, with an optional npm package |
| `src/config/logos.ts` | Client logos |
| `src/config/companies.ts`, `side-projects.ts` | Footer company details and side projects |
| `src/config/travel.ts` | Visited places and visits |
| `src/lib/data.ts` | Projects |
| `messages/{en,pl,ar}.json` | All user-facing text |
| `src/app/globals.css` | Accent color (`--color-brand-*`, `--accent-rgb`) |

## Environment Variables

All optional. A missing value disables its feature without errors.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for SEO, sitemap and robots.txt; use the host that does not redirect |
| `NEXT_PUBLIC_GA_ID` | GA4, consent banner and privacy page |
| `NEXT_PUBLIC_SPEED_INSIGHTS`, `NEXT_PUBLIC_VERCEL_ANALYTICS` | `1` enables the Vercel integration |
| `GITHUB_TOKEN` | GitHub stats and open source numbers, `read:user` scope (`gh auth token` works) |
| `R2_PUBLIC_URL` | Public R2 bucket URL the site reads AI stats from |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Credentials for `pnpm upload:ai`, needed only where the upload runs |
| `REVALIDATE_SECRET`, `SITE_URL` | Revalidate the page after an AI stats upload |
| `CRON_SECRET` | Authenticates `/api/cron/stats` |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN` | Now-playing card ([getting a token](docs/stats.md#getting-a-spotify-refresh-token)) |

## Docs

- [Stats and open source data](docs/stats.md): sources, caching, the AI upload schedule, Spotify setup
- [Content](docs/content.md): translations and RTL, writing blog posts, analytics
- [CLAUDE.md](CLAUDE.md): a directory-by-directory map of the codebase

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Dev server |
| `pnpm build`, `pnpm start` | Production build, then serve it |
| `pnpm test`, `pnpm lint`, `pnpm typecheck` | Vitest, oxlint, `tsc --noEmit` |
| `pnpm upload:ai` | Upload AI usage stats to R2 |
| `pnpm setup:cron`, `pnpm remove:cron` | Schedule or remove the daily `upload:ai` |

## License

MIT, see [LICENSE](LICENSE). I built this for my own site and opened it up so other developers can have a portfolio they don't cringe at. If you build something with it, I'd love to see it. — [@Stosiu](https://github.com/Stosiu)
