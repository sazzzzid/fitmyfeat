# FitMyFeat frontend architecture

FitMyFeat is the web client for a gym SaaS. It is a thin client: the backend (`fitmyfeat-backend`) owns authentication, permissions, business rules, and state changes. The frontend shows what `GET /auth/me` and the other endpoints return. Frontend checks (`can()`, gates, `navigationFor()`) only shape the UI; the API enforces every rule again.

- Stack: Next.js 16 (App Router, Cache Components, Partial Prefetching), React 19, TypeScript (strict), Tailwind 4, shadcn/ui on `@base-ui/react`, TanStack Query 5, Axios, React Hook Form with Zod 4, Lucide icons, Vitest 5.
- Runs on port 3001. The API origin is `NEXT_PUBLIC_API_URL`. `.env.example` lists every variable.

## Folders

The code is organized by business domain. `docs/feature-structure.md` gives the full rules, the layout inside a feature and where a new file goes.

| Path | Contents |
| --- | --- |
| `app/` | Routes. `(auth)` holds sign-in, register, forgot and reset password. `(dashboard)` holds `/admin/*` and `/owner/*` behind the server session check in `(dashboard)/layout.tsx`. `sites/[subdomain]` is the public gym site, `enquire` the public enquiry form, `api/health` the release health check. Pages only compose feature components. |
| `features/<name>/` | One business domain each (members, staff, gym-finance, organizations, …): its fetchers, query keys, query options, hooks, components, form schemas, types and constants. Other code uses a feature only through its `index.ts`. |
| `features/marketplace/<sub>/` | The marketplace, split into sub-features (`catalog`, `reservations`, `payments`, `pickups`, …). Each is its own feature with its own `index.ts`. |
| `features/shell/` | Dashboard shell, sidebars, header, tab brand. Only `app/` imports it. |
| `components/ui/` | shadcn primitives. |
| `components/layout/`, `components/charts/` | Domain-free building blocks: page header, page states, form field, list cursor, status pills, theme; date range pickers, figure list. |
| `lib/api/` | The Axios clients (`client.ts`), cursor pagination (`pages.ts`), query retry policy, rate-limit and `Retry-After` helpers, and `query-key-roots.ts`. |
| `lib/session/` | Session flow (`flow.ts`, `session.ts`, `session-expiry.ts`, `unauthorized.ts`), server session check, the current user (`useCurrentUser`, `usePermissions`, `getCurrentUser`, `sessionKeys`), navigation, member capabilities. |
| `lib/` | Formatting, CSV, date ranges, gym hosts, image resizing, password rules, security headers, health report. |
| `types/` | Types several layers share: payment method, plan limit, gym website host, staff role. |
| `constants/` | `permissions.ts`, `routes.ts`, `navigation.ts`, `api-messages.ts`, `theme.ts`. |
| `hooks/` | `use-retry-cooldown`. |
| `providers/` | `query-provider.tsx`: the query retry policy and central query error handling. |
| `proxy.ts` | Rewrites a gym subdomain on `/` to `/sites/{subdomain}` and passes the request path to the dashboard layout. |
| `instrumentation.ts` | Startup check that the API cookie can reach the web host. |
| `scripts/` | `check-env.mjs`, release, rollback, service setup. |

Imports point one way: `app/` → `features/` → shared layers (`components/`, `lib/`, `hooks/`, `constants/`, `types/`, `providers/`). Shared layers never import a feature. `eslint.config.mjs` enforces this and fails `pnpm lint` on a violation.

## Layers

```
app/.../page.tsx                          PageHeader + one feature component, in <Suspense>
  features/<name>/components/*.tsx        "use client": calls hooks, shows toasts and dialogs
    features/<name>/api/<name>.hooks.ts    useQuery / useMutation
      <name>.queries.ts                    queryOptions: one key + one fetcher
        <name>.keys.ts                     key factory on lib/api/query-key-roots.ts
        <name>.fetchers.ts                 one typed function per endpoint, verb names
          lib/api/client.ts                apiClient (cookie) or publicApiClient (no cookie)
    pure logic in *.ts next to the component, tested with Vitest
```

Fetchers, keys and query options import no React, TanStack Query hooks or UI, so server code can use them too. Some writes are still hand-written handlers that call a fetcher of their own feature; `docs/restructure-follow-ups.md` tracks converting them to mutation hooks.

## Coding patterns

- Pages only compose. Old URLs are server redirects (`/login` to `/sign-in`, `/admin/roles` to `/admin/platform-roles`).
- All HTTP goes through a feature's `api/*.fetchers.ts` (or `lib/session/session.fetchers.ts` for the current user), on the clients in `lib/api/client.ts`. Every failure becomes `ApiError(statusCode, message, { requestId, retryAfterSeconds })`. Components use `getErrorMessage`, `isStatus`, and constants for backend messages.
- Lists use cursor pagination: `pageParams` always sends `limit=100` and omits the first-page cursor, `parsePage` checks the envelope, `useListCursor` keeps `cursor` in the URL. Only dashboards and pickers call `collectPages`.
- Server state lives only in TanStack Query. Query keys are prefixes, so invalidating `["members"]` refreshes every member list. Queries never retry 400, 401, 403, 404, or 429.
- Mutations invalidate affected prefixes, refresh `["current-user"]` when the change affects the signed-in user, show a toast, and close the dialog. Errors show inline with `role="alert"`.
- Forms use React Hook Form with a Zod schema in the feature's `schemas/*-form-schema.ts` and mapper functions that send only changed fields.
- `QueryResult`, `LoadingBlock`, `ErrorBlock`, `EmptyBlock`, and `ForbiddenBlock` give every view its loading, error, empty, and 403 states. An error with an API request id shows it as the reference.
- Gates (`MembersGate`, `StaffGate`, `GymFinanceGate`, `CommunicationGate`, `ActiveGymSetupGate`) render a feature only for an `active` gym. Finance, communication, and website gates also refuse staff.
- Colors come from tokens in `app/globals.css`. Files are kebab-case, components PascalCase, imports `@/...`, and `unknown` replaces `any`.

## Authentication

### Session
The session is the API's HttpOnly cookie `shark.access-token`. `apiClient` sends it with `withCredentials: true`. The frontend stores no token and sends no `Authorization` header; `signIn` ignores the `accessToken` in the response. `clearSession()` removes tokens older clients left in `localStorage` or `sessionStorage`. Signed-in state comes only from `GET /auth/me` (`["current-user"]`), which returns `{ id, email, role, permissions[], staff? }`.

When `NEXT_PUBLIC_SEND_CSRF_HEADER=true`, every change also sends `X-Requested-With: fitmyfeat`. Public gym pages and their forms use `publicApiClient`, which sends no cookie.

### Sign-in
1. `POST /auth/sign-in`. The API sets the cookie.
2. `GET /auth/me`, written to `["current-user"]`.
3. The browser sets the 10-second marker cookie `fitmyfeat.session-bounce` (no secret).
4. Go to `?next=` when `safeNextPath` accepts it, else `homePath(user)`.

A 429 shows "Too many attempts, try again later" and disables submit until `Retry-After` (60 seconds when the header is not readable). A disabled staff account stays on the form with an explanation. Wrong credentials and a lockout show the API's message unchanged.

### Protected pages
- Server: `(dashboard)/layout.tsx` forwards the browser's cookies to `GET /auth/me`. A 401 redirects to `/sign-in?next=<path>`, unless the bounce marker is present: then the page renders and the browser decides, so the two checks cannot loop. Any other failure renders and lets the browser decide.
- Browser: `DashboardShell` seeds `["current-user"]` with the server result and refetches it on window focus.
- A 401 on a change (`POST`, `PUT`, `PATCH`, `DELETE`) holds the request and opens "Your session ended." The page stays mounted, so unsaved values stay. After the same account signs in, each held request is sent once more. Another account signing in reloads to its home page; "Log out" fails the held requests.
- A 401 on a query with data on screen opens the same dialog. With nothing on screen it goes to `/sign-in?next=<path>`.
- A 403 "Staff account is disabled" on an open session clears it and goes to `/staff-disabled`.

### Landing page (`homePath`)
Staff with any member flag go to `/owner/members`. `Super_Admin` or `view_dashboard` go to `/admin`. `Gym_Owner`, `manage_gym_setup`, or `create_gym` go to `/owner`. Otherwise the first matching permission picks the page, and an account with none sees "No access yet".

### Passwords
Every new password (register, reset, owner create, staff create and change) is 10 to 128 characters and is not trimmed (`lib/password-rules.ts`). Sign-in checks no length.

## Authorization

`GET /auth/me` returns the role (a database name, possibly custom), its permissions, and `staff` for staff accounts. Four layers decide what a user sees:

1. Role permissions.
2. Per-gym feature switches, set by the Super Admin on an organization. A switched-off feature returns 403 "Permission is disabled".
3. Staff flags `view`, `create`, `manage`, which replace permissions on the member screens.
4. Gym status `setup_in_progress`, `pending`, `active`. Most gym features need `active`.

`navigationFor()` builds the sidebar from these. `lib/session/navigation-roles.test.ts` pins the sidebar for Super_Admin, Platform_Admin, Support_Admin, Read_Only_Admin, a review-only custom role, a Gym_Owner by gym status, and staff by flags.

### Super Admin and other platform roles
`Super_Admin` lands on `/admin` and cannot lose `view_dashboard`, `manage_users`, `manage_roles`, `review_gyms`, `manage_plans`, `manage_subscriptions`, `manage_platform_finance`, or `manage_message_templates`. Custom platform roles are managed on `/admin/platform-roles` (rank, parent, platform, support, and privileged access, permission groups). Only privileged roles can hold `manage_roles` or `manage_platform_finance`. Gym feature switches show only for `Super_Admin`.

### Gym Owner
Registers, creates a gym (`setup_in_progress`), submits it (`pending`), and waits for a Super Admin to activate it (`active`). Dashboard, Subscription, and Profile always show. Other owner screens need their permission and a gym; Finance, Communications, Marketing, and Website need `active`.

### Gym Staff
Created by an owner with a title and template. Sees only the member links; Reports needs `view`. Never reaches finance, communications, website, staff, or audit screens.

## Security headers

`lib/security-headers.ts`, applied in `next.config.ts`: CSP (report-only unless `CSP_MODE=enforce`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` (`no-referrer` on `/reset-password`), `Permissions-Policy`, and HSTS from production builds. The CSP allows the API origin for fetch and images and allows inline scripts, because Cache Components serves prerendered HTML whose inline scripts cannot carry a request nonce.
