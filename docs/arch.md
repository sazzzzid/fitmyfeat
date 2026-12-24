# FitMyFeat frontend: architecture and API reference

This document describes how the FitMyFeat web app is built, where every file lives, which page uses which feature, and every API call the app makes with its request and response payloads.

It is written from the code at commit `9159615` on `main`. The code is the source of truth: types quoted here are copied from the feature `types/` and `api/` files, with comments shortened.

Contents

1. [What the app is](#1-what-the-app-is)
2. [Runtime architecture](#2-runtime-architecture)
3. [Code layers and rules](#3-code-layers-and-rules)
4. [Folder structure](#4-folder-structure)
5. [Pages and routes](#5-pages-and-routes)
6. [Session, roles and access](#6-session-roles-and-access)
7. [HTTP conventions](#7-http-conventions)
8. [API reference: gym side](#8-api-reference-gym-side)
9. [API reference: platform admin](#9-api-reference-platform-admin)
10. [API reference: marketplace](#10-api-reference-marketplace)
11. [Query keys and cache invalidation](#11-query-keys-and-cache-invalidation)
12. [Security, health and configuration](#12-security-health-and-configuration)
13. [Build, test and deploy](#13-build-test-and-deploy)
14. [Known gaps](#14-known-gaps)

---

## 1. What the app is

FitMyFeat is a gym SaaS. This repository is only the web frontend. It holds no database and no secrets; every piece of data comes from a separate REST API whose origin is `NEXT_PUBLIC_API_URL`.

The app serves three audiences:

| Audience | Where | What they do |
| --- | --- | --- |
| Platform admins (`Super_Admin` and custom platform roles) | `/admin/*` | Organizations (gyms), users, SaaS plans and subscriptions, platform finance, support, roles, settings, monitoring, marketplace moderation |
| Gym owners (`Gym_Owner`) and gym staff (`Gym_Staff`) | `/owner/*` | Members, memberships, attendance, leads, staff, finance, communications, marketing, website, reports, marketplace |
| The public | `<gym>.fitmyfeat.com`, `/enquire` | A gym's public site, enquiry and trial forms. No account. |

### Stack

| Concern | Choice | Version |
| --- | --- | --- |
| Framework | Next.js App Router, `cacheComponents` and `partialPrefetching` on | 16.4.6 |
| UI runtime | React | 19.3.0 |
| Language | TypeScript (strict) | 5 |
| Styling | Tailwind CSS 4 (Turbopack loader), shadcn components on `@base-ui/react`, `lucide-react` icons, `tw-animate-css` | 4.3.3 |
| Server state | TanStack Query | 5.108 |
| HTTP | axios | 1.21 |
| Forms | react-hook-form + `@hookform/resolvers` + zod | 7.92 / 4.6 |
| Other | `qrcode` (attendance QR), `react-calendar` (date range picker) | |
| Tests | Vitest (node + jsdom projects), Testing Library | 5.1 |
| Package manager / runtime | pnpm 10, Node 24 | |

The dev server and production server both listen on port **3001** (`pnpm dev`, `pnpm start`).

---

## 2. Runtime architecture

### 2.1 Hosts

```
                      ┌──────────────────────────────────────────────┐
  Browser             │  Next.js server (this repo, port 3001)       │        REST API (separate service)
                      │                                              │
  app.fitmyfeat.com ─►│ proxy.ts ─► app/(dashboard)/layout.tsx ──────┼──► GET /auth/me   (cookies forwarded,
  /admin, /owner      │              server session check            │                   server side, no-store)
                      │                                              │
                      │ HTML shell + RSC stream ◄────────────────────┤
                      └──────────────────────────────────────────────┘
        │
        │  axios `apiClient`, withCredentials: true  (HttpOnly cookie `shark.access-token`)
        └──────────────────────────────────────────────────────────────►  JSON / multipart / blob

  <gym>.fitmyfeat.com/ ─► proxy.ts rewrites "/" to /sites/<gym>
        │  axios `publicApiClient`, withCredentials: false (no cookie)
        └──────────────────────────────────────────────────────────────►  /website-pages/*, /website-enquiries, /website-trials
```

The session cookie is set and cleared only by the API. For the server-side check to see it, the web app and the API must sit under one parent domain (`app.fitmyfeat.com` and `api.fitmyfeat.com`) and the API must set `COOKIE_DOMAIN=.fitmyfeat.com`. `instrumentation.ts` logs `Startup check: ...` at boot when the API host is not under `SITE_APEX_DOMAIN` (default `fitmyfeat.com`) or `localhost`.

### 2.2 Life of a dashboard request

1. **`proxy.ts`** runs for `/`, `/admin/:path*` and `/owner/:path*`.
   - On `/`, if the host is a gym subdomain (`gymSubdomain()` in `lib/gym-host.ts`; reserved labels such as `www`, `app`, `admin`, `api`, `staging`, `cdn` are excluded), it rewrites to `/sites/<subdomain>`.
   - Otherwise it copies the path and query into the request header `x-fitmyfeat-path` so the layout can build `?next=`.
2. **`app/(dashboard)/layout.tsx`** renders inside `<Suspense>` (required by `cacheComponents`, because it reads cookies). `getServerUser()` (`lib/session/server-session.ts`) forwards the browser's cookies to `GET {API}/auth/me` with `cache: "no-store"`:
   - `200` with a user body → render with that user.
   - `401` → redirect to `/sign-in?next=<path>`, unless the cookie `fitmyfeat.session-bounce` is present (set by the browser for 10 seconds after a sign-in). Then it renders unverified and logs `Dashboard session: the API cookie did not reach the web server`, and the browser's own `/auth/me` decides. This stops a redirect loop when the cookie does not reach the web host.
   - Anything else (network error, 5xx, bad body) → render and let the browser decide.
3. **`DashboardShell`** (`features/shell`, client component) receives the server user as `initialData` for `useCurrentUser()` (`GET /auth/me`, refetched on window focus, never retried). It then loads:
   - `GET /gyms/me` when the user is not staff and has `manage_gym_setup` (used for the gym status, name and logo in the sidebar and tab title);
   - `GET /owner-profile` when the user is not staff and has `manage_owner_profile`.
   It builds the sidebar from `navigationFor()` (section 6.4), sets the tab title and favicon, and sends disabled staff to `/staff-disabled`.
4. **The page** (`app/.../page.tsx`) renders a `PageHeader` and one feature component. The feature component calls feature hooks, which run fetchers through TanStack Query.

### 2.3 The root layout

`app/layout.tsx` sets the Geist fonts, the `dark` class as the server default, a blocking `<head>` script (`lib/theme.ts`) that applies the saved theme before paint, `<ThemeSync />`, `<QueryProvider>` and `<Toaster />`.

`providers/query-provider.tsx` creates one `QueryClient` per browser tab:
- `queryCache.onError` → `handleQueryError()` (section 6.3 handles 401s on queries);
- default `retry: shouldRetryQuery` (section 7.4);
- on mount it deletes access tokens that older clients left in `localStorage`/`sessionStorage` (`fitmyfeat.access-token`, `shark.access-token`).

---

## 3. Code layers and rules

### 3.1 Layers

```
app/  (routes only)
  │   a page composes one feature component; may import a feature only through its index.ts
  ▼
features/<name>/  or  features/marketplace/<sub>/     (one business domain each)
  │   index.ts       public surface, named exports only
  │   api/           <name>.fetchers.ts → <name>.keys.ts → <name>.queries.ts → <name>.hooks.ts
  │   components/    screens, dialogs, forms, and pure "*-form.ts" / "*-model.ts" helpers
  │   lib/ schemas/ types/ constants.ts   as needed
  ▼
shared layers: components/ (ui, layout, charts) · lib/ (api, session, formatting) · hooks/ · constants/ · types/ · providers/
```

### 3.2 Data flow for a read

```
fetcher (one HTTP call)          features/leads/api/leads.fetchers.ts   getLeads({ stage, source })
   ▼
key (array on a fixed root)      features/leads/api/leads.keys.ts       ["leads", "list", stage, source]
   ▼
query options                    features/leads/api/leads.queries.ts    leadsQuery(stage, source)
   ▼
hook                             features/leads/api/leads.hooks.ts      useLeads(stage, source)
   ▼
component                        features/leads/components/lead-list.tsx
```

Fetchers and keys are plain functions with no React, TanStack Query or Next.js imports, so server code can use them. Hooks never navigate and never show UI; toasts, dialogs and redirects stay in components.

A write is a mutation hook (`useMutation`) that calls a fetcher, then invalidates keys, then calls the screen's callback. Example from `features/subscriptions/api/subscriptions.hooks.ts`:

```ts
return useMutation({
  mutationFn: ({ kind, plan }: PlanChoice) => (kind === "trial" ? startTrial(plan.code) : requestPlan(plan.code)),
  onSuccess: async (_subscription, choice) => {
    await queryClient.invalidateQueries({ queryKey: subscriptionKeys.subscriptionsMe });
    await queryClient.invalidateQueries({ queryKey: queryKeyRoots.currentUser });
    options.onSuccess?.(choice);
  },
});
```

Many writes still call a fetcher directly from a component handler and invalidate there (76 component files). See [Known gaps](#14-known-gaps).

### 3.3 Import rules

`eslint.config.mjs` enforces these as errors (`pnpm lint` fails):

| Files | May not import |
| --- | --- |
| `lib/`, `hooks/`, `constants/`, `types/`, `providers/`, `components/` | anything in `features/` or `app/` |
| `components/`, `app/`, `features/*/components/` (not tests) | `apiClient` or `publicApiClient` |
| anything outside `app/` | `app/` |
| anything except `app/` | `features/shell` |
| one feature | another feature's internals. Only `@/features/<name>` or `@/features/marketplace/<sub>` (its `index.ts`) |
| `*.fetchers.ts`, `*.keys.ts` | `react`, `react-dom`, `@tanstack/*`, `next`, `next/*`, `components/`, `providers/`, own `components/` |
| `*.queries.ts` | `components/`, `providers/`, own `components/` |
| `*.hooks.ts` | `next/navigation`, `components/`, `providers/`, own `components/` |

The feature list is read from the folders on disk, so a new `features/<name>/` is covered at once. `marketplace` is a grouped feature: each `features/marketplace/<sub>/` is its own boundary.

### 3.4 Where a new file goes

| New thing | Place |
| --- | --- |
| Endpoint call | the owning feature's `api/<name>.fetchers.ts` |
| Read | key in `<name>.keys.ts`, options in `<name>.queries.ts`, hook in `<name>.hooks.ts` |
| Write | a mutation hook in `<name>.hooks.ts` |
| Screen | the feature's `components/` |
| Form schema | the feature's `schemas/` |
| API type | the feature's `types/`, or root `types/` when several layers share it |
| New domain | `features/<name>/` with an `index.ts` |

---

## 4. Folder structure

`*` after a file name means a test with the same name sits next to it (`x.ts` + `x.test.ts`). Tests without a same-name source file are listed by their own name. There are 107 test files.

### 4.1 Root

| File | Purpose |
| --- | --- |
| `package.json`, `pnpm-lock.yaml` | Scripts: `dev`, `build`, `start`, `lint`, `test`, `typecheck` (`next typegen && tsc --noEmit`), `check:env` |
| `next.config.ts` | `cacheComponents`, `partialPrefetching`, `experimental.agentFeedback` (dev only), security headers, Tailwind Turbopack loader, `NEXT_PUBLIC_APP_VERSION` from `GITHUB_SHA` or `git rev-parse HEAD` |
| `proxy.ts` | Gym-subdomain rewrite and the `x-fitmyfeat-path` header (section 2.2) |
| `instrumentation.ts` | Boot-time cookie-domain check |
| `eslint.config.mjs` | Next.js rules plus the import boundaries |
| `vitest.config.mts` | `@` alias, `NEXT_PUBLIC_API_URL=http://localhost:3000` in tests, projects `node` (`*.test.ts`) and `jsdom` (`*.test.tsx`) |
| `tsconfig.json`, `next-env.d.ts`, `components.json` | TypeScript and shadcn config |
| `.env.example`, `.env.local`, `.env.production` | Environment (section 12.3). `.env.production` is committed and read by `pnpm build`. |
| `.github/workflows/deploy.yml` | Deploy on push to `main` (section 13) |
| `.claude/settings.json`, `.claude/hooks/arch-doc-on-main.sh` | Claude Code hook: after a commit, merge, pull, cherry-pick or revert on `main` that changes more than this file, Claude updates `docs/arch.md` and commits it separately. Covers only commits Claude makes. |
| `AGENTS.md`, `README.md` | Rules for contributors and agents; setup |
| `public/fitmyfeat-logo.png` | Platform icon |

### 4.2 `app/` (routes)

```
app/
  layout.tsx                 root layout: fonts, theme script, QueryProvider, Toaster
  page.tsx                   "/": loads /auth/me and redirects to the user's home page
  error.tsx*                 root error boundary
  globals.css                Tailwind entry and theme tokens
  api/health/route.ts        GET /api/health
  enquire/page.tsx           public enquiry form
  sites/[subdomain]/page.tsx public gym site (reached via proxy.ts rewrite)
  staff-disabled/page.tsx    shown to a disabled staff account
  (auth)/
    layout.tsx               centred card + theme toggle
    sign-in/  register/  forgot-password/  reset-password/   page.tsx each
    login/page.tsx           redirect → /sign-in
  (dashboard)/
    layout.tsx               server session check, then DashboardShell
    admin/
      page.tsx  operations/  technical-operations/  audit-security/  audit-log/ (redirect)
      organizations/  organizations/new/  organizations/[id]/  gyms/pending/ (redirect)  onboarding/
      users/  users/[id]/  users/owners/ (redirect)  users/owners/new/
      plans/  subscriptions/  finance/  communications/  website/  support/
      platform-roles/  roles/ (redirect)  role-templates/  platform-settings/
      marketplace/ (redirect)  marketplace/{settings, gyms, gyms/[gymId]/addon, history, categories, addon,
                   products, policies, complaints, report, audit, notifications, payments, payments/[reservationId]}
    owner/
      page.tsx  overview/ (redirect)  profile/  configuration/  subscription/
      members/  members/[id]/  membership-products/  memberships/  attendance/  leads/  support/
      staff/  staff-management/ (redirect)  audit-log/  finance/  communications/  marketing/  website/  reports/
      marketplace/  marketplace/{products, inventory, reservations, payments, payments/[reservationId],
                    pickups, pickups/[reservationId], requests, requests/[requestId], cancellations,
                    cancellations/[cancellationId], complaints, seller, report, notifications, audit, addon}
```

Every folder above holds one `page.tsx`.

### 4.3 `features/`

```
features/access-control/
                      index.ts
  api/                access-control.hooks.ts, access-control.keys.ts, access-control.queries.ts,
                      platform-roles.fetchers.ts, roles.fetchers.ts
  components/         permission-groups.tsx, platform-role-audit.tsx, platform-role-form.ts*,
                      platform-roles-view.tsx
  types/              platform-role.ts, role.ts

features/admin-dashboard/
                      index.ts
  api/                admin-dashboard.fetchers.ts, admin-dashboard.hooks.ts, admin-dashboard.keys.ts,
                      admin-dashboard.queries.ts
  components/         admin-dashboard.tsx, dashboard-links.ts*, dashboard-summary.ts*
  types/              dashboard.ts

features/attendance/
                      index.ts
  api/                attendance.fetchers.ts, attendance.hooks.ts, attendance.keys.ts, attendance.queries.ts
  components/         attendance-desk.tsx, attendance-form.ts*, attendance-qr.tsx, attendance-reports.tsx,
                      attendance-view.tsx
  types/              attendance.ts

features/audit-log/
                      index.ts
  api/                audit-log.fetchers.ts, audit-log.hooks.ts, audit-log.keys.ts, audit-log.queries.ts
  components/         audit-detail.ts*, audit-log-table.tsx
  types/              audit-log.ts

features/auth/
                      index.ts
  api/                auth.fetchers.ts, auth.hooks.ts
  components/         auth-card.tsx, forgot-password-form.tsx, password-field.tsx, redirect-if-signed-in.tsx,
                      register-form.tsx, reset-password-form.tsx, session-expired-dialog.tsx*,
                      sign-in-form.tsx, auth-forms.test.tsx

features/communications/
                      constants.ts, index.ts
  api/                communications.fetchers.ts, communications.hooks.ts, communications.keys.ts,
                      communications.queries.ts
  components/admin/   communication-analytics.tsx, communication-overview.tsx, communications-model.ts*,
                      communications-view.tsx, message-template-dialog.tsx, message-template-form.tsx,
                      message-templates-table.tsx
  components/owner/   automation-changes.ts*, automations-panel.tsx, communication-gate.tsx*,
                      communications-view.tsx, message-history.tsx, send-message-form.tsx
  schemas/            message-template-form-schema.ts*
  types/              communication.ts

features/gym-finance/
                      constants.ts, index.ts
  api/                gym-finance.fetchers.ts, gym-finance.hooks.ts, gym-finance.keys.ts,
                      gym-finance.queries.ts
  components/         cashflow-chart.tsx, expense-dialog.tsx, expense-form.tsx, finance-activity-table.tsx,
                      finance-dues.tsx, finance-expenses.tsx*, finance-overview.tsx, finance-section.tsx,
                      finance-transaction-sheet.tsx, finance-transactions.tsx, gym-finance-gate.tsx*,
                      gym-finance-view.tsx, ledger-view.ts*, method-breakdown.tsx, payment-document.tsx,
                      finance-dues-columns.test.tsx, finance-overview-methods.test.tsx
  lib/                dashboard-model.ts*
  schemas/            expense-form-schema.ts*
  types/              finance.ts

features/gym-setup/
                      index.ts
  api/                gym-configuration.fetchers.ts, gym-setup.hooks.ts, gym-setup.keys.ts,
                      gym-setup.queries.ts, gyms.fetchers.ts, owner-profile.fetchers.ts
  components/         active-gym-setup-gate.tsx*, gym-configuration-form.ts*, gym-configuration-records.tsx,
                      gym-configuration-view.tsx, gym-create-form.tsx, gym-details.tsx, gym-edit-dialog.tsx,
                      gym-logo-field.tsx, gym-section.tsx, owner-profile-form.tsx, owner-profile-lock.ts*,
                      owner-profile-view.tsx, profile-card.tsx, submit-gym-dialog.tsx
  schemas/            gym-form-schema.ts*
  types/              gym-configuration.ts, gym.ts, owner.ts

features/gym-website/
                      index.ts
  api/                gym-website.fetchers.ts, gym-website.hooks.ts, gym-website.keys.ts,
                      gym-website.queries.ts, public-website.fetchers.ts
  components/owner/   gym-site-link.tsx, owner-website.tsx, website-content-editor.tsx,
                      website-content-form.ts*, website-domain-panel.tsx, website-media.tsx
  components/public/  gym-site.tsx*, public-content.ts*, website-enquiry-form.tsx, website-trial-form.tsx
  types/              gym-website.ts

features/leads/
                      index.ts
  api/                leads.fetchers.ts, leads.hooks.ts, leads.keys.ts, leads.queries.ts
  components/         lead-detail.tsx, lead-form.ts*, lead-list.tsx, leads-view.tsx
  types/              lead.ts

features/marketing/
                      index.ts
  api/                marketing.fetchers.ts, marketing.hooks.ts, marketing.keys.ts, marketing.queries.ts
  components/         marketing-campaigns.tsx, marketing-form.ts*, marketing-loyalty.tsx,
                      marketing-members.tsx, marketing-offers.tsx, marketing-settings.tsx, marketing-view.tsx
  types/              marketing.ts

features/marketplace/activity/
                      index.ts
  api/                activity.fetchers.ts, activity.hooks.ts, activity.keys.ts, activity.queries.ts
  components/         marketplace-audit.tsx, marketplace-notifications.tsx, marketplace-report.tsx
  lib/                activity.ts*
  types/              marketplace-activity.ts

features/marketplace/addon/
                      index.ts
  api/                addon.fetchers.ts, addon.hooks.ts, addon.keys.ts, addon.queries.ts
  components/         addon-form.ts*, addon-summary.tsx, admin-addon-catalog.tsx, admin-gym-addon.tsx,
                      owner-addon.tsx
  lib/                addon.ts*
  types/              marketplace-addon.ts

features/marketplace/admin/
                      index.ts
  api/                admin.fetchers.ts, admin.hooks.ts, admin.keys.ts, admin.queries.ts
  components/         admin-gyms.tsx, admin-history.tsx, admin-settings.tsx

features/marketplace/catalog/
                      index.ts
  api/                catalog.fetchers.ts, catalog.hooks.ts, catalog.keys.ts, catalog.queries.ts,
                      catalog.requests.test.ts
  components/         admin-categories.tsx, admin-policies.tsx, admin-products.tsx, catalog-editor.tsx,
                      catalog-form.ts*, owner-products.tsx
  lib/                catalog.ts*

features/marketplace/inventory/
                      index.ts
  api/                inventory.fetchers.ts, inventory.hooks.ts, inventory.keys.ts, inventory.queries.ts
  components/         inventory-view.tsx
  lib/                inventory.ts*
  types/              marketplace-inventory.ts

features/marketplace/payments/
                      index.ts
  api/                payments.fetchers.ts, payments.hooks.ts, payments.keys.ts, payments.queries.ts
  components/         admin-payment-reviews.tsx, owner-upi-screen.tsx, payment-detail.tsx,
                      payment-instructions.tsx, payment-queue.tsx, upi-payment-form.tsx
  lib/                manual-upi.ts*
  types/              marketplace-payment.ts

features/marketplace/pickups/
                      index.ts
  api/                pickups.fetchers.ts, pickups.hooks.ts, pickups.keys.ts, pickups.queries.ts
  components/         counter-desk.tsx, counter-queue.tsx, counter-receipt.tsx
  lib/                counter.ts*
  types/              marketplace-pickup.ts

features/marketplace/reservations/
                      index.ts
  api/                reservations.fetchers.ts, reservations.hooks.ts, reservations.keys.ts,
                      reservations.queries.ts
  components/         product-reservations.tsx
  lib/                reservation-flow.ts*

features/marketplace/seller/
                      index.ts
  api/                seller.fetchers.ts, seller.hooks.ts, seller.keys.ts, seller.queries.ts
  components/         seller-form.ts*, seller-profile.tsx
  lib/                seller.ts*
  types/              marketplace-seller.ts

features/marketplace/shared/
                      index.ts
  api/                shared.fetchers.ts, shared.hooks.ts, shared.keys.ts, shared.queries.ts
  components/         marketplace-form.ts*, marketplace-screen.tsx, owner-status.tsx, private-image.tsx,
                      restrictions.tsx
  lib/                compliance.ts*, rules.ts*
  types/              marketplace.ts

features/marketplace/support/
                      index.ts
  api/                support.fetchers.ts, support.hooks.ts, support.keys.ts, support.queries.ts
  components/         admin-complaints.tsx, cancellation-detail.tsx, cancellations.tsx, complaint-clocks.tsx,
                      complaints.tsx, product-request-detail.tsx, product-requests.tsx, reason-dialog.tsx
  lib/                support.ts*
  types/              marketplace-support.ts

features/member-support/
                      index.ts
  api/                member-support.fetchers.ts, member-support.hooks.ts, member-support.keys.ts,
                      member-support.queries.ts
  components/         support-boards.tsx, support-form.ts*, support-members.tsx, support-tickets.tsx,
                      support-view.tsx
  types/              member-support.ts

features/members/
                      index.ts
  api/                members.fetchers.ts, members.hooks.ts, members.keys.ts, members.queries.ts,
                      membership-products.fetchers.ts, membership-records.fetchers.ts, memberships.fetchers.ts
  components/members/ member-access.ts*, member-capabilities.ts*, member-dialog.tsx, member-form.tsx,
                      member-gender.ts, member-gym-blocked.tsx, member-image.ts*, member-import-dialog.tsx,
                      member-profile.tsx, member-query.tsx, member-record-form.ts*, member-status-cards.tsx,
                      member-summary.ts*, members-gate.tsx*, members-table.tsx*, members-view.tsx,
                      suspended-member.test.tsx
  components/membership-products/deactivate-product-dialog.tsx, product-dialog.tsx, product-form.tsx, products-list.tsx
  components/memberships/assign-membership-dialog.tsx*, membership-action-dialog.tsx, membership-actions.ts*,
                      membership-change-dialog.tsx, membership-management.tsx, membership-payment-fields.tsx,
                      remind-member-dialog.tsx, membership-freeze-rules.test.ts
  lib/                member-contact.ts*, member-filter.ts*
  schemas/            member-form-schema.ts*, membership-payment-schema.ts*, product-form-schema.ts*
  types/              member.ts, membership-product.ts

features/operations/
                      index.ts
  api/                operations.fetchers.ts, operations.hooks.ts, operations.keys.ts, operations.queries.ts
  components/         operations-dashboard.tsx, operations-model.ts*
  types/              operations.ts

features/organizations/
                      index.ts
  api/                gym-permissions.fetchers.ts, organizations.fetchers.ts, organizations.hooks.ts,
                      organizations.keys.ts, organizations.queries.ts
  components/         entitlement-actions.ts*, gym-features.tsx, organization-create-form.tsx,
                      organization-dialogs.tsx, organization-entitlement.tsx, organization-list.tsx,
                      organization-profile.tsx
  lib/                organization-actions.ts*
  types/              gym-permission.ts, organization.ts

features/owner-dashboard/
                      index.ts
  api/                gym-overview.fetchers.ts, owner-dashboard.hooks.ts, owner-dashboard.keys.ts,
                      owner-dashboard.queries.ts
  components/         dashboard-activity.tsx, dashboard-collection.tsx, dashboard-expiring.tsx,
                      dashboard-membership.tsx, dashboard-sections.tsx, dashboard-summary.ts*,
                      owner-dashboard.tsx
  types/              gym-overview.ts

features/platform-finance/
                      constants.ts, index.ts
  api/                platform-finance.fetchers.ts, platform-finance.hooks.ts, platform-finance.keys.ts,
                      platform-finance.queries.ts
  components/         finance-kpis.tsx, finance-panel.tsx, finance-toolbar.tsx, platform-finance-view.tsx,
                      platform-payments.tsx, platform-report.tsx, platform-settlements.tsx
  lib/                finance-model.ts*
  types/              platform-finance.ts

features/platform-settings/
                      index.ts
  api/                platform-settings.fetchers.ts, platform-settings.hooks.ts, platform-settings.keys.ts,
                      platform-settings.queries.ts
  components/         platform-settings-form.ts*, platform-settings-view.tsx
  types/              platform-settings.ts

features/platform-support/
                      index.ts
  api/                platform-support.hooks.ts, platform-support.keys.ts, platform-support.queries.ts,
                      support.fetchers.ts
  components/         support-form.ts*, support-gym-select.tsx, support-knowledge.tsx,
                      support-organization.tsx, support-publishing.tsx, support-tickets.tsx
  types/              support.ts

features/platform-website/
                      index.ts
  api/                platform-website.hooks.ts, platform-website.keys.ts, platform-website.queries.ts,
                      websites.fetchers.ts
  components/         organization-website.tsx, website-form.ts*, website-settings.tsx, website-templates.tsx
  types/              website.ts

features/reports/
                      index.ts
  api/                reports.fetchers.ts, reports.hooks.ts, reports.keys.ts, reports.queries.ts
  components/         reports-view.tsx
  types/              reports.ts

features/saas-onboarding/
                      index.ts
  api/                saas-onboarding.fetchers.ts, saas-onboarding.hooks.ts, saas-onboarding.keys.ts,
                      saas-onboarding.queries.ts
  components/         saas-onboarding-form.ts*, saas-onboarding-view.tsx
  types/              saas-onboarding.ts

features/security-audit/
                      index.ts
  api/                security-audit.fetchers.ts, security-audit.hooks.ts, security-audit.keys.ts,
                      security-audit.queries.ts
  components/         security-audit-access.tsx, security-audit-form.ts*, security-audit-log.tsx
  types/              security-audit.ts

features/shell/
                      index.ts
  components/         app-sidebar.tsx, dashboard-shell.tsx, header.tsx, mobile-sidebar.tsx, tab-brand.ts*

features/staff/
                      index.ts
  api/                staff.fetchers.ts, staff.hooks.ts, staff.keys.ts, staff.queries.ts
  components/admin/   role-templates-table.tsx, template-changes.ts*
  components/owner/   staff-dialog.tsx, staff-form.tsx, staff-gate.tsx*, staff-management-form.ts*,
                      staff-table.tsx
  schemas/            staff-form-schema.ts*
  types/              staff.ts

features/subscriptions/
                      index.ts
  api/                plans.fetchers.ts, subscriptions.fetchers.ts, subscriptions.hooks.ts,
                      subscriptions.keys.ts, subscriptions.queries.ts
  components/         subscription-status-text.tsx
  components/admin/   deactivate-plan-dialog.tsx, fail-subscription-dialog.tsx, mark-paid-dialog.tsx,
                      plan-dialog.tsx, plan-form.tsx, plans-table.tsx, subscriptions-table.tsx,
                      subscriptions-view.tsx
  components/owner/   current-plan-card.tsx, plan-actions.ts*, plan-details.tsx, plan-list.tsx,
                      select-plan-dialog.tsx, subscription-overview.tsx
  lib/                subscription-actions.ts*
  schemas/            plan-form-schema.ts*
  types/              plan.ts, subscription.ts

features/technical-operations/
                      constants.ts, index.ts
  api/                technical-operations.fetchers.ts, technical-operations.hooks.ts,
                      technical-operations.keys.ts, technical-operations.queries.ts
  components/         technical-monitoring.tsx, technical-operations-form.ts*, technical-records.tsx
  types/              technical-operations.ts

features/users/
                      index.ts
  api/                users.fetchers.ts, users.hooks.ts, users.keys.ts, users.queries.ts
  components/         assignable-roles.ts*, owner-admin.ts*, owner-create-form.tsx, owner-list.tsx,
                      user-profile-panels.tsx, user-profile.tsx, user-role-dialog.tsx*, users-table.tsx,
                      users-view.tsx
  types/              user.ts
```

What each feature owns:

| Feature | Domain |
| --- | --- |
| `access-control` | Platform roles, permission groups, role audit, the legacy `/roles` list |
| `admin-dashboard` | `/admin` overview counts and activity |
| `attendance` | Check-in desk, QR codes, daily and monthly reports, alerts |
| `audit-log` | Staff and role-template audit (platform and gym scope) |
| `auth` | Sign in, register, forgot and reset password, sign out, the "session ended" dialog |
| `communications` | Admin message templates and analytics; owner message history, send, automations |
| `gym-finance` | Gym income, expenses, transactions, dues, ledger, invoices, receipts, report |
| `gym-setup` | The owner's gym (create, setup, profile, logo), gym configuration (holidays, branches), owner profile |
| `gym-website` | Owner website editor and domain, and the public gym site with its forms |
| `leads` | Lead CRM: stages, assignees, notes, follow-ups, trials, conversion report |
| `marketing` | Channels, offers, coupons, referrals, loyalty, campaigns, birthdays, challenges, rewards |
| `marketplace/*` | Product marketplace run by gyms (section 10) |
| `member-support` | Member tickets, feedback, trainer messages, announcements |
| `members` | Members, membership products (plans), memberships, documents, import and export |
| `operations` | `/admin/operations` usage dashboard |
| `organizations` | Gyms as organizations: list, create, profile, lifecycle, verify, history, branches, gym feature permissions |
| `owner-dashboard` | `/owner` dashboard |
| `platform-finance` | Platform charges, refunds, settlements, report |
| `platform-settings` | Global platform settings |
| `platform-support` | Platform support tickets, onboarding checklist, announcements, notifications, release notes, articles, feedback |
| `platform-website` | Apex domain, website templates, per-organization subdomain and custom domain |
| `reports` | `/owner/reports` |
| `saas-onboarding` | Onboarding pipeline of gyms and owners |
| `security-audit` | Audit logs, logins, alerts, sessions, API and data access |
| `shell` | Dashboard shell, sidebar, header, tab branding. Only `app/` imports it. |
| `staff` | Gym staff, rosters, staff profiles, role templates |
| `subscriptions` | SaaS plans and gym subscriptions (admin and owner) |
| `technical-operations` | Monitoring, logs, jobs, backups, restores, deployments, incidents |
| `users` | Platform users, gym owners, user profile, sessions, logins |

### 4.4 Shared layers

```
lib/
                      csv.ts, finance-range.ts*, format.ts*, gym-host.ts*, gym-identity.ts*, health.ts*,
                      password-rules.ts*, security-headers.ts*, theme.ts, utils.ts
  api/                client.ts*, pages.ts*, query-key-roots.ts, query-retry.ts*, rate-limit.ts,
                      retry-after.ts*
  images/             optimize.ts*
  session/            cookie-site.ts*, flow.ts*, member-capabilities.ts*, navigation.ts*, server-session.ts*,
                      session-bounce.ts, session-expiry.ts*, session.fetchers.ts, session.keys.ts,
                      session.ts*, token.ts*, types.ts, unauthorized.ts, use-current-user.ts,
                      use-permissions.ts, navigation-roles.test.ts

components/
  charts/             date-range-fields.tsx, date-range-picker.tsx
  layout/             admin-dashboard-panel.tsx, choice-select.tsx, dashboard-card.tsx, form-field.tsx,
                      gym-logo-tile.tsx, list-cursor.ts, load-more-button.tsx, page-controls.tsx,
                      page-header.tsx, page-states.tsx*, status-pill.tsx, status-text.tsx, theme-sync.tsx,
                      theme-toggle.tsx
  ui/                 alert-dialog.tsx, badge.tsx, button.tsx, calendar.tsx, checkbox.tsx, dialog.tsx,
                      dropdown-menu.tsx, input.tsx, label.tsx, popover.tsx, select.tsx, separator.tsx,
                      sheet.tsx, skeleton.tsx, switch.tsx, table.tsx, textarea.tsx, toast.tsx

constants/
                      api-messages.ts*, navigation.ts, permissions.ts, routes.ts, theme.ts

hooks/
                      use-retry-cooldown.ts

types/
                      gym-website-host.ts, payment.ts, plan-limit.ts, staff-role.ts

providers/
                      query-provider.tsx

scripts/
                      check-env.d.mts, check-env.mjs*, install-if-lockfile-changed.sh, setup-server.sh
```

| File | What it does |
| --- | --- |
| `lib/api/client.ts` | `apiClient`, `publicApiClient`, `ApiError`, `getErrorMessage`, `errorReference`, `isStatus` |
| `lib/api/pages.ts` | Cursor pagination helpers: `LIST_LIMIT`, `parsePage`, `pageParams`, `pageCursor`, `collectPages` |
| `lib/api/query-key-roots.ts` | The first element of every query key (section 11) |
| `lib/api/query-retry.ts`, `rate-limit.ts`, `retry-after.ts` | Query retry policy, 429 cooldown, `Retry-After` parsing |
| `lib/session/*` | Session: `/auth/me` fetcher and hook, permissions hook, server check, bounce cookie, 401 handling, session-ended dialog state, home path, navigation, member capabilities, legacy-token cleanup, cookie-domain check |
| `lib/gym-host.ts` | Gym subdomain parsing, public site URL, "site is live" |
| `lib/gym-identity.ts` | Logo URL from `logoValue` (public file on the API origin) |
| `lib/format.ts` | `formatRupees` (the one money formatter: ₹, 2 decimals, en-IN grouping), `parseRupees`, `rupeeInput`, `rupeeText`, `addRupees`, `sameRupees`, `MAX_RUPEES` and other formatting |
| `lib/finance-range.ts` | Range rules shared with the API: inclusive, at most 366 days, start not after end; a settlement month not after the current UTC month |
| `lib/images/optimize.ts` | Client-side image resize/compress profiles (`photo`, `screenshot`, `logo`, `qr`) before upload |
| `lib/password-rules.ts` | Password length 10–128 and its message |
| `lib/csv.ts` | CSV cell escaping and download |
| `lib/security-headers.ts` | CSP and the other headers (section 12.1) |
| `lib/health.ts` | `/api/health` report |
| `lib/theme.ts`, `constants/theme.ts` | Light, dark, system; default dark |
| `constants/routes.ts` | Every route and path builders (`memberPath(id)`, `organizationPath(id)`, ...) |
| `constants/permissions.ts` | Roles, gym statuses, permissions, subscription statuses |
| `constants/navigation.ts` | Owner and admin sidebar items with their permissions |
| `constants/api-messages.ts` | API error messages the UI compares against (for example the staff-disabled message) |
| `hooks/use-retry-cooldown.ts` | Disables a submit button for the 429 cooldown |
| `components/ui/*` | shadcn primitives |
| `components/layout/*` | `PageHeader`, `LoadingBlock`/`ErrorBlock`/`EmptyBlock`/`ForbiddenBlock`, `FormField`, `StatusPill`, `LoadMoreButton`, `useListCursor`, cards, theme toggle |
| `components/charts/*` | Date range picker and fields |
| `types/*` | Types several layers share: payment methods, plan limits, staff titles and templates, website host and DNS |
| `scripts/check-env.mjs` | Fails when a server secret appears in the build environment or a `.env*` file |
| `scripts/setup-server.sh`, `install-if-lockfile-changed.sh` | One-time server setup; conditional install |

---

## 5. Pages and routes

"Nav permission" is the permission that shows the item in the sidebar (any one of the listed). Pages also check access themselves and show a forbidden block. The API checks again; the UI check is only for display.

### 5.1 Public and auth

| Route | Page renders | API |
| --- | --- | --- |
| `/` | Loads the account, then redirects to its home page (section 6.2) or shows "No access yet" | `GET /auth/me` |
| `/sign-in` | `SignInForm` (`auth`) | `POST /auth/sign-in`, then `GET /auth/me` |
| `/login` | redirect → `/sign-in` | |
| `/register` | `RegisterForm` | `POST /auth/register` |
| `/forgot-password` | `ForgotPasswordForm` | `POST /auth/forgot-password` |
| `/reset-password?token=` | `ResetPasswordForm` (`Referrer-Policy: no-referrer`) | `POST /auth/reset-password` |
| `/staff-disabled` | Static message | |
| `/enquire` | `WebsiteEnquiryForm` (`gym-website`) | `POST /website-enquiries` |
| `<gym>.<apex>/` → `/sites/[subdomain]` | `GymSiteRoute` (`gym-website`) | `GET /website-pages/:subdomain`, gallery images, `POST /website-enquiries`, `POST /website-trials` |

### 5.2 Owner (`/owner`)

Gym owners see Dashboard, Subscription and Profile even without a gym; other items need a gym in `setup_in_progress`, `pending` or `active`. Finance, Communications, Marketing and Website need an `active` gym. Staff and Audit Log need an `active` gym (or an unknown status). Staff accounts see only the member links (section 6.4).

| Route | Feature component | Nav permission | API section |
| --- | --- | --- | --- |
| `/owner` | `OwnerDashboard` | `manage_gym_setup`, `create_gym` | [8.3](#83-owner-dashboard) |
| `/owner/overview` | redirect → `/owner` | | |
| `/owner/profile` | `OwnerProfileView` (`gym-setup`) | `manage_owner_profile`, `manage_gym_setup`, `create_gym` | [8.2](#82-gym-setup-and-owner-profile) |
| `/owner/configuration` | `GymConfigurationScreen` (`gym-setup`) | `gym_settings` | [8.2](#82-gym-setup-and-owner-profile) |
| `/owner/subscription` | `SubscriptionOverview` (`subscriptions`) | `manage_gym_subscription`, `view_plans` | [8.15](#815-gym-subscription-owner) |
| `/owner/members` | `MembersView` | `manage_members` | [8.4](#84-members-memberships-and-membership-products) |
| `/owner/members/[id]` | `MemberProfileScreen` | `manage_members` | [8.4](#84-members-memberships-and-membership-products) |
| `/owner/membership-products` | `ProductsList` (`members`) | `membership_plans` | [8.4](#84-members-memberships-and-membership-products) |
| `/owner/memberships` | `MembershipManagement` inside `MembersGate` | `membership_management` | [8.4](#84-members-memberships-and-membership-products) |
| `/owner/attendance` | `AttendanceView` | `attendance` | [8.5](#85-attendance) |
| `/owner/leads` | `LeadsView` | `leads` | [8.6](#86-leads) |
| `/owner/support` | `SupportView` (`member-support`) | `member_support` | [8.7](#87-member-support) |
| `/owner/staff` | `StaffTable` (`staff`) | `manage_staff` | [8.8](#88-staff-and-role-templates) |
| `/owner/staff-management` | redirect → `/owner/staff` | | |
| `/owner/audit-log` | `AuditLogTable` scope `gym` | `audit_log` | [8.14](#814-staff-audit-log) |
| `/owner/finance` | `GymFinanceView` | `manage_gym_finance` | [8.9](#89-gym-finance) |
| `/owner/communications` | `GymCommunicationsView` | `manage_communications` | [8.10](#810-communications) |
| `/owner/marketing` | `OwnerMarketing` | `marketing` | [8.11](#811-marketing) |
| `/owner/website` | `OwnerWebsite` | `gym_website` | [8.12](#812-gym-website) |
| `/owner/reports` | `ReportsView` | `reports` | [8.13](#813-reports) |
| `/owner/marketplace/**` | see section 10 | `manage_gym_marketplace` | [10](#10-api-reference-marketplace) |

### 5.3 Admin (`/admin`)

| Route | Feature component | Nav permission | API section |
| --- | --- | --- | --- |
| `/admin` | `AdminDashboard` | `view_dashboard` | [9.1](#91-admin-dashboard) |
| `/admin/operations` | `OperationsDashboard` | `view_dashboard` | [9.2](#92-operations) |
| `/admin/technical-operations` | `TechnicalMonitoring`, `TechnicalRecords` | `view_dashboard` | [9.3](#93-technical-operations) |
| `/admin/audit-security` | `AuditLogTable` scope `platform` + `SecurityAuditLog` | `view_dashboard`, `manage_roles` | [8.14](#814-staff-audit-log), [9.12](#912-security-audit) |
| `/admin/audit-log` | redirect → `/admin/audit-security` | | |
| `/admin/organizations` (`?status=pending`) | `OrganizationList` | `review_gyms` | [9.4](#94-organizations-and-gym-feature-permissions) |
| `/admin/organizations/new` | `OrganizationCreateForm` | `review_gyms` | [9.4](#94-organizations-and-gym-feature-permissions) |
| `/admin/organizations/[id]` | `OrganizationProfile` (profile, lifecycle, features, subscription, website, branches, history) | `review_gyms` | [9.4](#94-organizations-and-gym-feature-permissions), [9.9](#99-saas-plans-and-subscriptions-admin), [9.10](#910-platform-website-and-domains) |
| `/admin/gyms/pending` | redirect → `/admin/organizations?status=pending` | | |
| `/admin/onboarding` | `SaasOnboardingView` | `review_gyms` | [9.5](#95-saas-onboarding) |
| `/admin/users` (`?view=owners`) | `UsersView` | `manage_users` | [9.6](#96-users-and-gym-owners) |
| `/admin/users/[id]` | `UserProfileView` | `manage_users` | [9.6](#96-users-and-gym-owners) |
| `/admin/users/owners` | redirect → `/admin/users?view=owners` | | |
| `/admin/users/owners/new` | `OwnerCreateForm` | `manage_users` | [9.6](#96-users-and-gym-owners) |
| `/admin/plans` | `PlansTable` | `manage_plans` | [9.9](#99-saas-plans-and-subscriptions-admin) |
| `/admin/subscriptions` | `SubscriptionsView` | `manage_subscriptions` | [9.9](#99-saas-plans-and-subscriptions-admin) |
| `/admin/finance` | `PlatformFinanceView` | `manage_platform_finance` | [9.11](#911-platform-finance) |
| `/admin/communications` | `CommunicationsView` (admin) | `manage_message_templates` | [8.10](#810-communications) |
| `/admin/website` | `WebsiteSettingsForm` and templates | `review_gyms` | [9.10](#910-platform-website-and-domains) |
| `/admin/support` | `SupportTickets`, `SupportOrganization`, `SupportPublishing`, `SupportKnowledge` | `review_gyms` | [9.8](#98-platform-support) |
| `/admin/platform-roles` | `PlatformRolesView`, `PlatformRoleAudit` | `manage_roles` | [9.7](#97-access-control-roles-and-permission-groups) |
| `/admin/roles` | redirect → `/admin/platform-roles` | | |
| `/admin/role-templates` | `RoleTemplatesTable` (`staff`) | `manage_roles` | [8.8](#88-staff-and-role-templates) |
| `/admin/platform-settings` | `PlatformSettingsView` | `manage_roles` | [9.13](#913-platform-settings) |
| `/admin/marketplace/**` | see section 10 | `manage_marketplace` | [10](#10-api-reference-marketplace) |

### 5.4 Marketplace routes

| Route | Component (sub-feature) | API |
| --- | --- | --- |
| `/owner/marketplace` | `OwnerMarketplaceStatus` (`shared`) | `GET /gym-marketplace` |
| `/owner/marketplace/products` | `OwnerMarketplaceProducts` (`catalog`) | 10.4 owner endpoints |
| `/owner/marketplace/inventory` (`?branchStock=<productId>`) | `InventoryView` (`inventory`) | 10.5 |
| `/owner/marketplace/reservations` | `ProductReservations` (`reservations`) | 10.6 |
| `/owner/marketplace/payments`, `/[reservationId]` | `PaymentQueue`, `PaymentDetail` (`payments`) | 10.7 |
| `/owner/marketplace/pickups`, `/[reservationId]` | `CounterQueue`, `CounterDesk` (`pickups`) | 10.9 |
| `/owner/marketplace/requests`, `/[requestId]` | `ProductRequests`, `ProductRequestDetail` (`support`) | 10.10 |
| `/owner/marketplace/cancellations`, `/[cancellationId]` | `Cancellations`, `CancellationDetail` (`support`) | 10.10 |
| `/owner/marketplace/complaints` | `Complaints` (`support`) | 10.10 |
| `/owner/marketplace/seller` | `SellerProfileView` (`seller`) | 10.8 |
| `/owner/marketplace/report`, `/notifications`, `/audit` | `activity` components | 10.11 |
| `/owner/marketplace/addon` | `OwnerMarketplaceAddon` (`addon`) | 10.3 owner endpoints |
| `/admin/marketplace` | redirect → `/admin/marketplace/settings` | |
| `/admin/marketplace/settings`, `/gyms`, `/history` | `admin` components | 10.2 |
| `/admin/marketplace/addon`, `/gyms/[gymId]/addon` | `AdminAddonCatalog`, `AdminGymAddon` | 10.3 admin endpoints |
| `/admin/marketplace/categories`, `/products`, `/policies` | `catalog` admin components | 10.4 admin endpoints |
| `/admin/marketplace/payments`, `/[reservationId]` | `AdminPaymentReviews`, `AdminPaymentReview` (read only) | 10.7 admin endpoints |
| `/admin/marketplace/complaints` | `AdminComplaints` | 10.10 admin endpoints |
| `/admin/marketplace/report`, `/notifications`, `/audit` | `activity` components | 10.11 |

Every marketplace page is wrapped in `MarketplaceScreen` (`shared`), which checks the page permission. The owner pages for payments, pickups, requests, cancellations, complaints, report, notifications and audit use `OwnerUpiScreen` (`payments`), which first shows "Marketplace is not available for this account" to staff and then renders `MarketplaceScreen`. The admin payment review page does the same staff check. Staff accounts never get a marketplace nav item.

---

## 6. Session, roles and access

### 6.1 The session

- The session is the API's HttpOnly cookie `shark.access-token`. The browser never reads or stores a token, and no request sends `Authorization`.
- `POST /auth/sign-in` sets the cookie. Its body may contain an `accessToken`; the client ignores it.
- `POST /auth/sign-out` clears the cookie (204, empty body).
- Signed-in state comes only from `GET /auth/me`:

```ts
interface CurrentUser {
  id: string;
  email: string;
  role: string;                 // database role name; may be a custom platform role
  permissions: Permission[];    // see constants/permissions.ts
  staff?: StaffSession;         // present only for a staff account
}
interface StaffSession {
  gymId: string;
  title: "trainer" | "reception" | "accountant";
  template: "Owner" | "Manager" | "Staff";
  view: boolean;
  create: boolean;
  manage: boolean;
  disabled: boolean;
}
```

### 6.2 Roles, permissions and the home page

Roles: `Super_Admin`, `Gym_Owner`, `Gym_Staff`, plus any custom platform role.

Permissions (`constants/permissions.ts`): `view_dashboard`, `manage_users`, `manage_roles`, `review_gyms`, `create_gym`, `manage_owner_profile`, `manage_gym_setup`, `view_plans`, `manage_plans`, `manage_subscriptions`, `manage_gym_subscription`, `manage_members`, `manage_staff`, `manage_platform_finance`, `manage_gym_finance`, `manage_message_templates`, `manage_communications`, `manage_marketplace`, `manage_gym_marketplace`, and the gym feature permissions `attendance`, `membership_management`, `leads`, `member_support`, `membership_plans`, `marketing`, `gym_website`, `reports`, `gym_settings`, `audit_log`.

`Super_Admin` always keeps `view_dashboard`, `manage_users`, `manage_roles`, `review_gyms`, `manage_plans`, `manage_subscriptions`, `manage_platform_finance`, `manage_message_templates`; the role editor shows them locked.

Gym statuses: `setup_in_progress`, `pending`, `active` (organizations add `inactive`, `suspended`, `archived`).

`homePath(user)` in `lib/session/session.ts` picks the first match:

| Condition | Home |
| --- | --- |
| Staff, not disabled, with any of `view`/`create`/`manage` | `/owner/members` |
| Staff otherwise | none ("No access yet"; disabled staff go to `/staff-disabled`) |
| `Super_Admin` or `view_dashboard` | `/admin` |
| `Gym_Owner`, `manage_gym_setup` or `create_gym` | `/owner` |
| `manage_owner_profile` | `/owner/profile` |
| `manage_users` | `/admin/users` |
| `manage_roles` | `/admin/platform-roles` |
| `review_gyms` | `/admin/organizations?status=pending` |
| `manage_plans` | `/admin/plans` |
| `manage_subscriptions` | `/admin/subscriptions` |
| `manage_gym_subscription` | `/owner/subscription` |
| `manage_members` | `/owner/members` |
| `manage_staff` | `/owner/staff` |
| `manage_platform_finance` | `/admin/finance` |
| `manage_gym_finance` | `/owner/finance` |
| `manage_message_templates` | `/admin/communications` |
| `manage_communications` | `/owner/communications` |
| none | "No access yet" |

### 6.3 What happens on 401, 403 and a disabled account

| Case | Behaviour | Code |
| --- | --- | --- |
| 401 on a **query**, data already on screen or the dialog is open | Opens the "Your session ended" dialog; the page and any typing stay | `lib/session/unauthorized.ts`, `flow.ts` `unauthorizedQueryAction` |
| 401 on a **query**, nothing on screen | Clears legacy tokens and goes to `/sign-in?next=<path>` | same |
| 401 on a **write** (POST/PUT/PATCH/DELETE) | The request waits; the dialog opens once for all waiting requests. Same account signs in → each waiting request is sent **once more** (`sessionRetry: true`). Sign-out or another account → they fail with the 401. | `lib/api/client.ts` interceptor, `lib/session/session-expiry.ts` |
| 401 on sign-in, sign-out, public pages, or an already-retried request | Fails normally | `shouldHoldForSignIn` |
| 403 with the message in `API_MESSAGES.staffDisabled` (not from sign-in) | Clears legacy tokens and goes to `/staff-disabled` once | `shouldLeaveDisabledStaff`, `leaveDisabledStaff` |
| Sign-in fails with the staff-disabled message | Stays on the form with: "Staff account is disabled. An owner must re-enable the staff account. Forgot password does not fix this." | `signInFormMessage` |

`?next=` is accepted only when it is a same-origin path starting with one `/`, contains no backslash or control characters, and is not `/` or a public auth page (`safeNextPath`).

### 6.4 Navigation

`navigationFor()` in `lib/session/navigation.ts`:

- **Staff** with any member capability see only: Members, Attendance, Membership Management, Leads & CRM, Feedback & Support, Membership Plans, and Reports & Analytics (only with `view`). Their platform permissions are ignored.
- **Super_Admin** sees every admin item they hold a permission for, plus the owner Marketplace item.
- **Everyone else** sees owner items they hold a permission for (with the gym-status rules in section 5.2) and admin items they hold a permission for. An admin item whose label already appears in the owner group is not repeated.
- The active item is the longest href equal to or a parent of the current path.

### 6.5 Member capabilities

`memberCapabilities(user, screen)` in `lib/session/member-capabilities.ts`: staff use their own `view`/`create`/`manage` flags (all false when disabled); everyone else gets all three from the screen permission (`manage_members` by default; `membership_management` on `/owner/memberships`).

---

## 7. HTTP conventions

### 7.1 Clients

| | `apiClient` | `publicApiClient` |
| --- | --- | --- |
| Base URL | `NEXT_PUBLIC_API_URL` (throws when unset) | same |
| Cookies | `withCredentials: true` | `withCredentials: false` |
| CSRF header | `X-Requested-With: fitmyfeat` on every non-GET/HEAD/OPTIONS when `NEXT_PUBLIC_SEND_CSRF_HEADER=true` | none |
| 401 hold and resend, staff-disabled redirect | yes | no |
| Used by | everything signed in | public gym pages and their forms |

Keep `NEXT_PUBLIC_SEND_CSRF_HEADER` off until the API lists `X-Requested-With` in its CORS allowed headers; otherwise every write fails its preflight.

### 7.2 Errors

The API answers an error with a JSON body `{ "message": string }`. Both clients turn every failure into an `ApiError`:

```ts
class ApiError extends Error {
  statusCode: number;               // 0 when the server could not be reached
  message: string;                  // body.message, or "Something went wrong." / "Unable to reach the server."
  requestId: string | null;         // response header X-Request-Id (must be exposed by CORS)
  retryAfterSeconds: number | null; // only on 429: Retry-After as seconds or HTTP date
}
```

A blob request's error body is parsed as JSON too. `errorReference(error)` gives `Reference: <request id>` for support messages. A malformed list body (missing list key, non-string cursor) becomes `ApiError(0, "The server returned an unexpected response.")`.

Two reads turn a 404 into `null` instead of an error: `GET /gyms/me` (owner has no gym) and `GET /subscriptions/me`.

### 7.3 Rate limits

On a 429 the submit button stays disabled for `Retry-After` seconds, or 60 seconds when the header is missing or not exposed (`lib/api/rate-limit.ts`, `hooks/use-retry-cooldown.ts`). The API must list `Retry-After` in `Access-Control-Expose-Headers`.

### 7.4 Retries

Queries retry at most twice, never for 400, 401, 403, 404 or 429. `GET /auth/me` never retries. Mutations never retry, except the single resend after a re-sign-in.

### 7.5 Pagination

Cursor pagination, from `lib/api/pages.ts`:

- Request: `?limit=100` always, plus filters (empty or undefined filters are omitted), plus `&cursor=<opaque>` after the first page.
- Response: `{ "<listKey>": T[], "nextCursor": string | null, ...extra }`. An empty string cursor means the last page. Extra fields (for example `total` on outstanding dues) are copied through.
- A cursor is valid only with the filters it was issued for; changing a filter starts again.
- `collectPages()` follows `nextCursor` to the end and throws if the server repeats a cursor. It is used where the UI needs every row (dashboard counts, pickers, charts).

Paginated endpoints:

| Endpoint | List key | Filters |
| --- | --- | --- |
| `GET /members` | `members` | `status`, `q`, `accountStatus`, `tag` |
| `GET /gym-finance/income` | `payments` | `from`, `to` |
| `GET /gym-finance/expenses` | `expenses` | `from`, `to` |
| `GET /gym-finance/transactions` | `transactions` | `from`, `to`, `kind`, `method`, `q`, `sort` |
| `GET /gym-finance/outstanding` | `members` (+ `total`) | `q` |
| `GET /audit-log` | `entries` | `scope`, `from`, `to` |
| `GET /admin/gyms/:gymId/permissions/audit` | `entries` | none |
| `GET /organizations` | `organizations` | `q`, `status`, `verified` |
| `GET /organizations/:id/history` | `entries` | none |
| `GET /subscriptions` | `subscriptions` | `status`, `q` |
| `GET /platform-finance/payments` | `payments` | `status`, `from`, `to`, `gymId` |
| `GET /users` | `users` | `q` |
| `GET /users/owners` | `owners` | `q` |
| `GET /users/:id/logins`, `/history` | `logins`, `entries` | none |

Every other list returns everything in one body.

### 7.6 Uploads (multipart)

The client builds `FormData` and leaves `Content-Type` to the browser so it sets the boundary (`members` passes `Content-Type: false` explicitly).

| Endpoint | File field | Other fields |
| --- | --- | --- |
| `POST /gyms/me/logo` | `logo` | |
| `POST /gyms/me/configuration/logo` | `logo` | |
| `POST /members` | `image` (png, jpeg, webp, gif; 1 byte to 2 MB) | `fullName`, `contact`, `gender`, `notes?`, `tags?` (JSON array string), `allowDuplicateContact?` (`"true"`) |
| `PATCH /members/:id` (when a new photo is chosen) | `image` | any of `fullName`, `contact`, `gender`, `notes`, `tags` (JSON string) |
| `POST /members/:id/documents` | `document` | |
| `POST /gyms/me/website/gallery` | `image` | |
| `POST /gym-marketplace/products/:id/images` | `image` | |
| `POST /gym-marketplace/seller-profile/qr` | `qr` | `authorize?` (`"true"`) |
| `POST /gym-marketplace/reservations/:id/payment-proof` (with screenshot) | `proof` | `amount`, `paidAt`, `payerUpi`, `paidToUpi`, `utr?`, `comment?`, `idempotencyKey` |
| `POST /gym-marketplace/product-requests/:id/images` | `image` | |
| `POST /gym-marketplace/cancellations/:id/refund-screenshot` | `screenshot` | |
| `POST /gym-marketplace/complaints/:id/images` | `image` | |

Images are resized and compressed in the browser first (`lib/images/optimize.ts`).

### 7.7 Downloads (blob)

`GET /gyms/me/website/gallery/:id`, `GET /website-pages/:subdomain/gallery/:id` (public), `GET /members/:id/documents/:documentId` (saved under its file name), `GET /members/export` (CSV, post-processed and saved as `members.csv`), `GET /gym-marketplace/seller-profile/qr`, `GET /gym-marketplace/reservations/:id/upi-qr`, `GET /gym-marketplace/payment-proofs/:proofId`, `GET /marketplace/payment-proofs/:proofId`, `GET /gym-marketplace/product-requests/:id/images/:imageId`.

Member photos are served from `imageValue`, a private versioned API path `/members/<uuid>/image?v=<12 hex>` that needs the session cookie. Gym logos (`logoValue`) are public files on the API origin.

### 7.8 Units and formats

| Value | Unit |
| --- | --- |
| Every amount: membership prices and payments, membership products, gym finance, platform charges, settlements and report, public site plan prices, SaaS plans and subscriptions (`monthlyPrice`), every marketplace amount, marketplace add-on prices | **Rupees**, a JSON number with at most 2 decimals (`1000` = ₹1,000, `499.5` = ₹499.50). The API rejects 3 decimals with a 400. The largest amount is ₹21,474,836.47. Multipart forms send the amount as text with 2 decimals (`"499.50"`). The client never multiplies or divides money by 100; totals it adds itself go through `addRupees`, and the API's totals win. |
| Dates (`paidOn`, `from`, `to`, `day`, `dueOn`, `holidayOn`, `trialOn`, ...) | `YYYY-MM-DD` |
| Months (`month` on reports and settlements) | `YYYY-MM` |
| Timestamps (`createdAt`, `checkedInAt`, ...) | ISO 8601 strings |
| Codes | `gymCode` and `memberCode` are exactly four digits with leading zeros, set by the server, never sent |

### 7.9 Idempotency

Marketplace writes that move stock or money carry a client-generated `idempotencyKey`: inventory adjustments, branch stock, reservation create, payment proof, balance payments, handover.

---

## 8. API reference: gym side

Notation: `:id` is a path parameter. "Body" is JSON unless marked multipart. `→` gives the response. Every endpoint uses `apiClient` unless marked public.

### 8.1 Session and auth

Feature: `auth`, `lib/session`. Cache root: `["current-user"]`.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/auth/me` | | `CurrentUser` (section 6.1) |
| POST | `/auth/register` | `{ email, password }` | `{ email: string; role: "Gym_Owner" }` |
| POST | `/auth/sign-in` | `{ email, password }` | sets the cookie; body ignored |
| POST | `/auth/forgot-password` | `{ email }` | `{ message?: string }`; fallback text "If an account exists for that Email_Address, a reset link was sent" |
| POST | `/auth/reset-password` | `{ token, password }` (`token` from `?token=`, never sent when empty) | empty |
| POST | `/auth/sign-out` | | 204 |

Passwords are 10 to 128 characters (`lib/password-rules.ts`).

### 8.2 Gym setup and owner profile

Feature: `gym-setup`. Pages: `/owner`, `/owner/profile`, `/owner/configuration`, the shell. Cache roots: `["gym"]`, `["owner-profile"]`.

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| POST | `/gyms` | none | `Gym` (creates the owner's gym in `setup_in_progress`) |
| GET | `/gyms/me` | | `Gym`, or `null` on 404 |
| PATCH | `/gyms/me/profile` | `UpdateGymProfileRequest` | `Gym` |
| PATCH | `/gyms/me/setup` | `UpdateGymSetupRequest` | `Gym` |
| POST | `/gyms/me/complete-setup` | none | `Gym` (submits for review → `pending`) |
| POST | `/gyms/me/logo` | multipart `logo` | `Gym` |
| GET | `/gyms/me/configuration` | | `GymConfiguration` |
| PUT | `/gyms/me/configuration` | `GymConfigurationUpdate` | `GymConfiguration` |
| POST | `/gyms/me/configuration/logo` | multipart `logo` | `GymConfiguration` |
| POST | `/gyms/me/holidays` | `GymHolidayRequest` | `GymConfiguration` |
| DELETE | `/gyms/me/holidays/:id` | | `{ deleted: true }` |
| POST | `/gyms/me/branches` | `GymBranchRequest` | `GymConfiguration` |
| DELETE | `/gyms/me/branches/:id` | | `{ deleted: true }` |
| GET | `/owner-profile` | | `OwnerProfile` |
| PUT | `/owner-profile` | `OwnerProfile` | `OwnerProfile` |

```ts
interface Gym {
  id: string;
  status: "setup_in_progress" | "pending" | "active";
  gymCode: string;                 // four digits, server-set
  gymName: string | null;
  address: string | null;
  contact: string | null;
  timing: string | null;
  logoValue: string | null;
  contactEmail: string | null;
  description: string | null;
  mapsUrl: string | null;
}
// null clears contactEmail, description or mapsUrl; the other fields cannot be cleared.
interface UpdateGymProfileRequest {
  gymName?: string; address?: string; contact?: string;
  contactEmail?: string | null; description?: string | null; mapsUrl?: string | null;
}
interface UpdateGymSetupRequest { gymName?: string; timing?: string; address?: string; contact?: string }

interface GymConfiguration {
  gymId: string;
  gymName: string | null; description: string | null; contact: string | null; contactEmail: string | null;
  address: string | null; mapsUrl: string | null; timing: string | null; logoValue: string | null;
  phone: string | null; publicEmail: string | null;
  openingTime: string | null; closingTime: string | null;
  primaryColor: string; accentColor: string;
  policies: string | null;
  facilities: string[];
  settings: Record<string, string>;
  holidays: { id: string; name: string; holidayOn: string; note: string | null }[];
  branches: { id: string; name: string; address: string; phone: string | null; isPrimary: boolean }[];
  maxBranches: number | null;      // plan limit; null = unlimited
}
interface GymConfigurationUpdate {
  phone?: string | null; publicEmail?: string | null;
  openingTime?: string | null; closingTime?: string | null;
  primaryColor?: string; accentColor?: string;
  policies?: string | null; facilities?: string[]; settings?: Record<string, string>;
}
interface GymHolidayRequest { name: string; holidayOn: string; note?: string }
interface GymBranchRequest { name: string; address: string; phone?: string; isPrimary?: boolean }
interface OwnerProfile { displayName: string; contact: string }
```

### 8.3 Owner dashboard

Feature: `owner-dashboard`. Page: `/owner`. Cache root: `["gym-overview"]`.

| Method | Path | Response |
| --- | --- | --- |
| GET | `/gym/overview` | `GymOverview` |

```ts
interface GymOverview {
  gymId: string;
  gymName: string | null;
  generatedAt: string;
  activeMembers: number; inactiveMembers: number; leftMembers: number;
  newRegistrations: { days: number; count: number; members: { id: string; fullName: string; createdAt: string }[] };
  expiringMemberships: { memberId: string; fullName: string; productName: string | null; currentPeriodEnd: string | null }[];
  membershipDistribution: { productName: string | null; count: number }[];
  attendance: { recorded: boolean; today: number; month: { day: string; present: number }[] };
  leads: { recorded: boolean; enquiries: number; conversions: number };
  renewals: { thisMonth: number; last30Days: number };
  classes: { recorded: boolean; upcoming: string[] };
  trainers: {
    trainerCount: number; activeTrainerCount: number; staffCount: number; disabledStaffCount: number;
    trainers: { id: string; fullName: string; disabled: boolean }[];
  };
  notifications: { kind: "new_registrations" | "expiring_memberships"; count: number }[];
  recentActivities: {
    id: string;
    kind: "audit" | "member_registered" | "membership_payment";
    action: string;
    createdAt: string;
    actorEmail?: string;   // audit rows only
    label?: string;        // new member rows only
  }[];
}
```

### 8.4 Members, memberships and membership products

Feature: `members`. Pages: `/owner/members`, `/owner/members/[id]`, `/owner/memberships`, `/owner/membership-products`; member pickers on attendance, leads, support, reports, marketing and marketplace. Cache roots: `["members"]`, `["memberships"]`, `["membership-products"]`.

**Members**

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/members` | paginated; `status?` (`active`, `expiring`, `expired`, `frozen`, `none`, `left`), `q?`, `accountStatus?`, `tag?` | `{ members: Member[]; nextCursor }`. No `status` = current members; left members only with `status=left`. |
| GET | `/members/summary` | | `MemberSummary` |
| POST | `/members` | multipart (section 7.6) | `Member` |
| GET | `/members/:id` | | `MemberProfile` |
| PATCH | `/members/:id` | JSON `UpdateMemberRequest`, or multipart with `image` | `Member` |
| POST | `/members/:id/activate` \| `/deactivate` \| `/suspend` | none | `MemberProfile` (sets `accountStatus`) |
| POST | `/members/:id/notes` | `{ body }` | `MemberNoteEntry` |
| POST | `/members/:id/documents` | multipart `document` | `MemberDocument` |
| GET | `/members/:id/documents/:documentId` | blob | file |
| DELETE | `/members/:id/documents/:documentId` | | `{ deleted: true }` |
| GET | `/members/:id/history` | | `{ events: MemberHistoryEvent[] }` |
| POST | `/members/import` | `{ members: MemberImportRow[]; allowDuplicateContact?: boolean }` | `{ imported: number }` |
| GET | `/members/export` | `accountStatus?`; blob | CSV |
| POST | `/members/:id/transfer` | `{ branchId }` | `MemberProfile` |
| POST | `/members/:id/leave` | none | `Member` (sets `leftAt`) |
| POST | `/members/:id/restore` | none | `Member` |

**Memberships** (one per member)

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| POST | `/members/:id/membership` | `AssignMembershipRequest` (member must have none) | `Member` |
| POST | `/members/:id/membership/renew` | `MembershipPayment` (no `productId`; keeps the product; extends, or starts a new period if expired) | `Member` |
| POST | `/members/:id/membership/switch` | `AssignMembershipRequest` (starts today; unused days dropped) | `Member` |
| POST | `/members/:id/membership/upgrade` | `AssignMembershipRequest` | `Member` |
| POST | `/members/:id/membership/downgrade` | `AssignMembershipRequest` | `Member` |
| POST | `/members/:id/membership/extend` | `{ days }` | `MembershipExtensionResult` |
| POST | `/members/:id/membership/freeze` | none | `Member` |
| POST | `/members/:id/membership/unfreeze` | none | `Member` |
| POST | `/members/:id/membership/cancellation` | `{ reason }` | `MembershipCancellation` |
| GET | `/members/:id/membership/history` | | `MembershipHistory` |
| GET | `/memberships/expired` | | `{ memberships: ExpiredMembership[] }` |
| GET | `/memberships/cancellations` | | `{ cancellations: MembershipCancellation[] }` |
| POST | `/membership-cancellations/:id/approve` | none | `MembershipCancellation` |
| POST | `/membership-cancellations/:id/reject` | none | `MembershipCancellation` |
| GET | `/members/:id/attendance-code` | | `{ memberId: string; code: string }` (attendance QR) |

**Membership products** (the gym's own plans)

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/membership-products` | | `{ products: MembershipProduct[] }` |
| POST | `/membership-products` | `CreateMembershipProductRequest` | `MembershipProduct` |
| PATCH | `/membership-products/:id` | `UpdateMembershipProductRequest` (deactivate = `{ isActive: false }`) | `MembershipProduct` |

```ts
type MembershipStatus = "active" | "expiringSoon" | "frozen" | "expired";   // computed by the API
type AccountStatus = "active" | "inactive" | "suspended";
type MemberGender = "male" | "female" | "other";
type PaymentMethod = "cash" | "upi" | "card";

interface MembershipPayment { amountReceived: number; paidOn: string; method: PaymentMethod } // rupees
interface AssignMembershipRequest extends MembershipPayment { productId: string }

interface Membership {               // values copied from the product at assign/renew/switch
  id: string; status: MembershipStatus;
  productId: string; productName: string;
  price: number;                     // rupees
  durationDays: number;
  currentPeriodStart: string; currentPeriodEnd: string;
  frozenAt: string | null;
}
interface Member {
  id: string;
  memberCode: string;                // four digits, unique in the gym, server-set
  fullName: string;
  contact: string | null;            // null when another member already uses the number
  gender: MemberGender | null;       // null only for old members
  notes: string | null;
  leftAt: string | null;
  createdAt: string;
  accountStatus: AccountStatus;
  tags: string[];
  branchId: string | null;
  imageValue: string | null;         // private path /members/{id}/image?v=...
  membership: Membership | null;
}
interface MemberProfile extends Member {
  branch: { id: string; name: string } | null;
  documents: { id: string; fileName: string; contentType: string; sizeBytes: number; createdAt?: string }[];
  entries: { id: string; body: string; createdAt: string }[];     // notes
}
interface MemberHistoryEvent {
  kind: "registered" | "left" | "membership" | "status" | "note" | "document" | "transfer";
  label: string; createdAt: string;
}
interface MemberSummary { total: number; active: number; expiringSoon: number; expired: number; frozen: number; none: number; left: number }
interface MemberImportRow { fullName: string; contact: string; gender: MemberGender; notes?: string | null; tags?: string[] }
interface UpdateMemberRequest { fullName?: string; contact?: string; notes?: string | null; tags?: string[]; gender?: MemberGender }

interface ExpiredMembership { memberId: string; fullName: string; contact: string | null; productName: string; currentPeriodEnd: string; accountStatus: AccountStatus }
interface MembershipCancellation { id: string; fullName?: string; reason: string; status: "requested" | "approved" | "rejected"; createdAt: string; decidedAt: string | null }
interface MembershipHistory {
  plans: { action: "assign" | "renew" | "switch"; productName: string; price: number; paidOn: string; createdAt: string }[];
  extensions: { days: number; createdAt: string }[];
  cancellations: MembershipCancellation[];
}
interface MembershipExtensionResult { memberId: string; days: number; currentPeriodStart: string; currentPeriodEnd: string; status: "active" }

interface MembershipProduct {
  id: string; name: string;
  price: number;                     // rupees
  durationDays: number;
  planInterval: "monthly" | "quarterly" | "yearly" | null;
  benefits: string[]; rules: string | null; isActive: boolean; createdAt: string;
}
interface CreateMembershipProductRequest {
  name: string; price: number; durationDays?: number; planInterval?: "monthly" | "quarterly" | "yearly";
  benefits?: string[]; rules?: string | null; isActive?: boolean;
}
type UpdateMembershipProductRequest = Partial<CreateMembershipProductRequest> & { planInterval?: "monthly" | "quarterly" | "yearly" | null };
```

### 8.5 Attendance

Feature: `attendance`. Page: `/owner/attendance`. Cache root: `["attendance"]`.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| POST | `/attendance/check-in` | `{ memberId }` | `AttendanceVisit` |
| POST | `/attendance/qr` | `{ code }` (scanned member code) | `AttendanceVisit` |
| POST | `/attendance/check-out` | `{ memberId }` | `AttendanceVisit` |
| GET | `/attendance` | `memberId?`, `day?` | `{ visits: AttendanceVisit[] }` |
| PATCH | `/attendance/:id` | `AttendanceCorrection` | `AttendanceVisit` |
| GET | `/attendance/reports/daily` | `day` | `AttendanceDailyReport` |
| GET | `/attendance/reports/monthly` | `month` (`YYYY-MM`) | `AttendanceMonthlyReport` |
| GET | `/attendance/alerts` | | `AttendanceAlerts` |
| GET | `/members/:id/attendance-code` | | `{ memberId; code }` |

```ts
interface AttendanceVisit {
  id: string; memberId: string; fullName: string;
  source: "manual" | "qr";
  checkedInAt: string; checkedOutAt: string | null;
  note: string | null; correctedAt: string | null;
}
interface AttendanceCorrection { checkedInAt?: string; checkedOutAt?: string | null; note?: string | null }
interface AttendanceDailyReport { day: string; present: number; stillIn: number; visits: AttendanceVisit[] }
interface AttendanceMonthlyReport { month: string; visitCount: number; presentMembers: number; days: { day: string; present: number }[] }
interface AttendanceAlerts {
  absent: { memberId: string; fullName: string; lastVisitAt: string | null }[];
  openOvernight: { visitId: string; memberId: string; fullName: string; checkedInAt: string }[];
}
```

### 8.6 Leads

Feature: `leads`. Page: `/owner/leads`. Cache root: `["leads"]`.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/leads` | `stage?`, `source?` | `{ leads: LeadSummary[] }` |
| POST | `/leads` | `{ fullName, contact, source, note? }` | `LeadDetail` |
| GET | `/leads/:id` | | `LeadDetail` |
| PATCH | `/leads/:id` | `{ fullName?, contact?, stage?, lostReason?: string \| null, memberId?: string \| null }` | `LeadDetail` |
| PUT | `/leads/:id/assignee` | `{ staffId: string \| null }` | `LeadDetail` |
| POST | `/leads/:id/notes` | `{ body }` | `{ id; body; createdAt }` |
| POST | `/leads/:id/follow-ups` | `{ dueOn, note }` | `{ id; dueOn; note; status: "pending" }` |
| POST | `/lead-follow-ups/:id/complete` | none | `{ id; status: "done" }` |
| POST | `/leads/:id/trials` | `{ trialOn, note? }` | `LeadTrial` |
| PATCH | `/lead-trials/:id` | `{ status: TrialStatus, note?: string \| null }` | `LeadTrial` |
| GET | `/leads/:id/history` | | `{ events: LeadHistoryEvent[] }` |
| GET | `/leads/reports/conversion` | | `LeadConversionReport` |

```ts
type LeadSource = "manual" | "website" | "walk_in";
type LeadStage = "new" | "contacted" | "trial" | "converted" | "lost";
type TrialStatus = "scheduled" | "attended" | "missed" | "cancelled";

interface LeadSummary {
  id: string; fullName: string; contact: string;
  source: LeadSource; stage: LeadStage; lostReason: string | null;
  memberId: string | null;                         // set when converted
  assignee: { id: string; fullName: string } | null;
  createdAt: string; nextFollowUp: string | null;
}
interface LeadTrial { id: string; trialOn: string; status: TrialStatus; note: string | null }
interface LeadDetail extends Omit<LeadSummary, "nextFollowUp"> {
  followUps: { id: string; dueOn: string; note: string; status: "pending" | "done" }[];
  trials: LeadTrial[];
}
interface LeadHistoryEvent { kind: "created" | "stage" | "assignment" | "follow_up" | "trial" | "note"; label: string; createdAt: string }
interface LeadConversionReport {
  total: number; converted: number; conversionPercent: number;
  byStage: Record<LeadStage, number>; bySource: Record<LeadSource, number>;
}
```

Website enquiries and trials (section 8.12) create leads with `source: "website"`.

### 8.7 Member support

Feature: `member-support`. Page: `/owner/support`. Cache root: `["member-support"]`.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/member-support/tickets` | `status?`, `kind?` | `{ tickets: SupportTicket[] }` |
| POST | `/member-support/tickets` | `{ memberId, kind, subject, body, priority? }` | `SupportTicket` |
| GET | `/member-support/tickets/:id` | | `SupportTicketDetail` |
| PATCH | `/member-support/tickets/:id` | `{ status?: "in_progress" \| "closed", priority? }` | `SupportTicket` |
| POST | `/member-support/tickets/:id/resolve` | `{ resolution }` | `SupportTicket` |
| POST | `/member-support/tickets/:id/notes` | `{ body }` | `{ id; body; createdAt }` |
| GET | `/member-support/feedback` | | `{ feedback: SupportFeedback[] }` |
| POST | `/member-support/feedback` | `{ memberId, rating, body }` | `SupportFeedback` |
| POST | `/member-support/feedback/:id/review` | none | `SupportFeedback` |
| GET | `/member-support/trainer-messages` | | `{ messages: TrainerMessage[] }` |
| POST | `/member-support/trainer-messages` | `{ staffId, body }` | `TrainerMessage` (recorded, not sent) |
| GET | `/member-support/announcements` | | `{ announcements: SupportAnnouncement[] }` |
| POST | `/member-support/announcements` | `{ title, body, published? }` | `SupportAnnouncement` |
| PATCH | `/member-support/announcements/:id` | `{ title?, body?, published? }` | `SupportAnnouncement` |

```ts
type TicketKind = "complaint" | "request";
type TicketPriority = "low" | "normal" | "high";
type TicketStatus = "open" | "in_progress" | "resolved" | "closed";
interface SupportTicket {
  id: string; memberId: string; fullName: string; kind: TicketKind;
  subject: string; body: string; priority: TicketPriority; status: TicketStatus;
  resolution: string | null; resolvedAt: string | null; createdAt: string;
}
interface SupportTicketDetail extends SupportTicket { notes: { id: string; body: string; createdAt: string }[] }
interface SupportFeedback { id: string; memberId: string; fullName: string; rating: number; body: string; status: "new" | "reviewed"; createdAt: string }
interface TrainerMessage { id: string; staffId: string; fullName: string; body: string; delivery: "recorded"; sent: false; createdAt: string }
interface SupportAnnouncement { id: string; title: string; body: string; published: boolean; createdAt: string }
```

### 8.8 Staff and role templates

Feature: `staff`. Pages: `/owner/staff`, `/admin/role-templates`; trainer pickers in leads, support and website. Cache roots: `["staff"]`, `["role-templates"]`.

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/staff` | | `{ staff: StaffMember[] }` |
| POST | `/staff` | `CreateStaffRequest` | `StaffMember` |
| PATCH | `/staff/:id` | `UpdateStaffRequest` (at least one field; never `template` together with a flag) | `StaffMember` |
| POST | `/staff/:id/disable` | none | `StaffMember` |
| POST | `/staff/:id/enable` | none | `StaffMember` |
| GET | `/staff/trainers` \| `/staff/reception` \| `/staff/managers` | | `{ staff: StaffRosterMember[] }` |
| GET | `/staff/:id/profile` | | `StaffProfile` |
| PATCH | `/staff/:id/profile` | `{ phone?: string \| null; bio?: string \| null }` | `StaffProfile` |
| GET | `/role-templates` | | `{ templates: RoleTemplate[] }` |
| PATCH | `/role-templates/:name` | `{ view?, create?, manage? }` | `RoleTemplate` |

```ts
type StaffTitle = "trainer" | "reception" | "accountant";
type RoleTemplateName = "Owner" | "Manager" | "Staff";
interface RoleTemplate { name: RoleTemplateName; view: boolean; create: boolean; manage: boolean }
interface StaffMember {                     // never includes a password
  id: string; email: string; fullName: string;
  title: StaffTitle; template: RoleTemplateName;
  view: boolean; create: boolean; manage: boolean;
  disabled: boolean; createdAt: string;
}
interface CreateStaffRequest { email: string; password: string; fullName: string; title: StaffTitle; template: RoleTemplateName }
interface UpdateStaffRequest {
  fullName?: string; title?: StaffTitle; template?: RoleTemplateName;
  view?: boolean; create?: boolean; manage?: boolean; password?: string;
}
interface StaffRosterMember extends StaffMember { phone: string | null; bio: string | null }
interface StaffProfile extends StaffRosterMember {
  shifts: { weekday: number; starts: string; ends: string }[];
  attendance: { day: string; status: "present" | "absent" }[];
  leave: { id: string; startsOn: string; endsOn: string; reason: string; status: "requested" | "approved" | "rejected"; decidedAt: string | null }[];
  members: { id: string; fullName: string }[];
}
```

### 8.9 Gym finance

Feature: `gym-finance`. Pages: `/owner/finance` (overview, transactions, dues, expenses, reports), `/owner` dashboard counts. Cache root: `["gym-finance"]`. All amounts are rupees.

| Method | Path | Query / body | Response |
| --- | --- | --- | --- |
| GET | `/gym-finance/income` | paginated; `from?`, `to?` on `paidOn` | `{ payments: GymIncome[]; nextCursor }` |
| GET | `/gym-finance/expenses` | paginated; `from?`, `to?` | `{ expenses: Expense[]; nextCursor }` |
| POST | `/gym-finance/expenses` | `CreateExpenseRequest` | `Expense` |
| GET | `/gym-finance/transactions` | paginated; `from`, `to`, `kind?`, `method?`, `q?`, `sort?` (`newest`, `oldest`, `amount`) | `{ transactions: GymTransaction[]; nextCursor }` |
| GET | `/gym-finance/outstanding` | paginated; `q?` (member name) | `{ members: OutstandingMember[]; total: number; nextCursor }` |
| GET | `/gym-finance/ledger` | `from`, `to` | `{ entries: LedgerEntry[] }` |
| GET | `/gym-finance/payments/:id/invoice` | | `Invoice` |
| GET | `/gym-finance/payments/:id/receipt` | | `Receipt` |
| GET | `/gym-finance/report` | `from`, `to` | `GymReport` |

Income rows are created by membership assign, renew and switch (section 8.4); there is no direct income write.

```ts
interface GymIncome {
  id: string; memberId: string; memberName: string; productName: string;
  action: "assign" | "renew" | "switch";
  listPrice: number; amountReceived: number; paidOn: string; method: PaymentMethod; createdAt: string;
}
interface Expense { id: string; category: string; amount: number; paidOn: string; method?: PaymentMethod | null; notes: string | null; createdAt: string }
interface CreateExpenseRequest { category: string; amount: number; paidOn: string; method?: PaymentMethod; notes?: string }
interface GymTransaction {
  id: string;                         // payment id for income
  kind: "income" | "expense";
  paidOn: string; createdAt: string; amount: number;
  method: PaymentMethod | null;       // null only for an expense without a method
  memberId: string | null; memberName: string | null; productName: string | null;
  action: "assign" | "renew" | "switch" | null; listPrice: number | null;
  category: string | null; notes: string | null;
}
interface OutstandingMember {
  memberId: string; fullName: string; unpaidAmount: number; productName: string | null;
  dueOn: string | null;               // oldest part-paid payment
  membershipEndsOn?: string | null;
  membershipStatus: "active" | "expiringSoon" | "frozen" | "expired" | "none";
}
interface LedgerEntry { id: string; kind: "income" | "expense"; paidOn: string; amount: number; balance: number; label: string }
interface Invoice { paymentId: string; gymName: string; memberName: string; productName: string; listPrice: number; amountReceived: number; paidOn: string; method: PaymentMethod }
interface Receipt { paymentId: string; gymName: string; memberName: string; amountReceived: number; paidOn: string; method: PaymentMethod }
interface MethodTotals { income: number; expense: number; net: number }
interface GymReport {
  income: number; expense: number; net: number; outstanding: number;
  byMethod?: { cash: MethodTotals; upi: MethodTotals; card: MethodTotals; unspecified: MethodTotals };
}
```

Ranges are inclusive and at most 366 days (`lib/finance-range.ts`).

### 8.10 Communications

Feature: `communications`. Pages: `/admin/communications` (templates, analytics), `/owner/communications` (send, history, automations). Cache roots: `["message-templates"]`, `["communications"]`, `["gym-communications"]`.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/message-templates` | | `{ templates: MessageTemplate[] }` |
| POST | `/message-templates` | `CreateTemplateRequest` | `MessageTemplate` |
| PATCH | `/message-templates/:id` | `UpdateTemplateRequest` (changed fields only; never `channel`) | `MessageTemplate` |
| GET | `/communications/analytics` | `from`, `to` | `CommunicationAnalytics` |
| GET | `/gym-communications/messages` | `from`, `to` | `{ messages: GymMessage[] }` |
| POST | `/gym-communications/messages` | `{ memberId, templateId }` (channel and text come from the template) | `GymMessage` |
| GET | `/gym-communications/automations` | | `{ automations: AutomationSetting[] }` |
| PUT | `/gym-communications/automations` | `UpdateAutomationsRequest` (changed triggers only) | `{ automations: AutomationSetting[] }` |
| POST | `/gym-communications/run` | none | `{ stored: number; remaining: number }` (the only way reminders are stored; no schedule) |

```ts
type Channel = "whatsapp" | "sms" | "push";
type AutomationTrigger = "expiry" | "payment" | "inactive";
interface MessageTemplate { id: string; channel: Channel; name: string; body: string; isActive: boolean; createdAt: string }
interface CreateTemplateRequest { channel: Channel; name: string; body: string; isActive?: boolean }
interface UpdateTemplateRequest { name?: string; body?: string; isActive?: boolean }
interface CommunicationAnalytics { sent: number; failed: number; channels: { channel: Channel; sent: number; failed: number }[] }
interface GymMessage {
  id: string; memberId: string; memberName: string; channel: Channel;
  trigger: "manual" | AutomationTrigger; status: "sent" | "failed"; failureReason: string | null;
  body: string;                      // text stored at send time
  createdAt: string;
}
interface AutomationSetting { trigger: AutomationTrigger; enabled: boolean; templateId: string | null }
type AutomationChange = { enabled: false } | { enabled: true; templateId: string };
interface UpdateAutomationsRequest { expiry?: AutomationChange; payment?: AutomationChange; inactive?: AutomationChange }
```

### 8.11 Marketing

Feature: `marketing`. Page: `/owner/marketing`. Cache root: `["marketing"]`. Campaigns are recorded, not delivered (`delivery: "recorded"`, `sent: false`). Discounts are percents.

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/marketing` | | `MarketingSettings` |
| PUT | `/marketing/channels` | `Partial<{ whatsapp; sms; email }>` (booleans) | `MarketingSettings` |
| PUT | `/marketing/referral` | `{ enabled?, rewardPoints? }` | `MarketingSettings` |
| PUT | `/marketing/renewals` | `{ enabled?, daysBefore?, channel?, body?: string \| null }` | `MarketingSettings` |
| PUT | `/marketing/birthdays` | `{ enabled?, channel?, body?: string \| null }` | `MarketingSettings` |
| GET | `/marketing/offers` | | `{ offers: MarketingOffer[] }` |
| POST | `/marketing/offers` | `{ name, description?, percentOff, startsOn?, endsOn?, active? }` | `MarketingOffer` |
| PATCH | `/marketing/offers/:id` | same fields, optional; nullable `description`, `startsOn`, `endsOn` | `MarketingOffer` |
| GET | `/marketing/coupons` | | `{ coupons: MarketingCoupon[] }` |
| POST | `/marketing/coupons` | `{ code, percentOff, maxUses? }` | `MarketingCoupon` |
| POST | `/marketing/coupons/:id/redeem` | `{ memberId }` | `{ couponId; memberId; used }` |
| POST | `/marketing/referrals` | `{ referrerId, referredName, referredContact }` | `{ id; referrerId; status: "pending" }` |
| POST | `/marketing/referrals/:id/convert` | none | `{ id; status: "converted"; points }` |
| GET | `/marketing/loyalty` | | `{ accounts: { memberId; fullName; points }[] }` |
| POST | `/marketing/loyalty/:memberId` | `{ points }` (adjustment) | `{ memberId; points }` |
| GET | `/marketing/campaigns` | | `{ campaigns: MarketingCampaign[] }` |
| POST | `/marketing/campaigns/leads` | `{ name, channel, body, audience }` | `MarketingCampaign` |
| POST | `/marketing/campaigns/members` | `{ name, channel, body, audience }` | `MarketingCampaign` |
| POST | `/marketing/renewals/run` | none | `MarketingCampaign` |
| PUT | `/marketing/birthdays/:memberId` | `{ month, day }` | `{ memberId; month; day }` |
| POST | `/marketing/birthdays/run` | none | `MarketingCampaign` |
| POST | `/marketing/challenges` | `{ name, goal, startsOn, endsOn }` | `MarketingChallenge` |
| POST | `/marketing/challenges/:id/join` | `{ memberId }` | `{ id; challengeId; memberId; progress }` |
| PATCH | `/marketing/challenge-entries/:id` | `{ progress }` | `{ id; progress }` |
| POST | `/marketing/rewards` | `{ name, pointsCost }` | `MarketingReward` |
| POST | `/marketing/rewards/:id/grant` | `{ memberId }` | `{ rewardId; memberId; points }` |

```ts
type MarketingChannel = "whatsapp" | "sms" | "email";
interface MarketingSettings {
  channels: { whatsapp: boolean; sms: boolean; email: boolean };
  referral: { enabled: boolean; rewardPoints: number };
  renewals: { enabled: boolean; daysBefore: number; channel: MarketingChannel; body: string | null };
  birthdays: { enabled: boolean; channel: MarketingChannel; body: string | null };
}
interface MarketingOffer { id: string; name: string; description: string | null; percentOff: number; startsOn: string | null; endsOn: string | null; active: boolean }
interface MarketingCoupon { id: string; code: string; percentOff: number; maxUses: number | null; active: boolean; used: number }
interface MarketingCampaign {
  id: string; kind: "lead" | "member" | "renewal" | "birthday"; name: string; channel: MarketingChannel;
  recipientCount: number; delivery: "recorded"; sent: false; createdAt: string;
}
interface MarketingChallenge { id: string; name: string; goal: string; startsOn: string; endsOn: string; active: boolean }
interface MarketingReward { id: string; name: string; pointsCost: number; active: boolean }
```

### 8.12 Gym website

Feature: `gym-website`. Pages: `/owner/website` (editor, media, domain), `/sites/[subdomain]` and `/enquire` (public). Cache roots: `["gym-website"]`, `["website-page"]`.

**Owner editor**

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/gyms/me/website` | | `GymWebsiteEditor` |
| PUT | `/gyms/me/website/content` | `Partial<WebsiteContent>` | `WebsiteContent` |
| GET | `/gyms/me/website/templates` | | `{ templates: WebsiteTemplate[] }` |
| PUT | `/gyms/me/website/template` | `{ templateCode }` | `GymWebsite` |
| POST | `/gyms/me/website/publish` | none | `GymWebsite` |
| POST | `/gyms/me/website/unpublish` | none | `GymWebsite` |
| PUT | `/gyms/me/website/domain` | `{ domain }` (custom domain) | `GymWebsite` |
| POST | `/gyms/me/website/domain/verify` | none | `GymWebsite` |
| POST | `/gyms/me/website/domain/activate` | none | `GymWebsite` |
| POST | `/gyms/me/website/domain/deactivate` | none | `GymWebsite` |
| DELETE | `/gyms/me/website/domain` | | `GymWebsite` |
| POST | `/gyms/me/website/gallery` | multipart `image` | `WebsiteImage` |
| GET | `/gyms/me/website/gallery/:id` | blob | image |
| DELETE | `/gyms/me/website/gallery/:id` | | `{ deleted: true }` |
| POST | `/gyms/me/website/testimonials` | `{ name, quote }` | `WebsiteQuote` |
| DELETE | `/gyms/me/website/testimonials/:id` | | `{ deleted: true }` |

The subdomain itself is set by a platform admin (section 9.10).

**Public** (`publicApiClient`, no cookie)

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/website-pages/:subdomain` | | `PublicGymPage` |
| GET | `/website-pages/:subdomain/gallery/:id` | blob | image |
| POST | `/website-enquiries` | `{ subdomain, fullName, contact, note? }` | `LeadDetail` |
| POST | `/website-trials` | `{ subdomain, fullName, contact, trialOn, note? }` | `{ id; trialOn; status: "scheduled" }` |

```ts
interface GymWebsite {                       // types/gym-website-host.ts
  gymId: string;
  apexDomain: string | null; hostname: string | null;
  subdomain: string | null; subdomainActive: boolean;
  customDomain: string | null; customVerifiedAt: string | null; customActive: boolean;
  published: boolean; templateCode: string | null;
  ssl: { subdomain: "unavailable" | "active"; custom: "none" | "pending" | "active" };
  dns: {
    subdomain: DnsRecord | null;
    custom: { cname: DnsRecord; txt: DnsRecord } | null;
  };
}
interface DnsRecord { type: "CNAME" | "TXT"; host: string; value: string }
interface WebsiteTemplate { code: string; name: string; isActive: boolean }

interface WebsiteContent {
  headline: string | null; intro: string | null; about: string | null;
  phone: string | null; email: string | null; address: string | null; mapsUrl: string | null;
  seoTitle: string | null; seoDescription: string | null;
  enquiriesEnabled: boolean; trialsEnabled: boolean; showPlans: boolean;
  facilities: string[]; trainerIds: string[]; productIds: string[];
}
interface WebsiteImage { id: string; fileName: string; contentType: string }
interface WebsiteQuote { id: string; name: string; quote: string }
interface GymWebsiteEditor {
  domain: GymWebsite;
  branding: { gymName: string | null; logoValue: string | null; primaryColor: string; accentColor: string };
  content: WebsiteContent;
  gallery: WebsiteImage[];
  testimonials: WebsiteQuote[];
}
interface PublicGymPage {
  gymName: string | null; logoValue: string | null; primaryColor: string; accentColor: string;
  templateCode: string | null;
  headline: string | null; intro: string | null; about: string | null;
  contact: { phone: string | null; email: string | null; address: string | null; mapsUrl: string | null };
  facilities: string[];
  gallery: WebsiteImage[];
  trainers: { id: string; fullName: string; bio: string | null }[];
  plans: { id: string; name: string; planInterval: "monthly" | "quarterly" | "yearly" | null; durationDays: number; benefits: string[]; price: number }[];
  testimonials: WebsiteQuote[];
  seo: { title: string | null; description: string | null };
  enquiriesEnabled: boolean; trialsEnabled: boolean;
}
```

A site is live when `published && subdomainActive` (`isGymSiteLive`). The owner's link is `http://<subdomain>.localhost:<port>` locally, otherwise `https://<hostname>`.

### 8.13 Reports

Feature: `reports`. Page: `/owner/reports`. Cache root: `["reports"]`.

| Method | Path | Response |
| --- | --- | --- |
| GET | `/reports` | `GymReports` |

```ts
interface GymReports {
  generatedAt: string;
  members: { total: number; active: number; inactive: number; left: number };
  membership: { plans: { productName: string | null; count: number }[] };
  attendance: { recorded: true; today: number; month: { day: string; present: number }[] };
  renewals: { thisMonth: number; last30Days: number };
  leads: { recorded: true; enquiries: number; conversions: number; conversionPercent: number };
  trainers: { trainers: { id: string; fullName: string; disabled: boolean; assignedMembers: number; presentDays: number }[] };
  classes: { recorded: true; sessionCount: number; bookingCount: number; attendedCount: number };
  retention: { total: number; retained: number; left: number; retentionPercent: number };
  branches: {
    branches: { id: string; name: string; members: number; activeMembers: number }[];
    unassigned: { members: number; activeMembers: number };
  };
  activity: { events: { id: string; action: string; actorEmail: string; createdAt: string }[] };
}
```

### 8.14 Staff audit log

Feature: `audit-log`. Pages: `/owner/audit-log` (scope `gym`), `/admin/audit-security` (scope `platform`). Cache root: `["audit-log"]`.

| Method | Path | Query | Response |
| --- | --- | --- | --- |
| GET | `/audit-log` | paginated; `scope` (`platform` \| `gym`), `from?`, `to?` | `{ entries: AuditEntry[]; nextCursor }` |

```ts
interface AuditEntry {
  id: string;
  action: "staff_created" | "staff_updated" | "staff_disabled" | "staff_enabled" | "template_updated";
  actorEmail: string;
  targetType: "staff" | "role_template";
  targetId: string;
  detail: unknown;
  createdAt: string;
}
```

### 8.15 Gym subscription (owner)

Feature: `subscriptions`. Page: `/owner/subscription`. Cache roots: `["subscriptions"]`, `["plans"]`.

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/plans` | | `{ plans: Plan[] }` (active plans) |
| GET | `/subscriptions/me` | | `MySubscriptionResponse`, or `null` on 404 (no gym) |
| POST | `/subscriptions/me/trial` | `{ planCode }` | `Subscription` |
| POST | `/subscriptions/me/plan-request` | `{ planCode }` (creates the request or switches it to this plan) | `Subscription` |

After either write, the app refetches `/subscriptions/me` and `/auth/me` (permissions can change with the plan).

```ts
type SubscriptionStatus = "trialing" | "pending_payment" | "active" | "failed" | "expired" | "suspended";
interface Subscription {
  id: string; status: SubscriptionStatus;
  planCode: string; planName: string;
  monthlyPrice: number; currency: "INR";
  featureFlags: string[];
  maxMembers: number | null; maxStaff: number | null; maxBranches: number | null;   // null = unlimited, 0 = none
  currentPeriodStart: string | null; currentPeriodEnd: string | null;               // null for pending_payment
  createdAt: string;
}
interface MySubscriptionResponse { current: Subscription | null; pending: Subscription | null; trialUsed: boolean }
```

`Plan` is in section 9.9.

---

## 9. API reference: platform admin

### 9.1 Admin dashboard

Feature: `admin-dashboard`. Page: `/admin`. Cache root: `["dashboard"]`. The page also counts subscriptions with `collectSubscriptions()` (section 9.9).

| Method | Path | Query | Response |
| --- | --- | --- | --- |
| GET | `/dashboard` | | `{ userCount; setupInProgressCount; pendingCount; activeCount }` (numbers) |
| GET | `/dashboard/activity` | `from`, `to` (required, inclusive) | `{ from; to; accountsCreated; gymsSubmitted; gymsActivated; subscriptionsStarted; subscriptionsExpired }` |

### 9.2 Operations

Feature: `operations`. Page: `/admin/operations`. Cache root: `["operations"]`.

| Method | Path | Response |
| --- | --- | --- |
| GET | `/dashboard/operations` | `OperationsDashboard` |

```ts
interface OperationsDashboard {
  totalGyms: number; activeGyms: number; inactiveGyms: number; suspendedGyms: number; archivedGyms: number;
  newRegistrations: number; totalMembers: number; totalGymOwners: number; totalStaffUsers: number;
  subscriptionDistribution: { none: number; plans: { code: string; gymCount: number }[] };
  featureUsage: { members: number; staff: number; memberships: number; expenses: number; messages: number; subscriptions: number };
  storageUsage: { bytes: number; fileCount: number };
  apiUsage: { scope: "process"; startedAt: string; totalRequests: number; successCount: number; clientErrorCount: number; serverErrorCount: number };
  systemHealth: { api: string; database: string };
  errorMonitoring: { recent: { occurredAt: string; statusCode: number; method: string; path: string }[] };
  recentActivities: { id: string; action: string; targetType: string; targetId: string; gymId: string | null; createdAt: string }[];
}
```

### 9.3 Technical operations

Feature: `technical-operations`. Page: `/admin/technical-operations`. Nothing here restarts the server, flushes a cache or touches the database: backups, restores and deployments are records (`executed: false`, `deployed: false`).

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/operations/monitoring` | | `MonitoringSnapshot` |
| GET | `/operations/logs` | | `{ backend: BackendException[]; frontend: FrontendLog[] }` |
| POST | `/operations/logs` | `{ level: "info" \| "warn" \| "error", message, path? }` | empty |
| GET | `/operations/jobs` | | `ScheduledJob[]` (a bare array) |
| GET | `/operations/security` | | `OperationsSecurity` |
| GET | `/operations/backups` | | `{ backups: BackupRecord[] }` |
| POST | `/operations/backups` | `{ label, status: "recorded" \| "verified" \| "failed", note? }` | `BackupRecord` |
| GET | `/operations/restores` | | `{ restores: RestoreRecord[] }` |
| POST | `/operations/restores` | `{ backupId, confirmation: "RESTORE", note? }` | `RestoreRecord` |
| POST | `/operations/restores/:id/reject` | none | `RestoreRecord` |
| POST | `/operations/restores/:id/complete` | none | `RestoreRecord` |
| GET | `/operations/deployments` | | `{ deployments: DeploymentRecord[] }` |
| POST | `/operations/deployments` | `{ environmentLabel: "staging" \| "production", version, note? }` | `DeploymentRecord` |
| GET | `/operations/incidents` | | `{ incidents: IncidentRecord[] }` |
| POST | `/operations/incidents` | `{ title, severity: "info" \| "minor" \| "major", summary }` | `IncidentRecord` |
| POST | `/operations/incidents/:id/resolve` | none | `IncidentRecord` |

```ts
interface BackendException { occurredAt: string; statusCode: number; method: string; path: string }
interface FrontendLog { id: string; level: "info" | "warn" | "error"; message: string; path: string | null; createdAt: string; actorEmail: string }
interface ScheduledJob { code: string; schedule: string; timeZone: string; lastRun: { status: "succeeded" | "failed"; startedAt: string; finishedAt: string } | null }
interface OperationsSecurity {
  windowHours: 24; invalidCredentialCount: number; disabledCount: number; lockedCount: number;
  recent: { createdAt: string; result: "invalid_credentials" | "disabled" | "locked"; email: string }[];
}
interface MonitoringSnapshot {
  api: { status: "up"; scope: "process"; uptimeSeconds: number; usage: { scope: "process"; startedAt: string; totalRequests: number; successCount: number; clientErrorCount: number; serverErrorCount: number } };
  server: {
    scope: "process"; sampledAt: string; cpuCount: number; loadAverage: [number, number, number];
    memory: { totalBytes: number; freeBytes: number; processRssBytes: number; heapUsedBytes: number };
    uptimeSeconds: number;
  };
  database: { status: "up" | "down"; latencyMs: number | null; connections: number | null };
  redis: { status: "not_configured" | "not_checked"; configured: boolean };
  logs: { backend: BackendException[]; frontend: FrontendLog[] };
  errors: { recent: BackendException[] };
  jobs: ScheduledJob[];
  queue: { driver: "none"; status: "not_configured"; waiting: 0; active: 0; failed: 0 };
  storage: { driver: "local"; bytes: number; fileCount: number; maxUploadBytes: number };
  environment: { environmentLabel: "staging" | "production"; runtimeEnvironment: string };
  security: OperationsSecurity;
}
interface BackupRecord { id: string; label: string; status: "recorded" | "verified" | "failed"; note: string | null; createdAt: string; actorEmail: string }
interface RestoreRecord { id: string; backupId: string; status: "requested" | "rejected" | "completed"; note: string | null; createdAt: string; actorEmail: string; executed: false }
interface DeploymentRecord { id: string; environmentLabel: "staging" | "production"; version: string; note: string | null; deployedAt: string; actorEmail: string; deployed: false }
interface IncidentRecord { id: string; title: string; severity: "info" | "minor" | "major"; status: "open" | "resolved"; summary: string; openedAt: string; resolvedAt: string | null; actorEmail: string }
```

### 9.4 Organizations and gym feature permissions

Feature: `organizations`. Pages: `/admin/organizations`, `/new`, `/[id]`. Cache root: `["organizations"]`. An organization is a gym seen from the platform side.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/organizations` | paginated; `q?`, `status?`, `verified?` | `{ organizations: OrganizationListItem[]; nextCursor }` |
| POST | `/organizations` | `CreateOrganizationRequest` | `OrganizationProfile` |
| GET | `/organizations/:id` | | `OrganizationProfile` |
| PATCH | `/organizations/:id` | `UpdateOrganizationRequest` | `OrganizationProfile` |
| PUT | `/organizations/:id/owner` | `{ ownerEmail }` | `OrganizationProfile` |
| POST | `/organizations/:id/activate` \| `/deactivate` \| `/suspend` \| `/restore` \| `/archive` | none | `OrganizationProfile` |
| POST | `/organizations/:id/verify` \| `/unverify` | none | `OrganizationProfile` |
| GET | `/organizations/:id/history` | paginated | `{ entries: OrganizationHistoryEntry[]; nextCursor }` |
| GET | `/organizations/:id/branches` | | `{ branches: OrganizationBranch[]; maxBranches: number \| null }` |
| GET | `/admin/gyms/:gymId/permissions` | | `{ gymId; permissions: { permission: Permission; enabled: boolean }[] }` (server order) |
| PATCH | `/admin/gyms/:gymId/permissions` | `{ permission, enabled: boolean }` | `{ gymId; permission; enabled }` |
| GET | `/admin/gyms/:gymId/permissions/audit` | paginated | `{ entries: GymFeaturePermissionAuditEntry[]; nextCursor }` |

The organization profile also uses `/organizations/:id/subscriptions` and `/subscription*` (section 9.9) and `/organizations/:id/website*` (section 9.10).

```ts
type OrganizationStatus = "setup_in_progress" | "pending" | "active" | "inactive" | "suspended" | "archived";
interface OrganizationListItem {
  id: string; status: OrganizationStatus; gymCode: string; gymName: string | null; ownerEmail: string;
  verifiedAt: string | null; submittedAt: string | null; activatedAt: string | null; archivedAt: string | null;
}
interface OrganizationProfile extends OrganizationListItem {
  address: string | null; contact: string | null; timing: string | null; logoValue: string | null;
  contactEmail: string | null; description: string | null; mapsUrl: string | null; ownerDisplayName: string | null;
}
interface CreateOrganizationRequest {
  ownerEmail: string; gymName: string; address: string; contact: string; timing: string;
  contactEmail?: string | null; description?: string | null; mapsUrl?: string | null;
}
type UpdateOrganizationRequest = Partial<Omit<CreateOrganizationRequest, "ownerEmail">>;
interface OrganizationHistoryEntry { id: string; action: string; actorEmail: string; targetType: string; targetId: string; detail: Record<string, unknown> | null; createdAt: string }
interface OrganizationBranch { id: string; name: string; address: string; phone: string | null; isPrimary: boolean }
interface GymFeaturePermissionAuditEntry { id: string; gymId: string; actorEmail: string; action: string; permission: string; oldValue: boolean; newValue: boolean; createdAt: string }
```

### 9.5 SaaS onboarding

Feature: `saas-onboarding`. Page: `/admin/onboarding`. Cache root: `["saas-onboarding"]`.

| Method | Path | Query | Response |
| --- | --- | --- | --- |
| GET | `/onboarding` | `complete?` (`"true"` \| `"false"`) | `OnboardingPipeline` |
| GET | `/onboarding/:gymId` | | `OnboardingGym` |

```ts
type OnboardingStage = "registration" | "organization" | "owner" | "plan" | "features" | "subdomain" | "login" | "setup" | "active";
interface OnboardingGym {
  gymId: string; gymName: string | null; status: string; ownerEmail: string;
  planCode: string | null; subdomain: string | null;
  stage: OnboardingStage; complete: boolean; steps: { code: OnboardingStage; done: boolean }[];
}
interface OnboardingPipeline {
  stages: OnboardingStage[];
  summary: { total: number; incomplete: number; active: number };
  gyms: OnboardingGym[];
  unassignedOwners: { userId: string; email: string; registeredAt: string; stage: OnboardingStage; complete: boolean; steps: { code: OnboardingStage; done: boolean }[] }[];
}
```

### 9.6 Users and gym owners

Feature: `users`. Pages: `/admin/users`, `/admin/users/[id]`, `/admin/users/owners/new`. Cache root: `["users"]`.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/users` | paginated; `q?` (email) | `{ users: { email: string; role: string }[]; nextCursor }` |
| PUT | `/users/role` | `{ email, roleName }` | `{ email; role }` |
| GET | `/users/owners` | paginated; `q?` | `{ owners: GymOwnerListItem[]; nextCursor }` |
| POST | `/users/owners` | `{ email, password }` | `{ id; email; role: "Gym_Owner" }` |
| GET | `/users/:id` | | `UserProfile` |
| PATCH | `/users/:id` | `{ displayName, contact }` | `UserProfile` |
| POST | `/users/:id/activate` \| `/deactivate` \| `/lock` \| `/unlock` | none | `UserProfile` |
| POST | `/users/:id/verify` \| `/unverify` | none | `UserProfile` |
| POST | `/users/:id/reset-access` | none | `{ message }` |
| GET | `/users/:id/logins` | paginated | `{ logins: { id; result; createdAt }[]; nextCursor }` |
| GET | `/users/:id/history` | paginated | `{ entries: UserHistoryEntry[]; nextCursor }` |
| GET | `/users/:id/sessions` | | `{ sessions: { id: string; createdAt: string }[] }` |
| POST | `/users/:id/sessions/:sessionId/revoke` | none | `{ revoked: boolean }` |
| POST | `/users/:id/sessions/revoke-all` | none | `{ revoked: number }` |
| POST | `/users/:id/organization` | `{ organizationId }` | `UserProfile` |

When a role change matches the signed-in user (same email or same role name), the app refetches `/auth/me` (`shouldRefreshSession`).

```ts
interface UserOrganization { id: string; gymName: string | null; status: string }
interface GymOwnerListItem {
  id: string; email: string; role: "Gym_Owner";
  disabledAt: string | null; lockedAt: string | null; verifiedAt: string | null;
  organization: UserOrganization | null;
}
interface UserProfile {
  id: string; email: string; role: string; displayName: string | null; contact: string | null;
  disabledAt: string | null; lockedAt: string | null; verifiedAt: string | null;
  organization: UserOrganization | null;
}
type LoginResult = "success" | "invalid_credentials" | "disabled" | "locked";
interface UserHistoryEntry { id: string; action: string; actorEmail: string; detail: Record<string, unknown> | null; createdAt: string }
```

### 9.7 Access control: roles and permission groups

Feature: `access-control`. Page: `/admin/platform-roles`; role pickers in `users`. Cache roots: `["roles"]`, `["platform-roles"]`, `["permission-groups"]`.

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/roles` | | `{ roles: { name: string; permissions: Record<Permission, "enabled" \| "disabled"> }[] }` |
| GET | `/platform-roles` | | `{ roles: PlatformRole[] }` |
| POST | `/platform-roles` | `CreatePlatformRoleRequest` | `PlatformRole` |
| PATCH | `/platform-roles/:name` | `UpdatePlatformRoleRequest` | `PlatformRole` |
| DELETE | `/platform-roles/:name` | | `{ deleted: true }` |
| PUT | `/platform-roles/:name/permissions` | `{ permission, state: "enabled" \| "disabled" }` | `{ name; permissions: Record<string, "enabled" \| "disabled"> }` |
| POST | `/platform-roles/:name/groups/:code` | none (applies a group's permissions) | `PlatformRole` |
| GET | `/platform-roles/audit` | | `{ entries: PlatformRoleAuditEntry[] }` |
| GET | `/permission-groups` | | `{ groups: { code; name; permissions: string[] }[] }` |
| PUT | `/permission-groups/:code` | `{ permissions: string[] }` | `{ code; name; permissions }` |

```ts
interface PlatformRole {
  name: string; description: string | null; rank: number; parentRole: string | null;
  platformAccess: boolean; supportAccess: boolean; privileged: boolean; builtIn: boolean;
  permissions: Record<string, "enabled" | "disabled">;
}
interface CreatePlatformRoleRequest {
  name: string; description?: string; rank: number; parentRole?: string | null;
  platformAccess: boolean; supportAccess: boolean; privileged: boolean;
}
type UpdatePlatformRoleRequest = Partial<Omit<CreatePlatformRoleRequest, "name">> & { description?: string | null };
interface PlatformRoleAuditEntry {
  id: string;
  action: "role_created" | "role_updated" | "role_permission_changed" | "role_group_applied" | "role_deleted" | "permission_group_updated";
  targetType: "role" | "permission_group"; targetId: string; actorEmail: string;
  detail: Record<string, unknown>; createdAt: string;
}
```

### 9.8 Platform support

Feature: `platform-support`. Page: `/admin/support`. Cache root: `["support"]`. Saving a notification does not send it (`delivery: "recorded"`, `sent: false`).

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/support/tickets` | `status?`, `priority?`, `gymId?` | `{ tickets: SupportTicket[] }` |
| POST | `/support/tickets` | `{ gymId, subject, body, priority? }` | `SupportTicket` |
| GET | `/support/tickets/:id` | | `SupportTicket` |
| PATCH | `/support/tickets/:id` | `{ priority?, status?: "open" \| "waiting" \| "resolved" \| "closed" }` | `SupportTicket` |
| POST | `/support/tickets/:id/assign` | `{ assigneeUserId }` | `SupportTicket` |
| POST | `/support/tickets/:id/notes` | `{ body }` (internal note) | empty |
| GET | `/support/organizations/:gymId/history` | | `{ entries: SupportHistoryEntry[] }` |
| GET | `/support/organizations/:gymId/onboarding` | | `{ steps: OnboardingStep[] }` |
| PUT | `/support/organizations/:gymId/onboarding` | `{ step, status: "pending" \| "done" }` | `{ steps: OnboardingStep[] }` |
| GET | `/support/announcements` | | `{ announcements: Announcement[] }` |
| POST | `/support/announcements` | `{ title, body }` | `Announcement` (draft) |
| POST | `/support/announcements/:id/publish` | none | `Announcement` |
| GET | `/support/notifications` | | `{ notifications: PlatformNotification[] }` |
| POST | `/support/notifications` | `{ title, body }` | `PlatformNotification` |
| GET | `/support/release-notes` | | `{ releaseNotes: ReleaseNote[] }` |
| POST | `/support/release-notes` | `{ version, title, body }` | `ReleaseNote` |
| POST | `/support/release-notes/:id/publish` | none | `ReleaseNote` |
| GET | `/support/articles` | | `{ articles: SupportArticle[] }` |
| POST | `/support/articles` | `{ code, title, body }` | `SupportArticle` |
| PATCH | `/support/articles/:code` | `{ title?, body?, status?: "draft" \| "published" }` | `SupportArticle` |
| GET | `/support/feedback` | | `{ feedback: CustomerFeedback[] }` |
| POST | `/support/feedback` | `{ gymId, rating, comment }` | `CustomerFeedback` |
| PATCH | `/support/feedback/:id` | `{ status: "reviewed" \| "archived" }` | `CustomerFeedback` |

```ts
interface SupportTicket {
  id: string; gymId: string; gymName: string | null; subject: string; body: string;
  priority: "low" | "normal" | "high" | "urgent";
  status: "open" | "assigned" | "waiting" | "resolved" | "closed";
  assigneeEmail: string | null; openerEmail: string; createdAt: string; updatedAt: string;
  notes: { id: string; body: string; createdAt: string; authorEmail: string; internal: true }[];
}
interface SupportHistoryEntry { id: string; action: string; actorEmail: string; targetType: string; targetId: string; detail: Record<string, unknown> | null; createdAt: string }
interface OnboardingStep { step: "account" | "profile" | "subscription" | "staff" | "website"; status: "pending" | "done"; updatedAt: string | null }
interface Announcement { id: string; title: string; body: string; status: "draft" | "published"; publishedAt: string | null; createdAt: string; actorEmail: string }
interface PlatformNotification { id: string; title: string; body: string; createdAt: string; actorEmail: string; delivery: "recorded"; sent: false }
interface ReleaseNote { id: string; version: string; title: string; body: string; status: "draft" | "published"; publishedAt: string | null; createdAt: string; actorEmail: string }
interface SupportArticle { code: string; title: string; body: string; status: "draft" | "published"; updatedAt: string; actorEmail: string }
interface CustomerFeedback { id: string; gymId: string; gymName: string | null; rating: number; comment: string; status: "new" | "reviewed" | "archived"; createdAt: string; actorEmail: string }
```

### 9.9 SaaS plans and subscriptions (admin)

Feature: `subscriptions`. Pages: `/admin/plans`, `/admin/subscriptions`, `/admin/organizations/[id]`, `/admin` counts. Cache roots: `["plans"]`, `["subscriptions"]`.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/plans/all` | | `{ plans: Plan[] }` (active and inactive) |
| POST | `/plans` | `CreatePlanRequest` | `Plan` |
| PATCH | `/plans/:code` | `UpdatePlanRequest` (changed fields; never `code`; activate/deactivate = `{ isActive }`) | `Plan` |
| DELETE | `/plans/:code` | | `{ deleted: true }` |
| GET | `/subscriptions` | paginated; `status?`, `q?` (gym name, owner email) | `{ subscriptions: AdminSubscription[]; nextCursor }` |
| POST | `/subscriptions/:id/mark-paid` | none (activates a pending request, or renews an active one by one month) | `AdminSubscription` |
| GET | `/organizations/:id/subscriptions` | | `{ subscriptions: OrganizationSubscription[] }` |
| POST | `/organizations/:id/subscription` | `{ planCode }` or `{ planCode, trial: true }` | `OrganizationSubscription` |
| POST | `/organizations/:id/subscription/change` | `{ planCode }` | `{ change: "upgrade" \| "downgrade" \| "switch"; subscription: OrganizationSubscription }` |
| POST | `/organizations/:id/subscription/suspend` | none | `OrganizationSubscription` |
| POST | `/organizations/:id/subscription/resume` | none | `OrganizationSubscription` |

Failing a pending subscription is a platform-finance call (`POST /platform-finance/subscriptions/:id/fail`, section 9.11).

```ts
interface PlanFeatures { customDomain: boolean; memberApp: boolean; crm: boolean; analytics: boolean }
interface Plan {
  code: string; name: string;
  monthlyPrice: number; currency: "INR";
  trialDays: number; featureFlags: string[]; features: PlanFeatures;
  maxMembers: number | null; maxStaff: number | null; maxBranches: number | null; maxStorageBytes: number | null;
  billingInterval: "monthly" | "quarterly" | "yearly";
  isActive: boolean;
}
interface CreatePlanRequest {
  code: string;                       // cannot change later
  name: string; monthlyPrice: number; trialDays: number; featureFlags: string[];
  maxMembers: number | null; maxStaff: number | null; maxBranches: number | null;
  isActive?: boolean; billingInterval?: "monthly" | "quarterly" | "yearly";
  maxStorageBytes?: number | null; features?: Partial<PlanFeatures>;
}
type UpdatePlanRequest = Partial<Omit<CreatePlanRequest, "code">>;
interface AdminSubscription extends Subscription { gymId: string; gymName: string | null; ownerEmail: string }
interface OrganizationSubscription extends Subscription { billingInterval: "monthly" | "quarterly" | "yearly"; features: PlanFeatures; maxStorageBytes: number | null }
```

### 9.10 Platform website and domains

Feature: `platform-website`. Pages: `/admin/website`, the website panel of `/admin/organizations/[id]`. Cache root: `["website"]`.

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/website/settings` | | `{ apexDomain: string \| null; siteName: string; supportEmail: string \| null }` |
| PUT | `/website/settings` | `{ apexDomain?, siteName?, supportEmail? }` | same |
| GET | `/website/templates` | | `{ templates: WebsiteTemplate[] }` |
| POST | `/website/templates` | `{ code, name }` | `WebsiteTemplate` |
| PATCH | `/website/templates/:code` | `{ name?, isActive? }` | `WebsiteTemplate` |
| DELETE | `/website/templates/:code` | | `{ deleted: true }` |
| GET | `/organizations/:id/website` | | `GymWebsite` |
| PATCH | `/organizations/:id/website` | `{ published?, templateCode?: string \| null }` | `GymWebsite` |
| PUT | `/organizations/:id/website/subdomain` | `{ subdomain: string \| null }` | `GymWebsite` |
| POST | `/organizations/:id/website/subdomain/activate` \| `/deactivate` | none | `GymWebsite` |
| PUT | `/organizations/:id/website/domain` | `{ domain }` | `GymWebsite` |
| POST | `/organizations/:id/website/domain/verify` \| `/activate` \| `/deactivate` | none | `GymWebsite` |
| DELETE | `/organizations/:id/website/domain` | | `GymWebsite` |

`listGymHostnames()` builds the hostname table by reading one page of `GET /organizations`, then `GET /organizations/:id/website` for every organization on it (one request per row).

### 9.11 Platform finance

Feature: `platform-finance`. Page: `/admin/finance`. Cache root: `["platform-finance"]`. Amounts are rupees.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/platform-finance/payments` | paginated; `status?` (`paid`, `failed`, `refunded`), `from?`, `to?`, `gymId?` | `{ payments: PlatformCharge[]; nextCursor }` |
| POST | `/platform-finance/payments/:id/refund` | none (full refund; subscription end date unchanged) | `PlatformCharge` |
| POST | `/platform-finance/subscriptions/:id/fail` | none (records a failed charge for a `pending_payment` subscription) | `PlatformCharge` |
| GET | `/platform-finance/settlements` | | `{ settlements: Settlement[] }` |
| POST | `/platform-finance/settlements` | `{ month }` (`YYYY-MM`, not after the current UTC month; one per month; the server calculates the amount) | `Settlement` |
| GET | `/platform-finance/report` | `from`, `to` | `PlatformReport` |

```ts
interface PlatformCharge {
  id: string; gymId: string; gymName: string | null; subscriptionId: string; planName: string;
  amount: number; commissionPercent: number; commission: number;
  status: "paid" | "failed" | "refunded"; recordedAt: string; refundedAt: string | null;
}
interface Settlement { id: string; month: string; amount: number; settledAt: string }
interface PlatformReport { revenue: number; refunded: number; commission: number; failed: number; failedCount: number; net: number }
```

### 9.12 Security audit

Feature: `security-audit`. Page: `/admin/audit-security`. Cache root: `["security-audit"]`.

| Method | Path | Query | Response |
| --- | --- | --- | --- |
| GET | `/audit/logs` | `category?` (`platform`, `organization`, `permission`, `tenant`, `subscription`, `support`, `admin`), `gymId?` | `{ entries: AuditEntry[] }` |
| GET | `/audit/organizations/:gymId/activity` | | `{ entries: AuditEntry[] }` |
| GET | `/audit/logins` | `result?` | `{ logins: AuditLogin[] }` |
| GET | `/audit/users/:userId/logins` | | `{ logins: { id; result; createdAt }[] }` |
| GET | `/audit/alerts` | | `{ alerts: SecurityAlert[] }` |
| GET | `/audit/sessions` | | `{ sessions: AuditSession[] }` |
| POST | `/audit/sessions/:id/revoke` | none | `{ revoked: true }` |
| GET | `/audit/api-access` | | `{ scope: "process"; entries: { occurredAt; method; path; statusCode }[] }` |
| GET | `/audit/data-access` | | `{ records: DataAccessRecord[] }` |

```ts
interface AuditEntry { id: string; action: string; targetType: string; targetId: string; gymId: string | null; actorEmail: string; detail: Record<string, unknown> | null; createdAt: string }
interface AuditLogin { id: string; result: "success" | "invalid_credentials" | "disabled" | "locked"; email: string; createdAt: string }
type SecurityAlert =
  | { kind: "repeated_failed_sign_in"; email: string | null; count: number; windowMinutes: number }
  | { kind: "locked_sign_in" | "disabled_sign_in"; email: string; createdAt: string };
interface AuditSession { id: string; email: string; createdAt: string; revokedAt: string | null }
interface DataAccessRecord { id: string; resourceType: "organization" | "user"; resourceId: string; action: "view"; actorEmail: string; createdAt: string }
```

### 9.13 Platform settings

Feature: `platform-settings`. Page: `/admin/platform-settings`. Cache root: `["platform-settings"]`.

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/platform-settings` | | `PlatformSettings` |
| PATCH | `/platform-settings` | `PlatformSettingsUpdate` | `PlatformSettings` |

```ts
interface PlatformSettings {
  platformName: string; supportEmail: string | null; webUrl: string | null; appUrl: string | null;
  environmentLabel: "staging" | "production";
  allowRegistration: boolean; sessionMinutes: number;
  otpEnabled: boolean; otpLength: number; otpTtlMinutes: number;
  emailEnabled: boolean; emailProvider: "none" | "resend"; emailFrom: string | null;
  smsEnabled: boolean; smsProvider: "none" | "msg91"; smsSenderId: string | null;
  notifyByEmail: boolean; notifyBySms: boolean;
  maxUploadBytes: number; apiVersion: string; rateLimitPerMinute: number;
  maintenance: boolean; maintenanceMessage: string;
  locale: "en" | "hi"; timeZone: string; brandName: string; primaryColor: string;
  runtimeEnvironment: string;        // read only
  emailSecretConfigured: boolean;    // read only
  accessTokenMinutes: number;        // read only
}
type PlatformSettingsUpdate = Partial<Omit<PlatformSettings, "runtimeEnvironment" | "emailSecretConfigured" | "accessTokenMinutes">>;
```

---

## 10. API reference: marketplace

Gyms sell products to their members through reservations. A member reserves a product, pays an advance by UPI (the gym checks the proof by hand), then collects it at the counter and pays the balance. The platform controls which gyms may sell (platform switch, per-gym permission, paid add-on, suspension), moderates products, and watches complaints.

Two API prefixes:
- `/gym-marketplace/*`: the signed-in gym's side (owner screens, permission `manage_gym_marketplace`).
- `/marketplace/*`: the platform side (admin screens, permission `manage_marketplace`).

Cache roots: `["gym-marketplace"]` for the gym side, `["marketplace"]` for the platform side. Every amount is in **rupees**, up to 2 decimals.

Reservation lifecycle (`MarketplaceReservationStatus`):

```
awaiting_payment ──proof──► payment_under_review ──verify──► payment_verified ──ready──► ready_for_pickup ──handover──► picked_up
        │                          │  reject ► payment_rejected                              ▲   unready ◄┘
        │                          │  amount differs ► payment_mismatch
        │                          └─ wrong UPI / duplicate ► reconciliation_required
        └─ cancel / deadline ► cancelled / expired
   (older statuses still in data: reserved, paid, fulfilled)
```

### 10.1 Shared types and gym status

Sub-feature: `marketplace/shared`. Page: `/owner/marketplace`.

| Method | Path | Response |
| --- | --- | --- |
| GET | `/gym-marketplace` | `GymMarketplaceStatus` |

```ts
type MarketplaceActivationStatus = "enabled" | "disabled" | "suspended";
type MarketplaceProductStatus = "draft" | "pending_review" | "approved" | "published" | "paused" | "out_of_stock" | "archived" | "suspended";

interface MarketplaceProduct {
  id: string; gymId: string; categoryId: string;
  name: string; brand: string | null; description: string | null; sku: string | null;
  regularPrice: number; sellingPrice: number; nonDiscounted: boolean;
  quantity: number; availability: boolean; pickupLocation: string | null;
  variants: { name: string; value: string }[];
  foodCompliance: boolean; manufacturer: string | null; batchNumber: string | null;
  fssaiLicense: string | null; expiryOn: string | null;
  status: MarketplaceProductStatus; rejectionReason: string | null;
  createdAt: string; updatedAt: string;
}
interface MarketplaceReservation {
  id: string; gymId: string; productId: string; status: MarketplaceReservationStatus;
  paymentMethod?: "recorded" | "upi";
  upiId?: string | null; beneficiaryName?: string | null; paymentInstruction?: string | null;
  returnPolicy?: string | null; grievanceContact?: string | null; businessName?: string | null;
  qrAvailable?: boolean; escalated?: boolean; reconciliationId?: string | null;
  reservationNumber?: string; memberId?: string; branchId?: string;
  quantity?: number; unitPrice?: number; totalAmount?: number;
  advancePercent?: number; advanceAmount?: number; remainingAmount?: number;
  variantName?: string | null; variantValue?: string | null;
  termsAccepted?: boolean; paymentDeadline?: string | null;
  productName?: string | null; productSku?: string | null;
  regularPrice?: number | null; sellingPrice?: number | null;
  imageStoredNames?: string[];
  createdAt: string; updatedAt: string;
}
interface GymMarketplaceStatus {
  gymId: string; availability: boolean; subscriptionStatus: string;
  activationStatus: MarketplaceActivationStatus; suspensionReason: string | null;
  restrictions: string[]; activityAllowed: boolean; productManagementAllowed: boolean;
  conditions: {
    platformEnabled: boolean; gymPermissionEnabled: boolean; addonActive: boolean;
    gymStatus: string; gymActive: boolean; ownerPermissionGranted: boolean; suspended: boolean;
  };
  fulfilment: { products: MarketplaceProduct[]; reservations: MarketplaceReservation[] };
}
```

### 10.2 Platform settings and gym access (admin)

Sub-feature: `marketplace/admin`. Pages: `/admin/marketplace/settings`, `/gyms`, `/history`. Every change carries a `reason`, stored in the history.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/marketplace/settings` | | `{ enabled: boolean; advancePercent?: number }` |
| PUT | `/marketplace/settings` | `{ enabled?, advancePercent?, reason }` | same |
| GET | `/marketplace/gyms` | | `{ platformEnabled: boolean; gyms: GymEligibility[] }` |
| GET | `/marketplace/gyms/:gymId` | | `GymEligibility & { platformEnabled: boolean }` |
| POST | `/marketplace/gyms/:gymId/:action` | `{ reason }`; action is `enable`, `disable`, `grant-products`, `revoke-products`, `suspend` or `restore` | `GymEligibilityDetail` |
| GET | `/marketplace/history` | `gymId?` | `{ entries: { id; gymId; actorUserId; actorEmail; action; reason; createdAt }[] }` |

```ts
interface GymEligibility {
  gymId: string; gymName: string | null; gymStatus: string;
  permissionEnabled: boolean; ownerPermissionGranted: boolean;
  suspended: boolean; suspensionReason: string | null;
  addonActive: boolean; subscriptionStatus: string;
  activationStatus: MarketplaceActivationStatus;
  activityAllowed: boolean; productManagementAllowed: boolean; accessAllowed: boolean;
  restrictions: string[];
}
```

### 10.3 Marketplace add-on

Sub-feature: `marketplace/addon`. Pages: `/admin/marketplace/addon`, `/admin/marketplace/gyms/[gymId]/addon`, `/owner/marketplace/addon`.

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/marketplace/addon` | | `MarketplaceAddonCatalog` |
| POST | `/marketplace/addon` | `{ monthlyPrice, quarterlyPrice, yearlyPrice, trialDays?, reason }` | `MarketplaceAddonCatalog` |
| PATCH | `/marketplace/addon` | same fields optional, plus `isActive?`; `reason` required | `MarketplaceAddonCatalog` |
| GET | `/marketplace/gyms/:gymId/addon` | | `MarketplaceAddonView` |
| POST | `/marketplace/gyms/:gymId/addon/assign` | `{ billingInterval, reason }` | empty |
| POST | `/marketplace/gyms/:gymId/addon/mark-paid` \| `/renew` \| `/suspend` \| `/reactivate` \| `/revoke` \| `/trial` | `{ reason }` | empty |
| POST | `/marketplace/gyms/:gymId/addon/complimentary` | `{ expiresAt, reason }` | empty |
| GET | `/marketplace/gyms/:gymId/addon/history` | | `MarketplaceAddonHistory` |
| GET | `/gym-marketplace/addon` | | `MarketplaceAddonView` |
| POST | `/gym-marketplace/addon/request` | `{ billingInterval }` | `MarketplaceAddonView` |
| POST | `/gym-marketplace/addon/trial` | none | `MarketplaceAddonView` |

```ts
type AddonBillingInterval = "monthly" | "quarterly" | "yearly";
type AddonSource = "purchased" | "complimentary" | "trial";
type AddonSubscriptionStatus = "trialing" | "pending_payment" | "active" | "suspended" | "revoked" | "expired";
interface MarketplaceAddonCatalog { monthlyPrice: number; quarterlyPrice: number; yearlyPrice: number; trialDays: number; isActive: boolean }
interface MarketplaceAddonView {
  gymId: string; gymStatus: string; baseSubscriptionStatus: string;
  includedInPlan: boolean; purchasedSeparately: boolean; addonActive: boolean;
  catalog: MarketplaceAddonCatalog | null;
  subscription: { id: string; source: AddonSource; status: AddonSubscriptionStatus; billingInterval: AddonBillingInterval | null; price: number | null; validFrom: string | null; validUntil: string | null } | null;
  pendingPayment: { id: string; billingInterval: AddonBillingInterval | null; price: number | null } | null;
  renewal: { billingInterval: AddonBillingInterval; price: number; validUntil: string | null; catalogPrice: number | null; catalogPriceAppliesToCurrentPeriod: false } | null;
  trialAvailable: boolean;
}
interface MarketplaceAddonHistory {
  subscriptions: { id: string; source: AddonSource; status: AddonSubscriptionStatus; billingInterval: AddonBillingInterval | null; price: number | null; validFrom: string | null; validUntil: string | null; createdAt: string }[];
  changes: { id: string; actorUserId: string; actorEmail: string; action: string; reason: string; createdAt: string }[];
}
```

### 10.4 Catalog: categories, products, moderation, policies

Sub-feature: `marketplace/catalog`. Pages: `/owner/marketplace/products`, `/admin/marketplace/categories`, `/products`, `/policies`.

**Gym side**

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/gym-marketplace/categories` | | `{ categories: MarketplaceCategory[] }` |
| GET | `/gym-marketplace/products` | | `{ products: MarketplaceProduct[] }` |
| POST | `/gym-marketplace/products` | `CatalogWriteBody` | `MarketplaceProduct` |
| PATCH | `/gym-marketplace/products/:productId` | `CatalogWriteBody` | `MarketplaceProduct` |
| POST | `/gym-marketplace/products/:productId/publish` \| `/pause` \| `/resume` \| `/archive` | none | `MarketplaceProduct` |
| POST | `/gym-marketplace/products/:productId/images` | multipart `image` | `{ id; contentType; sizeBytes; sortOrder }` |
| DELETE | `/gym-marketplace/products/:productId/images/:imageId` | | `{ id; removed: true }` |

**Platform side**

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/marketplace/categories` | | `{ categories: MarketplaceCategory[] }` |
| POST | `/marketplace/categories` | `{ name }` | `MarketplaceCategory` |
| PATCH | `/marketplace/categories/:categoryId` | `{ name?, isActive?, requiresApproval?, restricted? }` | `MarketplaceCategory` |
| GET | `/marketplace/products` | `status?` | `{ products: AdminCatalogProduct[] }` |
| POST | `/marketplace/products/:productId/approve` \| `/reject` \| `/suspend` \| `/reinstate` | `{ reason }` | `{ id; status; rejectionReason }` |
| POST | `/marketplace/products/:productId/reports` | `{ reason }` | `{ id; productId; reason; createdAt }` |
| POST | `/marketplace/products/:productId/document-requests` | `{ reason }` | `{ id; productId; message; status: "open" }` |
| GET | `/marketplace/product-reports` | | `{ reports: ProductReport[] }` |
| GET | `/marketplace/product-policies` | | `{ policies: ProductPolicy[] }` |
| POST | `/marketplace/product-policies` | `{ kind: "claim" \| "prohibited_word", phrase, reason }` | `ProductPolicy` |
| PATCH | `/marketplace/product-policies/:policyId` | `{ isActive, reason }` | `ProductPolicy` |

```ts
interface MarketplaceCategory { id: string; name: string; isActive: boolean; requiresApproval?: boolean; restricted?: boolean; createdAt: string }
interface CatalogWriteBody {
  name?: string; categoryId?: string; sku?: string;
  regularPrice?: number; sellingPrice?: number; quantity?: number;
  brand?: string | null; description?: string | null; pickupLocation?: string | null;
  availability?: boolean; nonDiscounted?: boolean;
  variants?: { name: string; value: string }[];
  foodCompliance?: boolean; manufacturer?: string | null; batchNumber?: string | null;
  fssaiLicense?: string | null; expiryOn?: string | null;
}
interface AdminCatalogProduct { id: string; gymId: string; gymName: string; categoryName: string; name: string; sku: string | null; status: MarketplaceProductStatus; sellingPrice: number; quantity: number }
interface ProductPolicy { id: string; kind: "claim" | "prohibited_word"; phrase: string; isActive: boolean }
interface ProductReport { id: string; productId: string; gymId: string; productName: string; reason: string; createdAt: string }
```

### 10.5 Inventory

Sub-feature: `marketplace/inventory`. Page: `/owner/marketplace/inventory`.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/gym-marketplace/inventory` | | `InventorySummary` |
| GET | `/gym-marketplace/inventory/movements` | `productId?` | `{ movements: InventoryMovement[] }` |
| POST | `/gym-marketplace/inventory/adjustments` | `InventoryAdjustmentBody` | `InventoryMovement` |
| PUT | `/gym-marketplace/products/:productId/branches/:branchId/stock` | `BranchStockBody` | `InventoryMovement` |

```ts
interface InventorySummary {
  totalProducts: number; availableProducts: number; outOfStockProducts: number;
  products: {
    id: string; name: string; sku: string | null; status: MarketplaceProductStatus; availability: boolean;
    stockOnHand: number; reservedQuantity: number; available: number;
    branches: { branchId: string; stockOnHand: number; availability: boolean; reservedQuantity: number }[];
  }[];
}
interface InventoryMovement {
  id: string; productId: string; branchId: string | null; reservationId: string | null;
  action: "purchase" | "damaged" | "expired" | "correction" | "adjustment" | "hold" | "confirmation" | "cancellation" | "pickup" | string;
  quantityBefore: number; quantityAfter: number; reservedBefore: number; reservedAfter: number;
  reason: string; actorUserId: string; createdAt: string;
}
interface InventoryAdjustmentBody {
  action: "purchase" | "damaged" | "expired" | "correction" | "adjustment";
  productId: string; quantity?: number; quantityDelta?: number;
  reason: string; idempotencyKey: string; branchId?: string;
}
interface BranchStockBody { stockOnHand: number; availability?: boolean; reason: string; idempotencyKey: string }
```

### 10.6 Reservations

Sub-feature: `marketplace/reservations`. Page: `/owner/marketplace/reservations` (the gym reserves on behalf of a member).

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| POST | `/gym-marketplace/reservations/quote` | `{ memberId, productId, quantity, variant? }` (`variant` omitted when none) | `ReservationQuote` |
| POST | `/gym-marketplace/reservations` | `ReservationCreateRequest` (`variant` omitted when none) | `MarketplaceReservation` |
| GET | `/gym-marketplace/reservations` | | `{ reservations: MarketplaceReservation[] }` |
| GET | `/gym-marketplace/reservations/:reservationId` | | `MarketplaceReservation` |
| POST | `/gym-marketplace/reservations/:reservationId/ready` | none | `MarketplaceReservation` |
| POST | `/gym-marketplace/reservations/:reservationId/cancel` | none | `MarketplaceReservation` |

```ts
interface ReservationQuoteRequest { memberId: string; productId: string; quantity: number; variant?: { name: string; value: string } | null }
interface ReservationCreateRequest extends ReservationQuoteRequest {
  branchId: string; paymentMethod: "recorded" | "upi"; confirmTerms: true; idempotencyKey: string;
}
interface ReservationQuote {
  productId: string; productName: string; productSku: string | null;
  unitPrice: number; quantity: number; totalAmount: number;
  advancePercent: number; advanceAmount: number; remainingAmount: number;
  variantName: string | null; variantValue: string | null;
  paymentInstructions: { upiId: string | null; beneficiaryName: string | null; paymentInstruction: string | null; qrAvailable: boolean };
  seller: { businessName: string | null; grievanceContact: string | null; returnPolicy: string | null };
  paymentProofPurpose: string;
}
```

### 10.7 Payment verification (manual UPI)

Sub-feature: `marketplace/payments`. Pages: `/owner/marketplace/payments`, `/[reservationId]`, `/admin/marketplace/payments`, `/[reservationId]` (read only).

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/gym-marketplace/payment-verifications` | | `{ verifications: PaymentQueueItem[] }` (open reviews only) |
| GET | `/gym-marketplace/reservations/:id/verification` | | `PaymentVerification` |
| POST | `/gym-marketplace/reservations/:id/payment-proof` | JSON `ManualUpiSubmission`, or multipart with `proof` (section 7.6) | `PaymentVerification` |
| POST | `/gym-marketplace/reservations/:id/verify` | `{ bankStatus: "credited" \| "pending" \| "failed" }` | `PaymentVerification` |
| POST | `/gym-marketplace/reservations/:id/reject` | `{ reason }` | `PaymentVerification` |
| POST | `/gym-marketplace/reservations/:id/payment-notes` | `{ note }` | `PaymentVerification` |
| POST | `/gym-marketplace/reservations/:id/reconciliation` | `{ reason, paidToUpi? }` | `PaymentVerification` |
| GET | `/marketplace/payment-verifications` | | `{ verifications: AdminPaymentQueueItem[] }` |
| GET | `/marketplace/reservations/:id/verification` | | `PaymentVerification` |
| GET | `/marketplace/payment-proofs/:proofId` | blob | screenshot |

The JSON writes here (`verify`, `reject`, `payment-notes`, `reconciliation`, and `payment-proof` without a screenshot) set `Content-Type: application/json` explicitly.

```ts
interface ManualUpiSubmission {            // rupees, up to 2 decimals; empty utr and comment are omitted
  amount: number; paidAt: string; payerUpi: string; paidToUpi: string;
  utr?: string; comment?: string; idempotencyKey: string;
}
interface PaymentQueueItem {
  reservationId: string; reservationNumber: string;
  memberId: string | null; memberName: string | null;
  productId: string; productName: string | null;
  status: MarketplaceReservationStatus; reviewState: string | null;
  expectedAmount: number; reportedAmount: number | null; amountMatches: boolean;
  utr: string | null; utrMissing: boolean; paidToUpi: string | null;
  duplicateUtr: boolean; duplicateScreenshot: boolean;
  lastBankStatus: string | null; screenshotAvailable: boolean; escalated: boolean;
  submittedAt: string | null;
}
interface PaymentVerification extends PaymentQueueItem {
  upiId: string | null; beneficiaryName: string | null; paymentInstruction: string | null;
  comment: string | null; payerUpi: string | null; paidAt: string | null;
  attempts: {
    id: string; attemptNumber: number; amount: number | null; utr: string | null; paidAt: string | null;
    payerUpi: string | null; paidToUpi: string | null; comment: string | null;
    reviewState: string; rejectionReason: string | null;
    duplicateUtr: boolean; duplicateScreenshot: boolean; utrMissing: boolean; screenshotAvailable: boolean;
    lastBankStatus: string | null; createdAt: string;
  }[];
  notes: { id: string; note: string; createdAt: string }[];
  reconciliations: { id: string; expectedUpi: string; paidToUpi: string; status: string; kind: string; createdAt: string }[];
}
interface AdminPaymentQueueItem extends PaymentQueueItem { gymId: string; gymName: string | null }
```

### 10.8 Seller profile (UPI payment settings)

Sub-feature: `marketplace/seller`. Page: `/owner/marketplace/seller`. Some changes need the owner to confirm with `authorize: true` (`authorizationRequired`).

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/gym-marketplace/seller-profile` | | `SellerProfile` |
| PUT | `/gym-marketplace/seller-profile` | `SellerProfileBody` | `SellerProfile` |
| POST | `/gym-marketplace/seller-profile/qr` | multipart `qr`, `authorize?` | `SellerProfile` |
| GET | `/gym-marketplace/seller-profile/qr` | blob | QR image |
| POST | `/gym-marketplace/seller-profile/qr/test` | `{ confirmScan: true, confirmQrMismatch?: true, authorize?: true }` | `SellerProfile` |
| POST | `/gym-marketplace/seller-profile/activate` | `{}` or `{ authorize: true }` | `SellerProfile` |
| POST | `/gym-marketplace/seller-profile/disable` | `{}` or `{ authorize: true }` | `SellerProfile` |
| GET | `/gym-marketplace/reservations/:id/upi-qr` | blob | QR image for one reservation |
| GET | `/gym-marketplace/payment-proofs/:proofId` | blob | screenshot |
| GET | `/gym-marketplace/reconciliations` | | `{ cases: { id; reservationId; expectedUpi; paidToUpi; status: "open"; createdAt }[] }` |

```ts
interface SellerProfile {
  gymId: string;
  status: "not_configured" | "pending_setup" | "active" | "disabled";
  guidance: string;
  upiReservationsEnabled: boolean; authorizationRequired: boolean;
  qrUploaded: boolean; qrTested: boolean; qrTestResult: "match" | "mismatch" | "unverified" | null; qrMismatchConfirmed: boolean;
  sellerDisplayName?: string; businessName?: string; contactNumber?: string; address?: string;
  upiId?: string; beneficiaryName?: string; paymentInstruction?: string;
  pickupLocation?: string; pickupTiming?: string; returnPolicy?: string; grievanceContact?: string;
  fssaiLicense?: string | null;
}
interface SellerProfileBody {
  sellerDisplayName: string; businessName: string; contactNumber: string; address: string;
  upiId: string; beneficiaryName: string; paymentInstruction: string;
  pickupLocation: string; pickupTiming: string; returnPolicy: string; grievanceContact: string;
  fssaiLicense: string | null; authorize?: true;
}
```

### 10.9 Pickups (counter)

Sub-feature: `marketplace/pickups`. Pages: `/owner/marketplace/pickups`, `/[reservationId]`. JSON writes send `Content-Type: application/json`.

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/gym-marketplace/pickups` | `view` (`confirmed`, `awaiting`, `completed`) | `{ pickups: PickupSummary[] }` |
| GET | `/gym-marketplace/pickups/search` | `reservationNumber?`, `member?` | `{ matches: PickupSummary[] }` |
| GET | `/gym-marketplace/reservations/:id/counter` | | `CounterCard` |
| POST | `/gym-marketplace/reservations/:id/balance-payments` | `{ amount, method: "cash" \| "upi" \| "card" \| "other", note?, idempotencyKey }` | `CounterCard` |
| POST | `/gym-marketplace/reservations/:id/balance-adjustment` | `{ adjustmentAmount, reason }` | `CounterCard` |
| POST | `/gym-marketplace/reservations/:id/unready` | `{ reason }` | `CounterCard` |
| POST | `/gym-marketplace/reservations/:id/handover` | `{ confirm: true, memberConfirmed, collectorName?, idempotencyKey }` | `PickupReceipt` |
| GET | `/gym-marketplace/reservations/:id/receipt` | | `PickupReceipt` |

```ts
interface PickupSummary {
  reservationId: string; reservationNumber: string; status: MarketplaceReservationStatus;
  memberId: string | null; memberName: string | null; productName: string | null;
  totalAmount: number; advanceAmount: number; balanceDue: number; balancePaid: number;
  readyForHandover: boolean;
}
interface CounterPayment { id: string; kind: "advance" | "balance" | string; method: string; amount: number; note: string | null; createdAt: string }
interface CounterCard extends PickupSummary {
  memberContact: string | null; membershipStatus: string;
  branchId: string | null; branchName: string | null; memberBranchId: string | null; memberBranchName: string | null; branchChanged: boolean;
  productSku: string | null; quantity: number | null;
  remainingAmount: number; adjustmentAmount: number; balanceOutstanding: number;
  payments: CounterPayment[];
  adjustments: { id: string; amount: number; reason: string; createdAt: string }[];
}
interface PickupReceipt {
  reservationNumber: string; status: string; pickedUpAt: string;
  memberName: string; memberContact: string | null; membershipStatus: string; collectedBy: string | null;
  productName: string; productSku: string | null; quantity: number;
  totalAmount: number; advanceAmount: number; balanceAmount: number; adjustmentAmount: number; finalAmount: number;
  branchId: string | null; branchChanged: boolean; payments: CounterPayment[];
}
```

### 10.10 Support: product requests, cancellations and refunds, complaints

Sub-feature: `marketplace/support`. Pages: `/owner/marketplace/requests`, `/cancellations`, `/complaints` (+ detail pages), `/admin/marketplace/complaints`. JSON writes send `Content-Type: application/json`.

**Product requests** (a member asks the gym to stock something)

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/gym-marketplace/product-requests` | `status?`, `member?` | `{ requests: ProductRequestSummary[] }` |
| POST | `/gym-marketplace/product-requests` | `ProductRequestBody` | `ProductRequestSummary & { possibleDuplicateRequestIds: string[] }` |
| GET | `/gym-marketplace/product-requests/:id` | | `ProductRequestDetail` |
| POST | `/gym-marketplace/product-requests/:id/status` | `{ status, reason?, duplicateOfId? }` | `ProductRequestDetail` |
| POST | `/gym-marketplace/product-requests/:id/notes` | `{ note }` | `ProductRequestDetail` |
| POST | `/gym-marketplace/product-requests/:id/flag` | `{ reason }` | `ProductRequestDetail` |
| POST | `/gym-marketplace/product-requests/:id/images` | multipart `image` | `ProductRequestDetail` |
| GET | `/gym-marketplace/product-requests/:id/images/:imageId` | blob | image |
| POST | `/gym-marketplace/product-requests/:id/link-product` | `{ productId }` | `ProductRequestDetail` |
| POST | `/gym-marketplace/product-requests/:id/product` | `CatalogWriteBody` (creates a product from the request) | `ProductRequestDetail` |

**Cancellations and refunds**

| Method | Path | Body / query | Response |
| --- | --- | --- | --- |
| GET | `/gym-marketplace/cancellations` | `status?` | `{ cancellations: MarketplaceCancellation[] }` |
| POST | `/gym-marketplace/cancellations` | `{ reservationId, reason: CancellationReason, note? }` | `{ id; requestNumber; status; reservationId }` |
| POST | `/gym-marketplace/cancellations/:id/status` | `{ status, reason? }` (approval does not mark money refunded) | `MarketplaceCancellation` |
| POST | `/gym-marketplace/cancellations/:id/refund` | `RefundUpdate` | `MarketplaceCancellation` |
| POST | `/gym-marketplace/cancellations/:id/refund-screenshot` | multipart `screenshot` | `MarketplaceCancellation` |

**Complaints**

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/gym-marketplace/complaints` | | `{ complaints: MarketplaceComplaint[] }` |
| POST | `/gym-marketplace/complaints` | `{ memberId, reservationId?, category, description }` | `MarketplaceComplaint` |
| POST | `/gym-marketplace/complaints/:id/notes` | `{ note }` | `MarketplaceComplaint` |
| POST | `/gym-marketplace/complaints/:id/images` | multipart `image` | `MarketplaceComplaint` |
| GET | `/marketplace/complaints` | | `{ complaints: MarketplaceComplaint[] }` |
| POST | `/marketplace/complaints/:id/status` | `{ status, resolution? }` | `MarketplaceComplaint` |
| POST | `/marketplace/complaints/:id/notes` | `{ note }` | `MarketplaceComplaint` |

The gym records complaints and adds notes and images; only the platform changes a complaint's status.

```ts
type ProductRequestStatus = "submitted" | "in_review" | "rejected" | "not_available" | "contact_member" | "quoted" | "product_available" | "closed";
type CancellationReason = "member_changed_mind" | "cannot_visit" | "no_longer_required" | "product_not_available" | "wrong_product" | "product_damaged" | "payment_issue" | "gym_cancelled" | "other";
type CancellationStatus = "requested" | "in_review" | "approved" | "rejected";
type RefundStatus = "requested" | "approved" | "rejected" | "refund_pending" | "refunded" | "failed";
type ComplaintCategory = "payment_not_verified" | "incorrect_recipient" | "wrong_product" | "product_not_available" | "quality_issue" | "damaged_product" | "refund_not_received" | "owner_not_responding" | "description_mismatch" | "other";
type ComplaintStatus = "submitted" | "investigating" | "escalated" | "resolved" | "closed";

interface ProductRequestBody {
  memberId: string; productName: string; brand: string; description: string;
  categoryLabel: string; variantLabel: string; quantity: number; budget?: number; note?: string;
}
interface ProductRequestSummary {
  id: string; requestNumber: string; memberId: string; memberName: string | null;
  productName: string; brand: string; quantity: number; status: ProductRequestStatus;
  escalated: boolean; flagged: boolean; productId: string | null; createdAt: string; updatedAt: string;
}
interface ProductRequestDetail extends ProductRequestSummary {
  description: string; categoryLabel: string; variantLabel: string; budget: number | null; note: string | null;
  duplicateOfId: string | null; flagReason: string | null;
  images: { id: string; contentType: string; sizeBytes: number; createdAt: string }[];
  notes: { id: string; note: string; createdAt: string }[];
}
interface MarketplaceCancellation {
  id: string; requestNumber: string; reservationId: string; memberId: string | null;
  reason: CancellationReason; note: string | null; status: CancellationStatus; escalated: boolean;
  createdAt: string; updatedAt: string;
  refund: {
    id: string; advanceAmount: number; amount: number; method: string | null;
    transactionReference: string | null; refundedAt: string | null; note: string | null;
    status: RefundStatus; screenshotAvailable: boolean; createdAt: string;
  } | null;
}
interface RefundUpdate {
  status: RefundStatus; confirmTransfer?: true; amount?: number;
  method?: "cash" | "upi" | "card" | "other"; transactionReference?: string; refundedAt?: string;
  reason?: string; note?: string;
}
interface MarketplaceComplaint {
  id: string; gymId: string; ticketNumber: string; memberId: string; reservationId: string | null;
  category: ComplaintCategory; description: string; status: ComplaintStatus;
  assignedUserId: string; resolution: string | null; escalated: boolean;
  acknowledgedAt: string | null; acknowledgementDueAt: string | null; resolutionDueAt: string | null;
  acknowledgementOverdue: boolean; resolutionOverdue: boolean;
  createdAt: string; updatedAt: string;
}
```

### 10.11 Activity: reports, audit, notifications

Sub-feature: `marketplace/activity`. Pages: `/owner/marketplace/report`, `/audit`, `/notifications` and the same three under `/admin/marketplace`.

| Method | Path | Response |
| --- | --- | --- |
| GET | `/gym-marketplace/reports` | `OwnerMarketplaceReport` |
| GET | `/marketplace/reports` | `AdminMarketplaceReport` |
| GET | `/gym-marketplace/audit` | `{ events: MarketplaceAuditEvent[] }` |
| GET | `/marketplace/audit` | `{ events: MarketplaceAuditEvent[] }` |
| GET | `/gym-marketplace/notifications` | `{ notifications: MarketplaceNotification[] }` |
| GET | `/marketplace/notifications` | `{ notifications: MarketplaceNotification[] }` |
| POST | `/gym-marketplace/notifications/:id/read` | `MarketplaceNotification` |
| POST | `/marketplace/notifications/:id/read` | `MarketplaceNotification` |

```ts
interface OwnerMarketplaceReport {
  totalProducts: number; activeListings: number; outOfStockProducts: number;
  pendingReservations: number; proofsAwaitingVerification: number; readyForPickup: number; completedPickups: number;
  cancellationRequests: number; refundsPending: number; productRequests: number; complaintTickets: number;
  generatedAt: string;
  money: { advanceVerified: number; balanceCollected: number; outstandingBalance: number; saleValue: number };
}
interface AdminMarketplaceReport {
  marketplaceEnabledGyms: number; marketplaceSubscribers: number; activeProducts: number; suspendedProducts: number;
  totalReservations: number; pendingVerifications: number; confirmedReservations: number; completedPickups: number;
  cancelledReservations: number; pendingComplaints: number; productRequests: number;
}
interface MarketplaceAuditEvent {
  actorId: string; gymId: string | null; entityType: string; entityId: string | null;
  action: string; oldValue: unknown; newValue: unknown; reason: string; timestamp: string;
}
interface MarketplaceNotification {
  id: string; gymId: string | null; audience: string; kind: string;
  entityType: string; entityId: string | null; title: string; readAt: string | null; createdAt: string;
}
```

---

## 11. Query keys and cache invalidation

Every query key starts with a root from `lib/api/query-key-roots.ts`. Root values never change. Invalidating a root refreshes every query under it, so a feature that must refresh another feature's data invalidates that root instead of importing the other feature.

| Root | Owner |
| --- | --- |
| `["current-user"]` | `lib/session` |
| `["owner-profile"]`, `["gym"]` | `gym-setup` |
| `["gym-website"]`, `["website-page"]` | `gym-website` |
| `["marketing"]` | `marketing` |
| `["dashboard"]` | `admin-dashboard` |
| `["gym-overview"]` | `owner-dashboard` |
| `["reports"]` | `reports` |
| `["member-support"]` | `member-support` |
| `["operations"]` | `operations` |
| `["users"]` | `users` |
| `["roles"]`, `["platform-roles"]`, `["permission-groups"]` | `access-control` |
| `["platform-settings"]` | `platform-settings` |
| `["organizations"]` | `organizations` |
| `["plans"]`, `["subscriptions"]` | `subscriptions` |
| `["website"]` | `platform-website` |
| `["support"]` | `platform-support` |
| `["saas-onboarding"]` | `saas-onboarding` |
| `["members"]`, `["membership-products"]`, `["memberships"]` | `members` |
| `["attendance"]` | `attendance` |
| `["leads"]` | `leads` |
| `["role-templates"]`, `["staff"]` | `staff` |
| `["audit-log"]` | `audit-log` |
| `["security-audit"]` | `security-audit` |
| `["platform-finance"]` | `platform-finance` |
| `["gym-finance"]` | `gym-finance` |
| `["message-templates"]`, `["communications"]`, `["gym-communications"]` | `communications` |
| `["marketplace"]`, `["gym-marketplace"]` | `marketplace/*` |

A feature builds its keys on its root, for example `features/leads/api/leads.keys.ts`:

```ts
export const leadKeys = {
  leads: queryKeyRoots.leads,                                                    // ["leads"]
  leadsList: (stage: string, source: string) => [...queryKeyRoots.leads, "list", stage, source] as const,
  lead: (id: string) => [...queryKeyRoots.leads, "detail", id] as const,
  leadHistory: (id: string) => [...queryKeyRoots.leads, "history", id] as const,
  leadReport: [...queryKeyRoots.leads, "report"] as const,
};
```

Typical cross-feature invalidations: a membership write refreshes the member keys and the `gym-finance` root (payments become income); a plan request refreshes `subscriptions` and `current-user`; a role change for the signed-in user refreshes `current-user`.

---

## 12. Security, health and configuration

### 12.1 Security headers

Set in `next.config.ts` from `lib/security-headers.ts` for every route:

| Header | Value |
| --- | --- |
| `Content-Security-Policy` (or `-Report-Only`) | `default-src 'self'`, `script-src 'self' 'unsafe-inline'` (plus `'unsafe-eval'` in development), `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob: <API origin>`, `font-src 'self'`, `connect-src 'self' <API origin>`, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`. Inline scripts are allowed because prerendered HTML cannot carry a per-request nonce with Cache Components. |
| `X-Frame-Options` | `DENY` (keeps framing blocked while the CSP is report-only) |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin`; `no-referrer` on `/reset-password` so the token never leaks |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `Strict-Transport-Security` | production builds only: `max-age=63072000; includeSubDomains; preload` |

`CSP_MODE=enforce` sends the enforcing header; any other value sends report-only. Start report-only, check the console on the main flows, then enforce.

### 12.2 Health check

`GET /api/health` (`app/api/health/route.ts`) always answers 200 while the web server runs:

```json
{ "version": "<full commit sha or \"unknown\">", "apiReachable": true }
```

`apiReachable` is true when `GET {API}/auth/me` answers anything (a 401 counts) within 3 seconds. The deploy job uses this endpoint; the admin footer shows the short version.

### 12.3 Environment

Only these variables are read. API keys, JWT secrets and database URLs live on the API; `pnpm check:env` fails when one appears in the build environment or in `.env`, `.env.local`, `.env.production` or `.env.production.local`.

| Variable | Read at | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | build | API origin; also added to the CSP. Required. |
| `NEXT_PUBLIC_SEND_CSRF_HEADER` | build | `true` sends `X-Requested-With: fitmyfeat` on writes |
| `CSP_MODE` | build | `enforce` or report-only |
| `SITE_APEX_DOMAIN` | runtime | Parent domain of gym sites; default `fitmyfeat.com` |
| `NEXT_PUBLIC_APP_VERSION` | build (set by `next.config.ts`) | Deployed commit |

`NEXT_PUBLIC_*` values are copied into the browser bundle at build time, so setting them on the server has no effect.

---

## 13. Build, test and deploy

### 13.1 Local

```bash
cp .env.example .env.local
pnpm install
pnpm dev          # http://localhost:3001
pnpm typecheck    # next typegen, then tsc --noEmit
pnpm test         # Vitest: *.test.ts on node, *.test.tsx on jsdom
pnpm lint         # includes the import boundaries
pnpm build
```

Gym sites work locally at `http://<subdomain>.localhost:3001`.

### 13.2 Tests

107 test files in two Vitest projects: `node` for `*.test.ts` (fetcher payloads, pure models, session rules, headers, env check) and `jsdom` for `*.test.tsx` (components with Testing Library). Tests run with `NEXT_PUBLIC_API_URL=http://localhost:3000`. `lib/api/client.test.ts` and `features/marketplace/catalog/api/catalog.requests.test.ts` check the exact requests the axios clients send; the lint rules allow importing `apiClient` in tests only.

### 13.3 Deploy pipeline

`.github/workflows/deploy.yml` runs on every push to `main` (and manually), one at a time:

1. Check that the committed `.env.production` sets `NEXT_PUBLIC_API_URL`, `CSP_MODE` and `NEXT_PUBLIC_SEND_CSRF_HEADER`.
2. `pnpm install --frozen-lockfile`, `pnpm check:env`, `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`.
3. Package the tree and `.next` (without `.git`, `.github`, `node_modules`, `.next/cache`, `.env*.local`) and copy it over SSH to the server (an EC2 t3.small).
4. Check the server: Node 24 and pnpm 10 on the non-login PATH, `/opt/fitmyfeat-web/releases` writable, systemd unit `fitmyfeat-web`, passwordless `sudo systemctl restart`.
5. Unpack into `/opt/fitmyfeat-web/releases/<sha>`, link `shared/.env` (runtime values such as `SITE_APEX_DOMAIN`), install production dependencies, point `current` at the release and restart the unit (`next start -p 3001`).
6. Poll `GET /api/health` for 45 seconds. On failure, print the last 50 journal lines and roll back to the previous release (or stop the unit when there is none).
7. Keep the five newest releases.

Secrets: `SERVER_HOST`, `SERVER_USER`, `SSH_PRIVATE_KEY`. Run `scripts/setup-server.sh` on a new instance once.

---

## 14. Known gaps

These are open follow-ups from the feature restructure. They do not change behaviour but they differ from the rules in section 3.

| Gap | Where | Rule it breaks |
| --- | --- | --- |
| Many writes are hand-written handlers in components that call a fetcher and invalidate keys themselves, instead of mutation hooks (76 component files, about 236 calls) | for example `features/leads/components/lead-list.tsx`, `features/members/components/members/member-dialog.tsx` | "Write: a mutation hook" |
| Some features export their keys from `index.ts` only so those handlers can invalidate (`operations` and five marketplace sub-features) | feature `index.ts` files | Keys stay inside the feature |
| About 81 path parameters are not passed through `encodeURIComponent` | `organizations.fetchers.ts`, `users.fetchers.ts`, most `marketplace/*` fetchers | Consistent path encoding |
| Reading a user's logins or an organization's activity records a data-access entry on the API, so those query functions invalidate the data-access list from inside `queryFn` | `features/security-audit/api/security-audit.queries.ts` | Query functions only fetch |
| `AUTH_COPY` mixes UI text and API message matching | `lib/session/flow.ts` | |
| `listGymHostnames()` makes one website request per organization row | `features/platform-website/api/websites.fetchers.ts` | |
