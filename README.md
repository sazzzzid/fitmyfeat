# FitMyFeat

The frontend for FitMyFeat, a gym SaaS. See `docs/ARCHITECTURE.md` for the folder layout, roles, and the session model.

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

The app runs at http://localhost:3001.

```bash
pnpm test        # Vitest: *.test.ts on node, *.test.tsx on jsdom
pnpm lint
pnpm typecheck   # next typegen, then tsc --noEmit
pnpm check:env   # fails if a server secret is in the build environment or a .env file
pnpm build
```

## Environment

`.env.example` lists every variable the frontend reads. Nothing else belongs in `.env.local`: API keys, JWT secrets, and database URLs live only on the API, and `pnpm check:env` fails the build when one is present. `NEXT_PUBLIC_*` values are copied into the browser bundle at build time.

| Variable | Read at | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | build | API origin. Also allowed in the CSP for fetch and images. |
| `SITE_APEX_DOMAIN` | runtime | Parent domain for public gym sites. Defaults to `fitmyfeat.com`. |
| `CSP_MODE` | build | `enforce` sends `Content-Security-Policy`. Anything else sends `Content-Security-Policy-Report-Only`. |
| `NEXT_PUBLIC_SEND_CSRF_HEADER` | build | `true` sends `X-Requested-With: fitmyfeat` on every change. Turn it on only after the API allows that header in CORS. |

## Session

The browser session is the API's HttpOnly cookie `shark.access-token`. The frontend stores no token and sends no `Authorization` header. Signed-in state comes only from `GET /auth/me`.

The dashboard layout also checks the session on the server by forwarding the browser's cookies to `GET /auth/me`. That only works when the cookie reaches the web host, so in every deployed environment:

- serve the web app and the API from subdomains of one parent domain (for example `app.fitmyfeat.com` and `api.fitmyfeat.com`), and
- set `COOKIE_DOMAIN=.fitmyfeat.com` on the API.

The server logs `Startup check: ...` at boot when the API host is not under the web domain. If the cookie still does not reach the web server, the dashboard renders after one redirect and lets the browser decide, and the server logs `Dashboard session: the API cookie did not reach the web server`.

When a session ends while a page is open, a dialog asks the user to sign in again. A change that got the 401 is sent again after the same account signs in, and the page keeps any unsaved values. A page with nothing loaded goes to `/sign-in?next=<path>`.

## Security headers

`next.config.ts` sends a CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` (`no-referrer` on `/reset-password`), `Permissions-Policy`, and HSTS from production builds (`lib/security-headers.ts`). The CSP allows inline scripts: with Cache Components, Next.js serves prerendered HTML whose inline scripts cannot carry a per-request nonce. Start with `CSP_MODE` unset (report only), check the browser console on the main flows, then set it to `enforce`.

## Next.js flags

- `cacheComponents`: each route serves a prerendered shell and streams request data behind `<Suspense>`. The dashboard layout reads cookies inside `<Suspense>` for this reason.
- `partialPrefetching`: links prefetch only the static shell of the next route. It requires `cacheComponents`.
- `experimental.agentFeedback`: only used by `next dev` for AI coding agents. It is off in production builds.

## Deploy

On every push to `main` that changes runtime files, GitHub Actions (`.github/workflows/deploy.yml`) runs the env check, typecheck, tests, and lint, builds for x86_64 and arm64, and publishes the archives as the GitHub release `web-<sha>`. Set the repository variables `NEXT_PUBLIC_API_URL`, `CSP_MODE`, and `NEXT_PUBLIC_SEND_CSRF_HEADER`; they are fixed into the build.

Jenkins on the server then downloads that archive and runs `scripts/release.sh`. Each release goes into `/home/ssm-user/fitmyfeat-deploy/releases`, and the service runs the one that `current` points at. After the restart the release must answer `GET /api/health` with 200, or `current` goes back to the previous release. `/api/health` returns `{ "version": "<git sha>", "apiReachable": true|false }`; an unreachable API is logged and does not roll the website back. The last five releases are kept. Admin screens show the deployed version in the footer.

- One-time server setup: `sudo bash scripts/install-service.sh`
- Go back one release: `scripts/rollback.sh`
- Go back to a specific release: `scripts/rollback.sh <name from releases/>`

## Roles

A super admin lands on `/admin`. A gym owner lands on `/owner`. A staff member with a member flag lands on `/owner/members`. A disabled staff member lands on `/staff-disabled`.
