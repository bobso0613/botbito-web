# Botbito Web

React + TypeScript site for Botbito Discord. The application uses Discord
OAuth through the companion `web-api` runtime in
`botbito-discord-bot`; Discord client secrets and bot tokens remain server-side.

## Features

- Public Commands page synchronized with the deployed bot through `GET /api/commands`.
- Commands are grouped into Member, Run Organizer, and Admin tabs, with category
  filtering, keyword search, sortable columns, and collapsed parameter details.
- Public Botbito Discord Terms of Service and Privacy Policy pages.
- Authenticated guild and user menus with persistent guild selection.
- Responsive shared header, footer, background treatment, legal navigation,
  virtualized tables, and scroll-to-top controls.
- Authenticated member dashboard for payout balances, upcoming and available
  runs, pending share details, tip history, personal stats, and cooldowns.
- Dashboard sections use independent requests so one slow or failed command
  source never blocks the other cards.
- Uses secure, credentialed API requests and responsive Tailwind styling.

## Development

```bash
npm install
npm run dev
```

`npm run dev` serves the frontend at `https://localhost:5173` using a local
development certificate. Vite proxies `/api` and `/auth` to `https://localhost:3001`. The
repository includes a tracked `.env.example`; copy it to local `.env`,
`.env.development`, and `.env.production` files and adjust them per environment.
Those three local files are ignored by Git. Development should use the
same-origin Vite proxy:

```text
VITE_API_BASE_URL=
VITE_APP_BASE_PATH=/
VITE_DEV_API_PROXY_TARGET=https://localhost:3001
VITE_MOCK_AVAILABLE_RUNS=false
```

Set `VITE_MOCK_AVAILABLE_RUNS=true` in a development env file to bypass only
the available-runs API request and render 25 future mock runs. Mocking is
always disabled for production builds.

For a subdirectory deployment, set `VITE_APP_BASE_PATH` to the public path with
a trailing slash, for example `/botbito-web/`. Set `VITE_API_BASE_URL` to the
same path without its trailing slash, for example `/botbito-web`. The
configured origin must match the web API's CORS and Discord OAuth settings.

The included `public/.htaccess` is copied into `dist/`. It provides the SPA
fallback and reverse-proxies the relative `api` and `auth` paths to the
loopback web API on port 3001, so it works at any configured Vite base path.
Upload the hidden `.htaccess` file together with the rest of `dist/`.

Some Apache/cPanel hosts deny loopback proxy targets in directory-level
`.htaccess` files. If the Node request succeeds on `127.0.0.1:3001` but the
public URL returns an Apache 403, configure equivalent `ProxyPass` rules in the
site's virtual-host include. `mod_rewrite`, `mod_proxy`, and `mod_proxy_http`
must be enabled, and Apache must allow the `.htaccess` directives through
`AllowOverride AuthConfig FileInfo Options`. Enable `mod_headers` as well to
preserve the public HTTPS scheme in `X-Forwarded-Proto`.
A working include shape is:

```apache
ProxyPreserveHost On
ProxyPass        /botbito-web/api/  http://127.0.0.1:3001/api/
ProxyPassReverse /botbito-web/api/  http://127.0.0.1:3001/api/
ProxyPass        /botbito-web/auth/ http://127.0.0.1:3001/auth/
ProxyPassReverse /botbito-web/auth/ http://127.0.0.1:3001/auth/

<LocationMatch "^/botbito-web/(?:api|auth)(?:/|$)">
  Require all granted
  RequestHeader set X-Forwarded-Proto "https"
</LocationMatch>
```

For the web API process, set `WEB_APP_ORIGIN` to the full frontend URL,
including its deployment path, for post-OAuth redirects. For example, use
`https://<host>/botbito-web/`. Set `DISCORD_OAUTH_REDIRECT_URI` to the exact
registered Discord callback URL, for example
`https://<host>/botbito-web/auth/discord/callback` (with only one slash after
`botbito-web`). In local development, the matching values are
`https://localhost:5173` for both `WEB_APP_ORIGIN` and the callback origin.
Restart the process after changing its environment.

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

The reusable component/test set includes virtualized tables, dropdowns, tabs,
modals, tooltips, loading states, placeholders, error states, headers, footers,
and scroll controls. CommandsPage is split into the page shell, audience panel,
table, API hook, and command-guide utilities. Authenticated header controls are
split into guild selection, user menu, and shared dropdown behavior.

## API contract

The web client expects:

- `GET /api/me`
- `GET /api/guilds`
- `GET /api/commands` (public; no OAuth session required)
- `GET /api/guilds/:guildId/dashboard/summary`
- `GET /api/guilds/:guildId/dashboard/payouts`
- `GET /api/guilds/:guildId/dashboard/signups`
- `GET /api/guilds/:guildId/dashboard/exports`
- `GET /api/guilds/:guildId/dashboard/stats`
- `GET /api/guilds/:guildId/dashboard/settings`
- `GET /api/guilds/:guildId/dashboard/upcoming-runs`
- `GET /api/guilds/:guildId/dashboard/pending-shares`
- `GET /api/guilds/:guildId/dashboard/available-runs`
- `GET /api/guilds/:guildId/dashboard/cooldowns`
- `GET /api/guilds/:guildId/dashboard/tips`
- `GET /auth/discord`
- `GET /auth/logout`

Authenticated API requests include the secure HTTP-only session cookie. The
public command endpoint is generated from the same command guide and category
mapping used by the bot's `/help` command, so the website remains synchronized
with the deployed bot. Mutation services remain available for the future
dashboard release and execute through the Discord bot's authoritative runtime.

Payout releases require the configured payout contact and a Discord output
channel ID. Occupied signup-slot replacement requires an explicit browser and
API confirmation before any roster change is made.
