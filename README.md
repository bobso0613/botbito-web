# Botbito Web

React + TypeScript dashboard for Botbito's Discord guild data. The application
uses Discord OAuth through the companion `web-api` runtime in
`botbito-discord-bot`; Discord client secrets and bot tokens remain server-side.

## Features

- Shows only guilds shared by the authenticated user and the Botbito application.
- Displays payout summaries, active signups, export history, statistics, and guild settings.
- Uses secure, credentialed API requests and responsive Tailwind styling.
- Sends authenticated signup, export, payout-thread, payout-release, and settings
  operations through the bot runtime so matching Discord output is preserved.

## Development

```bash
npm install
npm run dev
```

`npm run dev` serves the frontend at `https://localhost:5173` using a local
development certificate. Vite proxies `/api` and `/auth` to `https://localhost:3001`. The
repository includes a tracked `.env.example`; copy it to local `.env`,
`.env.development`, and `.env.production` files and adjust them per environment.
Those three local files are ignored by Git:

```text
VITE_API_BASE_URL=https://localhost:3001
VITE_DEV_API_PROXY_TARGET=https://localhost:3001
```

The configured origin must match the web API's CORS and Discord OAuth settings.

## Commands

```bash
npm run build
npm run lint
npm run test:run
npm run test:coverage
npm run docs
npm run preview
```

## Quality Gates

- ESLint, Prettier, JSDoc, React Hooks, SonarJS, import ordering, and unused-import
  checks match the reusable frontend standards used by `replay-parser-ragnarok`.
- Vitest covers the dashboard and the copied reusable components. Coverage enforces
  80% global statements, branches, functions, and lines.
- TypeDoc generates public API documentation into `docs/`.
- SonarCloud uses `sonar-project.properties` and the copied workflow.
- Husky runs coverage, build, and documentation generation before each commit.

The reusable component/test set includes tables, dropdowns, tabs, modals,
tooltips, loading states, placeholders, error states, headers, footers, and
scroll controls. Replay-specific components and assets are intentionally not
included.

## API contract

The web client expects:

- `GET /api/me`
- `GET /api/guilds`
- `GET /api/guilds/:guildId/dashboard/summary`
- `GET /api/guilds/:guildId/dashboard/payouts`
- `GET /api/guilds/:guildId/dashboard/signups`
- `GET /api/guilds/:guildId/dashboard/exports`
- `GET /api/guilds/:guildId/dashboard/stats`
- `GET /api/guilds/:guildId/dashboard/settings`
- `GET /auth/discord`
- `GET /auth/logout`

All API requests include the secure HTTP-only session cookie. Mutations execute
through the Discord bot's authoritative runtime and reproduce the corresponding
channel, thread, embed, DM, and notification output. Conflicts and uncertain
financial operations are surfaced explicitly rather than retried blindly.

Payout releases require the configured payout contact and a Discord output
channel ID. Occupied signup-slot replacement requires an explicit browser and
API confirmation before any roster change is made.
