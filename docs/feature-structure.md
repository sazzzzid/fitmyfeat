# Feature structure

How the code is organized, and the rules that keep it that way. `docs/restructure-map.md` records where every file came from. `docs/restructure-follow-ups.md` lists the work left after the restructure.

## Layers

```
app/  →  features/  →  components/ · lib/ · hooks/ · constants/ · types/ · providers/
```

Imports point only to the right.

| Folder | Holds | May import |
| --- | --- | --- |
| `app/` | Routes. Pages and layouts only compose feature components. | features (through `index.ts`), shared layers |
| `features/<name>/` | Everything about one business domain | its own files, other features through their `index.ts`, shared layers |
| `components/` | Domain-free UI: `ui/` (shadcn), `layout/`, `charts/` | lib, hooks, constants, types |
| `lib/` | Infrastructure: `api/` (clients, pagination, retry, `query-key-roots.ts`), `session/` (auth session, current user and its key, permissions, navigation), formatting, CSV, dates, images, password rules, security headers | lib, constants, types |
| `hooks/` | Generic hooks (`use-retry-cooldown`) | lib, constants, types |
| `constants/` | `permissions`, `routes`, `navigation`, `api-messages`, `theme` | constants |
| `types/` | Types several layers share (payment method, plan limit, gym website host, staff role) | types |
| `providers/` | `query-provider.tsx`: retry policy and `QueryCache.onError → handleQueryError` | lib |

**Rules:**
- `components/`, `lib/`, `hooks/`, `constants/`, `types/` and `providers/` never import `features/` or `app/`.
- A feature imports another feature only through its `index.ts`, and only when it can't be avoided. Before adding such an import, try to move the shared piece down into `components/` or `lib/`.
- `features/shell` (dashboard shell, sidebars, header, tab brand) is the one feature that imports several others. Only `app/` imports it.
- `index.ts` files list named exports. No `export *`.

## Inside a feature

```
features/<name>/
├── api/
│   ├── <name>.fetchers.ts   One async function per endpoint
│   ├── <name>.keys.ts       Query key factory
│   ├── <name>.queries.ts    queryOptions / infiniteQueryOptions
│   └── <name>.hooks.ts      useXxx query hooks and mutation hooks
├── components/              UI: foo.tsx, its pure logic in foo.ts, foo.test.ts beside them
│   ├── owner/  admin/       Only when the feature has both owner and admin screens
├── lib/                     Plain logic shared by api/ and components/ (filters, formatting), with tests
├── schemas/                 Zod form schemas (*-form-schema.ts)
├── types/                   One file per old types/ file
├── constants.ts             Labels and constants used only here
└── index.ts                 Public API, named exports only
```

- **Small features** may merge `queries.ts` into `hooks.ts`.
- **Marketplace** is split into sub-features: `shared`, `seller`, `inventory`, `activity`, `catalog`, `reservations`, `payments`, `pickups`, `support`, `addon` and `admin`, under `features/marketplace/`. Each has this same layout and its own `index.ts`, and is its own boundary. `features/marketplace/shared` holds what several sub-features use.
- **Members** has three areas: `components/members/`, `components/memberships/` and `components/membership-products/`.

## Data access

Each layer has one job:

| Layer | Does | May import | Must not |
| --- | --- | --- | --- |
| Fetchers | One HTTP call each, through `apiClient` or `publicApiClient`, with `pageParams`/`parsePage` for lists. Returns typed data. | `lib/api/*`, feature types | React, TanStack Query, Next.js, UI, `"use client"` |
| Keys | Key factory on top of the root prefix from `lib/api/query-key-roots.ts` | `lib/api/query-key-roots`, feature types | React, TanStack Query, UI |
| Queries | Join keys and fetchers; set `staleTime`, `select`, `enabled` defaults | keys, fetchers | UI |
| Hooks | `useQuery` / `useInfiniteQuery` / `useMutation`. A mutation invalidates the keys it affects, including `sessionKeys.currentUser` (`lib/session/session.keys.ts`) when the signed-in user changes. | queries, keys, the root registry | toasts, dialogs, navigation, their own 401 handling |
| Components | Render, call hooks, show toasts, close dialogs, show inline `role="alert"` errors | hooks, shared components, constants | `apiClient`, raw keys, `useQuery` with an inline function |

Fetchers, keys and query options work in server components and server code too, so they never carry `"use client"`.

**Query keys.** Values never change: `["members"]`, `["current-user"]`, `["organizations", id, "permissions", "audit", cursor]`, and so on. Invalidation relies on the prefix hierarchy, so a key may be defined in a new place, but its value stays the same.
- When one feature must refresh another feature's data (a membership change refreshing `["members"]`), it uses the root constant from `lib/api/query-key-roots.ts`. It doesn't import the other feature.
- A few indexes still export their keys for hand-written handlers in other features (`operationsKeys` and five marketplace sub-features). They go when those handlers become hooks; see `docs/restructure-follow-ups.md`.
- Section 6 of `docs/restructure-map.md` lists every key and where it is invalidated.

**Pagination.**
- Lists send `limit=100`, through `pageParams`, and leave out the cursor on the first page.
- `parsePage` checks the response envelope.
- `useListCursor` keeps the cursor in the URL.
- Only dashboards and pickers call `collectPages`.

**Errors and retries.** These stay central in `providers/query-provider.tsx`. Hooks add no retry or 401 handling of their own.

**The current user.** `useCurrentUser`, `usePermissions`, the `CurrentUser` type, the `getCurrentUser` fetcher and its key (`sessionKeys.currentUser`) live in `lib/session/`, because almost every feature needs them. Sign-in, register, sign-out and the password screens live in `features/auth`.

### Hand-written write handlers (until the follow-up)

Many writes are `async` event handlers that call a fetcher directly and keep their own pending state. The restructure moves them unchanged. Until each feature's follow-up PR converts them to mutation hooks, a handler may import fetchers **from its own feature only**. `docs/restructure-map.md` section 7.2 lists each one, and `docs/restructure-follow-ups.md` tracks the conversion. New writes use a mutation hook. The follow-up keeps toast order and request count exactly as they are.

## Lint

`eslint.config.mjs` enforces the import rules with the built-in `no-restricted-imports`:
- shared layers can't import `features/` or `app/`;
- no deep imports into another feature, from `app/` or from a feature;
- only `app/` imports `features/shell`;
- components and pages can't import `apiClient` or `publicApiClient`;
- fetchers and keys can't import React, TanStack Query or Next.js;
- `api/` files can't import UI or the feature's own components;
- hooks can't import UI or `next/navigation`.

The per-feature rules are generated from the folders under `features/`, so a new feature is covered as soon as its folder exists. A violation is an error (`BOUNDARY_SEVERITY`), so `pnpm lint` fails on it.

The rule can't see `vi.mock("…")` paths, dynamic `import()` or relative imports. The existing convention is `@/…` imports only, with no `../` traversal, and it still applies.

## Where does a new file go

| You are adding | It goes in |
| --- | --- |
| A route, page or layout | `app/`. It composes one feature component and holds no logic. |
| A call to a backend endpoint | `features/<name>/api/<name>.fetchers.ts` of the feature that owns the endpoint. One function, verb name. |
| A query key | `features/<name>/api/<name>.keys.ts`, built on a root from `lib/api/query-key-roots.ts`. Add a root only for a new top-level prefix. |
| Reading data in a component | Query options in `<name>.queries.ts` and a `useXxx` hook in `<name>.hooks.ts`. The component calls the hook. |
| A write | A mutation hook in `<name>.hooks.ts` that invalidates what the write changes. The component shows the toast and closes the dialog. |
| A screen or a piece of one | `features/<name>/components/`, with `owner/` and `admin/` only when the feature has both. Pure logic goes in `foo.ts` beside `foo.tsx`, tested in `foo.test.ts`. |
| A form schema | `features/<name>/schemas/<x>-form-schema.ts`. |
| An API type | `features/<name>/types/`. Only a type that lower layers or several features need goes in `types/`. |
| Logic used by both `api/` and `components/` of one feature | `features/<name>/lib/`. |
| A label or constant used by one feature | `features/<name>/constants.ts`. App-wide ones go in `constants/`. |
| Something another feature or `app/` needs | Export it, by name, from the owning feature's `index.ts`. Import it only through that file. |
| Domain-free UI | `components/ui/` (shadcn primitives), `components/layout/` or `components/charts/`. |
| HTTP, session or formatting infrastructure | `lib/`. |
| A generic React hook with no domain | `hooks/`. |
| A new business domain | A new `features/<name>/` with an `index.ts`. A new marketplace area is `features/marketplace/<sub>/`. Lint covers it as soon as the folder exists. |
| A test | Beside the file it tests. `*.test.ts` runs on node, `*.test.tsx` on jsdom. |

When two features need the same piece, move it down into `components/`, `lib/` or `types/` if it has no domain. If it does, the owning feature exports it from `index.ts`.
