# Feature structure

How code is organized once the restructure is done, and the rules that keep it that way. The move happens in phases. `docs/restructure-map.md` says where every existing file goes and what has moved so far.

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
| `lib/` | Infrastructure: `api/` (clients, pagination, retry, `query-key-roots.ts`), `session/` (auth session, current user, permissions, navigation), formatting, CSV, dates, images, security headers | lib, constants, types |
| `hooks/` | Generic hooks (`use-retry-cooldown`) | lib, constants, types |
| `constants/` | `permissions`, `routes`, `navigation`, `api-messages`, `theme` | constants |
| `types/` | Types several layers share (payment method, plan limit, gym website host) | types |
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
- **Marketplace** is split into sub-features (`features/marketplace/catalog`, `…/payments`, …). Each has this same layout and its own `index.ts`, and is its own boundary.
- **Members** has three areas: `components/members/`, `components/memberships/` and `components/membership-products/`.

## Data access

Each layer has one job:

| Layer | Does | May import | Must not |
| --- | --- | --- | --- |
| Fetchers | One HTTP call each, through `apiClient` or `publicApiClient`, with `pageParams`/`parsePage` for lists. Returns typed data. | `lib/api/*`, feature types | React, TanStack Query, Next.js, UI, `"use client"` |
| Keys | Key factory on top of the root prefix from `lib/api/query-key-roots.ts` | `lib/api/query-key-roots`, feature types | React, TanStack Query, UI |
| Queries | Join keys and fetchers; set `staleTime`, `select`, `enabled` defaults | keys, fetchers | UI |
| Hooks | `useQuery` / `useInfiniteQuery` / `useMutation`. A mutation invalidates the keys it affects, including `["current-user"]` when the signed-in user changes. | queries, keys, the root registry | toasts, dialogs, navigation, their own 401 handling |
| Components | Render, call hooks, show toasts, close dialogs, show inline `role="alert"` errors | hooks, shared components, constants | `apiClient`, raw keys, `useQuery` with an inline function |

Fetchers, keys and query options work in server components and server code too, so they never carry `"use client"`.

**Query keys.** Values never change: `["members"]`, `["current-user"]`, `["organizations", id, "permissions", "audit", cursor]`, and so on. Invalidation relies on the prefix hierarchy, so a key may be defined in a new place, but its value stays the same.
- When one feature must refresh another feature's data (a membership change refreshing `["members"]`), it uses the root constant from `lib/api/query-key-roots.ts`. It doesn't import the other feature.
- Section 6 of `docs/restructure-map.md` lists every key and where it is invalidated.

**Pagination.**
- Lists send `limit=100`, through `pageParams`, and leave out the cursor on the first page.
- `parsePage` checks the response envelope.
- `useListCursor` keeps the cursor in the URL.
- Only dashboards and pickers call `collectPages`.

**Errors and retries.** These stay central in `providers/query-provider.tsx`. Hooks add no retry or 401 handling of their own.

**The current user.** `useCurrentUser`, `usePermissions`, the `CurrentUser` type and the `getCurrentUser` fetcher live in `lib/session/`, because almost every feature needs them. Sign-in, register, sign-out and the password screens live in `features/auth`.

### Hand-written write handlers (until the follow-up)

Many writes are `async` event handlers that call a fetcher directly and keep their own pending state. The restructure moves them unchanged. Until each feature's follow-up PR converts them to mutation hooks, a handler may import fetchers **from its own feature only**. `docs/restructure-map.md` section 7.2 marks each one as "mutation-hook follow-up". The follow-up keeps toast order and request count exactly as they are.

## Lint

`eslint.config.mjs` enforces the import rules with the built-in `no-restricted-imports`:
- shared layers can't import `features/` or `app/`;
- domain folders that haven't moved yet (`components/marketplace/`, `lib/marketplace/`) may import a moved feature through its `index.ts` only. The list shrinks each phase and goes in Phase 7;
- no deep imports into another feature, from `app/` or from a feature;
- only `app/` imports `features/shell`;
- components and pages can't import `apiClient` or `publicApiClient`;
- fetchers and keys can't import React, TanStack Query or Next.js;
- `api/` files can't import UI or the feature's own components;
- hooks can't import UI or `next/navigation`.

The per-feature rules are generated from the folders under `features/`, so a new feature is covered as soon as its folder exists. The rules report warnings during the move and become errors at the end of it (`BOUNDARY_SEVERITY`).

The rule can't see `vi.mock("…")` paths, dynamic `import()` or relative imports. The existing convention is `@/…` imports only, with no `../` traversal, and it still applies.
