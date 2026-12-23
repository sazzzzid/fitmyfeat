# Feature restructure: map

Status:
- Phases 0 and 1 are approved.
- Phase 2 (infrastructure) is done and waiting for review.
- Open questions are in section 2.3.

| Phase | Branch | State | Test files / cases |
| --- | --- | --- | --- |
| 0 Map | `restructure/phase-0-map` | approved | 102 / 753 (baseline) |
| 1 Scaffolding | `restructure/phase-1-scaffolding` | approved | 102 / 753 |
| 2 Infrastructure | `restructure/phase-2-infrastructure` | for review | 103 / 753 |

The tables in sections 4 to 9 are generated from the import graph of every tracked `.ts`/`.tsx` file, so they cover every file and every call site. Section 2 has the decisions, and section 3 lists where the original plan and the code disagree.

## 1. Baseline (commit `27c46c7`, 2026-12-23)

| Command | Result |
| --- | --- |
| `pnpm typecheck` | pass |
| `pnpm test` | pass: **102 files, 753 tests** |
| `pnpm lint` | pass, 0 warnings |
| `pnpm build` | pass |

Scale of the work:

| Item | Count | In this restructure |
| --- | --- | --- |
| Files in `components/`, `lib/`, `types/`, `hooks/` | 517 (20 of them `components/ui`, unchanged) | moved |
| Inline `useQuery` / `useInfiniteQuery` / `useQueries` in components | 215 in 124 files | become feature query hooks |
| Inline `queryFn` props passed to `PrivateBlobImage` | 5 | become query options (section 7.4) |
| Inline `useMutation` in components | 29 | move into hooks, invalidation order unchanged |
| API calls in hand-written handlers (no `useMutation`) | 236 in 80 files | **stay as they are**: mutation-hook follow-up (section 7.2) |
| Query key definitions in `lib/api/query-keys.ts` | 178, plus 14 inline literal keys | moved, values unchanged |

## 2. Decisions

### 2.1 Scope

- **Queries.** Only the inline queries become feature hooks: the 215 calls plus the 5 `PrivateBlobImage` props. Same keys, same functions.
- **Existing `useMutation` calls.** The 29 move into hooks without changing their invalidation order. Where a call shows a toast or resets state before invalidating, the hook leaves that order to the component.
- **Hand-written handlers.** The 236 write calls stay as they are, marked **mutation-hook follow-up** in section 7.2. During the restructure a handler may import fetchers **from its own feature only**. Section 7.2.1 lists the 3 calls that would cross a feature line.
- **The follow-up.** After Phase 7, one PR per feature, using the Q1 pattern: one mutation hook per endpoint, a composite hook for chained calls, and an exposed `invalidate` where order matters. Toast order and request count stay exactly as today.

### 2.2 Answers (2026-12-23)

| Question | Decision |
| --- | --- |
| Q1 mutation pattern | Accepted, for the follow-up only (2.1). |
| Q2 current user | `useCurrentUser`, `usePermissions`, `CurrentUser` and the `getCurrentUser` fetcher go to `lib/session/`. Sign-in, register, sign-out (`signOut`, `useLogout`) and the other auth screens stay in `features/auth`. |
| Q3 shell | `features/shell` holds `dashboard-shell`, `app-sidebar`, `mobile-sidebar`, `header` and `tab-brand`. It is the only feature that may import several other features, and only through their `index.ts`. Nothing except `app/` may import `features/shell`. The members helper `navigationFor` uses (`memberCapabilities`, `hasAnyMemberCapability`) moves to `lib/session/member-capabilities.ts`. |
| Q4 members | Memberships merge into `features/members`, with `components/members/` and `components/memberships/`. Membership products also has two-way imports with members (the membership dialogs load products; `products-list` uses `member-access`, `member-gym-blocked` and `member-query`), so by the stated rule it merges too, as `components/membership-products/`. |
| Q5 charts | `cashflow-chart` and `method-breakdown` go to `features/gym-finance`. Only `date-range-fields`, `date-range-picker` and `figure-list` go to `components/charts/`. |
| Q7 helpers moved down | Yes, all rows. |
| Q8 path parameters | Left as they are. The list is in section 10.1 for a follow-up. |
| Q11 lint | Built-in `no-restricted-imports`, no new dependency. |
| Q13 commits | One branch and one commit per phase, stacked: `restructure/phase-0-map`, `restructure/phase-1-scaffolding`, and so on. Commits never include the `docs/` or `.kiro/` deletions in the working tree. Nothing is pushed or merged without review. |
| Q6 flow and session | `flow.ts` and `session.ts` move whole into `lib/session/`. Splitting the auth UI copy (`AUTH_COPY`, `signInPath`) out of `lib/session` is a follow-up (10.2). |
| Q10 gates test | Split into one test file beside each gate. The case count stays at 753, and every phase reports both file and case counts. |
| Q12 types | A `types/` folder per feature, one file per old type file, exported through `index.ts`. |
| Phase 6 handlers | Reservations exports `useMarkReservationReady` and `useCancelReservation`, thin mutation hooks with no invalidation inside. The three handlers keep their own invalidation. |
| Accepted additions | The 5 `PrivateBlobImage` queries (220 queries in total), `admin-dashboard-panel` in `components/layout/`, and the test-file exemption for `apiClient`. |
| `lib/api/dashboard.ts` | Splits into admin-dashboard (`getDashboard`, `getDashboardActivity`) and operations (`getDashboardOperations`) only. `types/dashboard.ts` splits the same way. |
| `session-bounce`, `cookie-site` | (a): move both to `lib/session/` at the start of Phase 3 and change only the import line in `proxy.ts` and `instrumentation.ts`. Remove `lib/auth/` once it is empty. |
| `features/auth`, `features/shell` | Agreed: `features/auth` first in Phase 4, `features/shell` last in Phase 4. |
| Checks | From Phase 3, typecheck, test, lint and build run on each commit from a clean checkout (a separate git worktree), not on the working tree. |
| Deferred items | Keep a running list in this map (2.5) and tick each item off when it is resolved. |
| Phase 3 review | Approved, pending a manual check of the members screens. The 4 mutation hooks await invalidation before the screen's callback, as the originals did. Accepted: the transitional import block, `lib/` inside features, the partial mock, the `memberPagesQuery` name and the `collectMemberPages(undefined)` call. |
| Phase 4 commits | One commit per feature on the phase branch, auth first and shell last. Each passes all four checks on a clean checkout. The report gives files moved, queries converted, mutations converted and test file/case counts per feature. |
| Phase 7 docs | Restore and update `docs/ARCHITECTURE.md` and `.kiro/steering/frontend-rules.md`. |
| Phase 4 review | Approved. `types/staff-role.ts` is intentionally shared: the session types and staff both use `StaffTitle` and `RoleTemplateName`, so it stays in `types/`. `types/platform-finance.ts` is interim and moves into `features/platform-finance` in Phase 5. All other deviations accepted. |
| Rebase before Phase 5 | `main` had no new commits since the Phase 0 branch point (`27c46c7`), so the stack was not rebased. |
| Phase 5 commits | Same rules as Phase 4: one commit per feature, organizations first, the same per-feature table. The platform-finance commit clears the four deferred finance items and moves `types/platform-finance.ts`. |
| Phase 5 review | Approved, all deviations accepted. The two security-audit queries with a side effect go on the follow-up list (10.2). |
| Phase 6 rules | Record every request the catalog wrappers send in a test before the duplicate merge; the same test must pass after it. The manual UPI flow keeps its request order and `idempotencyKey` handling; any line changed beyond import paths is called out. At the end: 0 inline queries (the 5 `PrivateBlobImage` ones included), an empty transitional lint list, and no `components/marketplace/` or `lib/marketplace/`. `main` had no new commits before Phase 6. |

One small follow-on of these decisions: `components/admin/admin-dashboard-panel.tsx` has no domain imports and is used by admin-dashboard and operations. Following the plan's "prefer moving the shared piece down", it goes to `components/layout/`.

### 2.3 Still open

Nothing.

### 2.4 Progress

**Phase 2 (infrastructure)**
- **Moved to `lib/session/`:**
  - `flow`, `session`, `session-expiry`, `unauthorized`, `server-session`, `token` and `navigation`, with their tests;
  - `types/auth.ts`, as `types.ts`;
  - `use-permissions.ts`;
  - `member-capabilities` (the `navigationFor` part);
  - two new files with code cut from their old modules: `use-current-user.ts` (`useCurrentUser`) and `session.fetchers.ts` (`getCurrentUser`).
- **`lib/`:**
  - `password-rules` (with its test) → `lib/password-rules.ts`;
  - `gym-identity` (with its test) → `lib/gym-identity.ts`;
  - `rate-limit` → `lib/api/rate-limit.ts`;
  - the rupee helpers → `lib/format.ts`. Their test cases stay in `plan-form-schema.test.ts`, because they use the schema's `MAX_INT`.
- **`components/layout/`:** `gym-logo-tile`, `dashboard-card`, `admin-dashboard-panel`.
- **`components/charts/`:** `date-range-fields`, `date-range-picker`, `figure-list`.
- **Query keys.** `lib/api/query-key-roots.ts` holds the 38 roots, and `lib/api/query-keys.ts` builds every key on them. All 178 keys, factories included, evaluate to the same values as at the baseline. The check script compares against a JSON snapshot taken before the change.
- **Mocks.** Four tests that stubbed `getCurrentUser` through `@/lib/api/auth` also mock `@/lib/session/session.fetchers` now, with the same stub.
- **Left in place:**
  - `lib/auth/session-bounce.ts` and `cookie-site.ts` (moved in Phase 3);
  - `components/layout/dashboard-shell.tsx`, which still imports auth and gym code until `features/shell`;
  - the `MemberListFilter` type import in `lib/api/query-keys.ts`, which goes away when the member keys move in Phase 3.

**Phase 3 (members pilot)**
- **`lib/auth/` removed.** `session-bounce.ts`, `cookie-site.ts` and `cookie-site.test.ts` moved to `lib/session/`. In `proxy.ts` and `instrumentation.ts` only the import line changed. Three comments that named `lib/auth/unauthorized.ts` now name `lib/session/unauthorized.ts` (`app/page.tsx`, `dashboard-shell.tsx`, `lib/api/client.ts`); nothing else in them changed.
- **Gates test split.** `components/owner/gates.test.tsx` tested five gates, not four. It is now five files with the same 19 cases: `features/members/components/members/members-gate.test.tsx` (4, the `git mv` target), and `staff-gate`, `gym-finance-gate`, `communication-gate` and `active-gym-setup-gate` tests (3, 4, 4 and 4) beside their gates in `components/owner/` until those features move.
- **53 files moved** into `features/members/` with `git mv`:
  - `api/`: `members.fetchers.ts`, `membership-products.fetchers.ts`, `membership-records.fetchers.ts`;
  - `components/members/` (24), `components/memberships/` (10), `components/membership-products/` (4);
  - `lib/`: `member-filter` and `member-contact`, with their tests;
  - `schemas/` (6) and `types/` (`member.ts`, `membership-product.ts`).
- **New files:**
  - `api/memberships.fetchers.ts`, cut from the members fetchers: assign, renew, switch, freeze, unfreeze, leave and restore;
  - `types/payment.ts` (shared): `PAYMENT_METHODS` and `PaymentMethod`, cut from the member types because gym-finance uses them too;
  - `api/members.keys.ts`: the 11 member keys, cut from `lib/api/query-keys.ts` unchanged. The snapshot of all 178 keys still matches the baseline;
  - `api/members.queries.ts` (11 query options), `api/members.hooks.ts` (11 query hooks, 4 mutation hooks) and `index.ts`.
- **Queries converted (21).** 13 inside members, and 8 outside that read member data: `useMemberList` and `useMemberSummary` (moved out of `dashboard-queries.ts`), `send-message-form`, `support-members`, `website-content-editor` and the three marketplace member pickers. Keys, `enabled` conditions and fetcher calls are the same as before. 194 of the 215 inline queries remain.
- **Mutations moved (4 of 29).** `useSellMembership` (assign and switch), `useMembershipAction`, `useActivateProduct` and `useDeactivateProduct`. Each hook invalidates first and then calls the screen's `onSuccess`, so the order is the same: invalidate, then the screen's callback, toast and close.
- **Imports.** App pages and legacy folders import `@/features/members` (index.ts) only. No file outside the feature imports a deep members path.
- **One test mock** became partial (`importOriginal`): `assign-membership-dialog.test.tsx` mocks `memberships.fetchers`, and the hooks module now reads the other membership actions when it loads.
- **Counts.** 107 test files, 753 cases, as before.

**Phase 4 (owner features)**, one commit per feature:

| Feature | Files moved | Queries converted | Mutations moved | Test files / cases | Notes |
| --- | --- | --- | --- | --- | --- |
| auth | 12 | 0 | 0 | 107 / 753 | `useLogout` → `api/auth.hooks.ts`. The write handlers stay for the follow-up. The four shell files in `components/layout/` join the transitional lint list because `dashboard-shell` uses `useLogout`. |
| leads | 7 | 4 | 0 | 107 / 753 | `submitWebsiteEnquiry` and `submitWebsiteTrial` stay in `leads.fetchers.ts` (exported through the index for `components/public`) until gym-website moves and takes them. |
| attendance | 8 | 5 | 0 | 107 / 753 | `utcToday` and `isUtcDay` are exported for leads and other screens. |
| staff | 14 | 7 (into 4 hooks) | 2 | 107 / 753 | Includes the admin role-template screen. `StaffTitle` and `RoleTemplateName` moved down to `types/staff-role.ts` (the session types use them), and the staff types re-export them. 3 outside screens (leads, website editor, support boards) use the staff hooks. |
| gym-setup | 24 | 16 (into 4 hooks; 11 outside the feature) | 3 | 107 / 753 | The cache-writing mutations (`setQueryData`) keep their `async`/sync `onSuccess` as before. The two marketplace configuration queries keep their own `retry`, so they use a separate hook, `useOptionalGymConfiguration`. `OwnerProfile` still comes from `types/owner.ts` (users, Phase 5). |
| gym-finance | 28 | 12 (into 10 hooks, plus the old `useOutstanding` hook moved in) | 0 | 107 / 753 | `components/finance/` is gone. `dashboard-model` went to `features/gym-finance/lib/` (pure logic the query options need, as in members). `FINANCE_STALE_TIME` and `RECENT_LIMIT` went to `constants.ts`. The platform types moved down to `types/platform-finance.ts` (query keys use `ChargeStatus`). The platform fetchers and `chargeStatusLabel` stay here for the admin screens, and their 5 queries stay inline, until platform-finance (Phase 5). A members handler invalidates `["gym-finance"]` through the root constant. |
| communications | 21 | 7 (into 4 hooks; 1 in members) | 4 | 107 / 753 | Owner and admin screens, plus `components/communications/labels.ts` as `constants.ts`. `components/communications/` is gone. The automations save calls the screen callback before it awaits the refresh, as before. The send-message hook is shared by the send form and the members reminder dialog. |
| marketing | 10 | 6 (into 5 hooks) | 0 | 107 / 753 | Its writes are hand-written handlers (follow-up). |
| member-support | 8 | 5 (into 5 hooks) | 0 | 107 / 753 | Its writes are hand-written handlers (follow-up). |
| gym-website | 15 | 3 (into 3 hooks) | 0 | 107 / 753 | Owner website screens, the public gym site (`components/public/` is gone) and `gym-site-link` from `components/layout/`. The public enquiry and trial fetchers moved from leads into `api/public-website.fetchers.ts`. The public forms still use the lead-form helpers through the leads index. |
| subscriptions | 24 | 9 (into 6 hooks; 4 in admin organization and dashboard screens) | 6 | 107 / 753 | Owner and admin screens, plans and subscriptions, and `subscription-status-text` from `components/layout/`. `PlanLimit` moved down to `types/plan-limit.ts` (Q7; `lib/format.ts` uses it). `subscription-actions` went to `lib/` (the query options use `SubscriptionFilter`). The `organizationSubscriptions` key moved here with its hook. The admin dashboard refetches through the `["subscriptions"]` root constant. |
| reports | 3 | 1 | 0 | 107 / 753 | |
| audit-log | 5 | 2 (1 in the admin dashboard) | 0 | 107 / 753 | `AuditScope` came with the list key, so `query-keys.ts` no longer imports it. A staff handler and the admin dashboard refresh `["audit-log"]` through the root constant. |
| owner-dashboard | 14 | 1 | 0 | 107 / 753 | `useMembershipPayments` moved from `dashboard-queries.ts` into `api/owner-dashboard.hooks.ts`. It wraps the gym-finance hook. Leads and attendance refresh `["gym-overview"]` through the root constant. |
| shell | 6 | 0 | 0 | 107 / 753 | `dashboard-shell`, `app-sidebar`, `mobile-sidebar`, `header` and `tab-brand` from `components/layout/` (Q3). Only `app/` imports it (checked by lint). `components/owner/` is now empty and gone. |


**Phase 5 (admin features)**, one commit per feature:

| Feature | Files moved | Queries converted | Mutations moved | Test files / cases | Notes |
| --- | --- | --- | --- | --- | --- |
| organizations | 14 | 7 (into 7 hooks; 1 in the support gym picker) | 6 (2 here, 4 in subscriptions) | 107 / 753 | `organization-actions` went to `lib/` (the list query options use `ALL_ORGANIZATIONS`). The entitlement panel uses 4 new subscriptions hooks (`useAssignOrganizationPlan`, `useChangeOrganizationPlan`, `useSuspendOrganizationPlan`, `useResumeOrganizationPlan`). Each calls the screen callback first and then awaits the refresh, as before. So the subscriptions index no longer exports those fetchers or `subscriptionKeys`. The gym-feature switch keeps its optimistic update and rollback in `useUpdateGymFeaturePermission`. Verification writes the profile and refreshes the lists without waiting, then toasts, as before. The `organizationWebsite` key stays in `query-keys.ts` for platform-website. `lib/api/websites.ts` uses `listOrganizations` through the index and is on the transitional lint list until platform-website moves. |
| saas-onboarding | 5 | 2 (into 2 hooks) | 0 | 107 / 753 | The Reload button still invalidates the literal `["saas-onboarding"]` prefix (a handler, left for the follow-up). |
| users | 15 (14 here, 1 to gym-setup) | 6 (into 6 hooks) | 2 | 107 / 753 | `types/owner.ts` (`OwnerProfile`) went to `features/gym-setup/types/`, not users as planned: only gym-setup's owner-profile fetcher and hook use it, so gym-setup does not import users. `useUpdateUserRole` keeps the role dialog's order: await the user lists, the parent's `onSaved`, await the signed-in user when the change affects them, then toast and close. Verification writes the profile and refreshes the lists without waiting, then toasts. The role dialog's roles query waits for access-control. |
| access-control | 9 | 5 (into 4 hooks; 1 in the users role dialog) | 0 | 107 / 753 | Role and permission-group writes are hand-written handlers (follow-up). `auditDetailText` is exported through the index for the security audit log and support screens. |
| platform-finance | 10 | 5 (into 4 hooks) | 3 (1 in the subscriptions fail dialog) | 107 / 753 | Clears the four deferred finance items (2.5). The platform fetchers came out of `gym-finance.fetchers.ts` into `api/platform-finance.fetchers.ts`, and `chargeStatusLabel` out of `gym-finance/constants.ts` into `constants.ts`. The gym-finance index no longer exports them. `types/platform-finance.ts` moved into `types/`, and the 5 platform keys into `platform-finance.keys.ts`, so `query-keys.ts` no longer imports a type. `finance-model` went to `lib/` (the query options use `ALL_GYMS` and `ChargeFilter`). `useMarkSubscriptionFailed` refreshes `["subscriptions"]` through the root constant, then platform finance, then toasts, as before. |
| platform-website | 7 | 5 (into 4 hooks) | 0 | 107 / 753 | `types/website.ts` split as planned (Q7), with one difference. `GymWebsite` and `DnsRecord` went down to `types/gym-website-host.ts`, and so did `WebsiteTemplate` and `WebsiteTemplateList`, because the owner website screens read templates from their own `/gyms/me/website/templates` endpoint. The `git mv` target keeps only `WebsiteSettings` and `WebsiteSettingsUpdate`. The 5 website keys moved, `organizationWebsite` included. `lib/api/websites.ts` is off the transitional lint list. Its writes are hand-written handlers (follow-up). gym-website uses `customDomainValue` and `sslLabel` through this index (the planned edge in section 8). |
| platform-support | 9 | 9 (into 9 hooks) | 0 | 107 / 753 | The hooks are named `useSupport…` so they don't read like the member-support or saas-onboarding hooks. The tickets hook takes the filter object the screen already computes, so the request params are unchanged. The ticket and publishing writes are hand-written handlers (follow-up). They still invalidate literal `["support", "tickets"]` prefixes. |
| platform-settings | 5 | 1 | 0 | 107 / 753 | The save is a hand-written handler (follow-up). |
| operations | 3 | 1 | 0 | 107 / 753 | First half of the `dashboard.ts` split (2.2). `getDashboardOperations` came out of `lib/api/dashboard.ts` into `api/operations.fetchers.ts`, and the four `Operations*` types out of `types/dashboard.ts` into `types/operations.ts`. The rest moves with admin-dashboard. The `dashboardOperations` key moved to `operations.keys.ts`. The organization lifecycle handler still refreshes it, so the index exports `operationsKeys` until the handler follow-up gives it a hook. |
| technical-operations | 6 | 9 (into 8 hooks) | 0 | 107 / 753 | `REFRESH_MS` (15 s, the monitoring refetch interval) moved from the monitoring component to `constants.ts` so the query options can use it, as `FINANCE_STALE_TIME` did. The backups query is used with and without `enabled`, so its hook defaults `enabled` to `true`. The record and log writes are hand-written handlers (follow-up). |
| security-audit | 6 | 8 (into 8 hooks) | 0 | 107 / 753 | Two queries (account logins and organization activity) refresh the data-access list inside their `queryFn`. Their query options take the `QueryClient`, and their hooks get it with `useQueryClient()`, the same client the screen used. The session writes are hand-written handlers (follow-up). One still invalidates the literal `["security-audit", "logs"]` prefix. |
| admin-dashboard | 7 | 2 (into 2 hooks) | 0 | 107 / 753 | Second half of the `dashboard.ts` split. `lib/api/dashboard.ts` (now `getDashboard` and `getDashboardActivity` only) and `types/dashboard.ts` (`PlatformStats`, `DashboardActivity`) moved with `git mv`. The 2 dashboard keys moved to `admin-dashboard.keys.ts`. The organization activate handler refreshes `["dashboard"]` through the root constant. `components/admin/` is now empty and gone, and has left the transitional lint list. |

**Phase 6 (marketplace)**, one commit per sub-feature:

| Sub-feature | Files moved | Queries converted | Mutations moved | Test files / cases | Notes |
| --- | --- | --- | --- | --- | --- |
| catalog requests (before the merge) | 0 | 0 | 0 | 108 / 756 | New test `lib/api/marketplace-catalog.requests.test.ts` (3 cases, asked for in the Phase 6 rules). It records each owner product request at the adapter, after the client interceptors: method, URL, query, body, headers and `withCredentials`, with the CSRF header off and on. It checks the kept wrappers against the recorded requests, and checks that the 3 unused duplicates send exactly the same ones. The test count rises from 753 to 756. |
| marketplace/shared | 11 | 4 (into 1 hook; 3 in catalog, payments and reservations screens) | 0 | 108 / 756 | `getGymMarketplace` came out of `lib/api/marketplace.ts` into `api/shared.fetchers.ts`. The marketplace types went to `types/marketplace.ts` (Q12: a `types/` folder, not the planned `types.ts`; the same for every sub-feature). The `gymMarketplace` prefix key moved to `shared.keys.ts`. The unmoved `lib/api/marketplace*.ts` and `types/marketplace-*.ts` files joined the transitional lint list until their sub-features move. UPI flow: `payment-detail`'s status gate query became `useGymMarketplace()` (same key and fetcher). No write changed. |
| marketplace/seller | 7 | 5 (into 2 hooks; 3 in catalog, support and reservations screens) | 0 | 108 / 756 | The seller fetchers also hold the reservation QR and payment-proof image fetchers. Until the `PrivateBlobImage` switch (support commit), the index exports those three image fetchers for the payment screens. The profile writes are hand-written handlers (follow-up). |
| marketplace/inventory | 5 | 4 (into 2 hooks; 2 in catalog and reservations screens) | 0 | 108 / 756 | Five handlers in other sub-features refresh the inventory key, so the index exports `inventoryKeys` (handler follow-up). UPI flow: in `payment-detail` and `counter-desk` one invalidation each now reads `inventoryKeys.inventory`. The value and its position in the sequence are unchanged. |
| marketplace/activity | 7 | 4 (into 4 hooks) | 0 | 108 / 756 | The audit and notification hooks take the owner/admin `scope` and pick key and fetcher as the screens did. The notification read is a hand-written handler (follow-up). |
| marketplace/catalog | 11 (with the request test) | 9 (into 6 hooks; 3 in support and reservations screens) | 0 | 108 / 756 | **Duplicate merge.** `createGymMarketplaceProduct`, `updateGymMarketplaceProduct` and `publishGymMarketplaceProduct` (no callers) were deleted from `lib/api/marketplace.ts`. The category and gym product/category fetchers moved from there into `catalog.fetchers.ts`. The request test moved with the fetchers. Its first two cases are unchanged and pass. The third now compares the kept wrappers with the requests the duplicates sent at `3eb7e72`, recorded as a literal: identical, with the CSRF header off and on. Endpoint check (5.3): 409 calls with 3 repeated method+path pairs before, 406 calls with 0 repeated after (111 distinct marketplace endpoints, each wrapped once). The catalog writes are hand-written handlers (follow-up). |
| marketplace/reservations | 4 | 6 (into 2 hooks; 5 in support, payments and pickups screens) | 2 thin hooks (Phase 0 decision) | 108 / 756 | `getGymMarketplaceReservations` and `cancelGymMarketplaceReservation` came out of `lib/api/marketplace.ts`. `useMarkReservationReady` and `useCancelReservation` have no invalidation inside. `payment-detail` and `counter-desk` call `.mutateAsync(reservationId)` in their existing handlers, keeping their own pending state, toast and refresh order. There are no mutation defaults or mutation-cache handlers, so it is one request with no retry, as before. `product-reservations` (this feature) keeps calling the fetchers from its handler (follow-up). UPI flow: see the notes (2.6). |
| marketplace/payments | 10 | 4 (into 4 hooks) | 0 | 108 / 756 | Keys exported as `marketplacePaymentKeys`: `upi-payment-form` already has a local idempotency-key `Map` named `paymentKeys`. `payments.fetchers.ts` and `manual-upi.ts` changed only in their import lines. In `upi-payment-form` and `payment-detail` only imports, the key object name in the invalidations (same values, same order) and the verification read (now `usePaymentVerification`, same key, fetcher and `enabled`) changed. The admin proof image still passes `queryKey`/`queryFn` to `PrivateBlobImage` until the support commit. UPI flow: see the notes (2.6). |
| marketplace/pickups | 7 | 4 (into 4 hooks) | 0 | 108 / 756 | `pickups.fetchers.ts`, `counter.ts` and `counter-receipt` changed only in their import lines. The receipt query keeps `retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404)` in `pickupReceiptQuery`. The search query keeps the `?? ""` fallbacks and its in-`queryFn` validation. The counter desk's stored idempotency keys and its balance, adjustment and handover calls are unchanged; only the 2 key names in `refresh()` changed (same values, same order). UPI flow: see the notes (2.6). |
| marketplace/support | 12 | 6 (into 5 hooks) + the 5 `PrivateBlobImage` props | 0 | 108 / 756 | `cancellation-detail` and `cancellations` read the same list, so both use `useCancellations(status, enabled = true)`; the detail passes `""` and `cancellationId.length > 0`, as before. The unused `reconciliations` key moved here with the other `gym-marketplace` support keys. **`PrivateBlobImage`** now takes `query` (a feature's query options) and spreads it before its own `retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404)`, so every image keeps that rule. The 5 callers: `sellerQrQuery`, `reservationUpiQrQuery`, `paymentProofQuery` (seller), `adminPaymentProofQuery` (payments) and `requestImageQuery` (support). `reservationUpiQr` and `paymentProof` moved, unchanged, into `sellerKeys`. The seller index no longer exports fetchers or `sellerKeys`. UPI flow: see the notes (2.6). |
| marketplace/addon | 10 | 4 (into 4 hooks) | 0 | 108 / 756 | The admin and owner catalog reads keep `retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404)` in their query options. The `setQueryData` writes after create, update, request and trial use `addonKeys` (same values). `admin-gym-addon` also reads the gym list, whose fetcher is still in `lib/api/marketplace.ts`; it moves to the admin hook in the next commit. |
| marketplace/admin | 4 (`lib/api/marketplace.ts` is what is left of it) | 5 (into 3 hooks; 1 in the add-on screen) | 0 | 108 / 756 | `admin.fetchers.ts` is the rest of `lib/api/marketplace.ts` (settings, gyms, history), unchanged. The keys are `marketplaceAdminKeys`, with the `marketplace` prefix entry; `admin-categories` (catalog) refreshes that prefix through `queryKeyRoots.marketplace` (same value). The admin index exports `marketplaceAdminKeys` only because the `admin-gym-addon` handler refreshes the gym list. **End of Phase 6:** `components/marketplace/`, `lib/marketplace/`, `lib/api/marketplace*.ts` and `types/marketplace-*.ts` are gone, and both transitional lint lists are empty. ESLint refuses a block with no files, so an empty list now adds no block. `lib/api/query-keys.ts` holds only `currentUser` (Phase 7, 2.5). |

**Phase 7 (cleanup)**, one commit per checklist item:

| Step | Files moved | Queries converted | Mutations moved | Test files / cases | Notes |
| --- | --- | --- | --- | --- | --- |
| currentUser key | 1 (`lib/api/query-keys.ts` → `lib/session/session.keys.ts`) | 0 | 0 | 108 / 756 | The last entry, `currentUser` (`queryKeyRoots.currentUser`), moved with git mv to `lib/session`, next to its reader `useCurrentUser`, as `sessionKeys`. Same value. The 5 features that write or refresh it (auth, users, members, access-control) import it from there. `lib/api/query-keys.ts` is gone. |
| lint at error | 0 | 0 | 0 | 108 / 756 | The transitional block (`LEGACY_UI`, `LEGACY_LOGIC`, `LEGACY` and its two guarded blocks) is gone, and `BOUNDARY_SEVERITY` is `"error"`. `pnpm lint` reports 0 violations. The 54 lint cases now expect error severity. |
<!-- phase7-rows -->

### 2.5 Deferred items

- [x] `useLogout` moved to `features/auth/api/auth.hooks.ts` (Phase 4, auth).
- [x] Split `gates.test.tsx` (Phase 3).
- [x] `dashboard-shell` moved with `features/shell` (Phase 4, last). It imports auth and gym-setup through their index files.
- [x] `MemberListFilter` type import in `lib/api/query-keys.ts`. It went when the member keys moved (Phase 3).
- [x] `lib/auth/session-bounce.ts` and `cookie-site.ts` (Phase 3).
- [x] `members-gate` (`getMyGym`) and `member-profile` `Transfer` (`getGymConfiguration`) now use the gym-setup hooks (gym-setup).
- [x] `remind-member-dialog`: `getMessageTemplates` now uses the communications hook (communications).
- [x] `remind-member-dialog`'s `sendGymMessage` mutation now uses `useSendGymMessage` (communications).
- [x] The transitional lint lists (2.6) are empty. `components/admin` left in Phase 5 (admin-dashboard, last), `lib/api/websites.ts` was on it from organizations until platform-website, and Phase 6 (marketplace/admin, last) removed `components/marketplace`, `lib/marketplace` and the marketplace fetchers and types.

- [x] `lead-detail`: the `getStaff` query now uses the staff hooks (staff).
- [x] gym-website: `submitWebsiteEnquiry` and `submitWebsiteTrial` cut out of `leads.fetchers.ts` into `features/gym-website/api/public-website.fetchers.ts`.

- [x] platform-finance (Phase 5): the platform fetchers are cut out of `gym-finance.fetchers.ts` into `platform-finance.fetchers.ts`, `chargeStatusLabel` out of `gym-finance/constants.ts` into `platform-finance/constants.ts`, and the 5 inline platform queries use 4 platform-finance hooks.

- [x] platform-finance (Phase 5): `types/platform-finance.ts` moved into `features/platform-finance/types/`. `lib/api/query-keys.ts` no longer imports it, because the platform keys moved with it.

- [x] platform-finance (Phase 5): the mark-failed mutation in `fail-subscription-dialog` now uses `useMarkSubscriptionFailed` from the platform-finance index.

- [ ] Handler follow-up: the operations index exports `operationsKeys` only because the organization lifecycle handler (`organization-dialogs`) refreshes `dashboardOperations`. Drop the export when that handler becomes a hook.
- [ ] Handler follow-up: the marketplace shared, inventory, catalog, reservations and admin indexes export their keys (`marketplaceSharedKeys`, `inventoryKeys`, `catalogKeys`, `reservationKeys`, `marketplaceAdminKeys`) only for handlers in other sub-features that refresh or write those caches. Drop each export when those handlers become hooks.

**Phase 7 checklist**
- [x] Remove the transitional import block from `eslint.config.mjs` and set `BOUNDARY_SEVERITY` to `"error"` (Phase 7). 0 violations.
- [x] `lib/api/query-keys.ts` held only `currentUser` (`queryKeyRoots.currentUser`), read by `lib/session` and written or refreshed by auth, users, members and access-control. It moved to `lib/session/session.keys.ts` with the same value, and the file is gone (Phase 7).
- [ ] Restore and update `docs/ARCHITECTURE.md` and `.kiro/steering/frontend-rules.md` with the new structure.

### 2.6 Pilot notes: where the pattern did not fit

- **A `lib/` folder inside a feature.** `member-filter` and `member-contact` are plain logic used by keys, hooks and components. They are not components, schemas or types, so they sit in `features/members/lib/`. The feature layout in `docs/feature-structure.md` should allow `lib/` for this.
- **Outside queries converted early.** Eight screens in other features read member data. Converting them now, to members hooks with the same keys, means no fetcher crosses a feature boundary. The alternative was letting them import members fetchers until their own phase.
- **Legacy folders and the boundary rule.** Domain code that has not moved yet (for example `components/owner/`) must use members. Under the Phase 1 rule it could not import `features/` at all. A new lint block lets those folders import a feature through its `index.ts` only. They still can't use deep paths, `features/shell` or `app/`.
- **Handlers still use keys.** The handlers kept for the mutation-hook follow-up still call `queryClient.invalidateQueries` with `memberKeys` from the components. The layering table says components don't use raw keys. That becomes true when the follow-up converts them.
- **Manual UPI flow (Phase 6).** Request order and `idempotencyKey` handling are unchanged. Beyond import paths, the lines changed in the flow are:
  - key object names in the cache refreshes after each step (`reservationKeys`, `inventoryKeys`, `marketplacePaymentKeys`, `pickupKeys` instead of `queryKeys`), with the same values in the same order;
  - the reads (gate, reservation, verification, counter, receipt) now go through hooks with the same key, fetcher, `enabled` and retry;
  - "Mark ready" and "Cancel reservation" go through `useMarkReservationReady` and `useCancelReservation` with `mutateAsync`, one request with no retry, inside the same handlers;
  - the upi-qr and payment-proof images pass `query` to `PrivateBlobImage`, which keeps its own retry rule.

  None of the writes changed (`submitManualUpiPayment` JSON and multipart, verify, reject, notes, reconciliation, balance payment, adjustment, handover). Neither did `manual-upi.ts`, the stored idempotency keys, or the local `paymentKeys` map in `upi-payment-form`.
- **Name clash.** `memberListQuery` already exists as the Members URL query-string helper, so the infinite query options are named `memberPagesQuery`, and the hook `useMemberListPages`.

## 3. Where the plan and the code disagree

- **`lib/api/dashboard.ts` has no owner endpoints.** It splits into admin-dashboard and operations only (2.2). The owner dashboard reads members, gym finance and `gym-overview`, through members' and gym-finance's `index.ts`. `useMemberList`, `useMemberSummary` and `useMembershipPayments` already exist in `owner/dashboard-queries.ts`.
- **Marketplace duplicates.** `createGymMarketplaceProduct`, `updateGymMarketplaceProduct` and `publishGymMarketplaceProduct` in `lib/api/marketplace.ts` have **no callers**. Every caller uses `createCatalogProduct`, `updateCatalogProduct` and `publishCatalogProduct` from `marketplace-catalog.ts`, all in `owner-products.tsx`. So the merge deletes the three unused wrappers and their narrower body type `{ name, categoryId }`. No request changes.
- **`types/finance.ts` mixes platform and gym types**, like `lib/api/finance.ts`, and splits the same way (5.4).
- **`components/finance/labels.ts` mixes both finance areas.** Platform finance uses only `chargeStatusLabel` (`finance-toolbar`, `platform-payments`). Everything else (`incomeActionLabel`, `paymentMethodLabel`, `ledgerKindLabel`, `gymTitle`) is gym finance. The file becomes `features/gym-finance/constants.ts`, and `chargeStatusLabel` splits out to `features/platform-finance/constants.ts`.
- **Keys under another domain's prefix.** These stay as they are, but they are why the roots stay central:
  - `["members", "reservation-picker"]` belongs to marketplace reservations, and every member invalidation refreshes it.
  - `["organizations", id, "website"]` belongs to platform-website.
  - `["dashboard", "operations"]` belongs to operations.
  - `["operations", …]` belongs to technical-operations.
  - `["users", "owners", …]` belongs to users (owners).
  - `["members", "collected", …]` and `["gym-finance", "income"]` are shared by the owner dashboard and the members and finance pages.
- **14 inline literal keys** in components bypass `queryKeys` (7.3). They become key factory entries with the same values.
- **`MemberQueryResult`** (`owner/member-query.tsx`) is used by attendance, leads, reports and member-support. It's exported from members' `index.ts`.
- **`lib/api/marketplace-support.ts`** imports `CatalogWrite` from `components/marketplace/catalog-form.ts`, and the `lib/marketplace/*` files import `plan-form-schema` (Q7). Both resolve once each file moves to its sub-feature and Q7 is applied.
## 4. Per-file map

Every file that was in `components/`, `lib/`, `types/` and `hooks/` at the baseline commit, by its baseline path. **Moved** says which phase has moved it. Tests move with the file they test. A note with **SPLIT** means some exports go elsewhere (section 5). **Qn** points to the decision in section 2.2 that set the destination; the original plan's destination is in brackets.

### 4.1 `components/owner` (153 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `active-gym-setup-gate.tsx` | `features/gym-setup/components/active-gym-setup-gate.tsx` | Phase 4 |  |
| `assign-membership-dialog.test.tsx` | `features/members/components/memberships/assign-membership-dialog.test.tsx` | Phase 3 | Q4 (plan: features/memberships) |
| `assign-membership-dialog.tsx` | `features/members/components/memberships/assign-membership-dialog.tsx` | Phase 3 | Q4 (plan: features/memberships) |
| `attendance-desk.tsx` | `features/attendance/components/attendance-desk.tsx` | Phase 4 |  |
| `attendance-form.test.ts` | `features/attendance/components/attendance-form.test.ts` | Phase 4 |  |
| `attendance-form.ts` | `features/attendance/components/attendance-form.ts` | Phase 4 |  |
| `attendance-qr.tsx` | `features/attendance/components/attendance-qr.tsx` | Phase 4 |  |
| `attendance-reports.tsx` | `features/attendance/components/attendance-reports.tsx` | Phase 4 |  |
| `attendance-view.tsx` | `features/attendance/components/attendance-view.tsx` | Phase 4 |  |
| `automation-changes.test.ts` | `features/communications/components/owner/automation-changes.test.ts` | Phase 4 |  |
| `automation-changes.ts` | `features/communications/components/owner/automation-changes.ts` | Phase 4 |  |
| `automations-panel.tsx` | `features/communications/components/owner/automations-panel.tsx` | Phase 4 |  |
| `business-overview-copy.test.ts` | `features/owner-dashboard/components/business-overview-copy.test.ts` | Phase 4 |  |
| `business-overview-copy.ts` | `features/owner-dashboard/components/business-overview-copy.ts` | Phase 4 |  |
| `business-overview.tsx` | `features/owner-dashboard/components/business-overview.tsx` | Phase 4 |  |
| `communication-gate.tsx` | `features/communications/components/owner/communication-gate.tsx` | Phase 4 |  |
| `communications-view.tsx` | `features/communications/components/owner/communications-view.tsx` | Phase 4 |  |
| `current-plan-card.tsx` | `features/subscriptions/components/owner/current-plan-card.tsx` | Phase 4 |  |
| `dashboard-activity.tsx` | `features/owner-dashboard/components/dashboard-activity.tsx` | Phase 4 |  |
| `dashboard-card.tsx` | `components/layout/dashboard-card.tsx` | Phase 2 | Q7 |
| `dashboard-collection.tsx` | `features/owner-dashboard/components/dashboard-collection.tsx` | Phase 4 |  |
| `dashboard-expiring.tsx` | `features/owner-dashboard/components/dashboard-expiring.tsx` | Phase 4 |  |
| `dashboard-membership.tsx` | `features/owner-dashboard/components/dashboard-membership.tsx` | Phase 4 |  |
| `dashboard-queries.ts` | `features/owner-dashboard/components/dashboard-queries.ts` | Phase 4 |  |
| `dashboard-sections.tsx` | `features/owner-dashboard/components/dashboard-sections.tsx` | Phase 4 |  |
| `dashboard-summary.test.ts` | `features/owner-dashboard/components/dashboard-summary.test.ts` | Phase 4 |  |
| `dashboard-summary.ts` | `features/owner-dashboard/components/dashboard-summary.ts` | Phase 4 |  |
| `deactivate-product-dialog.tsx` | `features/members/components/membership-products/deactivate-product-dialog.tsx` | Phase 3 | Q4: merged, two-way imports with members (plan: features/memberships) |
| `expense-dialog.tsx` | `features/gym-finance/components/expense-dialog.tsx` | Phase 4 |  |
| `expense-form-schema.test.ts` | `features/gym-finance/schemas/expense-form-schema.test.ts` | Phase 4 |  |
| `expense-form-schema.ts` | `features/gym-finance/schemas/expense-form-schema.ts` | Phase 4 |  |
| `expense-form.tsx` | `features/gym-finance/components/expense-form.tsx` | Phase 4 |  |
| `finance-activity-table.tsx` | `features/gym-finance/components/finance-activity-table.tsx` | Phase 4 |  |
| `finance-dues-columns.test.tsx` | `features/gym-finance/components/finance-dues-columns.test.tsx` | Phase 4 |  |
| `finance-dues.tsx` | `features/gym-finance/components/finance-dues.tsx` | Phase 4 |  |
| `finance-expenses.test.tsx` | `features/gym-finance/components/finance-expenses.test.tsx` | Phase 4 |  |
| `finance-expenses.tsx` | `features/gym-finance/components/finance-expenses.tsx` | Phase 4 |  |
| `finance-overview-methods.test.tsx` | `features/gym-finance/components/finance-overview-methods.test.tsx` | Phase 4 |  |
| `finance-overview.tsx` | `features/gym-finance/components/finance-overview.tsx` | Phase 4 |  |
| `finance-queries.ts` | `features/gym-finance/components/finance-queries.ts` | Phase 4 |  |
| `finance-transaction-sheet.tsx` | `features/gym-finance/components/finance-transaction-sheet.tsx` | Phase 4 |  |
| `finance-transactions.tsx` | `features/gym-finance/components/finance-transactions.tsx` | Phase 4 |  |
| `gates.test.tsx` | `features/*/components/*-gate.test.tsx` | Phase 3 | Q10: split into one test file beside each gate, same 753 cases |
| `gym-configuration-form.test.ts` | `features/gym-setup/components/gym-configuration-form.test.ts` | Phase 4 |  |
| `gym-configuration-form.ts` | `features/gym-setup/components/gym-configuration-form.ts` | Phase 4 |  |
| `gym-configuration-records.tsx` | `features/gym-setup/components/gym-configuration-records.tsx` | Phase 4 |  |
| `gym-configuration-view.tsx` | `features/gym-setup/components/gym-configuration-view.tsx` | Phase 4 |  |
| `gym-create-form.tsx` | `features/gym-setup/components/gym-create-form.tsx` | Phase 4 |  |
| `gym-details.tsx` | `features/gym-setup/components/gym-details.tsx` | Phase 4 |  |
| `gym-edit-dialog.tsx` | `features/gym-setup/components/gym-edit-dialog.tsx` | Phase 4 |  |
| `gym-finance-gate.tsx` | `features/gym-finance/components/gym-finance-gate.tsx` | Phase 4 |  |
| `gym-finance-view.tsx` | `features/gym-finance/components/gym-finance-view.tsx` | Phase 4 |  |
| `gym-form-schema.test.ts` | `features/gym-setup/schemas/gym-form-schema.test.ts` | Phase 4 |  |
| `gym-form-schema.ts` | `features/gym-setup/schemas/gym-form-schema.ts` | Phase 4 |  |
| `gym-identity.test.ts` | `lib/gym-identity.test.ts` | Phase 2 | Q7 |
| `gym-identity.ts` | `lib/gym-identity.ts` | Phase 2 | Q7 |
| `gym-logo-field.tsx` | `features/gym-setup/components/gym-logo-field.tsx` | Phase 4 |  |
| `gym-logo-tile.tsx` | `components/layout/gym-logo-tile.tsx` | Phase 2 | Q7 |
| `gym-section.tsx` | `features/gym-setup/components/gym-section.tsx` | Phase 4 |  |
| `lead-detail.tsx` | `features/leads/components/lead-detail.tsx` | Phase 4 |  |
| `lead-form.test.ts` | `features/leads/components/lead-form.test.ts` | Phase 4 |  |
| `lead-form.ts` | `features/leads/components/lead-form.ts` | Phase 4 |  |
| `lead-list.tsx` | `features/leads/components/lead-list.tsx` | Phase 4 |  |
| `leads-view.tsx` | `features/leads/components/leads-view.tsx` | Phase 4 |  |
| `marketing-campaigns.tsx` | `features/marketing/components/marketing-campaigns.tsx` | Phase 4 |  |
| `marketing-form.test.ts` | `features/marketing/components/marketing-form.test.ts` | Phase 4 |  |
| `marketing-form.ts` | `features/marketing/components/marketing-form.ts` | Phase 4 |  |
| `marketing-loyalty.tsx` | `features/marketing/components/marketing-loyalty.tsx` | Phase 4 |  |
| `marketing-members.tsx` | `features/marketing/components/marketing-members.tsx` | Phase 4 |  |
| `marketing-offers.tsx` | `features/marketing/components/marketing-offers.tsx` | Phase 4 |  |
| `marketing-settings.tsx` | `features/marketing/components/marketing-settings.tsx` | Phase 4 |  |
| `marketing-view.tsx` | `features/marketing/components/marketing-view.tsx` | Phase 4 |  |
| `member-access.test.ts` | `features/members/components/members/member-access.test.ts` | Phase 3 | Q4 |
| `member-access.ts` | `features/members/components/members/member-access.ts` | Phase 3 | Q4 |
| `member-capabilities.test.ts` | `features/members/components/members/member-capabilities.test.ts` | Phase 3 | Q3/Q7: SPLIT, memberCapabilities, hasAnyMemberCapability and MemberCapabilities (and their tests) → lib/session/member-capabilities(.test).ts (done) |
| `member-capabilities.ts` | `features/members/components/members/member-capabilities.ts` | Phase 3 | Q3/Q7: SPLIT, memberCapabilities, hasAnyMemberCapability and MemberCapabilities (and their tests) → lib/session/member-capabilities(.test).ts (done) |
| `member-contact.test.ts` | `features/members/lib/member-contact.test.ts` | Phase 3 | pure logic the data layer needs (fetchers and keys), so not under components/ |
| `member-contact.ts` | `features/members/lib/member-contact.ts` | Phase 3 | pure logic the data layer needs (fetchers and keys), so not under components/ |
| `member-dialog.tsx` | `features/members/components/members/member-dialog.tsx` | Phase 3 | Q4 |
| `member-filter.test.ts` | `features/members/lib/member-filter.test.ts` | Phase 3 | pure logic the data layer needs (fetchers and keys), so not under components/ |
| `member-filter.ts` | `features/members/lib/member-filter.ts` | Phase 3 | pure logic the data layer needs (fetchers and keys), so not under components/ |
| `member-form-schema.test.ts` | `features/members/schemas/member-form-schema.test.ts` | Phase 3 | Q4 |
| `member-form-schema.ts` | `features/members/schemas/member-form-schema.ts` | Phase 3 | Q4 |
| `member-form.tsx` | `features/members/components/members/member-form.tsx` | Phase 3 | Q4 |
| `member-gender.ts` | `features/members/components/members/member-gender.ts` | Phase 3 | Q4 |
| `member-gym-blocked.tsx` | `features/members/components/members/member-gym-blocked.tsx` | Phase 3 | Q4 |
| `member-image.test.ts` | `features/members/components/members/member-image.test.ts` | Phase 3 | Q4 |
| `member-image.ts` | `features/members/components/members/member-image.ts` | Phase 3 | Q4 |
| `member-import-dialog.tsx` | `features/members/components/members/member-import-dialog.tsx` | Phase 3 | Q4 |
| `member-profile.tsx` | `features/members/components/members/member-profile.tsx` | Phase 3 | Q4 |
| `member-query.tsx` | `features/members/components/members/member-query.tsx` | Phase 3 | Q4 |
| `member-record-form.test.ts` | `features/members/components/members/member-record-form.test.ts` | Phase 3 | Q4 |
| `member-record-form.ts` | `features/members/components/members/member-record-form.ts` | Phase 3 | Q4 |
| `member-status-cards.tsx` | `features/members/components/members/member-status-cards.tsx` | Phase 3 | Q4 |
| `member-summary.test.ts` | `features/members/components/members/member-summary.test.ts` | Phase 3 | Q4 |
| `member-summary.ts` | `features/members/components/members/member-summary.ts` | Phase 3 | Q4 |
| `members-gate.tsx` | `features/members/components/members/members-gate.tsx` | Phase 3 | Q4 |
| `members-table.test.tsx` | `features/members/components/members/members-table.test.tsx` | Phase 3 | Q4 |
| `members-table.tsx` | `features/members/components/members/members-table.tsx` | Phase 3 | Q4 |
| `members-view.tsx` | `features/members/components/members/members-view.tsx` | Phase 3 | Q4 |
| `membership-action-dialog.tsx` | `features/members/components/memberships/membership-action-dialog.tsx` | Phase 3 | Q4 (plan: features/memberships) |
| `membership-actions.test.ts` | `features/members/components/memberships/membership-actions.test.ts` | Phase 3 | Q4 (plan: features/memberships) |
| `membership-actions.ts` | `features/members/components/memberships/membership-actions.ts` | Phase 3 | Q4 (plan: features/memberships) |
| `membership-change-dialog.tsx` | `features/members/components/memberships/membership-change-dialog.tsx` | Phase 3 | Q4 (plan: features/memberships) |
| `membership-freeze-rules.test.ts` | `features/members/components/memberships/membership-freeze-rules.test.ts` | Phase 3 | Q4 (plan: features/memberships) |
| `membership-management.tsx` | `features/members/components/memberships/membership-management.tsx` | Phase 3 | Q4 (plan: features/memberships) |
| `membership-payment-fields.tsx` | `features/members/components/memberships/membership-payment-fields.tsx` | Phase 3 | Q4 (plan: features/memberships) |
| `membership-payment-schema.test.ts` | `features/members/schemas/membership-payment-schema.test.ts` | Phase 3 | Q4 (plan: features/memberships) |
| `membership-payment-schema.ts` | `features/members/schemas/membership-payment-schema.ts` | Phase 3 | Q4 (plan: features/memberships) |
| `message-history.tsx` | `features/communications/components/owner/message-history.tsx` | Phase 4 |  |
| `owner-dashboard.tsx` | `features/owner-dashboard/components/owner-dashboard.tsx` | Phase 4 |  |
| `owner-profile-form.tsx` | `features/gym-setup/components/owner-profile-form.tsx` | Phase 4 |  |
| `owner-profile-lock.test.ts` | `features/gym-setup/components/owner-profile-lock.test.ts` | Phase 4 |  |
| `owner-profile-lock.ts` | `features/gym-setup/components/owner-profile-lock.ts` | Phase 4 |  |
| `owner-profile-view.tsx` | `features/gym-setup/components/owner-profile-view.tsx` | Phase 4 |  |
| `owner-website.tsx` | `features/gym-website/components/owner/owner-website.tsx` | Phase 4 |  |
| `payment-document.tsx` | `features/gym-finance/components/payment-document.tsx` | Phase 4 |  |
| `plan-actions.test.ts` | `features/subscriptions/components/owner/plan-actions.test.ts` | Phase 4 |  |
| `plan-actions.ts` | `features/subscriptions/components/owner/plan-actions.ts` | Phase 4 |  |
| `plan-details.tsx` | `features/subscriptions/components/owner/plan-details.tsx` | Phase 4 |  |
| `plan-list.tsx` | `features/subscriptions/components/owner/plan-list.tsx` | Phase 4 |  |
| `product-dialog.tsx` | `features/members/components/membership-products/product-dialog.tsx` | Phase 3 | Q4: merged, two-way imports with members (plan: features/memberships) |
| `product-form-schema.test.ts` | `features/members/schemas/product-form-schema.test.ts` | Phase 3 | Q4: merged, two-way imports with members (plan: features/memberships) |
| `product-form-schema.ts` | `features/members/schemas/product-form-schema.ts` | Phase 3 | Q4: merged, two-way imports with members (plan: features/memberships) |
| `product-form.tsx` | `features/members/components/membership-products/product-form.tsx` | Phase 3 | Q4: merged, two-way imports with members (plan: features/memberships) |
| `products-list.tsx` | `features/members/components/membership-products/products-list.tsx` | Phase 3 | Q4: merged, two-way imports with members (plan: features/memberships) |
| `profile-card.tsx` | `features/gym-setup/components/profile-card.tsx` | Phase 4 |  |
| `remind-member-dialog.tsx` | `features/members/components/memberships/remind-member-dialog.tsx` | Phase 3 | Q4 (plan: features/memberships) |
| `reports-view.tsx` | `features/reports/components/reports-view.tsx` | Phase 4 |  |
| `select-plan-dialog.tsx` | `features/subscriptions/components/owner/select-plan-dialog.tsx` | Phase 4 |  |
| `send-message-form.tsx` | `features/communications/components/owner/send-message-form.tsx` | Phase 4 |  |
| `staff-dialog.tsx` | `features/staff/components/owner/staff-dialog.tsx` | Phase 4 |  |
| `staff-form-schema.test.ts` | `features/staff/schemas/staff-form-schema.test.ts` | Phase 4 |  |
| `staff-form-schema.ts` | `features/staff/schemas/staff-form-schema.ts` | Phase 4 |  |
| `staff-form.tsx` | `features/staff/components/owner/staff-form.tsx` | Phase 4 |  |
| `staff-gate.tsx` | `features/staff/components/owner/staff-gate.tsx` | Phase 4 |  |
| `staff-management-form.test.ts` | `features/staff/components/owner/staff-management-form.test.ts` | Phase 4 |  |
| `staff-management-form.ts` | `features/staff/components/owner/staff-management-form.ts` | Phase 4 |  |
| `staff-table.tsx` | `features/staff/components/owner/staff-table.tsx` | Phase 4 |  |
| `submit-gym-dialog.tsx` | `features/gym-setup/components/submit-gym-dialog.tsx` | Phase 4 |  |
| `subscription-overview.tsx` | `features/subscriptions/components/owner/subscription-overview.tsx` | Phase 4 |  |
| `support-boards.tsx` | `features/member-support/components/support-boards.tsx` | Phase 4 |  |
| `support-form.test.ts` | `features/member-support/components/support-form.test.ts` | Phase 4 |  |
| `support-form.ts` | `features/member-support/components/support-form.ts` | Phase 4 |  |
| `support-members.tsx` | `features/member-support/components/support-members.tsx` | Phase 4 |  |
| `support-tickets.tsx` | `features/member-support/components/support-tickets.tsx` | Phase 4 |  |
| `support-view.tsx` | `features/member-support/components/support-view.tsx` | Phase 4 |  |
| `suspended-member.test.tsx` | `features/members/components/members/suspended-member.test.tsx` | Phase 3 | Q4 |
| `website-content-editor.tsx` | `features/gym-website/components/owner/website-content-editor.tsx` | Phase 4 |  |
| `website-content-form.test.ts` | `features/gym-website/components/owner/website-content-form.test.ts` | Phase 4 |  |
| `website-content-form.ts` | `features/gym-website/components/owner/website-content-form.ts` | Phase 4 |  |
| `website-domain-panel.tsx` | `features/gym-website/components/owner/website-domain-panel.tsx` | Phase 4 |  |
| `website-media.tsx` | `features/gym-website/components/owner/website-media.tsx` | Phase 4 |  |

### 4.2 `components/admin` (99 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `admin-dashboard-panel.tsx` | `components/layout/admin-dashboard-panel.tsx` | Phase 2 | domain-free panel used by admin-dashboard and operations: moved down |
| `admin-dashboard.tsx` | `features/admin-dashboard/components/admin-dashboard.tsx` | Phase 5 |  |
| `assignable-roles.test.ts` | `features/users/components/assignable-roles.test.ts` | Phase 5 |  |
| `assignable-roles.ts` | `features/users/components/assignable-roles.ts` | Phase 5 |  |
| `audit-detail.test.ts` | `features/audit-log/components/audit-detail.test.ts` | Phase 4 |  |
| `audit-detail.ts` | `features/audit-log/components/audit-detail.ts` | Phase 4 |  |
| `audit-log-table.tsx` | `features/audit-log/components/audit-log-table.tsx` | Phase 4 |  |
| `communication-analytics.tsx` | `features/communications/components/admin/communication-analytics.tsx` | Phase 4 |  |
| `communication-overview.tsx` | `features/communications/components/admin/communication-overview.tsx` | Phase 4 |  |
| `communications-model.test.ts` | `features/communications/components/admin/communications-model.test.ts` | Phase 4 |  |
| `communications-model.ts` | `features/communications/components/admin/communications-model.ts` | Phase 4 |  |
| `communications-view.tsx` | `features/communications/components/admin/communications-view.tsx` | Phase 4 |  |
| `dashboard-links.test.ts` | `features/admin-dashboard/components/dashboard-links.test.ts` | Phase 5 |  |
| `dashboard-links.ts` | `features/admin-dashboard/components/dashboard-links.ts` | Phase 5 |  |
| `dashboard-summary.test.ts` | `features/admin-dashboard/components/dashboard-summary.test.ts` | Phase 5 |  |
| `dashboard-summary.ts` | `features/admin-dashboard/components/dashboard-summary.ts` | Phase 5 |  |
| `deactivate-plan-dialog.tsx` | `features/subscriptions/components/admin/deactivate-plan-dialog.tsx` | Phase 4 |  |
| `entitlement-actions.test.ts` | `features/organizations/components/entitlement-actions.test.ts` | Phase 5 |  |
| `entitlement-actions.ts` | `features/organizations/components/entitlement-actions.ts` | Phase 5 |  |
| `fail-subscription-dialog.tsx` | `features/subscriptions/components/admin/fail-subscription-dialog.tsx` | Phase 4 |  |
| `finance-kpis.tsx` | `features/platform-finance/components/finance-kpis.tsx` | Phase 5 |  |
| `finance-model.test.ts` | `features/platform-finance/components/finance-model.test.ts` | Phase 5 |  |
| `finance-model.ts` | `features/platform-finance/components/finance-model.ts` | Phase 5 |  |
| `finance-panel.tsx` | `features/platform-finance/components/finance-panel.tsx` | Phase 5 |  |
| `finance-toolbar.tsx` | `features/platform-finance/components/finance-toolbar.tsx` | Phase 5 |  |
| `gym-features.tsx` | `features/organizations/components/gym-features.tsx` | Phase 5 |  |
| `mark-paid-dialog.tsx` | `features/subscriptions/components/admin/mark-paid-dialog.tsx` | Phase 4 |  |
| `message-template-dialog.tsx` | `features/communications/components/admin/message-template-dialog.tsx` | Phase 4 |  |
| `message-template-form-schema.test.ts` | `features/communications/schemas/message-template-form-schema.test.ts` | Phase 4 |  |
| `message-template-form-schema.ts` | `features/communications/schemas/message-template-form-schema.ts` | Phase 4 |  |
| `message-template-form.tsx` | `features/communications/components/admin/message-template-form.tsx` | Phase 4 |  |
| `message-templates-table.tsx` | `features/communications/components/admin/message-templates-table.tsx` | Phase 4 |  |
| `operations-dashboard.tsx` | `features/operations/components/operations-dashboard.tsx` | Phase 5 |  |
| `operations-model.test.ts` | `features/operations/components/operations-model.test.ts` | Phase 5 |  |
| `operations-model.ts` | `features/operations/components/operations-model.ts` | Phase 5 |  |
| `organization-actions.test.ts` | `features/organizations/components/organization-actions.test.ts` | Phase 5 |  |
| `organization-actions.ts` | `features/organizations/components/organization-actions.ts` | Phase 5 |  |
| `organization-create-form.tsx` | `features/organizations/components/organization-create-form.tsx` | Phase 5 |  |
| `organization-dialogs.tsx` | `features/organizations/components/organization-dialogs.tsx` | Phase 5 |  |
| `organization-entitlement.tsx` | `features/organizations/components/organization-entitlement.tsx` | Phase 5 |  |
| `organization-list.tsx` | `features/organizations/components/organization-list.tsx` | Phase 5 |  |
| `organization-profile.tsx` | `features/organizations/components/organization-profile.tsx` | Phase 5 |  |
| `organization-website.tsx` | `features/platform-website/components/organization-website.tsx` | Phase 5 |  |
| `owner-admin.test.ts` | `features/users/components/owner-admin.test.ts` | Phase 5 |  |
| `owner-admin.ts` | `features/users/components/owner-admin.ts` | Phase 5 |  |
| `owner-create-form.tsx` | `features/users/components/owner-create-form.tsx` | Phase 5 |  |
| `owner-list.tsx` | `features/users/components/owner-list.tsx` | Phase 5 |  |
| `permission-groups.tsx` | `features/access-control/components/permission-groups.tsx` | Phase 5 |  |
| `plan-dialog.tsx` | `features/subscriptions/components/admin/plan-dialog.tsx` | Phase 4 |  |
| `plan-form-schema.test.ts` | `features/subscriptions/schemas/plan-form-schema.test.ts` | Phase 4 |  |
| `plan-form-schema.ts` | `features/subscriptions/schemas/plan-form-schema.ts` | Phase 4 | Q7: SPLIT, rupeesToPaise and paiseToRupees → lib/format.ts |
| `plan-form.tsx` | `features/subscriptions/components/admin/plan-form.tsx` | Phase 4 |  |
| `plans-table.tsx` | `features/subscriptions/components/admin/plans-table.tsx` | Phase 4 |  |
| `platform-finance-view.tsx` | `features/platform-finance/components/platform-finance-view.tsx` | Phase 5 |  |
| `platform-payments.tsx` | `features/platform-finance/components/platform-payments.tsx` | Phase 5 |  |
| `platform-report.tsx` | `features/platform-finance/components/platform-report.tsx` | Phase 5 |  |
| `platform-role-audit.tsx` | `features/access-control/components/platform-role-audit.tsx` | Phase 5 |  |
| `platform-role-form.test.ts` | `features/access-control/components/platform-role-form.test.ts` | Phase 5 |  |
| `platform-role-form.ts` | `features/access-control/components/platform-role-form.ts` | Phase 5 |  |
| `platform-roles-view.tsx` | `features/access-control/components/platform-roles-view.tsx` | Phase 5 |  |
| `platform-settings-form.test.ts` | `features/platform-settings/components/platform-settings-form.test.ts` | Phase 5 |  |
| `platform-settings-form.ts` | `features/platform-settings/components/platform-settings-form.ts` | Phase 5 |  |
| `platform-settings-view.tsx` | `features/platform-settings/components/platform-settings-view.tsx` | Phase 5 |  |
| `platform-settlements.tsx` | `features/platform-finance/components/platform-settlements.tsx` | Phase 5 |  |
| `role-templates-table.tsx` | `features/staff/components/admin/role-templates-table.tsx` | Phase 4 |  |
| `saas-onboarding-form.test.ts` | `features/saas-onboarding/components/saas-onboarding-form.test.ts` | Phase 5 |  |
| `saas-onboarding-form.ts` | `features/saas-onboarding/components/saas-onboarding-form.ts` | Phase 5 |  |
| `saas-onboarding-view.tsx` | `features/saas-onboarding/components/saas-onboarding-view.tsx` | Phase 5 |  |
| `security-audit-access.tsx` | `features/security-audit/components/security-audit-access.tsx` | Phase 5 |  |
| `security-audit-form.test.ts` | `features/security-audit/components/security-audit-form.test.ts` | Phase 5 |  |
| `security-audit-form.ts` | `features/security-audit/components/security-audit-form.ts` | Phase 5 |  |
| `security-audit-log.tsx` | `features/security-audit/components/security-audit-log.tsx` | Phase 5 |  |
| `subscription-actions.test.ts` | `features/subscriptions/components/admin/subscription-actions.test.ts` | Phase 4 |  |
| `subscription-actions.ts` | `features/subscriptions/components/admin/subscription-actions.ts` | Phase 4 |  |
| `subscriptions-table.tsx` | `features/subscriptions/components/admin/subscriptions-table.tsx` | Phase 4 |  |
| `subscriptions-view.tsx` | `features/subscriptions/components/admin/subscriptions-view.tsx` | Phase 4 |  |
| `support-form.test.ts` | `features/platform-support/components/support-form.test.ts` | Phase 5 |  |
| `support-form.ts` | `features/platform-support/components/support-form.ts` | Phase 5 |  |
| `support-gym-select.tsx` | `features/platform-support/components/support-gym-select.tsx` | Phase 5 |  |
| `support-knowledge.tsx` | `features/platform-support/components/support-knowledge.tsx` | Phase 5 |  |
| `support-organization.tsx` | `features/platform-support/components/support-organization.tsx` | Phase 5 |  |
| `support-publishing.tsx` | `features/platform-support/components/support-publishing.tsx` | Phase 5 |  |
| `support-tickets.tsx` | `features/platform-support/components/support-tickets.tsx` | Phase 5 |  |
| `technical-monitoring.tsx` | `features/technical-operations/components/technical-monitoring.tsx` | Phase 5 |  |
| `technical-operations-form.test.ts` | `features/technical-operations/components/technical-operations-form.test.ts` | Phase 5 |  |
| `technical-operations-form.ts` | `features/technical-operations/components/technical-operations-form.ts` | Phase 5 |  |
| `technical-records.tsx` | `features/technical-operations/components/technical-records.tsx` | Phase 5 |  |
| `template-changes.test.ts` | `features/staff/components/admin/template-changes.test.ts` | Phase 4 |  |
| `template-changes.ts` | `features/staff/components/admin/template-changes.ts` | Phase 4 |  |
| `user-profile-panels.tsx` | `features/users/components/user-profile-panels.tsx` | Phase 5 |  |
| `user-profile.tsx` | `features/users/components/user-profile.tsx` | Phase 5 |  |
| `user-role-dialog.test.tsx` | `features/users/components/user-role-dialog.test.tsx` | Phase 5 |  |
| `user-role-dialog.tsx` | `features/users/components/user-role-dialog.tsx` | Phase 5 |  |
| `users-table.tsx` | `features/users/components/users-table.tsx` | Phase 5 |  |
| `users-view.tsx` | `features/users/components/users-view.tsx` | Phase 5 |  |
| `website-form.test.ts` | `features/platform-website/components/website-form.test.ts` | Phase 5 |  |
| `website-form.ts` | `features/platform-website/components/website-form.ts` | Phase 5 |  |
| `website-settings.tsx` | `features/platform-website/components/website-settings.tsx` | Phase 5 |  |
| `website-templates.tsx` | `features/platform-website/components/website-templates.tsx` | Phase 5 |  |

### 4.3 `components/marketplace` (47 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `addon-form.test.ts` | `features/marketplace/addon/components/addon-form.test.ts` | Phase 6 |  |
| `addon-form.ts` | `features/marketplace/addon/components/addon-form.ts` | Phase 6 |  |
| `addon-summary.tsx` | `features/marketplace/addon/components/addon-summary.tsx` | Phase 6 |  |
| `admin-addon-catalog.tsx` | `features/marketplace/addon/components/admin-addon-catalog.tsx` | Phase 6 |  |
| `admin-categories.tsx` | `features/marketplace/catalog/components/admin-categories.tsx` | Phase 6 |  |
| `admin-complaints.tsx` | `features/marketplace/support/components/admin-complaints.tsx` | Phase 6 |  |
| `admin-gym-addon.tsx` | `features/marketplace/addon/components/admin-gym-addon.tsx` | Phase 6 |  |
| `admin-gyms.tsx` | `features/marketplace/admin/components/admin-gyms.tsx` | Phase 6 |  |
| `admin-history.tsx` | `features/marketplace/admin/components/admin-history.tsx` | Phase 6 |  |
| `admin-payment-reviews.tsx` | `features/marketplace/payments/components/admin-payment-reviews.tsx` | Phase 6 |  |
| `admin-policies.tsx` | `features/marketplace/catalog/components/admin-policies.tsx` | Phase 6 |  |
| `admin-products.tsx` | `features/marketplace/catalog/components/admin-products.tsx` | Phase 6 |  |
| `admin-settings.tsx` | `features/marketplace/admin/components/admin-settings.tsx` | Phase 6 |  |
| `cancellation-detail.tsx` | `features/marketplace/support/components/cancellation-detail.tsx` | Phase 6 |  |
| `cancellations.tsx` | `features/marketplace/support/components/cancellations.tsx` | Phase 6 |  |
| `catalog-editor.tsx` | `features/marketplace/catalog/components/catalog-editor.tsx` | Phase 6 |  |
| `catalog-form.test.ts` | `features/marketplace/catalog/components/catalog-form.test.ts` | Phase 6 |  |
| `catalog-form.ts` | `features/marketplace/catalog/components/catalog-form.ts` | Phase 6 |  |
| `complaint-clocks.tsx` | `features/marketplace/support/components/complaint-clocks.tsx` | Phase 6 |  |
| `complaints.tsx` | `features/marketplace/support/components/complaints.tsx` | Phase 6 |  |
| `counter-desk.tsx` | `features/marketplace/pickups/components/counter-desk.tsx` | Phase 6 |  |
| `counter-queue.tsx` | `features/marketplace/pickups/components/counter-queue.tsx` | Phase 6 |  |
| `counter-receipt.tsx` | `features/marketplace/pickups/components/counter-receipt.tsx` | Phase 6 |  |
| `inventory-view.tsx` | `features/marketplace/inventory/components/inventory-view.tsx` | Phase 6 |  |
| `marketplace-audit.tsx` | `features/marketplace/activity/components/marketplace-audit.tsx` | Phase 6 |  |
| `marketplace-form.test.ts` | `features/marketplace/shared/components/marketplace-form.test.ts` | Phase 6 |  |
| `marketplace-form.ts` | `features/marketplace/shared/components/marketplace-form.ts` | Phase 6 |  |
| `marketplace-notifications.tsx` | `features/marketplace/activity/components/marketplace-notifications.tsx` | Phase 6 |  |
| `marketplace-report.tsx` | `features/marketplace/activity/components/marketplace-report.tsx` | Phase 6 |  |
| `marketplace-screen.tsx` | `features/marketplace/shared/components/marketplace-screen.tsx` | Phase 6 |  |
| `owner-addon.tsx` | `features/marketplace/addon/components/owner-addon.tsx` | Phase 6 |  |
| `owner-products.tsx` | `features/marketplace/catalog/components/owner-products.tsx` | Phase 6 |  |
| `owner-status.tsx` | `features/marketplace/shared/components/owner-status.tsx` | Phase 6 |  |
| `owner-upi-screen.tsx` | `features/marketplace/payments/components/owner-upi-screen.tsx` | Phase 6 |  |
| `payment-detail.tsx` | `features/marketplace/payments/components/payment-detail.tsx` | Phase 6 |  |
| `payment-instructions.tsx` | `features/marketplace/payments/components/payment-instructions.tsx` | Phase 6 |  |
| `payment-queue.tsx` | `features/marketplace/payments/components/payment-queue.tsx` | Phase 6 |  |
| `private-image.tsx` | `features/marketplace/shared/components/private-image.tsx` | Phase 6 |  |
| `product-request-detail.tsx` | `features/marketplace/support/components/product-request-detail.tsx` | Phase 6 |  |
| `product-requests.tsx` | `features/marketplace/support/components/product-requests.tsx` | Phase 6 |  |
| `product-reservations.tsx` | `features/marketplace/reservations/components/product-reservations.tsx` | Phase 6 |  |
| `reason-dialog.tsx` | `features/marketplace/support/components/reason-dialog.tsx` | Phase 6 |  |
| `restrictions.tsx` | `features/marketplace/shared/components/restrictions.tsx` | Phase 6 |  |
| `seller-form.test.ts` | `features/marketplace/seller/components/seller-form.test.ts` | Phase 6 |  |
| `seller-form.ts` | `features/marketplace/seller/components/seller-form.ts` | Phase 6 |  |
| `seller-profile.tsx` | `features/marketplace/seller/components/seller-profile.tsx` | Phase 6 |  |
| `upi-payment-form.tsx` | `features/marketplace/payments/components/upi-payment-form.tsx` | Phase 6 |  |

### 4.4 `components/auth` (10 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `auth-card.tsx` | `features/auth/components/auth-card.tsx` | Phase 4 |  |
| `auth-forms.test.tsx` | `features/auth/components/auth-forms.test.tsx` | Phase 4 |  |
| `forgot-password-form.tsx` | `features/auth/components/forgot-password-form.tsx` | Phase 4 |  |
| `password-field.tsx` | `features/auth/components/password-field.tsx` | Phase 4 |  |
| `redirect-if-signed-in.tsx` | `features/auth/components/redirect-if-signed-in.tsx` | Phase 4 |  |
| `register-form.tsx` | `features/auth/components/register-form.tsx` | Phase 4 |  |
| `reset-password-form.tsx` | `features/auth/components/reset-password-form.tsx` | Phase 4 |  |
| `session-expired-dialog.test.tsx` | `features/auth/components/session-expired-dialog.test.tsx` | Phase 4 |  |
| `session-expired-dialog.tsx` | `features/auth/components/session-expired-dialog.tsx` | Phase 4 |  |
| `sign-in-form.tsx` | `features/auth/components/sign-in-form.tsx` | Phase 4 |  |

### 4.5 `components/public` (6 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `gym-site.test.tsx` | `features/gym-website/components/public/gym-site.test.tsx` | Phase 4 |  |
| `gym-site.tsx` | `features/gym-website/components/public/gym-site.tsx` | Phase 4 |  |
| `public-content.test.ts` | `features/gym-website/components/public/public-content.test.ts` | Phase 4 |  |
| `public-content.ts` | `features/gym-website/components/public/public-content.ts` | Phase 4 |  |
| `website-enquiry-form.tsx` | `features/gym-website/components/public/website-enquiry-form.tsx` | Phase 4 |  |
| `website-trial-form.tsx` | `features/gym-website/components/public/website-trial-form.tsx` | Phase 4 |  |

### 4.6 `components/finance` (11 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `cashflow-chart.tsx` | `features/gym-finance/components/cashflow-chart.tsx` | Phase 4 | Q5 (plan: components/charts) |
| `dashboard-model.test.ts` | `features/gym-finance/components/dashboard-model.test.ts` | Phase 4 | domain part of components/finance |
| `dashboard-model.ts` | `features/gym-finance/components/dashboard-model.ts` | Phase 4 | domain part of components/finance |
| `date-range-fields.tsx` | `components/charts/date-range-fields.tsx` | Phase 2 |  |
| `date-range-picker.tsx` | `components/charts/date-range-picker.tsx` | Phase 2 |  |
| `figure-list.tsx` | `components/charts/figure-list.tsx` | Phase 2 |  |
| `finance-section.tsx` | `features/gym-finance/components/finance-section.tsx` | Phase 4 | domain part of components/finance |
| `labels.ts` | `features/gym-finance/constants.ts` | Phase 4 | SPLIT: chargeStatusLabel → features/platform-finance/constants.ts |
| `ledger-view.test.ts` | `features/gym-finance/components/ledger-view.test.ts` | Phase 4 | domain part of components/finance |
| `ledger-view.ts` | `features/gym-finance/components/ledger-view.ts` | Phase 4 | domain part of components/finance |
| `method-breakdown.tsx` | `features/gym-finance/components/method-breakdown.tsx` | Phase 4 | Q5 (plan: components/charts) |

### 4.7 `components/communications` (1 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `labels.ts` | `features/communications/constants.ts` | Phase 4 |  |

### 4.8 `components/layout` (20 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `app-sidebar.tsx` | `features/shell/components/app-sidebar.tsx` | Phase 4 | Q3 (plan: stays in components/layout) |
| `choice-select.tsx` | unchanged |  |  |
| `dashboard-shell.tsx` | `features/shell/components/dashboard-shell.tsx` | Phase 4 | Q3 (plan: stays in components/layout) |
| `form-field.tsx` | unchanged |  |  |
| `gym-site-link.tsx` | `features/gym-website/components/owner/gym-site-link.tsx` | Phase 4 | domain link; also used by platform-website via index.ts |
| `header.tsx` | `features/shell/components/header.tsx` | Phase 4 | Q3 (plan: stays in components/layout) |
| `list-cursor.ts` | unchanged |  |  |
| `load-more-button.tsx` | unchanged |  |  |
| `mobile-sidebar.tsx` | `features/shell/components/mobile-sidebar.tsx` | Phase 4 | Q3 (plan: stays in components/layout) |
| `page-controls.tsx` | unchanged |  |  |
| `page-header.tsx` | unchanged |  |  |
| `page-states.test.tsx` | unchanged |  |  |
| `page-states.tsx` | unchanged |  |  |
| `status-pill.tsx` | unchanged |  |  |
| `status-text.tsx` | unchanged |  |  |
| `subscription-status-text.tsx` | `features/subscriptions/components/subscription-status-text.tsx` | Phase 4 | subscription domain; used by owner and admin subscription screens |
| `tab-brand.test.ts` | `features/shell/components/tab-brand.test.ts` | Phase 4 | Q3 (plan: stays in components/layout) |
| `tab-brand.ts` | `features/shell/components/tab-brand.ts` | Phase 4 | Q3 (plan: stays in components/layout) |
| `theme-sync.tsx` | unchanged |  |  |
| `theme-toggle.tsx` | unchanged |  |  |

### 4.9 `lib/api` (51 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `attendance.ts` | `features/attendance/api/attendance.fetchers.ts` | Phase 4 |  |
| `audit-log.ts` | `features/audit-log/api/audit-log.fetchers.ts` | Phase 4 |  |
| `auth.ts` | `features/auth/api/auth.fetchers.ts` | Phase 4 | SPLIT (Q2): getCurrentUser → lib/session/session.fetchers.ts; signIn, register, signOut and the rest stay |
| `client.test.ts` | unchanged |  |  |
| `client.ts` | unchanged |  |  |
| `communications.ts` | `features/communications/api/communications.fetchers.ts` | Phase 4 |  |
| `dashboard.ts` | `features/admin-dashboard/api/admin-dashboard.fetchers.ts` | Phase 5 | SPLIT: getDashboard, getDashboardActivity stay; getDashboardOperations → features/operations/api/operations.fetchers.ts |
| `finance.ts` | `features/gym-finance/api/gym-finance.fetchers.ts` | Phase 4 | SPLIT: platform payments/refund/failed/settlements/report → features/platform-finance/api/platform-finance.fetchers.ts |
| `gym-configuration.ts` | `features/gym-setup/api/gym-configuration.fetchers.ts` | Phase 4 |  |
| `gym-overview.ts` | `features/owner-dashboard/api/gym-overview.fetchers.ts` | Phase 4 |  |
| `gym-permissions.ts` | `features/organizations/api/gym-permissions.fetchers.ts` | Phase 5 |  |
| `gym-website.ts` | `features/gym-website/api/gym-website.fetchers.ts` | Phase 4 |  |
| `gyms.ts` | `features/gym-setup/api/gyms.fetchers.ts` | Phase 4 |  |
| `leads.ts` | `features/leads/api/leads.fetchers.ts` | Phase 4 | SPLIT: submitWebsiteEnquiry, submitWebsiteTrial → features/gym-website/api/public-website.fetchers.ts |
| `marketing.ts` | `features/marketing/api/marketing.fetchers.ts` | Phase 4 |  |
| `marketplace-activity.ts` | `features/marketplace/activity/api/activity.fetchers.ts` | Phase 6 |  |
| `marketplace-addon.ts` | `features/marketplace/addon/api/addon.fetchers.ts` | Phase 6 |  |
| `marketplace-catalog.ts` | `features/marketplace/catalog/api/catalog.fetchers.ts` | Phase 6 |  |
| `marketplace-inventory.ts` | `features/marketplace/inventory/api/inventory.fetchers.ts` | Phase 6 |  |
| `marketplace-payments.ts` | `features/marketplace/payments/api/payments.fetchers.ts` | Phase 6 |  |
| `marketplace-pickups.ts` | `features/marketplace/pickups/api/pickups.fetchers.ts` | Phase 6 |  |
| `marketplace-reservations.ts` | `features/marketplace/reservations/api/reservations.fetchers.ts` | Phase 6 |  |
| `marketplace-seller.ts` | `features/marketplace/seller/api/seller.fetchers.ts` | Phase 6 |  |
| `marketplace-support.ts` | `features/marketplace/support/api/support.fetchers.ts` | Phase 6 |  |
| `marketplace.ts` | `features/marketplace/admin/api/admin.fetchers.ts` | Phase 6 | SPLIT across catalog, shared and reservations; 3 unused product wrappers deleted (5.3) |
| `member-support.ts` | `features/member-support/api/member-support.fetchers.ts` | Phase 4 |  |
| `members.ts` | `features/members/api/members.fetchers.ts` | Phase 3 | SPLIT: assign/renew/switch/freeze/unfreeze/leave/restore → features/members/api/memberships.fetchers.ts (Q4; plan: features/memberships) |
| `membership-products.ts` | `features/members/api/membership-products.fetchers.ts` | Phase 3 | Q4 (plan: features/memberships) |
| `membership-records.ts` | `features/members/api/membership-records.fetchers.ts` | Phase 3 | Q4 (plan: features/memberships) |
| `organizations.ts` | `features/organizations/api/organizations.fetchers.ts` | Phase 5 |  |
| `owner-profile.ts` | `features/gym-setup/api/owner-profile.fetchers.ts` | Phase 4 |  |
| `pages.test.ts` | unchanged |  |  |
| `pages.ts` | unchanged |  |  |
| `plans.ts` | `features/subscriptions/api/plans.fetchers.ts` | Phase 4 |  |
| `platform-roles.ts` | `features/access-control/api/platform-roles.fetchers.ts` | Phase 5 |  |
| `platform-settings.ts` | `features/platform-settings/api/platform-settings.fetchers.ts` | Phase 5 |  |
| `query-keys.ts` | `lib/api/query-key-roots.ts` | Phase 2 (roots created) | SPLIT: roots stay here, sub-keys to each feature's keys.ts |
| `query-retry.test.ts` | unchanged |  |  |
| `query-retry.ts` | unchanged |  |  |
| `reports.ts` | `features/reports/api/reports.fetchers.ts` | Phase 4 |  |
| `retry-after.test.ts` | unchanged |  |  |
| `retry-after.ts` | unchanged |  |  |
| `roles.ts` | `features/access-control/api/roles.fetchers.ts` | Phase 5 |  |
| `saas-onboarding.ts` | `features/saas-onboarding/api/saas-onboarding.fetchers.ts` | Phase 5 |  |
| `security-audit.ts` | `features/security-audit/api/security-audit.fetchers.ts` | Phase 5 |  |
| `staff.ts` | `features/staff/api/staff.fetchers.ts` | Phase 4 |  |
| `subscriptions.ts` | `features/subscriptions/api/subscriptions.fetchers.ts` | Phase 4 |  |
| `support.ts` | `features/platform-support/api/support.fetchers.ts` | Phase 5 |  |
| `technical-operations.ts` | `features/technical-operations/api/technical-operations.fetchers.ts` | Phase 5 |  |
| `users.ts` | `features/users/api/users.fetchers.ts` | Phase 5 |  |
| `websites.ts` | `features/platform-website/api/websites.fetchers.ts` | Phase 5 |  |

### 4.10 `lib/auth` (20 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `cookie-site.test.ts` | `lib/session/cookie-site.test.ts` | Phase 3 | imported by proxy.ts / instrumentation.ts; only their import line changed (2.2) |
| `cookie-site.ts` | `lib/session/cookie-site.ts` | Phase 3 | imported by proxy.ts / instrumentation.ts; only their import line changed (2.2) |
| `flow.test.ts` | `lib/session/flow.test.ts` | Phase 2 | Q6: moved whole; splitting the auth UI copy out is a follow-up (10.2) |
| `flow.ts` | `lib/session/flow.ts` | Phase 2 | Q6: moved whole; splitting the auth UI copy out is a follow-up (10.2) |
| `navigation-roles.test.ts` | `lib/session/navigation-roles.test.ts` | Phase 2 |  |
| `navigation.test.ts` | `lib/session/navigation.test.ts` | Phase 2 |  |
| `navigation.ts` | `lib/session/navigation.ts` | Phase 2 |  |
| `password-rules.test.ts` | `lib/password-rules.test.ts` | Phase 2 | Q7 (plan: features/auth) |
| `password-rules.ts` | `lib/password-rules.ts` | Phase 2 | Q7 (plan: features/auth) |
| `rate-limit.ts` | `lib/api/rate-limit.ts` | Phase 2 | Q7 (plan: features/auth) |
| `server-session.test.ts` | `lib/session/server-session.test.ts` | Phase 2 |  |
| `server-session.ts` | `lib/session/server-session.ts` | Phase 2 |  |
| `session-bounce.ts` | `lib/session/session-bounce.ts` | Phase 3 | imported by proxy.ts / instrumentation.ts; only their import line changed (2.2) |
| `session-expiry.test.ts` | `lib/session/session-expiry.test.ts` | Phase 2 |  |
| `session-expiry.ts` | `lib/session/session-expiry.ts` | Phase 2 |  |
| `session.test.ts` | `lib/session/session.test.ts` | Phase 2 | Q6: moved whole; splitting the auth UI copy out is a follow-up (10.2) |
| `session.ts` | `lib/session/session.ts` | Phase 2 | Q6: moved whole; splitting the auth UI copy out is a follow-up (10.2) |
| `token.test.ts` | `lib/session/token.test.ts` | Phase 2 |  |
| `token.ts` | `lib/session/token.ts` | Phase 2 |  |
| `unauthorized.ts` | `lib/session/unauthorized.ts` | Phase 2 |  |

### 4.11 `lib/marketplace` (22 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `activity.test.ts` | `features/marketplace/activity/lib/activity.test.ts` | Phase 6 |  |
| `activity.ts` | `features/marketplace/activity/lib/activity.ts` | Phase 6 |  |
| `addon.test.ts` | `features/marketplace/addon/lib/addon.test.ts` | Phase 6 |  |
| `addon.ts` | `features/marketplace/addon/lib/addon.ts` | Phase 6 |  |
| `catalog.test.ts` | `features/marketplace/catalog/lib/catalog.test.ts` | Phase 6 |  |
| `catalog.ts` | `features/marketplace/catalog/lib/catalog.ts` | Phase 6 |  |
| `compliance.test.ts` | `features/marketplace/shared/lib/compliance.test.ts` | Phase 6 |  |
| `compliance.ts` | `features/marketplace/shared/lib/compliance.ts` | Phase 6 |  |
| `counter.test.ts` | `features/marketplace/pickups/lib/counter.test.ts` | Phase 6 |  |
| `counter.ts` | `features/marketplace/pickups/lib/counter.ts` | Phase 6 |  |
| `inventory.test.ts` | `features/marketplace/inventory/lib/inventory.test.ts` | Phase 6 |  |
| `inventory.ts` | `features/marketplace/inventory/lib/inventory.ts` | Phase 6 |  |
| `manual-upi.test.ts` | `features/marketplace/payments/lib/manual-upi.test.ts` | Phase 6 |  |
| `manual-upi.ts` | `features/marketplace/payments/lib/manual-upi.ts` | Phase 6 |  |
| `reservation-flow.test.ts` | `features/marketplace/reservations/lib/reservation-flow.test.ts` | Phase 6 |  |
| `reservation-flow.ts` | `features/marketplace/reservations/lib/reservation-flow.ts` | Phase 6 |  |
| `rules.test.ts` | `features/marketplace/shared/lib/rules.test.ts` | Phase 6 |  |
| `rules.ts` | `features/marketplace/shared/lib/rules.ts` | Phase 6 |  |
| `seller.test.ts` | `features/marketplace/seller/lib/seller.test.ts` | Phase 6 |  |
| `seller.ts` | `features/marketplace/seller/lib/seller.ts` | Phase 6 |  |
| `support.test.ts` | `features/marketplace/support/lib/support.test.ts` | Phase 6 |  |
| `support.ts` | `features/marketplace/support/lib/support.ts` | Phase 6 |  |

### 4.12 `lib (other)` (15 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `csv.ts` | unchanged |  |  |
| `finance-range.test.ts` | unchanged |  |  |
| `finance-range.ts` | unchanged |  |  |
| `format.test.ts` | unchanged |  |  |
| `format.ts` | unchanged |  |  |
| `gym-host.test.ts` | unchanged |  |  |
| `gym-host.ts` | unchanged |  |  |
| `health.test.ts` | unchanged |  |  |
| `health.ts` | unchanged |  |  |
| `images/optimize.test.ts` | unchanged |  |  |
| `images/optimize.ts` | unchanged |  |  |
| `security-headers.test.ts` | unchanged |  |  |
| `security-headers.ts` | unchanged |  |  |
| `theme.ts` | unchanged |  |  |
| `utils.ts` | unchanged |  |  |

### 4.13 `types` (39 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `attendance.ts` | `features/attendance/types/attendance.ts` | Phase 4 |  |
| `audit-log.ts` | `features/audit-log/types/audit-log.ts` | Phase 4 |  |
| `auth.ts` | `lib/session/types.ts` | Phase 2 | Q2 (plan: features/auth) |
| `communication.ts` | `features/communications/types/communication.ts` | Phase 4 |  |
| `dashboard.ts` | `features/admin-dashboard/types/dashboard.ts` | Phase 5 | SPLIT: PlatformStats, DashboardActivity stay; OperationsDashboard, OperationsPlanCount, OperationsActivity, OperationsError → features/operations/types.ts |
| `finance.ts` | `features/gym-finance/types/finance.ts` | Phase 4 | SPLIT: ChargeStatus, CHARGE_STATUSES, PlatformCharge, Settlement*, PlatformReport, PlatformPaymentsResponse → features/platform-finance/types/finance.ts |
| `gym-configuration.ts` | `features/gym-setup/types/gym-configuration.ts` | Phase 4 |  |
| `gym-overview.ts` | `features/owner-dashboard/types/gym-overview.ts` | Phase 4 |  |
| `gym-permission.ts` | `features/organizations/types/gym-permission.ts` | Phase 5 |  |
| `gym-website.ts` | `features/gym-website/types/gym-website.ts` | Phase 4 |  |
| `gym.ts` | `features/gym-setup/types/gym.ts` | Phase 4 |  |
| `lead.ts` | `features/leads/types/lead.ts` | Phase 4 |  |
| `marketing.ts` | `features/marketing/types/marketing.ts` | Phase 4 |  |
| `marketplace-activity.ts` | `features/marketplace/activity/types/marketplace-activity.ts` | Phase 6 | Q12: a types/ folder (plan: types.ts) |
| `marketplace-addon.ts` | `features/marketplace/addon/types/marketplace-addon.ts` | Phase 6 | Q12: a types/ folder (plan: types.ts) |
| `marketplace-inventory.ts` | `features/marketplace/inventory/types/marketplace-inventory.ts` | Phase 6 | Q12: a types/ folder (plan: types.ts) |
| `marketplace-payment.ts` | `features/marketplace/payments/types/marketplace-payment.ts` | Phase 6 | Q12: a types/ folder (plan: types.ts) |
| `marketplace-pickup.ts` | `features/marketplace/pickups/types/marketplace-pickup.ts` | Phase 6 | Q12: a types/ folder (plan: types.ts) |
| `marketplace-seller.ts` | `features/marketplace/seller/types/marketplace-seller.ts` | Phase 6 | Q12: a types/ folder (plan: types.ts) |
| `marketplace-support.ts` | `features/marketplace/support/types/marketplace-support.ts` | Phase 6 | Q12: a types/ folder (plan: types.ts) |
| `marketplace.ts` | `features/marketplace/shared/types/marketplace.ts` | Phase 6 | Q12: a types/ folder (plan: types.ts) |
| `member-support.ts` | `features/member-support/types/member-support.ts` | Phase 4 |  |
| `member.ts` | `features/members/types/member.ts` | Phase 3 | Q7: SPLIT, PaymentMethod and PAYMENT_METHODS stay in types/payment.ts |
| `membership-product.ts` | `features/members/types/membership-product.ts` | Phase 3 |  |
| `organization.ts` | `features/organizations/types/organization.ts` | Phase 5 |  |
| `owner.ts` | `features/users/types/owner.ts` | Phase 5 |  |
| `plan.ts` | `features/subscriptions/types/plan.ts` | Phase 4 | Q7: SPLIT, PlanLimit stays in types/plan-limit.ts |
| `platform-role.ts` | `features/access-control/types/platform-role.ts` | Phase 5 |  |
| `platform-settings.ts` | `features/platform-settings/types/platform-settings.ts` | Phase 5 |  |
| `reports.ts` | `features/reports/types/reports.ts` | Phase 4 |  |
| `role.ts` | `features/access-control/types/role.ts` | Phase 5 |  |
| `saas-onboarding.ts` | `features/saas-onboarding/types/saas-onboarding.ts` | Phase 5 |  |
| `security-audit.ts` | `features/security-audit/types/security-audit.ts` | Phase 5 |  |
| `staff.ts` | `features/staff/types/staff.ts` | Phase 4 |  |
| `subscription.ts` | `features/subscriptions/types/subscription.ts` | Phase 4 |  |
| `support.ts` | `features/platform-support/types/support.ts` | Phase 5 |  |
| `technical-operations.ts` | `features/technical-operations/types/technical-operations.ts` | Phase 5 |  |
| `user.ts` | `features/users/types/user.ts` | Phase 5 |  |
| `website.ts` | `features/platform-website/types/website.ts` | Phase 5 | Q7: SPLIT, GymWebsite stays in types/gym-website-host.ts |

### 4.14 `hooks` (3 files)

| Source | Destination | Moved | Note |
| --- | --- | --- | --- |
| `use-auth.ts` | `features/auth/api/auth.hooks.ts` | Phase 4 | Q2: SPLIT, useCurrentUser → lib/session/use-current-user.ts (done); useLogout stays here until features/auth moves |
| `use-permissions.ts` | `lib/session/use-permissions.ts` | Phase 2 | Q2 (plan: features/auth) |
| `use-retry-cooldown.ts` | unchanged |  | generic hook, unchanged |

### 4.15 `components/ui` (20 files)

Unchanged: `alert-dialog.tsx`, `alert.tsx`, `badge.tsx`, `button.tsx`, `calendar.tsx`, `card.tsx`, `checkbox.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `input.tsx`, `label.tsx`, `popover.tsx`, `select.tsx`, `separator.tsx`, `sheet.tsx`, `skeleton.tsx`, `switch.tsx`, `table.tsx`, `textarea.tsx`, `toast.tsx`.

### 4.16 Not moved

`constants/*`, `providers/query-provider.tsx`, `proxy.ts`, `instrumentation.ts`, `next.config.ts`, `scripts/*`. Only their import paths change.

## 5. Splits and merges

### 5.1 `lib/api/query-keys.ts`

`lib/api/query-key-roots.ts` keeps one constant per root prefix, with no parameters and no imports. These are the 38 roots in use today:

`current-user`, `owner-profile`, `gym`, `gym-overview`, `dashboard`, `reports`, `users`, `roles`, `platform-roles`, `permission-groups`, `platform-settings`, `organizations`, `plans`, `subscriptions`, `website`, `website-page`, `gym-website`, `support`, `member-support`, `saas-onboarding`, `operations`, `members`, `memberships`, `membership-products`, `attendance`, `leads`, `role-templates`, `staff`, `audit-log`, `security-audit`, `platform-finance`, `gym-finance`, `message-templates`, `communications`, `gym-communications`, `marketing`, `marketplace`, `gym-marketplace`.

Every other entry moves to the `keys.ts` of the feature that reads it, built as `[...roots.x, …]` with the same values. Today's parameter types (`MemberListFilter`, `AuditScope`, `ChargeStatus`, `SubscriptionStatus`) come with them, so the roots file imports nothing. Where a mutation in one feature invalidates another feature's prefix, it uses the root constant, for example `markSubscriptionPaid` → `["platform-finance"]` and every member write → `["members"]`. The 14 inline literal keys (section 7.3) become entries with the same values.

Nothing changes in key values, prefix nesting or invalidation targets. Phase 7 checks this against section 6 with a script that evaluates every factory with sample arguments before and after.

### 5.2 API modules

| Module | Goes to | Exports that go elsewhere |
| --- | --- | --- |
| `lib/api/members.ts` | `features/members/api/members.fetchers.ts` | `assignMembership`, `renewMembership`, `switchMembership`, `freezeMembership`, `unfreezeMembership`, `leaveMember`, `restoreMember` → `features/members/api/memberships.fetchers.ts` (Q4). `membership-records.ts` and `membership-products.ts` also go to `features/members/api/`. |
| `lib/api/finance.ts` | `features/gym-finance/api/gym-finance.fetchers.ts` | `getPlatformPayments`, `collectPlatformPayments`, `refundPlatformCharge`, `markSubscriptionFailed`, `getSettlements`, `createSettlement`, `getPlatformReport` → `features/platform-finance/api/platform-finance.fetchers.ts` |
| `lib/api/dashboard.ts` | `features/admin-dashboard/api/admin-dashboard.fetchers.ts` (`getDashboard`, `getDashboardActivity`) | `getDashboardOperations` → `features/operations/api/operations.fetchers.ts`. Nothing else: there is no owner part. |
| `lib/api/leads.ts` | `features/leads/api/leads.fetchers.ts` | `submitWebsiteEnquiry`, `submitWebsiteTrial` → `features/gym-website/api/public-website.fetchers.ts` (they use `publicApiClient`) |
| `lib/api/auth.ts` | `features/auth/api/auth.fetchers.ts` (`signIn`, `register`, `signOut`, password flows) | `getCurrentUser` → `lib/session/session.fetchers.ts` (Q2) |
| `lib/api/marketplace.ts` | split across marketplace sub-features | see 5.3 |

### 5.3 `lib/api/marketplace.ts` by sub-feature, and the duplicate merge

| Export | Callers today | Goes to |
| --- | --- | --- |
| `getMarketplaceSettings`, `updateMarketplaceSettings` | `admin-settings` | `marketplace/admin/api/admin.fetchers.ts` |
| `getMarketplaceGyms`, `getMarketplaceGym`, `updateGymMarketplace`, `getMarketplaceHistory` | `admin-gyms`, `admin-history`, `admin-gym-addon` | `marketplace/admin/api/admin.fetchers.ts` |
| `getMarketplaceCategories`, `createMarketplaceCategory`, `updateMarketplaceCategory` | `admin-categories` | `marketplace/catalog/api/catalog.fetchers.ts` |
| `getGymMarketplaceCategories`, `getGymMarketplaceProducts` | `owner-products`, `product-request-detail`, `product-reservations` | `marketplace/catalog/api/catalog.fetchers.ts` |
| `getGymMarketplace` (owner status) | `owner-status`, `owner-products`, `payment-detail`, `product-reservations` | `marketplace/shared/api/shared.fetchers.ts` |
| `getGymMarketplaceReservations`, `cancelGymMarketplaceReservation` | `product-reservations`, `cancellations`, `complaints`, `counter-desk` | `marketplace/reservations/api/reservations.fetchers.ts` |
| `createGymMarketplaceProduct`, `updateGymMarketplaceProduct`, `publishGymMarketplaceProduct` | **none** | **deleted** (duplicate merge, plan section 9.1). The used wrappers `createCatalogProduct`, `updateCatalogProduct` and `publishCatalogProduct` stay in `marketplace/catalog/api/catalog.fetchers.ts`, so requests don't change. |

After the merge each marketplace endpoint is wrapped once. Phase 6 checks this with a script that lists every `apiClient.<verb>(path)` and fails on a repeated method and path.

### 5.4 Types

| File | Goes to | Names that go elsewhere |
| --- | --- | --- |
| `types/finance.ts` | `features/gym-finance/types/finance.ts` | `CHARGE_STATUSES`, `ChargeStatus`, `PlatformCharge`, `PlatformPaymentsResponse`, `Settlement`, `SettlementsResponse`, `CreateSettlementRequest`, `PlatformReport` → `features/platform-finance/types/finance.ts` |
| `types/member.ts` | `features/members/types/member.ts` | `PaymentMethod`, `PAYMENT_METHODS` stay in `types/payment.ts` (Q7) |
| `types/plan.ts` | `features/subscriptions/types/plan.ts` | `PlanLimit` stays in `types/plan-limit.ts` (Q7) |
| `types/website.ts` | `features/platform-website/types/website.ts` | `GymWebsite` stays in `types/gym-website-host.ts` (Q7) |
| `types/auth.ts` | `lib/session/types.ts` (Q2) | `StaffTitle` and `RoleTemplateName` come from `types/staff.ts` into `lib/session/types.ts`; `features/staff` imports them from there |
| `types/dashboard.ts` | `features/admin-dashboard/types/dashboard.ts` (`PlatformStats`, `DashboardActivity`) | `OperationsDashboard`, `OperationsPlanCount`, `OperationsActivity`, `OperationsError` → `features/operations/types.ts` |
| `types/marketplace.ts` | `features/marketplace/shared/types.ts` | none (seven sub-features use it) |

### 5.5 Components and lib

| File | Goes to | Exports that go elsewhere |
| --- | --- | --- |
| `components/admin/plan-form-schema.ts` | `features/subscriptions/schemas/plan-form-schema.ts` | `rupeesToPaise`, `paiseToRupees` → `lib/format.ts` (Q7) |
| `components/owner/member-capabilities.ts` | `lib/session/member-capabilities.ts` | `visibleMembershipActions`, `canEditMember` and `MANAGE_ACTIONS` stay in `features/members/components/members/member-capabilities.ts`. Its test splits the same way (Q3, Q7). |
| `hooks/use-auth.ts` | `lib/session/use-current-user.ts` (`useCurrentUser`) | `useLogout` → `features/auth/api/auth.hooks.ts` (Q2) |
| `components/finance/labels.ts` | `features/gym-finance/constants.ts` | `chargeStatusLabel` → `features/platform-finance/constants.ts` |
| `components/owner/lead-form.ts` | `features/leads/components/lead-form.ts` | `websiteEnquiry`, `websiteTrial`, `publicEnquiryMessage`, `WEBSITE_NOT_FOUND` → `features/gym-website/components/public/public-enquiry-form.ts`, with their test cases. They serve only the public forms, matching the `leads.ts` owner/public split. |
| `components/owner/gates.test.tsx` | split | one `*-gate.test.tsx` beside each of the five gates (Q10). The old file tested five gates, not four: `ActiveGymSetupGate` too |
| `lib/api/query-keys.ts` | `lib/api/query-key-roots.ts` | sub-keys → each feature's `keys.ts` (5.1) |

For a split file, `git mv` takes the file to the destination that keeps most of it, so history follows the bulk. The exports that leave are cut and pasted unchanged.

## 6. Query key inventory

Every entry of `lib/api/query-keys.ts` with its value, where it is read (`query`) and where it is invalidated or written. Values must not change. Line-level detail can be regenerated from the script in section 11.

#### currentUser
`["current-user"]`
- invalidate: components/admin/platform-roles-view.tsx, components/admin/user-role-dialog.tsx, components/owner/product-dialog.tsx, components/owner/select-plan-dialog.tsx
- write: components/auth/session-expired-dialog.tsx, components/auth/sign-in-form.tsx
- query: hooks/use-auth.ts

#### ownerProfile
`["owner-profile"]`
- query: components/layout/dashboard-shell.tsx, components/owner/owner-dashboard.tsx, components/owner/owner-profile-form.tsx
- write: components/owner/owner-profile-form.tsx

#### gym
`["gym", "me"]`
- query: components/layout/dashboard-shell.tsx, components/owner/active-gym-setup-gate.tsx, components/owner/communication-gate.tsx, components/owner/gym-finance-gate.tsx, components/owner/gym-section.tsx, components/owner/members-gate.tsx, components/owner/owner-dashboard.tsx, components/owner/staff-gate.tsx, components/owner/subscription-overview.tsx
- write: components/owner/gym-create-form.tsx, components/owner/gym-edit-dialog.tsx, components/owner/gym-logo-field.tsx, components/owner/submit-gym-dialog.tsx

#### gymConfiguration
`["gym", "configuration"]`
- query: components/marketplace/inventory-view.tsx, components/marketplace/product-reservations.tsx, components/owner/gym-configuration-view.tsx, components/owner/member-profile.tsx
- write: components/owner/gym-configuration-records.tsx, components/owner/gym-configuration-view.tsx
- invalidate: components/owner/gym-configuration-records.tsx

#### gymWebsite
`["gym-website"]`
- query: components/owner/owner-website.tsx
- invalidate: components/owner/website-content-editor.tsx, components/owner/website-domain-panel.tsx, components/owner/website-media.tsx

#### marketing
`["marketing"]`
- invalidate: components/owner/marketing-settings.tsx
- query: components/owner/marketing-view.tsx

#### marketingOffers
`["marketing", "offers"]`
- query: components/owner/marketing-offers.tsx
- invalidate: components/owner/marketing-offers.tsx

#### marketingCoupons
`["marketing", "coupons"]`
- query: components/owner/marketing-offers.tsx
- invalidate: components/owner/marketing-offers.tsx

#### marketingCampaigns
`["marketing", "campaigns"]`
- query: components/owner/marketing-campaigns.tsx
- invalidate: components/owner/marketing-campaigns.tsx

#### marketingLoyalty
`["marketing", "loyalty"]`
- query: components/owner/marketing-loyalty.tsx, components/owner/marketing-members.tsx
- invalidate: components/owner/marketing-loyalty.tsx

#### gymWebsiteTemplates
`["gym-website", "templates"]`
- query: components/owner/owner-website.tsx

#### publicWebsite
`(subdomain: string) => ["website-page", subdomain]`
- query: components/public/gym-site.tsx

#### dashboard
`["dashboard"]`
- query: components/admin/admin-dashboard.tsx
- remove/refetch: components/admin/admin-dashboard.tsx
- invalidate: components/admin/organization-list.tsx

#### gymOverview
`["gym-overview"]`
- invalidate: components/owner/attendance-desk.tsx, components/owner/lead-detail.tsx, components/owner/lead-list.tsx
- query: components/owner/business-overview.tsx

#### reports
`["reports"]`
- query: components/owner/reports-view.tsx

#### memberSupportTickets
`(status = "", kind = "") => ["member-support", "tickets", status, kind]`
- query: components/owner/support-tickets.tsx

#### memberSupportTicket
`(id: string) => ["member-support", "ticket", id]`
- query: components/owner/support-tickets.tsx
- invalidate: components/owner/support-tickets.tsx

#### memberSupportFeedback
`["member-support", "feedback"]`
- query: components/owner/support-boards.tsx
- invalidate: components/owner/support-boards.tsx

#### memberSupportMessages
`["member-support", "trainer-messages"]`
- query: components/owner/support-boards.tsx
- invalidate: components/owner/support-boards.tsx

#### memberSupportAnnouncements
`["member-support", "announcements"]`
- query: components/owner/support-boards.tsx
- invalidate: components/owner/support-boards.tsx

#### dashboardOperations
`["dashboard", "operations"]`
- query: components/admin/operations-dashboard.tsx
- invalidate: components/admin/organization-dialogs.tsx

#### technicalMonitoring
`["operations", "monitoring"]`
- query: components/admin/technical-monitoring.tsx

#### technicalLogs
`["operations", "logs"]`
- query: components/admin/technical-monitoring.tsx
- invalidate: components/admin/technical-monitoring.tsx

#### technicalJobs
`["operations", "jobs"]`
- query: components/admin/technical-monitoring.tsx

#### technicalSecurity
`["operations", "security"]`
- query: components/admin/technical-monitoring.tsx

#### technicalBackups
`["operations", "backups"]`
- query: components/admin/technical-records.tsx
- invalidate: components/admin/technical-records.tsx

#### technicalRestores
`["operations", "restores"]`
- query: components/admin/technical-records.tsx
- invalidate: components/admin/technical-records.tsx

#### technicalDeployments
`["operations", "deployments"]`
- query: components/admin/technical-records.tsx
- invalidate: components/admin/technical-records.tsx

#### technicalIncidents
`["operations", "incidents"]`
- query: components/admin/technical-records.tsx
- invalidate: components/admin/technical-records.tsx

#### dashboardActivity
`(from: string, to: string) => ["dashboard", "activity", from, to]`
- query: components/admin/admin-dashboard.tsx

#### users
`["users"]`
- invalidate: components/admin/user-profile-panels.tsx, components/admin/user-profile.tsx, components/admin/user-role-dialog.tsx

#### usersList
`(query = "", cursor = "") => ["users", query.trim(), cursor]`
- query: components/admin/users-table.tsx

#### ownerList
`(query: string, cursor = "") => ["users", "owners", query, cursor]`
- query: components/admin/owner-list.tsx

#### userProfile
`(id: string) => ["users", id]`
- write: components/admin/user-profile-panels.tsx, components/admin/user-profile.tsx
- invalidate: components/admin/user-profile-panels.tsx
- query: components/admin/user-profile.tsx

#### userLogins
`(id: string) => ["users", id, "logins"]`
- query: components/admin/user-profile-panels.tsx

#### userHistory
`(id: string) => ["users", id, "history"]`
- invalidate: components/admin/user-profile-panels.tsx
- query: components/admin/user-profile-panels.tsx

#### userSessions
`(id: string) => ["users", id, "sessions"]`
- invalidate: components/admin/user-profile-panels.tsx
- query: components/admin/user-profile-panels.tsx

#### roles
`["roles"]`
- invalidate: components/admin/platform-roles-view.tsx
- query: components/admin/user-role-dialog.tsx

#### platformRoles
`["platform-roles"]`
- query: components/admin/platform-roles-view.tsx
- invalidate: components/admin/platform-roles-view.tsx

#### permissionGroups
`["permission-groups"]`
- query: components/admin/permission-groups.tsx, components/admin/platform-roles-view.tsx
- invalidate: components/admin/permission-groups.tsx

#### platformRoleAudit
`["platform-roles", "audit"]`
- invalidate: components/admin/permission-groups.tsx, components/admin/platform-roles-view.tsx
- query: components/admin/platform-role-audit.tsx

#### platformSettings
`["platform-settings"]`
- query: components/admin/platform-settings-view.tsx
- invalidate: components/admin/platform-settings-view.tsx

#### organizations
`["organizations"]`
- invalidate: components/admin/organization-dialogs.tsx, components/admin/organization-list.tsx, components/admin/organization-profile.tsx

#### organizationList
`(q: string, status: string, verified: string, cursor = "") =>`
- query: components/admin/organization-list.tsx, components/admin/support-gym-select.tsx

#### organization
`(id: string) => ["organizations", id]`
- write: components/admin/organization-dialogs.tsx, components/admin/organization-profile.tsx
- query: components/admin/organization-profile.tsx

#### organizationHistory
`(id: string) => ["organizations", id, "history"]`
- query: components/admin/organization-profile.tsx

#### organizationBranches
`(id: string) => ["organizations", id, "branches"]`
- query: components/admin/organization-profile.tsx

#### gymPermissions
`(id: string) => ["organizations", id, "permissions"]`
- query: components/admin/gym-features.tsx
- remove/refetch: components/admin/gym-features.tsx
- write: components/admin/gym-features.tsx
- invalidate: components/admin/gym-features.tsx

#### gymPermissionAudit
`(id: string, cursor = "") => ["organizations", id, "permissions", "audit", cursor]`
- query: components/admin/gym-features.tsx

#### organizationSubscriptions
`(id: string) => ["organizations", id, "subscriptions"]`
- query: components/admin/organization-entitlement.tsx, components/admin/organization-website.tsx
- invalidate: components/admin/organization-entitlement.tsx

#### plans
`["plans"]`
- invalidate: components/admin/deactivate-plan-dialog.tsx, components/admin/plan-dialog.tsx, components/admin/plans-table.tsx
- query: components/admin/organization-entitlement.tsx, components/owner/plan-list.tsx

#### plansAll
`["plans", "all"]`
- query: components/admin/plans-table.tsx

#### websiteSettings
`["website", "settings"]`
- query: components/admin/website-settings.tsx
- invalidate: components/admin/website-settings.tsx

#### websiteTemplates
`["website", "templates"]`
- query: components/admin/organization-website.tsx, components/admin/website-templates.tsx
- invalidate: components/admin/website-templates.tsx

#### websiteHostnames
`["website", "hostnames"]`
- invalidate: components/admin/organization-website.tsx, components/admin/website-settings.tsx

#### websiteHostnamePage
`(cursor = "") => ["website", "hostnames", cursor]`
- query: components/admin/website-settings.tsx

#### organizationWebsite
`(id: string) => ["organizations", id, "website"]`
- query: components/admin/organization-website.tsx
- write: components/admin/organization-website.tsx

#### supportTickets
`(status: string, priority: string, gymId: string) =>`
- query: components/admin/support-tickets.tsx

#### supportTicket
`(id: string) => ["support", "ticket", id]`
- query: components/admin/support-tickets.tsx
- invalidate: components/admin/support-tickets.tsx

#### supportHistory
`(gymId: string) => ["support", "history", gymId]`
- query: components/admin/support-organization.tsx

#### supportOnboarding
`(gymId: string) => ["support", "onboarding", gymId]`
- query: components/admin/support-organization.tsx
- invalidate: components/admin/support-organization.tsx

#### supportAnnouncements
`["support", "announcements"]`
- query: components/admin/support-publishing.tsx
- invalidate: components/admin/support-publishing.tsx

#### supportNotifications
`["support", "notifications"]`
- query: components/admin/support-publishing.tsx
- invalidate: components/admin/support-publishing.tsx

#### supportReleases
`["support", "release-notes"]`
- query: components/admin/support-publishing.tsx
- invalidate: components/admin/support-publishing.tsx

#### supportArticles
`["support", "articles"]`
- query: components/admin/support-knowledge.tsx
- invalidate: components/admin/support-knowledge.tsx

#### supportFeedback
`["support", "feedback"]`
- query: components/admin/support-knowledge.tsx
- invalidate: components/admin/support-knowledge.tsx

#### saasOnboarding
`(filter: string) => ["saas-onboarding", filter]`
- query: components/admin/saas-onboarding-view.tsx

#### saasOnboardingGym
`(gymId: string) => ["saas-onboarding", "gym", gymId]`
- query: components/admin/saas-onboarding-view.tsx

#### subscriptions
`["subscriptions"]`
- remove/refetch: components/admin/admin-dashboard.tsx
- invalidate: components/admin/fail-subscription-dialog.tsx, components/admin/mark-paid-dialog.tsx

#### subscriptionsMe
`["subscriptions", "me"]`
- invalidate: components/owner/select-plan-dialog.tsx
- query: components/owner/subscription-overview.tsx

#### subscriptionsList
`(status: SubscriptionStatus | "all", query = "", cursor = "") =>`
- query: components/admin/subscriptions-table.tsx

#### subscriptionsCollected
`["subscriptions", "collected"]`
- query: components/admin/admin-dashboard.tsx

#### members
`["members"]`
- invalidate: components/owner/assign-membership-dialog.tsx, components/owner/member-dialog.tsx, components/owner/member-import-dialog.tsx, components/owner/member-profile.tsx, components/owner/membership-action-dialog.tsx, components/owner/membership-change-dialog.tsx
- query: components/owner/support-members.tsx

#### membersList
`(filter: MemberListFilter, query = "", accountStatus = "", tag = "", cursor = "") =>`
- query: components/owner/members-table.tsx

#### membersCollected
`(filter: MemberListFilter) => ["members", "collected", filter]`
- query: components/owner/dashboard-queries.ts, components/owner/send-message-form.tsx

#### membersSummary
`["members", "summary"]`
- query: components/owner/dashboard-queries.ts, components/owner/member-status-cards.tsx

#### reservationMembers
`["members", "reservation-picker"]`
- query: components/marketplace/complaints.tsx, components/marketplace/product-requests.tsx, components/marketplace/product-reservations.tsx

#### memberProfile
`(id: string) => ["members", "profile", id]`
- query: components/owner/member-profile.tsx, components/owner/membership-change-dialog.tsx
- write: components/owner/member-profile.tsx
- invalidate: components/owner/member-profile.tsx

#### memberHistory
`(id: string) => ["members", "history", id]`
- invalidate: components/owner/member-profile.tsx
- query: components/owner/member-profile.tsx

#### membershipProducts
`["membership-products"]`
- query: components/owner/assign-membership-dialog.tsx, components/owner/membership-action-dialog.tsx, components/owner/membership-change-dialog.tsx, components/owner/products-list.tsx, components/owner/website-content-editor.tsx
- invalidate: components/owner/deactivate-product-dialog.tsx, components/owner/product-dialog.tsx, components/owner/products-list.tsx

#### expiredMemberships
`["memberships", "expired"]`
- query: components/owner/membership-management.tsx

#### membershipCancellations
`["memberships", "cancellations"]`
- query: components/owner/membership-management.tsx

#### membershipHistory
`(memberId: string) => ["memberships", "history", memberId]`
- query: components/owner/membership-management.tsx

#### attendance
`["attendance"]`
- invalidate: components/owner/attendance-desk.tsx

#### attendanceHistory
`(memberId: string, day: string) => ["attendance", "history", memberId, day]`
- query: components/owner/attendance-reports.tsx

#### attendanceDaily
`(day: string) => ["attendance", "daily", day]`
- query: components/owner/attendance-reports.tsx

#### attendanceMonthly
`(month: string) => ["attendance", "monthly", month]`
- query: components/owner/attendance-reports.tsx

#### attendanceAlerts
`["attendance", "alerts"]`
- query: components/owner/attendance-reports.tsx

#### attendanceCode
`(memberId: string) => ["attendance", "code", memberId]`
- query: components/owner/attendance-desk.tsx

#### leads
`["leads"]`
- invalidate: components/owner/lead-detail.tsx, components/owner/lead-list.tsx

#### leadsList
`(stage: string, source: string) => ["leads", "list", stage, source]`
- query: components/owner/lead-list.tsx

#### lead
`(id: string) => ["leads", "detail", id]`
- query: components/owner/lead-detail.tsx
- invalidate: components/owner/lead-detail.tsx

#### leadHistory
`(id: string) => ["leads", "history", id]`
- query: components/owner/lead-detail.tsx
- invalidate: components/owner/lead-detail.tsx

#### leadReport
`["leads", "report"]`
- query: components/owner/lead-list.tsx

#### roleTemplates
`["role-templates"]`
- query: components/admin/role-templates-table.tsx, components/owner/staff-dialog.tsx
- invalidate: components/admin/role-templates-table.tsx

#### staff
`["staff"]`
- query: components/owner/lead-detail.tsx, components/owner/staff-table.tsx, components/owner/website-content-editor.tsx
- invalidate: components/owner/staff-dialog.tsx, components/owner/staff-table.tsx

#### staffTrainers
`["staff", "trainers"]`
- query: components/owner/support-boards.tsx

#### staffReception
`["staff", "reception"]`
- UNUSED

#### staffManagers
`["staff", "managers"]`
- UNUSED

#### staffProfile
`(id: string) => ["staff", "profile", id]`
- query: components/owner/staff-dialog.tsx
- invalidate: components/owner/staff-dialog.tsx

#### auditLog
`["audit-log"]`
- remove/refetch: components/admin/admin-dashboard.tsx
- invalidate: components/admin/role-templates-table.tsx, components/owner/staff-dialog.tsx, components/owner/staff-table.tsx

#### securityAuditLogs
`(category: string, gymId: string) => ["security-audit", "logs", category, gymId]`
- query: components/admin/security-audit-log.tsx

#### securityAuditActivity
`(gymId: string) => ["security-audit", "activity", gymId]`
- query: components/admin/security-audit-log.tsx
- invalidate: components/admin/security-audit-log.tsx

#### securityLogins
`(result: string) => ["security-audit", "logins", result]`
- query: components/admin/security-audit-access.tsx

#### securityUserLogins
`(userId: string) => ["security-audit", "users", userId, "logins"]`
- query: components/admin/security-audit-access.tsx
- invalidate: components/admin/security-audit-access.tsx

#### securityAlerts
`["security-audit", "alerts"]`
- query: components/admin/security-audit-access.tsx

#### securitySessions
`["security-audit", "sessions"]`
- query: components/admin/security-audit-access.tsx
- invalidate: components/admin/security-audit-access.tsx

#### securityApiAccess
`["security-audit", "api-access"]`
- query: components/admin/security-audit-access.tsx

#### securityDataAccess
`["security-audit", "data-access"]`
- invalidate: components/admin/security-audit-access.tsx, components/admin/security-audit-log.tsx
- query: components/admin/security-audit-access.tsx

#### auditLogList
`(scope: AuditScope, from = "", to = "", cursor = "") => ["audit-log", scope, from, to, cursor]`
- query: components/admin/admin-dashboard.tsx, components/admin/audit-log-table.tsx

#### platformFinance
`["platform-finance"]`
- invalidate: components/admin/fail-subscription-dialog.tsx, components/admin/mark-paid-dialog.tsx, components/admin/platform-payments.tsx, components/admin/platform-settlements.tsx

#### platformPayments
`(status: ChargeStatus | "all", from: string, to: string, gymId: string, cursor = "") =>`
- query: components/admin/platform-payments.tsx

#### platformPaymentsCollected
`(status: ChargeStatus | "all", from: string, to: string) =>`
- query: components/admin/platform-finance-view.tsx

#### platformSettlements
`["platform-finance", "settlements"]`
- query: components/admin/platform-settlements.tsx

#### platformReport
`(from: string, to: string) => ["platform-finance", "report", from, to]`
- query: components/admin/finance-kpis.tsx, components/admin/platform-report.tsx

#### gymFinance
`["gym-finance"]`
- invalidate: components/owner/assign-membership-dialog.tsx, components/owner/expense-form.tsx, components/owner/gym-finance-view.tsx, components/owner/membership-action-dialog.tsx, components/owner/membership-change-dialog.tsx

#### gymIncome
`["gym-finance", "income"]`
- query: components/owner/dashboard-queries.ts

#### gymIncomeCollected
`(from: string, to: string) => ["gym-finance", "income", "collected", from, to]`
- query: components/owner/gym-finance-view.tsx

#### gymExpenses
`["gym-finance", "expenses"]`
- UNUSED

#### gymExpensesCollected
`(from: string, to: string) => ["gym-finance", "expenses", "collected", from, to]`
- query: components/owner/gym-finance-view.tsx

#### gymRecentTransactions
`(from: string, to: string) => ["gym-finance", "transactions", "recent", from, to]`
- query: components/owner/gym-finance-view.tsx

#### gymTransactionsList
`(from: string, to: string, kind: string, method: string, q: string, sort: string) =>`
- query: components/owner/finance-transactions.tsx

#### gymOutstanding
`["gym-finance", "outstanding"]`
- UNUSED

#### gymOutstandingQuery
`(query: string) => ["gym-finance", "outstanding", query.trim()]`
- query: components/owner/finance-queries.ts

#### gymLedger
`(from: string, to: string) => ["gym-finance", "ledger", from, to]`
- UNUSED

#### gymReport
`(from: string, to: string) => ["gym-finance", "report", from, to]`
- query: components/owner/dashboard-collection.tsx, components/owner/gym-finance-view.tsx

#### gymInvoice
`(id: string) => ["gym-finance", "invoice", id]`
- query: components/owner/payment-document.tsx

#### gymReceipt
`(id: string) => ["gym-finance", "receipt", id]`
- query: components/owner/payment-document.tsx

#### messageTemplates
`["message-templates"]`
- query: components/admin/communications-view.tsx, components/owner/automations-panel.tsx, components/owner/remind-member-dialog.tsx, components/owner/send-message-form.tsx
- invalidate: components/admin/message-template-dialog.tsx

#### communicationAnalytics
`(from: string, to: string) => ["communications", "analytics", from, to]`
- query: components/admin/communications-view.tsx

#### gymMessages
`["gym-communications", "messages"]`
- invalidate: components/owner/automations-panel.tsx, components/owner/remind-member-dialog.tsx, components/owner/send-message-form.tsx

#### gymMessagesRange
`(from: string, to: string) => ["gym-communications", "messages", from, to]`
- query: components/owner/message-history.tsx

#### gymAutomations
`["gym-communications", "automations"]`
- query: components/owner/automations-panel.tsx
- invalidate: components/owner/automations-panel.tsx

#### marketplace
`["marketplace"]`
- invalidate: components/marketplace/admin-categories.tsx, components/marketplace/admin-gyms.tsx, components/marketplace/admin-settings.tsx

#### marketplaceSettings
`["marketplace", "settings"]`
- query: components/marketplace/admin-settings.tsx
- invalidate: components/marketplace/admin-settings.tsx

#### marketplaceGyms
`["marketplace", "gyms"]`
- query: components/marketplace/admin-gym-addon.tsx, components/marketplace/admin-gyms.tsx, components/marketplace/admin-history.tsx
- invalidate: components/marketplace/admin-gym-addon.tsx

#### marketplaceHistory
`(gymId = "") => ["marketplace", "history", gymId]`
- query: components/marketplace/admin-history.tsx

#### marketplaceCategories
`["marketplace", "categories"]`
- query: components/marketplace/admin-categories.tsx

#### marketplaceAddon
`["marketplace", "addon"]`
- query: components/marketplace/admin-addon-catalog.tsx
- invalidate: components/marketplace/admin-addon-catalog.tsx
- write: components/marketplace/admin-addon-catalog.tsx

#### marketplaceGymAddon
`(gymId: string) => ["marketplace", "gyms", gymId, "addon"]`
- query: components/marketplace/admin-gym-addon.tsx
- invalidate: components/marketplace/admin-gym-addon.tsx

#### marketplaceGymAddonHistory
`(gymId: string) => ["marketplace", "gyms", gymId, "addon", "history"]`
- query: components/marketplace/admin-gym-addon.tsx
- invalidate: components/marketplace/admin-gym-addon.tsx

#### adminCatalogProducts
`(status = "") => ["marketplace", "products", status]`
- query: components/marketplace/admin-products.tsx
- invalidate: components/marketplace/admin-products.tsx

#### productPolicies
`["marketplace", "product-policies"]`
- query: components/marketplace/admin-policies.tsx
- invalidate: components/marketplace/admin-policies.tsx

#### productReports
`["marketplace", "product-reports"]`
- query: components/marketplace/admin-products.tsx
- invalidate: components/marketplace/admin-products.tsx

#### gymMarketplace
`["gym-marketplace"]`
- invalidate: components/marketplace/owner-addon.tsx, components/marketplace/owner-products.tsx
- query: components/marketplace/owner-products.tsx, components/marketplace/owner-status.tsx, components/marketplace/payment-detail.tsx, components/marketplace/product-reservations.tsx

#### gymMarketplaceCategories
`["gym-marketplace", "categories"]`
- query: components/marketplace/owner-products.tsx, components/marketplace/product-request-detail.tsx

#### gymMarketplaceProducts
`["gym-marketplace", "products"]`
- query: components/marketplace/owner-products.tsx, components/marketplace/product-request-detail.tsx, components/marketplace/product-reservations.tsx
- invalidate: components/marketplace/product-request-detail.tsx

#### gymMarketplaceReservations
`["gym-marketplace", "reservations"]`
- invalidate: components/marketplace/cancellation-detail.tsx, components/marketplace/counter-desk.tsx, components/marketplace/payment-detail.tsx, components/marketplace/product-reservations.tsx, components/marketplace/upi-payment-form.tsx
- query: components/marketplace/cancellations.tsx, components/marketplace/complaints.tsx, components/marketplace/product-reservations.tsx

#### gymMarketplaceAddon
`["gym-marketplace", "addon"]`
- query: components/marketplace/owner-addon.tsx
- write: components/marketplace/owner-addon.tsx

#### sellerProfile
`["gym-marketplace", "seller-profile"]`
- query: components/marketplace/owner-products.tsx, components/marketplace/product-request-detail.tsx, components/marketplace/product-reservations.tsx, components/marketplace/seller-profile.tsx
- invalidate: components/marketplace/seller-profile.tsx

#### sellerQr
`["gym-marketplace", "seller-profile", "qr"]`
- query: components/marketplace/payment-instructions.tsx, components/marketplace/seller-profile.tsx
- invalidate: components/marketplace/seller-profile.tsx

#### inventory
`["gym-marketplace", "inventory"]`
- invalidate: components/marketplace/cancellation-detail.tsx, components/marketplace/counter-desk.tsx, components/marketplace/inventory-view.tsx, components/marketplace/payment-detail.tsx, components/marketplace/product-reservations.tsx
- query: components/marketplace/inventory-view.tsx, components/marketplace/owner-products.tsx, components/marketplace/product-reservations.tsx

#### inventoryMovements
`(productId = "") => ["gym-marketplace", "inventory", "movements", productId]`
- query: components/marketplace/inventory-view.tsx

#### reservationUpiQr
`(reservationId: string) => ["gym-marketplace", "reservations", reservationId, "upi-qr"]`
- query: components/marketplace/payment-instructions.tsx

#### gymReservation
`(reservationId: string) => ["gym-marketplace", "reservation", reservationId]`
- query: components/marketplace/cancellation-detail.tsx, components/marketplace/counter-desk.tsx, components/marketplace/payment-detail.tsx
- invalidate: components/marketplace/counter-desk.tsx, components/marketplace/payment-detail.tsx, components/marketplace/upi-payment-form.tsx

#### paymentVerifications
`["gym-marketplace", "payment-verifications"]`
- invalidate: components/marketplace/payment-detail.tsx, components/marketplace/upi-payment-form.tsx
- query: components/marketplace/payment-queue.tsx

#### paymentVerification
`(reservationId: string) => ["gym-marketplace", "payment-verification", reservationId]`
- query: components/marketplace/payment-detail.tsx
- invalidate: components/marketplace/payment-detail.tsx, components/marketplace/upi-payment-form.tsx

#### paymentProof
`(proofId: string) => ["gym-marketplace", "payment-proofs", proofId]`
- query: components/marketplace/payment-detail.tsx

#### productRequests
`(status = "", member = "") => ["gym-marketplace", "product-requests", status, member.trim()]`
- query: components/marketplace/product-requests.tsx

#### productRequest
`(requestId: string) => ["gym-marketplace", "product-request", requestId]`
- query: components/marketplace/product-request-detail.tsx
- invalidate: components/marketplace/product-request-detail.tsx

#### requestImage
`(requestId: string, imageId: string) => ["gym-marketplace", "product-request", requestId, "image", imageId]`
- query: components/marketplace/product-request-detail.tsx

#### cancellations
`(status = "") => ["gym-marketplace", "cancellations", status]`
- query: components/marketplace/cancellation-detail.tsx, components/marketplace/cancellations.tsx

#### marketplaceComplaints
`["gym-marketplace", "complaints"]`
- query: components/marketplace/complaints.tsx
- invalidate: components/marketplace/complaints.tsx

#### adminComplaints
`["marketplace", "complaints"]`
- query: components/marketplace/admin-complaints.tsx
- invalidate: components/marketplace/admin-complaints.tsx

#### ownerMarketplaceReport
`["gym-marketplace", "report"]`
- query: components/marketplace/marketplace-report.tsx

#### adminMarketplaceReport
`["marketplace", "report"]`
- query: components/marketplace/marketplace-report.tsx

#### ownerMarketplaceAudit
`["gym-marketplace", "audit"]`
- query: components/marketplace/marketplace-audit.tsx

#### adminMarketplaceAudit
`["marketplace", "audit"]`
- query: components/marketplace/marketplace-audit.tsx

#### ownerNotifications
`["gym-marketplace", "notifications"]`
- query: components/marketplace/marketplace-notifications.tsx
- invalidate: components/marketplace/marketplace-notifications.tsx

#### adminNotifications
`["marketplace", "notifications"]`
- query: components/marketplace/marketplace-notifications.tsx
- invalidate: components/marketplace/marketplace-notifications.tsx

#### adminPaymentVerifications
`["marketplace", "payment-verifications"]`
- query: components/marketplace/admin-payment-reviews.tsx

#### adminPaymentVerification
`(reservationId: string) => ["marketplace", "payment-verification", reservationId]`
- query: components/marketplace/admin-payment-reviews.tsx

#### adminPaymentProof
`(proofId: string) => ["marketplace", "payment-proofs", proofId]`
- query: components/marketplace/admin-payment-reviews.tsx

#### pickups
`(view: string) => ["gym-marketplace", "pickups", view]`
- query: components/marketplace/counter-queue.tsx

#### pickupSearch
`(reservationNumber: string, member: string) => ["gym-marketplace", "pickups", "search", reservationNumber, member]`
- query: components/marketplace/counter-queue.tsx

#### counter
`(reservationId: string) => ["gym-marketplace", "counter", reservationId]`
- query: components/marketplace/counter-desk.tsx
- invalidate: components/marketplace/counter-desk.tsx

#### pickupReceipt
`(reservationId: string) => ["gym-marketplace", "receipt", reservationId]`
- query: components/marketplace/counter-desk.tsx
- invalidate: components/marketplace/counter-desk.tsx

#### reconciliations
`["gym-marketplace", "reconciliations"]`
- UNUSED

#### ["saas-onboarding"] (inline literal)
- invalidate: components/admin/saas-onboarding-view.tsx:50

#### ["security-audit", "logs"] (inline literal)
- invalidate: components/admin/security-audit-access.tsx:198

#### ["support", "tickets"] (inline literal)
- invalidate: components/admin/support-tickets.tsx:75, components/admin/support-tickets.tsx:76

#### ["gym-marketplace", "cancellations"] (inline literal)
- invalidate: components/marketplace/cancellation-detail.tsx:59, components/marketplace/cancellations.tsx:115

#### ["gym-marketplace", "reservation"] (inline literal)
- invalidate: components/marketplace/cancellation-detail.tsx:62

#### ["gym-marketplace", "pickups"] (inline literal)
- invalidate: components/marketplace/counter-desk.tsx:134

#### ["gym-marketplace", "product-requests"] (inline literal)
- invalidate: components/marketplace/product-request-detail.tsx:72, components/marketplace/product-requests.tsx:151

#### ["memberships"] (inline literal)
- invalidate: components/owner/membership-change-dialog.tsx:88, components/owner/membership-management.tsx:172

#### ["member-support", "tickets"] (inline literal)
- invalidate: components/owner/support-tickets.tsx:42, components/owner/support-tickets.tsx:101


## 7. Inline queries and mutations that become hooks

### 7.1 `useQuery` / `useInfiniteQuery` / `useQueries` / `useMutation` in components (244 calls in 124 files)

`touches` lists every key the mutation's callbacks name.

#### components/admin/admin-dashboard.tsx → `features/admin-dashboard/components/admin-dashboard.tsx`
- L471 `useQuery` key `queryKeys.dashboard` → getDashboard
- L472 `useQuery` key `queryKeys.dashboardActivity(dates.from, dates.to)` → getDashboardActivity
- L477 `useQuery` key `queryKeys.subscriptionsCollected` → collectSubscriptions
- L482 `useQuery` key `queryKeys.auditLogList("platform", dates.from, dates.to)` → getAuditLog

#### components/admin/audit-log-table.tsx → `features/audit-log/components/audit-log-table.tsx`
- L25 `useQuery` key `queryKeys.auditLogList(scope, "", "", cursor)` → getAuditLog

#### components/admin/communications-view.tsx → `features/communications/components/admin/communications-view.tsx`
- L29 `useQuery` key `queryKeys.messageTemplates` → getMessageTemplates
- L34 `useQuery` key `queryKeys.communicationAnalytics(applied.from, applied.to)` → getCommunicationAnalytics

#### components/admin/deactivate-plan-dialog.tsx → `features/subscriptions/components/admin/deactivate-plan-dialog.tsx`
- L30 `useMutation` → updatePlan; touches `queryKeys.plans` (in-callback toast)

#### components/admin/fail-subscription-dialog.tsx → `features/subscriptions/components/admin/fail-subscription-dialog.tsx`
- L38 `useMutation` → markSubscriptionFailed; touches `queryKeys.subscriptions`, `queryKeys.platformFinance` (in-callback toast)

#### components/admin/finance-kpis.tsx → `features/platform-finance/components/finance-kpis.tsx`
- L39 `useQuery` key `queryKeys.platformReport(from, to)` → getPlatformReport

#### components/admin/gym-features.tsx → `features/organizations/components/gym-features.tsx`
- L71 `useQuery` key `queryKeys.gymPermissions(gymId)` → getGymFeaturePermissions
- L75 `useMutation` → updateGymFeaturePermission; touches `queryKeys.gymPermissions`
- L142 `useQuery` key `queryKeys.gymPermissionAudit(gymId, cursor)` → getGymFeaturePermissionAudit

#### components/admin/mark-paid-dialog.tsx → `features/subscriptions/components/admin/mark-paid-dialog.tsx`
- L58 `useMutation` → markSubscriptionPaid; touches `queryKeys.subscriptions`, `queryKeys.platformFinance` (in-callback toast)

#### components/admin/operations-dashboard.tsx → `features/operations/components/operations-dashboard.tsx`
- L178 `useQuery` key `queryKeys.dashboardOperations` → getDashboardOperations

#### components/admin/organization-entitlement.tsx → `features/organizations/components/organization-entitlement.tsx`
- L50 `useQuery` key `queryKeys.organizationSubscriptions(organizationId)` → getOrganizationSubscriptions
- L54 `useQuery` key `queryKeys.plans` → getAvailablePlans
- L64 `useMutation` → assignOrganizationPlan; touches `(via a helper in the file)` (in-callback toast)
- L74 `useMutation` → changeOrganizationPlan; touches `(via a helper in the file)` (in-callback toast)
- L88 `useMutation` → suspendOrganizationPlan; touches `(via a helper in the file)` (in-callback toast)
- L97 `useMutation` → resumeOrganizationPlan; touches `(via a helper in the file)` (in-callback toast)

#### components/admin/organization-list.tsx → `features/organizations/components/organization-list.tsx`
- L95 `useQuery` key `queryKeys.organizationList(search, status, verified, cursor)` → listOrganizations

#### components/admin/organization-profile.tsx → `features/organizations/components/organization-profile.tsx`
- L61 `useQuery` key `queryKeys.organization(id)` → getOrganization
- L66 `useInfiniteQuery` key `queryKeys.organizationHistory(id)` → getOrganizationHistory
- L73 `useQuery` key `queryKeys.organizationBranches(id)` → getOrganizationBranches
- L78 `useMutation` → unverifyOrganization, verifyOrganization; touches `queryKeys.organization`, `queryKeys.organizations` (in-callback toast)

#### components/admin/organization-website.tsx → `features/platform-website/components/organization-website.tsx`
- L47 `useQuery` key `queryKeys.organizationWebsite(organizationId)` → getOrganizationWebsite
- L51 `useQuery` key `queryKeys.websiteTemplates` → getWebsiteTemplates
- L52 `useQuery` key `queryKeys.organizationSubscriptions(organizationId)` → getOrganizationSubscriptions

#### components/admin/owner-list.tsx → `features/users/components/owner-list.tsx`
- L42 `useQuery` key `queryKeys.ownerList(search, cursor)` → listGymOwners

#### components/admin/permission-groups.tsx → `features/access-control/components/permission-groups.tsx`
- L18 `useQuery` key `queryKeys.permissionGroups` → getPermissionGroups

#### components/admin/plans-table.tsx → `features/subscriptions/components/admin/plans-table.tsx`
- L38 `useQuery` key `queryKeys.plansAll` → getAllPlans
- L39 `useMutation` → updatePlan; touches `queryKeys.plans` (in-callback toast)
- L162 `useMutation` → deletePlan; touches `queryKeys.plans` (in-callback toast)

#### components/admin/platform-finance-view.tsx → `features/platform-finance/components/platform-finance-view.tsx`
- L26 `useQuery` key `queryKeys.platformPaymentsCollected(applied.status, applied.from, applied.to)` → collectPlatformPayments

#### components/admin/platform-payments.tsx → `features/platform-finance/components/platform-payments.tsx`
- L80 `useQuery` key `queryKeys.platformPayments(filters.status, filters.from, filters.to, filters.gymId, cursor)` → getPlatformPayments
- L223 `useMutation` → refundPlatformCharge; touches `queryKeys.platformFinance` (in-callback toast)

#### components/admin/platform-report.tsx → `features/platform-finance/components/platform-report.tsx`
- L49 `useQuery` key `queryKeys.platformReport(range.from, range.to)` → getPlatformReport

#### components/admin/platform-role-audit.tsx → `features/access-control/components/platform-role-audit.tsx`
- L22 `useQuery` key `queryKeys.platformRoleAudit` → getPlatformRoleAudit

#### components/admin/platform-roles-view.tsx → `features/access-control/components/platform-roles-view.tsx`
- L49 `useQuery` key `queryKeys.platformRoles` → getPlatformRoles
- L50 `useQuery` key `queryKeys.permissionGroups` → getPermissionGroups

#### components/admin/platform-settings-view.tsx → `features/platform-settings/components/platform-settings-view.tsx`
- L28 `useQuery` key `queryKeys.platformSettings` → getPlatformSettings

#### components/admin/platform-settlements.tsx → `features/platform-finance/components/platform-settlements.tsx`
- L33 `useQuery` key `queryKeys.platformSettlements` → getSettlements
- L37 `useMutation` → createSettlement; touches `queryKeys.platformFinance` (in-callback toast)

#### components/admin/role-templates-table.tsx → `features/staff/components/admin/role-templates-table.tsx`
- L17 `useQuery` key `queryKeys.roleTemplates` → getRoleTemplates
- L50 `useMutation` → updateRoleTemplate; touches `queryKeys.roleTemplates`, `queryKeys.auditLog` (in-callback toast)

#### components/admin/saas-onboarding-view.tsx → `features/saas-onboarding/components/saas-onboarding-view.tsx`
- L34 `useQuery` key `queryKeys.saasOnboarding(filter)` → getOnboarding
- L122 `useQuery` key `queryKeys.saasOnboardingGym(gymId)` → getOnboardingGym

#### components/admin/security-audit-access.tsx → `features/security-audit/components/security-audit-access.tsx`
- L52 `useQuery` key `queryKeys.securityLogins(result)` → getAuditLogins
- L78 `useQuery` key `queryKeys.securityUserLogins(opened ?? "")` → getUserAuditLogins
- L127 `useQuery` key `queryKeys.securityAlerts` → getSecurityAlerts
- L151 `useQuery` key `queryKeys.securitySessions` → getAuditSessions
- L214 `useQuery` key `queryKeys.securityApiAccess` → getApiAccess
- L237 `useQuery` key `queryKeys.securityDataAccess` → getDataAccess

#### components/admin/security-audit-log.tsx → `features/security-audit/components/security-audit-log.tsx`
- L25 `useQuery` key `queryKeys.securityAuditLogs(applied.category, applied.gymId)` → getAuditLogs
- L100 `useQuery` key `queryKeys.securityAuditActivity(opened ?? "")` → getOrganizationActivity

#### components/admin/subscriptions-table.tsx → `features/subscriptions/components/admin/subscriptions-table.tsx`
- L48 `useQuery` key `queryKeys.subscriptionsList(filter, query, cursor)` → getSubscriptions

#### components/admin/support-gym-select.tsx → `features/platform-support/components/support-gym-select.tsx`
- L9 `useQuery` key `queryKeys.organizationList("", "", "")` → listOrganizations

#### components/admin/support-knowledge.tsx → `features/platform-support/components/support-knowledge.tsx`
- L31 `useQuery` key `queryKeys.supportArticles` → getArticles
- L146 `useQuery` key `queryKeys.supportFeedback` → getFeedback

#### components/admin/support-organization.tsx → `features/platform-support/components/support-organization.tsx`
- L37 `useQuery` key `queryKeys.supportHistory(gymId)` → getSupportHistory
- L61 `useQuery` key `queryKeys.supportOnboarding(gymId)` → getOnboarding

#### components/admin/support-publishing.tsx → `features/platform-support/components/support-publishing.tsx`
- L38 `useQuery` key `queryKeys.supportAnnouncements` → getAnnouncements
- L109 `useQuery` key `queryKeys.supportNotifications` → getNotifications
- L163 `useQuery` key `queryKeys.supportReleases` → getReleaseNotes

#### components/admin/support-tickets.tsx → `features/platform-support/components/support-tickets.tsx`
- L44 `useQuery` key `queryKeys.supportTickets(status, priority, selectedGym)` → getTickets
- L83 `useQuery` key `queryKeys.supportTicket(id)` → getTicket

#### components/admin/technical-monitoring.tsx → `features/technical-operations/components/technical-monitoring.tsx`
- L27 `useQuery` key `queryKeys.technicalMonitoring` → getMonitoring
- L98 `useQuery` key `queryKeys.technicalLogs` → getOperationsLogs
- L170 `useQuery` key `queryKeys.technicalJobs` → getOperationsJobs
- L194 `useQuery` key `queryKeys.technicalSecurity` → getOperationsSecurity

#### components/admin/technical-records.tsx → `features/technical-operations/components/technical-records.tsx`
- L48 `useQuery` key `queryKeys.technicalBackups` → getBackups
- L113 `useQuery` key `queryKeys.technicalRestores` → getRestores
- L114 `useQuery` key `queryKeys.technicalBackups` → getBackups
- L202 `useQuery` key `queryKeys.technicalDeployments` → getDeployments
- L267 `useQuery` key `queryKeys.technicalIncidents` → getIncidents

#### components/admin/user-profile-panels.tsx → `features/users/components/user-profile-panels.tsx`
- L250 `useInfiniteQuery` key `queryKeys.userLogins(id)` → getUserLogins
- L256 `useInfiniteQuery` key `queryKeys.userHistory(id)` → getUserHistory
- L317 `useQuery` key `queryKeys.userSessions(id)` → getUserSessions

#### components/admin/user-profile.tsx → `features/users/components/user-profile.tsx`
- L39 `useQuery` key `queryKeys.userProfile(id)` → getUserProfile
- L44 `useMutation` → unverifyUser, verifyUser; touches `queryKeys.userProfile`, `queryKeys.users` (in-callback toast)

#### components/admin/user-role-dialog.tsx → `features/users/components/user-role-dialog.tsx`
- L45 `useQuery` key `queryKeys.roles` → getRoles
- L50 `useMutation` → updateUserRole; touches `queryKeys.users`, `queryKeys.currentUser` (in-callback toast)

#### components/admin/users-table.tsx → `features/users/components/users-table.tsx`
- L47 `useQuery` key `queryKeys.usersList(search, cursor)` → getUsers

#### components/admin/website-settings.tsx → `features/platform-website/components/website-settings.tsx`
- L27 `useQuery` key `queryKeys.websiteSettings` → getWebsiteSettings
- L28 `useQuery` key `queryKeys.websiteHostnamePage(cursor)` → listGymHostnames

#### components/admin/website-templates.tsx → `features/platform-website/components/website-templates.tsx`
- L30 `useQuery` key `queryKeys.websiteTemplates` → getWebsiteTemplates

#### components/layout/dashboard-shell.tsx → `features/shell/components/dashboard-shell.tsx`
- L46 `useQuery` key `queryKeys.gym` → getMyGym
- L51 `useQuery` key `queryKeys.ownerProfile` → getOwnerProfile

#### components/marketplace/admin-addon-catalog.tsx → `features/marketplace/addon/components/admin-addon-catalog.tsx`
- L35 `useQuery` key `queryKeys.marketplaceAddon` → getMarketplaceAddon

#### components/marketplace/admin-categories.tsx → `features/marketplace/catalog/components/admin-categories.tsx`
- L31 `useQuery` key `queryKeys.marketplaceCategories` → getMarketplaceCategories

#### components/marketplace/admin-complaints.tsx → `features/marketplace/support/components/admin-complaints.tsx`
- L25 `useQuery` key `queryKeys.adminComplaints` → getAdminComplaints

#### components/marketplace/admin-gym-addon.tsx → `features/marketplace/addon/components/admin-gym-addon.tsx`
- L64 `useQuery` key `queryKeys.marketplaceGyms` → getMarketplaceGyms
- L65 `useQuery` key `queryKeys.marketplaceGymAddon(gymId)` → getMarketplaceGymAddon
- L70 `useQuery` key `queryKeys.marketplaceGymAddonHistory(gymId)` → getMarketplaceGymAddonHistory

#### components/marketplace/admin-gyms.tsx → `features/marketplace/admin/components/admin-gyms.tsx`
- L59 `useQuery` key `queryKeys.marketplaceGyms` → getMarketplaceGyms

#### components/marketplace/admin-history.tsx → `features/marketplace/admin/components/admin-history.tsx`
- L15 `useQuery` key `queryKeys.marketplaceGyms` → getMarketplaceGyms
- L16 `useQuery` key `queryKeys.marketplaceHistory(gymId)` → getMarketplaceHistory

#### components/marketplace/admin-payment-reviews.tsx → `features/marketplace/payments/components/admin-payment-reviews.tsx`
- L20 `useQuery` key `queryKeys.adminPaymentVerifications` → getAdminPaymentVerifications
- L67 `useQuery` key `queryKeys.adminPaymentVerification(reservationId)` → getAdminPaymentVerification

#### components/marketplace/admin-policies.tsx → `features/marketplace/catalog/components/admin-policies.tsx`
- L41 `useQuery` key `queryKeys.productPolicies` → getProductPolicies

#### components/marketplace/admin-products.tsx → `features/marketplace/catalog/components/admin-products.tsx`
- L43 `useQuery` key `queryKeys.adminCatalogProducts(status)` → getAdminCatalogProducts
- L47 `useQuery` key `queryKeys.productReports` → getProductReports

#### components/marketplace/admin-settings.tsx → `features/marketplace/admin/components/admin-settings.tsx`
- L21 `useQuery` key `queryKeys.marketplaceSettings` → getMarketplaceSettings

#### components/marketplace/cancellation-detail.tsx → `features/marketplace/support/components/cancellation-detail.tsx`
- L42 `useQuery` key `queryKeys.cancellations("")` → getCancellations
- L48 `useQuery` key `queryKeys.gymReservation(reservationId)` → getGymReservation

#### components/marketplace/cancellations.tsx → `features/marketplace/support/components/cancellations.tsx`
- L32 `useQuery` key `queryKeys.cancellations(status)` → getCancellations
- L70 `useQuery` key `queryKeys.gymMarketplaceReservations` → getGymMarketplaceReservations

#### components/marketplace/complaints.tsx → `features/marketplace/support/components/complaints.tsx`
- L30 `useQuery` key `queryKeys.marketplaceComplaints` → getComplaints
- L68 `useQuery` key `queryKeys.reservationMembers` → collectMemberPages
- L69 `useQuery` key `queryKeys.gymMarketplaceReservations` → getGymMarketplaceReservations

#### components/marketplace/counter-desk.tsx → `features/marketplace/pickups/components/counter-desk.tsx`
- L111 `useQuery` key `queryKeys.counter(reservationId)` → getCounter
- L116 `useQuery` key `queryKeys.pickupReceipt(reservationId)` → getPickupReceipt
- L127 `useQuery` key `queryKeys.gymReservation(reservationId)` → getGymReservation

#### components/marketplace/counter-queue.tsx → `features/marketplace/pickups/components/counter-queue.tsx`
- L32 `useQuery` key `queryKeys.pickups(view)` → getPickups
- L81 `useQuery` key `queryKeys.pickupSearch(submitted?.reservationNumber ?? "", submitted?.member ?? "")` → searchPickups

#### components/marketplace/inventory-view.tsx → `features/marketplace/inventory/components/inventory-view.tsx`
- L47 `useQuery` key `queryKeys.inventory` → getInventory
- L54 `useQuery` key `queryKeys.inventoryMovements(movementProductId)` → getInventoryMovements
- L59 `useQuery` key `queryKeys.gymConfiguration` → getGymConfiguration

#### components/marketplace/marketplace-audit.tsx → `features/marketplace/activity/components/marketplace-audit.tsx`
- L18 `useQuery` key `scope === "owner" ? queryKeys.ownerMarketplaceAudit : queryKeys.adminMarketplaceAudit` → getAdminMarketplaceAudit, getOwnerMarketplaceAudit

#### components/marketplace/marketplace-notifications.tsx → `features/marketplace/activity/components/marketplace-notifications.tsx`
- L26 `useQuery` key `scope === "owner" ? queryKeys.ownerNotifications : queryKeys.adminNotifications` → getAdminNotifications, getOwnerNotifications

#### components/marketplace/marketplace-report.tsx → `features/marketplace/activity/components/marketplace-report.tsx`
- L59 `useQuery` key `queryKeys.ownerMarketplaceReport` → getOwnerMarketplaceReport
- L103 `useQuery` key `queryKeys.adminMarketplaceReport` → getAdminMarketplaceReport

#### components/marketplace/owner-addon.tsx → `features/marketplace/addon/components/owner-addon.tsx`
- L29 `useQuery` key `queryKeys.gymMarketplaceAddon` → getGymMarketplaceAddon

#### components/marketplace/owner-products.tsx → `features/marketplace/catalog/components/owner-products.tsx`
- L46 `useQuery` key `queryKeys.gymMarketplace` → getGymMarketplace
- L47 `useQuery` key `queryKeys.gymMarketplaceProducts` → getGymMarketplaceProducts
- L48 `useQuery` key `queryKeys.inventory` → getInventory
- L50 `useQuery` key `queryKeys.gymMarketplaceCategories` → getGymMarketplaceCategories
- L55 `useQuery` key `queryKeys.sellerProfile` → getSellerProfile

#### components/marketplace/owner-status.tsx → `features/marketplace/shared/components/owner-status.tsx`
- L15 `useQuery` key `queryKeys.gymMarketplace` → getGymMarketplace

#### components/marketplace/payment-detail.tsx → `features/marketplace/payments/components/payment-detail.tsx`
- L63 `useQuery` key `queryKeys.gymReservation(reservationId)` → getGymReservation
- L68 `useQuery` key `queryKeys.paymentVerification(reservationId)` → getPaymentVerification
- L73 `useQuery` key `queryKeys.gymMarketplace` → getGymMarketplace

#### components/marketplace/payment-queue.tsx → `features/marketplace/payments/components/payment-queue.tsx`
- L17 `useQuery` key `queryKeys.paymentVerifications` → getPaymentVerifications

#### components/marketplace/private-image.tsx → `features/marketplace/shared/components/private-image.tsx`
- L32 `useQuery`

#### components/marketplace/product-request-detail.tsx → `features/marketplace/support/components/product-request-detail.tsx`
- L47 `useQuery` key `queryKeys.productRequest(requestId)` → getProductRequest
- L52 `useQuery` key `queryKeys.gymMarketplaceProducts` → getGymMarketplaceProducts
- L53 `useQuery` key `queryKeys.gymMarketplaceCategories` → getGymMarketplaceCategories
- L54 `useQuery` key `queryKeys.sellerProfile` → getSellerProfile

#### components/marketplace/product-requests.tsx → `features/marketplace/support/components/product-requests.tsx`
- L32 `useQuery` key `queryKeys.productRequests(status, appliedMember)` → getProductRequests
- L121 `useQuery` key `queryKeys.reservationMembers` → collectMemberPages

#### components/marketplace/product-reservations.tsx → `features/marketplace/reservations/components/product-reservations.tsx`
- L58 `useQuery` key `queryKeys.gymMarketplace` → getGymMarketplace
- L59 `useQuery` key `queryKeys.gymMarketplaceProducts` → getGymMarketplaceProducts
- L60 `useQuery` key `queryKeys.inventory` → getInventory
- L61 `useQuery` key `queryKeys.reservationMembers` → collectMemberPages
- L65 `useQuery` key `queryKeys.gymMarketplaceReservations` → getGymMarketplaceReservations
- L66 `useQuery` key `queryKeys.sellerProfile` → getSellerProfile
- L71 `useQuery` key `queryKeys.gymConfiguration` → getGymConfiguration

#### components/marketplace/seller-profile.tsx → `features/marketplace/seller/components/seller-profile.tsx`
- L49 `useQuery` key `queryKeys.sellerProfile` → getSellerProfile
- L298 `useQuery` key `queryKeys.sellerQr` → getSellerQr

#### components/owner/active-gym-setup-gate.tsx → `features/gym-setup/components/active-gym-setup-gate.tsx`
- L19 `useQuery` key `queryKeys.gym` → getMyGym

#### components/owner/assign-membership-dialog.tsx → `features/members/components/memberships/assign-membership-dialog.tsx`
- L92 `useQuery` key `queryKeys.membershipProducts` → getMembershipProducts
- L104 `useMutation` → assignMembership, switchMembership; touches `queryKeys.members`, `queryKeys.gymFinance` (in-callback toast)

#### components/owner/attendance-desk.tsx → `features/attendance/components/attendance-desk.tsx`
- L130 `useQuery` key `queryKeys.attendanceCode(requested)` → getAttendanceCode

#### components/owner/attendance-reports.tsx → `features/attendance/components/attendance-reports.tsx`
- L37 `useQuery` key `queryKeys.attendanceHistory(applied.memberId, applied.day)` → getAttendance
- L45 `useQuery` key `queryKeys.attendanceDaily(day)` → getDailyAttendance
- L51 `useQuery` key `queryKeys.attendanceMonthly(month)` → getMonthlyAttendance
- L197 `useQuery` key `queryKeys.attendanceAlerts` → getAttendanceAlerts

#### components/owner/automations-panel.tsx → `features/communications/components/owner/automations-panel.tsx`
- L33 `useQuery` key `queryKeys.gymAutomations` → getAutomations
- L34 `useQuery` key `queryKeys.messageTemplates` → getMessageTemplates
- L36 `useMutation` → updateAutomations; touches `queryKeys.gymAutomations`
- L44 `useMutation` → runReminders; touches `queryKeys.gymMessages`

#### components/owner/business-overview.tsx → `features/owner-dashboard/components/business-overview.tsx`
- L24 `useQuery` key `queryKeys.gymOverview` → getGymOverview

#### components/owner/communication-gate.tsx → `features/communications/components/owner/communication-gate.tsx`
- L19 `useQuery` key `queryKeys.gym` → getMyGym

#### components/owner/dashboard-collection.tsx → `features/owner-dashboard/components/dashboard-collection.tsx`
- L20 `useQuery` key `queryKeys.gymReport(thisMonth.from, thisMonth.to)` → getGymReport
- L24 `useQuery` key `queryKeys.gymReport(lastMonth.from, lastMonth.to)` → getGymReport

#### components/owner/dashboard-queries.ts → `features/owner-dashboard/components/dashboard-queries.ts`
- L11 `useQuery` key `queryKeys.membersCollected(filter)` → collectMemberPages
- L19 `useQuery` key `queryKeys.membersSummary` → getMemberSummary
- L24 `useQuery` key `queryKeys.gymIncome` → collectGymIncome

#### components/owner/deactivate-product-dialog.tsx → `features/members/components/membership-products/deactivate-product-dialog.tsx`
- L30 `useMutation` → updateMembershipProduct; touches `queryKeys.membershipProducts` (in-callback toast)

#### components/owner/finance-queries.ts → `features/gym-finance/components/finance-queries.ts`
- L15 `useInfiniteQuery` key `queryKeys.gymOutstandingQuery(query)` → getOutstanding

#### components/owner/finance-transactions.tsx → `features/gym-finance/components/finance-transactions.tsx`
- L50 `useInfiniteQuery` key `queryKeys.gymTransactionsList(range.from, range.to, kind, method, search, sort)` → getTransactions

#### components/owner/gym-configuration-view.tsx → `features/gym-setup/components/gym-configuration-view.tsx`
- L33 `useQuery` key `queryKeys.gymConfiguration` → getGymConfiguration

#### components/owner/gym-create-form.tsx → `features/gym-setup/components/gym-create-form.tsx`
- L14 `useMutation` → createGym; touches `queryKeys.gym` (in-callback toast)

#### components/owner/gym-finance-gate.tsx → `features/gym-finance/components/gym-finance-gate.tsx`
- L19 `useQuery` key `queryKeys.gym` → getMyGym

#### components/owner/gym-finance-view.tsx → `features/gym-finance/components/gym-finance-view.tsx`
- L51 `useQuery` key `queryKeys.gymIncomeCollected(range.from, range.to)` → collectGymIncome
- L57 `useQuery` key `queryKeys.gymExpensesCollected(range.from, range.to)` → collectExpenses
- L63 `useQuery` key `queryKeys.gymReport(range.from, range.to)` → getGymReport
- L69 `useQuery` key `queryKeys.gymReport(priorRange.from, priorRange.to)` → getGymReport
- L75 `useQuery` key `queryKeys.gymRecentTransactions(range.from, range.to)` → getTransactions

#### components/owner/gym-section.tsx → `features/gym-setup/components/gym-section.tsx`
- L15 `useQuery` key `queryKeys.gym` → getMyGym

#### components/owner/lead-detail.tsx → `features/leads/components/lead-detail.tsx`
- L47 `useQuery` key `queryKeys.lead(leadId)` → getLead
- L48 `useQuery` key `queryKeys.leadHistory(leadId)` → getLeadHistory
- L360 `useQuery` key `queryKeys.staff` → getStaff

#### components/owner/lead-list.tsx → `features/leads/components/lead-list.tsx`
- L28 `useQuery` key `queryKeys.leadsList(stage, source)` → getLeads
- L128 `useQuery` key `queryKeys.leadReport` → getLeadConversion

#### components/owner/marketing-campaigns.tsx → `features/marketing/components/marketing-campaigns.tsx`
- L32 `useQuery` key `queryKeys.marketingCampaigns` → getCampaigns

#### components/owner/marketing-loyalty.tsx → `features/marketing/components/marketing-loyalty.tsx`
- L19 `useQuery` key `queryKeys.marketingLoyalty` → getLoyalty

#### components/owner/marketing-members.tsx → `features/marketing/components/marketing-members.tsx`
- L10 `useQuery` key `queryKeys.marketingLoyalty` → getLoyalty

#### components/owner/marketing-offers.tsx → `features/marketing/components/marketing-offers.tsx`
- L21 `useQuery` key `queryKeys.marketingOffers` → getOffers
- L82 `useQuery` key `queryKeys.marketingCoupons` → getCoupons

#### components/owner/marketing-view.tsx → `features/marketing/components/marketing-view.tsx`
- L19 `useQuery` key `queryKeys.marketing` → getMarketing

#### components/owner/member-profile.tsx → `features/members/components/members/member-profile.tsx`
- L60 `useQuery` key `queryKeys.memberProfile(id)` → getMemberProfile
- L322 `useQuery` key `queryKeys.memberHistory(memberId)` → getMemberHistory
- L352 `useQuery` key `queryKeys.gymConfiguration` → getGymConfiguration

#### components/owner/member-status-cards.tsx → `features/members/components/members/member-status-cards.tsx`
- L17 `useQuery` key `queryKeys.membersSummary` → getMemberSummary

#### components/owner/members-gate.tsx → `features/members/components/members/members-gate.tsx`
- L20 `useQuery` key `queryKeys.gym` → getMyGym

#### components/owner/members-table.tsx → `features/members/components/members/members-table.tsx`
- L100 `useInfiniteQuery` key `queryKeys.membersList(filter, search, accountStatus ?? "", tag.trim())` → getMembers

#### components/owner/membership-action-dialog.tsx → `features/members/components/memberships/membership-action-dialog.tsx`
- L122 `useMutation` → renewMembership; touches `queryKeys.members`, `queryKeys.gymFinance` (in-callback toast)
- L209 `useQuery` key `queryKeys.membershipProducts` → getMembershipProducts

#### components/owner/membership-change-dialog.tsx → `features/members/components/memberships/membership-change-dialog.tsx`
- L59 `useQuery` key `queryKeys.memberProfile(memberId)` → getMemberProfile
- L64 `useQuery` key `queryKeys.membershipProducts` → getMembershipProducts

#### components/owner/membership-management.tsx → `features/members/components/memberships/membership-management.tsx`
- L36 `useQuery` key `queryKeys.expiredMemberships` → getExpiredMemberships
- L42 `useQuery` key `queryKeys.membershipCancellations` → getMembershipCancellations
- L212 `useQuery` key `queryKeys.membershipHistory(openId)` → getMembershipHistory

#### components/owner/message-history.tsx → `features/communications/components/owner/message-history.tsx`
- L25 `useQuery` key `queryKeys.gymMessagesRange(range.from, range.to)` → getGymMessages

#### components/owner/owner-dashboard.tsx → `features/owner-dashboard/components/owner-dashboard.tsx`
- L40 `useQuery` key `queryKeys.gym` → getMyGym
- L41 `useQuery` key `queryKeys.ownerProfile` → getOwnerProfile

#### components/owner/owner-profile-form.tsx → `features/gym-setup/components/owner-profile-form.tsx`
- L35 `useQuery` key `queryKeys.ownerProfile` → getOwnerProfile
- L43 `useMutation` → updateOwnerProfile; touches `queryKeys.ownerProfile` (in-callback toast)

#### components/owner/owner-website.tsx → `features/gym-website/components/owner/owner-website.tsx`
- L23 `useQuery` key `queryKeys.gymWebsite` → getMyWebsite
- L24 `useQuery` key `queryKeys.gymWebsiteTemplates` → getMyWebsiteTemplates

#### components/owner/payment-document.tsx → `features/gym-finance/components/payment-document.tsx`
- L55 `useQuery` key `queryKeys.gymInvoice(paymentId)` → getInvoice
- L75 `useQuery` key `queryKeys.gymReceipt(paymentId)` → getReceipt

#### components/owner/plan-list.tsx → `features/subscriptions/components/owner/plan-list.tsx`
- L62 `useQuery` key `queryKeys.plans` → getAvailablePlans

#### components/owner/products-list.tsx → `features/members/components/membership-products/products-list.tsx`
- L28 `useQuery` key `queryKeys.membershipProducts` → getMembershipProducts
- L29 `useMutation` → updateMembershipProduct; touches `queryKeys.membershipProducts` (in-callback toast)

#### components/owner/remind-member-dialog.tsx → `features/members/components/memberships/remind-member-dialog.tsx`
- L24 `useQuery` key `queryKeys.messageTemplates` → getMessageTemplates
- L29 `useMutation` → sendGymMessage; touches `queryKeys.gymMessages` (in-callback toast)

#### components/owner/reports-view.tsx → `features/reports/components/reports-view.tsx`
- L20 `useQuery` key `queryKeys.reports` → getReports

#### components/owner/select-plan-dialog.tsx → `features/subscriptions/components/owner/select-plan-dialog.tsx`
- L50 `useMutation` → requestPlan, startTrial; touches `queryKeys.subscriptionsMe`, `queryKeys.currentUser` (in-callback toast)

#### components/owner/send-message-form.tsx → `features/communications/components/owner/send-message-form.tsx`
- L20 `useQuery` key `queryKeys.membersCollected("current")` → collectMemberPages
- L24 `useQuery` key `queryKeys.messageTemplates` → getMessageTemplates
- L25 `useMutation` → sendGymMessage; touches `queryKeys.gymMessages` (in-callback toast)

#### components/owner/staff-dialog.tsx → `features/staff/components/owner/staff-dialog.tsx`
- L23 `useQuery` key `queryKeys.staffProfile(staff?.id ?? "")` → getStaffProfile
- L28 `useQuery` key `queryKeys.roleTemplates` → getRoleTemplates

#### components/owner/staff-gate.tsx → `features/staff/components/owner/staff-gate.tsx`
- L19 `useQuery` key `queryKeys.gym` → getMyGym

#### components/owner/staff-table.tsx → `features/staff/components/owner/staff-table.tsx`
- L33 `useQuery` key `queryKeys.staff` → getStaff
- L115 `useMutation` → disableStaff, enableStaff; touches `queryKeys.staff`, `queryKeys.auditLog` (in-callback toast)

#### components/owner/submit-gym-dialog.tsx → `features/gym-setup/components/submit-gym-dialog.tsx`
- L27 `useMutation` → completeGymSetup; touches `queryKeys.gym` (in-callback toast)

#### components/owner/subscription-overview.tsx → `features/subscriptions/components/owner/subscription-overview.tsx`
- L33 `useQuery` key `queryKeys.subscriptionsMe` → getMySubscription
- L51 `useQuery` key `queryKeys.subscriptionsMe` → getMySubscription
- L77 `useQuery` key `queryKeys.gym` → getMyGym

#### components/owner/support-boards.tsx → `features/member-support/components/support-boards.tsx`
- L35 `useQuery` key `queryKeys.memberSupportFeedback` → getSupportFeedback
- L95 `useQuery` key `queryKeys.memberSupportMessages` → getTrainerMessages
- L96 `useQuery` key `queryKeys.staffTrainers` → getTrainers
- L156 `useQuery` key `queryKeys.memberSupportAnnouncements` → getSupportAnnouncements

#### components/owner/support-members.tsx → `features/member-support/components/support-members.tsx`
- L15 `useQuery` key `queryKeys.members` → collectMemberPages

#### components/owner/support-tickets.tsx → `features/member-support/components/support-tickets.tsx`
- L29 `useQuery` key `queryKeys.memberSupportTickets(status, kind)` → getSupportTickets
- L99 `useQuery` key `queryKeys.memberSupportTicket(id)` → getSupportTicket

#### components/owner/website-content-editor.tsx → `features/gym-website/components/owner/website-content-editor.tsx`
- L140 `useQuery` key `queryKeys.staff` → getStaff
- L141 `useQuery` key `queryKeys.membershipProducts` → getMembershipProducts

#### components/public/gym-site.tsx → `features/gym-website/components/public/gym-site.tsx`
- L26 `useQuery` key `queryKeys.publicWebsite(subdomain)` → getPublicWebsite

#### hooks/use-auth.ts → `features/auth/api/auth.hooks.ts`
- L12 `useQuery` key `queryKeys.currentUser` → getCurrentUser

### 7.2 Hand-written handlers: mutation-hook follow-up (not converted in this restructure)

These call a `lib/api` function from an event handler, outside any hook, and manage pending state and invalidation themselves. They move with their component **unchanged** and import fetchers from their own feature's `api/` only. Converting them to `useMutation` is the follow-up after Phase 7 (2.1). Every entry below is marked **mutation-hook follow-up**. The five `PrivateBlobImage` `queryFn` props are queries, so they're in 7.4, not here.

- `components/admin/message-template-dialog.tsx` → `features/communications/components/admin/message-template-dialog.tsx`: **mutation-hook follow-up**: createMessageTemplate, updateMessageTemplate
- `components/admin/organization-create-form.tsx` → `features/organizations/components/organization-create-form.tsx`: **mutation-hook follow-up**: createOrganization
- `components/admin/organization-dialogs.tsx` → `features/organizations/components/organization-dialogs.tsx`: **mutation-hook follow-up**: assignOrganizationOwner, changeOrganizationStatus, updateOrganization
- `components/admin/organization-list.tsx` → `features/organizations/components/organization-list.tsx`: **mutation-hook follow-up**: changeOrganizationStatus
- `components/admin/organization-website.tsx` → `features/platform-website/components/organization-website.tsx`: **mutation-hook follow-up**: activateOrganizationDomain, activateOrganizationSubdomain, deactivateOrganizationDomain, deactivateOrganizationSubdomain, removeOrganizationDomain, setOrganizationCustomDomain, setOrganizationSubdomain, updateOrganizationWebsite, verifyOrganizationDomain
- `components/admin/owner-create-form.tsx` → `features/users/components/owner-create-form.tsx`: **mutation-hook follow-up**: createGymOwner
- `components/admin/permission-groups.tsx` → `features/access-control/components/permission-groups.tsx`: **mutation-hook follow-up**: updatePermissionGroup
- `components/admin/plan-dialog.tsx` → `features/subscriptions/components/admin/plan-dialog.tsx`: **mutation-hook follow-up**: createPlan, updatePlan
- `components/admin/platform-roles-view.tsx` → `features/access-control/components/platform-roles-view.tsx`: **mutation-hook follow-up**: applyPermissionGroup, createPlatformRole, deletePlatformRole, setPlatformRolePermission, updatePlatformRole
- `components/admin/platform-settings-view.tsx` → `features/platform-settings/components/platform-settings-view.tsx`: **mutation-hook follow-up**: updatePlatformSettings
- `components/admin/security-audit-access.tsx` → `features/security-audit/components/security-audit-access.tsx`: **mutation-hook follow-up**: revokeAuditSession
- `components/admin/support-knowledge.tsx` → `features/platform-support/components/support-knowledge.tsx`: **mutation-hook follow-up**: createArticle, createFeedback, updateArticle, updateFeedback
- `components/admin/support-organization.tsx` → `features/platform-support/components/support-organization.tsx`: **mutation-hook follow-up**: saveOnboarding
- `components/admin/support-publishing.tsx` → `features/platform-support/components/support-publishing.tsx`: **mutation-hook follow-up**: createAnnouncement, createNotification, createReleaseNote, publishAnnouncement, publishReleaseNote
- `components/admin/support-tickets.tsx` → `features/platform-support/components/support-tickets.tsx`: **mutation-hook follow-up**: addTicketNote, assignTicket, createTicket, updateTicket
- `components/admin/technical-monitoring.tsx` → `features/technical-operations/components/technical-monitoring.tsx`: **mutation-hook follow-up**: createOperationsLog
- `components/admin/technical-records.tsx` → `features/technical-operations/components/technical-records.tsx`: **mutation-hook follow-up**: completeRestore, createBackup, createDeployment, createIncident, createRestore, rejectRestore, resolveIncident
- `components/admin/user-profile-panels.tsx` → `features/users/components/user-profile-panels.tsx`: **mutation-hook follow-up**: assignUserOrganization, changeUserAccess, resetUserAccess, revokeAllUserSessions, revokeUserSession, updateUserProfile
- `components/admin/website-settings.tsx` → `features/platform-website/components/website-settings.tsx`: **mutation-hook follow-up**: updateWebsiteSettings
- `components/admin/website-templates.tsx` → `features/platform-website/components/website-templates.tsx`: **mutation-hook follow-up**: createWebsiteTemplate, deleteWebsiteTemplate, updateWebsiteTemplate
- `components/auth/forgot-password-form.tsx` → `features/auth/components/forgot-password-form.tsx`: **mutation-hook follow-up**: forgotPassword
- `components/auth/register-form.tsx` → `features/auth/components/register-form.tsx`: **mutation-hook follow-up**: register
- `components/auth/reset-password-form.tsx` → `features/auth/components/reset-password-form.tsx`: **mutation-hook follow-up**: resetPassword
- `components/auth/session-expired-dialog.tsx` → `features/auth/components/session-expired-dialog.tsx`: **mutation-hook follow-up**: getCurrentUser, signIn
- `components/auth/sign-in-form.tsx` → `features/auth/components/sign-in-form.tsx`: **mutation-hook follow-up**: getCurrentUser, signIn
- `components/marketplace/admin-addon-catalog.tsx` → `features/marketplace/addon/components/admin-addon-catalog.tsx`: **mutation-hook follow-up**: createMarketplaceAddon, updateMarketplaceAddon
- `components/marketplace/admin-categories.tsx` → `features/marketplace/catalog/components/admin-categories.tsx`: **mutation-hook follow-up**: createMarketplaceCategory, updateMarketplaceCategory
- `components/marketplace/admin-complaints.tsx` → `features/marketplace/support/components/admin-complaints.tsx`: **mutation-hook follow-up**: addAdminComplaintNote, updateAdminComplaintStatus
- `components/marketplace/admin-gym-addon.tsx` → `features/marketplace/addon/components/admin-gym-addon.tsx`: **mutation-hook follow-up**: assignMarketplaceAddon, grantComplimentaryMarketplaceAddon, markMarketplaceAddonPaid, reactivateMarketplaceAddon, renewMarketplaceAddon, revokeMarketplaceAddon, startMarketplaceAddonTrial, suspendMarketplaceAddon
- `components/marketplace/admin-gyms.tsx` → `features/marketplace/admin/components/admin-gyms.tsx`: **mutation-hook follow-up**: getMarketplaceGym, updateGymMarketplace
- `components/marketplace/admin-policies.tsx` → `features/marketplace/catalog/components/admin-policies.tsx`: **mutation-hook follow-up**: createProductPolicy, updateProductPolicy
- `components/marketplace/admin-products.tsx` → `features/marketplace/catalog/components/admin-products.tsx`: **mutation-hook follow-up**: reportAdminCatalogProduct, requestCatalogDocuments, reviewAdminCatalogProduct
- `components/marketplace/admin-settings.tsx` → `features/marketplace/admin/components/admin-settings.tsx`: **mutation-hook follow-up**: updateMarketplaceSettings
- `components/marketplace/cancellation-detail.tsx` → `features/marketplace/support/components/cancellation-detail.tsx`: **mutation-hook follow-up**: updateCancellationStatus, updateRefund, uploadRefundScreenshot
- `components/marketplace/cancellations.tsx` → `features/marketplace/support/components/cancellations.tsx`: **mutation-hook follow-up**: createCancellation
- `components/marketplace/complaints.tsx` → `features/marketplace/support/components/complaints.tsx`: **mutation-hook follow-up**: addComplaintNote, createComplaint, uploadComplaintImage
- `components/marketplace/counter-desk.tsx` → `features/marketplace/pickups/components/counter-desk.tsx`: **mutation-hook follow-up**: cancelGymMarketplaceReservation, handoverPickup, recordBalanceAdjustment, recordBalancePayment, unreadyPickup, markReservationReady
- `components/marketplace/inventory-view.tsx` → `features/marketplace/inventory/components/inventory-view.tsx`: **mutation-hook follow-up**: adjustInventory, saveBranchStock
- `components/marketplace/marketplace-notifications.tsx` → `features/marketplace/activity/components/marketplace-notifications.tsx`: **mutation-hook follow-up**: readAdminNotification, readOwnerNotification
- `components/marketplace/owner-addon.tsx` → `features/marketplace/addon/components/owner-addon.tsx`: **mutation-hook follow-up**: requestGymMarketplaceAddon, startGymMarketplaceAddonTrial
- `components/marketplace/owner-products.tsx` → `features/marketplace/catalog/components/owner-products.tsx`: **mutation-hook follow-up**: publishCatalogProduct, removeCatalogImage, updateCatalogProduct, uploadCatalogImage, createCatalogProduct
- `components/marketplace/payment-detail.tsx` → `features/marketplace/payments/components/payment-detail.tsx`: **mutation-hook follow-up**: addPaymentNote, correctManualUpiPayment, rejectManualUpiPayment, verifyManualUpiPayment, markReservationReady
- `components/marketplace/product-request-detail.tsx` → `features/marketplace/support/components/product-request-detail.tsx`: **mutation-hook follow-up**: addProductRequestNote, createProductFromRequest, flagProductRequest, linkProductRequest, updateProductRequestStatus, uploadProductRequestImage
- `components/marketplace/product-requests.tsx` → `features/marketplace/support/components/product-requests.tsx`: **mutation-hook follow-up**: createProductRequest
- `components/marketplace/product-reservations.tsx` → `features/marketplace/reservations/components/product-reservations.tsx`: **mutation-hook follow-up**: cancelGymMarketplaceReservation, createMemberReservation, getGymReservation, markReservationReady, quoteReservation
- `components/marketplace/seller-profile.tsx` → `features/marketplace/seller/components/seller-profile.tsx`: **mutation-hook follow-up**: activateSellerProfile, disableSellerProfile, testSellerQr, updateSellerProfile, uploadSellerQr
- `components/marketplace/upi-payment-form.tsx` → `features/marketplace/payments/components/upi-payment-form.tsx`: **mutation-hook follow-up**: submitManualUpiPayment
- `components/owner/attendance-desk.tsx` → `features/attendance/components/attendance-desk.tsx`: **mutation-hook follow-up**: checkInMember, checkInQr, checkOutMember, correctAttendance
- `components/owner/attendance-reports.tsx` → `features/attendance/components/attendance-reports.tsx`: **mutation-hook follow-up**: checkOutMember
- `components/owner/expense-form.tsx` → `features/gym-finance/components/expense-form.tsx`: **mutation-hook follow-up**: createExpense
- `components/owner/gym-configuration-records.tsx` → `features/gym-setup/components/gym-configuration-records.tsx`: **mutation-hook follow-up**: addGymBranch, addGymHoliday, deleteGymBranch, deleteGymHoliday
- `components/owner/gym-configuration-view.tsx` → `features/gym-setup/components/gym-configuration-view.tsx`: **mutation-hook follow-up**: updateGymConfiguration, uploadConfigurationLogo
- `components/owner/gym-edit-dialog.tsx` → `features/gym-setup/components/gym-edit-dialog.tsx`: **mutation-hook follow-up**: updateGymProfile, updateGymSetup
- `components/owner/gym-logo-field.tsx` → `features/gym-setup/components/gym-logo-field.tsx`: **mutation-hook follow-up**: uploadGymLogo
- `components/owner/lead-detail.tsx` → `features/leads/components/lead-detail.tsx`: **mutation-hook follow-up**: addLeadFollowUp, addLeadNote, addLeadTrial, assignLead, completeLeadFollowUp, updateLead, updateLeadTrial
- `components/owner/lead-list.tsx` → `features/leads/components/lead-list.tsx`: **mutation-hook follow-up**: createLead
- `components/owner/marketing-campaigns.tsx` → `features/marketing/components/marketing-campaigns.tsx`: **mutation-hook follow-up**: createLeadCampaign, createMemberCampaign, runBirthdays, runRenewals, saveBirthday
- `components/owner/marketing-loyalty.tsx` → `features/marketing/components/marketing-loyalty.tsx`: **mutation-hook follow-up**: adjustPoints, convertReferral, createChallenge, createReferral, createReward, grantReward, joinChallenge, saveChallengeProgress
- `components/owner/marketing-offers.tsx` → `features/marketing/components/marketing-offers.tsx`: **mutation-hook follow-up**: createCoupon, createOffer, redeemCoupon, updateOffer
- `components/owner/marketing-settings.tsx` → `features/marketing/components/marketing-settings.tsx`: **mutation-hook follow-up**: saveMarketingBirthdays, saveMarketingChannels, saveMarketingReferral, saveMarketingRenewals
- `components/owner/member-dialog.tsx` → `features/members/components/members/member-dialog.tsx`: **mutation-hook follow-up**: createMember, updateMember
- `components/owner/member-import-dialog.tsx` → `features/members/components/members/member-import-dialog.tsx`: **mutation-hook follow-up**: importMembers
- `components/owner/member-profile.tsx` → `features/members/components/members/member-profile.tsx`: **mutation-hook follow-up**: addMemberNote, deleteMemberDocument, downloadMemberDocument, setMemberAccountStatus, transferMember, uploadMemberDocument
- `components/owner/members-view.tsx` → `features/members/components/members/members-view.tsx`: **mutation-hook follow-up**: exportMembers
- `components/owner/membership-action-dialog.tsx` → `features/members/components/memberships/membership-action-dialog.tsx`: **mutation-hook follow-up**: freezeMembership, leaveMember, restoreMember, unfreezeMembership
- `components/owner/membership-change-dialog.tsx` → `features/members/components/memberships/membership-change-dialog.tsx`: **mutation-hook follow-up**: downgradeMembership, extendMembership, requestMembershipCancellation, upgradeMembership, renewMembership
- `components/owner/membership-management.tsx` → `features/members/components/memberships/membership-management.tsx`: **mutation-hook follow-up**: approveMembershipCancellation, rejectMembershipCancellation
- `components/owner/product-dialog.tsx` → `features/members/components/membership-products/product-dialog.tsx`: **mutation-hook follow-up**: createMembershipProduct, updateMembershipProduct
- `components/owner/staff-dialog.tsx` → `features/staff/components/owner/staff-dialog.tsx`: **mutation-hook follow-up**: createStaff, updateStaff, updateStaffProfile
- `components/owner/support-boards.tsx` → `features/member-support/components/support-boards.tsx`: **mutation-hook follow-up**: createSupportAnnouncement, createSupportFeedback, createTrainerMessage, reviewSupportFeedback, updateSupportAnnouncement
- `components/owner/support-tickets.tsx` → `features/member-support/components/support-tickets.tsx`: **mutation-hook follow-up**: addSupportNote, createSupportTicket, resolveSupportTicket, updateSupportTicket
- `components/owner/website-content-editor.tsx` → `features/gym-website/components/owner/website-content-editor.tsx`: **mutation-hook follow-up**: saveWebsiteContent
- `components/owner/website-domain-panel.tsx` → `features/gym-website/components/owner/website-domain-panel.tsx`: **mutation-hook follow-up**: activateMyDomain, chooseWebsiteTemplate, deactivateMyDomain, mapMyDomain, publishWebsite, removeMyDomain, unpublishWebsite, verifyMyDomain
- `components/owner/website-media.tsx` → `features/gym-website/components/owner/website-media.tsx`: **mutation-hook follow-up**: addTestimonial, deleteGalleryImage, deleteTestimonial, getOwnedGalleryImage, uploadGalleryImage
- `components/public/gym-site.tsx` → `features/gym-website/components/public/gym-site.tsx`: **mutation-hook follow-up**: getPublicGalleryImage
- `components/public/website-enquiry-form.tsx` → `features/gym-website/components/public/website-enquiry-form.tsx`: **mutation-hook follow-up**: submitWebsiteEnquiry
- `components/public/website-trial-form.tsx` → `features/gym-website/components/public/website-trial-form.tsx`: **mutation-hook follow-up**: submitWebsiteTrial
- `hooks/use-auth.ts` → `features/auth/api/auth.hooks.ts`: **mutation-hook follow-up**: signOut

#### 7.2.1 Handler calls that cross a feature line

| Handler | Fetcher | Component's feature → fetcher's feature | Resolution |
| --- | --- | --- | --- |
| `components/auth/session-expired-dialog.tsx:59` | `getCurrentUser` | auth → lib/session | allowed: `lib/session` is infrastructure |
| `components/auth/sign-in-form.tsx:43` | `getCurrentUser` | auth → lib/session | allowed: `lib/session` is infrastructure |
| `components/marketplace/counter-desk.tsx:254` | `cancelGymMarketplaceReservation` | marketplace/pickups → marketplace/reservations | open (2.3, Phase 6) |
| `components/marketplace/counter-desk.tsx:231` | `markReservationReady` | marketplace/pickups → marketplace/reservations | open (2.3, Phase 6) |
| `components/marketplace/payment-detail.tsx:297` | `markReservationReady` | marketplace/payments → marketplace/reservations | open (2.3, Phase 6) |
| `components/marketplace/payment-detail.tsx:444` | `getPaymentProof` | marketplace/payments → marketplace/seller | a query, see 7.4 |
| `components/marketplace/payment-instructions.tsx:64` | `getReservationUpiQr` | marketplace/payments → marketplace/seller | a query, see 7.4 |
| `components/marketplace/payment-instructions.tsx:53` | `getSellerQr` | marketplace/payments → marketplace/seller | a query, see 7.4 |
| `hooks/use-auth.ts:29` | `signOut` | hooks → auth | same feature after the split (`useLogout` and `signOut` both in auth) |

### 7.3 Inline literal keys

These 14 invalidations write the key as an array instead of using `queryKeys`. Each becomes a key factory entry with the same value.

| File | Key |
| --- | --- |
| `owner/membership-management.tsx:172`, `owner/membership-change-dialog.tsx:88` | `["memberships"]` |
| `owner/support-tickets.tsx:42`, `:101` | `["member-support", "tickets"]` |
| `marketplace/product-requests.tsx:151`, `marketplace/product-request-detail.tsx:72` | `["gym-marketplace", "product-requests"]` |
| `marketplace/counter-desk.tsx:134` | `["gym-marketplace", "pickups"]` |
| `marketplace/cancellations.tsx:115`, `marketplace/cancellation-detail.tsx:59` | `["gym-marketplace", "cancellations"]` |
| `marketplace/cancellation-detail.tsx:62` | `["gym-marketplace", "reservation"]` |
| `admin/saas-onboarding-view.tsx:50` | `["saas-onboarding"]` |
| `admin/support-tickets.tsx:75`, `:76` | `["support", "tickets"]` |
| `admin/security-audit-access.tsx:198` | `["security-audit", "logs"]` |

### 7.4 Existing hook files, and queries passed as props

`owner/dashboard-queries.ts` (`useMemberList`, `useMemberSummary`, `useMembershipPayments`), `owner/finance-queries.ts` (`useOutstanding`, `FINANCE_STALE_TIME`) and `hooks/use-auth.ts` already wrap queries. They move into the hooks files of members, gym-finance and `lib/session` (Q2).

`marketplace/private-image.tsx` (`PrivateBlobImage`) takes a `queryKey` and a `queryFn` as props, and stays a shared component in `marketplace/shared`. Its five callers pass inline functions today. Each becomes a query-options factory in the feature that owns the fetcher, with the same key and function:

| Caller | Fetcher | Owner of the query options |
| --- | --- | --- |
| `marketplace/admin-payment-reviews.tsx:143` | `getAdminPaymentProof` | `marketplace/payments` |
| `marketplace/payment-detail.tsx:444` | `getPaymentProof` | `marketplace/seller`, exported through its `index.ts` |
| `marketplace/payment-instructions.tsx:53` | `getSellerQr` | `marketplace/seller`, exported through its `index.ts` |
| `marketplace/payment-instructions.tsx:64` | `getReservationUpiQr` | `marketplace/seller`, exported through its `index.ts` |
| `marketplace/product-request-detail.tsx:193` | `getProductRequestImage` | `marketplace/support` |

## 8. Cross-feature dependencies after the move

The graph is computed on whole files, so it ignores the splits in section 5. Some rows below disappear once those land: the platform-finance names currently under `gym-finance`, the `lib/api/marketplace.ts` names under `marketplace/admin`, and the public enquiry helpers under `leads`. A fetcher imported by another feature's *query* is exported as a hook or a query-options factory, never as the fetcher itself. Hand-written handlers may use fetchers from their own feature only (2.1). For example, `getMyGym` becomes `useMyGym()` and `myGymQuery()` in gym-setup's `index.ts`.

### 8.1 Infrastructure that still points into a feature

| Edge | Fixed by |
| --- | --- |
| `lib/session/member-capabilities.ts` → members `membership-actions.ts` | Q7: the part that needs the type stays in members |
| `lib/session/use-current-user.ts` → auth fetchers | Q2: `getCurrentUser` moves to `lib/session`; `useLogout` and `signOut` stay in auth |
| `lib/session/types.ts` → staff types | 5.4: the two staff unions move with `CurrentUser` |
| `lib/api/query-key-roots.ts` → audit-log, members and gym-finance types | 5.1: parameterised keys leave the roots file |
| `lib/format.ts` → subscriptions `plan.ts` | Q7: `PlanLimit` stays in `types/` |
| `lib/gym-host.ts` → platform-website `website.ts` | Q7: `GymWebsite` stays in `types/` |

Once the decisions in 2.2 are applied, nothing in `lib/`, `components/`, `hooks/`, `constants/` or `types/` imports a feature.

### 8.2 What each feature's `index.ts` must export to other features

Names imported across a feature line today, and which features import them. This is the starting list for each `index.ts`. Fetchers in this list become hooks or query options.

| Feature | Names (importing features) |
| --- | --- |
| `access-control` | `auditDetailText` (security-audit, platform-support); `getRoles` (users) |
| `admin-dashboard` | `AdminDashboardPanel` (operations); `AdminKpiCard` (operations); `getDashboardOperations` (operations); `OperationsDashboard as OperationsSnapshot` (operations); `OperationsDashboard` (operations) |
| `attendance` | `utcToday` (leads, gym-website); `isUtcDay` (leads, marketing) |
| `audit-log` | `getAuditLog` (admin-dashboard); `AuditEntry` (admin-dashboard); `auditActionLabel` (admin-dashboard); `formatAuditDetail` (admin-dashboard) |
| `auth` | `PasswordField` (users); `SessionExpiredDialog` (shell) |
| `communications` | `templateOptionLabel` (members); `getMessageTemplates` (members); `sendGymMessage` (members) |
| `gym-finance` | `markSubscriptionFailed` (subscriptions); `getPlatformReport` (platform-finance); `PlatformReport` (platform-finance); `PlatformCharge` (platform-finance); `ChargeStatus` (platform-finance); `chargeStatusLabel` (platform-finance); `CHARGE_STATUSES` (platform-finance); `collectPlatformPayments` (platform-finance); `getPlatformPayments` (platform-finance); `refundPlatformCharge` (platform-finance); `createSettlement` (platform-finance); `getSettlements` (platform-finance); `FinanceSection` (communications); `getGymReport` (owner-dashboard); `collectGymIncome` (owner-dashboard); `GymIncome` (owner-dashboard) |
| `gym-setup` | `getMyGym` (shell, communications, gym-finance, members, owner-dashboard, staff, subscriptions); `isGymEmail` (organizations, users, platform-website); `getGymConfiguration` (marketplace/inventory, marketplace/reservations, members); `getOwnerProfile` (shell, owner-dashboard); `GymFormValues` (organizations); `gymFormSchema` (organizations); `ActiveGymSetupGate` (gym-website); `isMapsUrl` (gym-website) |
| `gym-website` | `GymSiteLink` (platform-website) |
| `leads` | `WEBSITE_NOT_FOUND` (gym-website); `publicEnquiryMessage` (gym-website); `websiteEnquiry` (gym-website); `submitWebsiteEnquiry` (gym-website); `websiteTrial` (gym-website); `submitWebsiteTrial` (gym-website) |
| `marketplace/admin` | `getGymMarketplace` (marketplace/catalog, marketplace/shared, marketplace/payments, marketplace/reservations); `getGymMarketplaceProducts` (marketplace/catalog, marketplace/support, marketplace/reservations); `getGymMarketplaceReservations` (marketplace/support, marketplace/reservations); `cancelGymMarketplaceReservation` (marketplace/pickups, marketplace/reservations); `getGymMarketplaceCategories` (marketplace/catalog, marketplace/support); `createMarketplaceCategory` (marketplace/catalog); `getMarketplaceCategories` (marketplace/catalog); `updateMarketplaceCategory` (marketplace/catalog); `getMarketplaceGyms` (marketplace/addon) |
| `marketplace/catalog` | `CatalogEditor` (marketplace/support); `catalogWrite` (marketplace/support); `emptyCatalogForm` (marketplace/support); `CatalogWrite` (marketplace/support) |
| `marketplace/inventory` | `getInventory` (marketplace/catalog, marketplace/reservations); `stockedPerBranch` (marketplace/catalog, marketplace/reservations); `InventoryProduct` (marketplace/catalog, marketplace/reservations); `BELOW_RESERVED_MESSAGE` (marketplace/catalog); `NEGATIVE_STOCK_MESSAGE` (marketplace/catalog); `productStockError` (marketplace/catalog); `branchStockTotal` (marketplace/catalog); `branchFreeUnits` (marketplace/reservations); `branchReservationProblem` (marketplace/reservations) |
| `marketplace/payments` | `datetimeLocalValue` (marketplace/support); `PaymentInstructions` (marketplace/reservations); `SellerQrImage` (marketplace/reservations); `paymentLinkLabel` (marketplace/reservations); `isoFromDatetimeLocal` (marketplace/support) |
| `marketplace/pickups` | `counterLinkLabel` (marketplace/payments, marketplace/reservations) |
| `marketplace/reservations` | `reservationStatusLabel` (marketplace/payments, marketplace/support, marketplace/pickups); `getGymReservation` (marketplace/support, marketplace/pickups, marketplace/payments); `markReservationReady` (marketplace/pickups, marketplace/payments); `reservingMembers` (marketplace/support) |
| `marketplace/seller` | `getSellerProfile` (marketplace/catalog, marketplace/support, marketplace/reservations); `imageKind` (marketplace/payments, marketplace/support); `marketplaceImageError` (marketplace/catalog); `readMarketplaceImage` (marketplace/catalog); `getPaymentProof` (marketplace/payments); `getReservationUpiQr` (marketplace/payments); `getSellerQr` (marketplace/payments) |
| `marketplace/shared` | `formatMarketplaceTime` (marketplace/catalog, marketplace/support, marketplace/admin, marketplace/payments, marketplace/pickups, marketplace/inventory, marketplace/activity, marketplace/reservations, marketplace/addon); `marketplaceWords` (marketplace/admin, marketplace/catalog, marketplace/inventory, marketplace/addon); `textLengthError` (marketplace/addon, marketplace/catalog, marketplace/seller); `RestrictionList` (marketplace/admin, marketplace/catalog, marketplace/payments); `MarketplaceProduct` (marketplace/catalog, marketplace/reservations, marketplace/admin); `MarketplaceReservationStatus` (marketplace/reservations, marketplace/payments, marketplace/pickups); `MarketplaceCategory` (marketplace/catalog, marketplace/admin); `reasonSchema` (marketplace/addon, marketplace/support); `ReasonValues` (marketplace/addon, marketplace/support); `gymListName` (marketplace/addon, marketplace/admin); `PrivateBlobImage` (marketplace/payments, marketplace/support); `MarketplaceProductStatus` (marketplace/catalog, marketplace/inventory); `ProductVariant` (marketplace/catalog, marketplace/reservations); `fssaiLicenseError` (marketplace/catalog, marketplace/seller); `foodListingIssue` (marketplace/catalog, marketplace/reservations); `foodListingMessage` (marketplace/catalog, marketplace/reservations); `MarketplaceReservation` (marketplace/reservations, marketplace/admin); `categoryNamePatch` (marketplace/catalog); `categoryNameSchema` (marketplace/catalog); `CategoryNameValues` (marketplace/catalog); `EMPTY_GYM_FILTERS` (marketplace/admin); `GYM_ACTIONS` (marketplace/admin); `filterGyms` (marketplace/admin); `gymFiltersActive` (marketplace/admin); `gymSummary` (marketplace/admin); `primaryGymAction` (marketplace/admin); `GymListFilters` (marketplace/admin); `GymMarketplaceAction` (marketplace/admin); `GymEligibility` (marketplace/admin); `historySubject` (marketplace/admin); `marketplaceActionLabel` (marketplace/admin); `PAYMENT_PROOF_PURPOSE` (marketplace/payments); `expiryFromLocal` (marketplace/catalog); `expiryWarning` (marketplace/catalog); `expiryLocalInput` (marketplace/catalog); `MarketplaceScreen` (marketplace/payments); `normalizeFssaiLicense` (marketplace/seller); `PrivateImage` (marketplace/seller); `GymEligibilityDetail` (marketplace/admin); `GymEligibilityList` (marketplace/admin); `GymMarketplaceStatus` (marketplace/admin); `MarketplaceCategoryList` (marketplace/admin); `MarketplaceHistory` (marketplace/admin); `MarketplaceProductList` (marketplace/admin); `MarketplaceReservationList` (marketplace/admin); `MarketplaceSettings` (marketplace/admin); `MarketplaceGymStatus` (marketplace/addon) |
| `marketplace/support` | `ReasonDialog` (marketplace/addon, marketplace/admin, marketplace/catalog, marketplace/pickups, marketplace/payments) |
| `members` | `collectMemberPages` (marketplace/support, marketplace/reservations, owner-dashboard, communications, member-support); `MemberQueryResult` (attendance, leads, reports, member-support); `Member` (auth, owner-dashboard, marketplace/reservations); `MemberDialog` (auth); `PaymentMethod` (gym-finance); `memberContactText` (marketplace/pickups); `isGymFeatureDisabled` (attendance); `isMemberGymBlocked` (attendance); `MemberGymBlocked` (attendance); `memberListQuery` (owner-dashboard); `membersQueryStatus` (owner-dashboard); `MemberListFilter` (owner-dashboard); `getMemberSummary` (owner-dashboard); `MemberStatusCards` (owner-dashboard); `todayPaidOn` (gym-finance); `PAYMENT_METHODS` (gym-finance); `RemindMemberDialog` (gym-finance); `getMembershipProducts` (gym-website) |
| `organizations` | `listOrganizations` (platform-support, platform-website); `currentEntitlement` (platform-website); `organizationStatusLabel` (users) |
| `platform-website` | `OrganizationWebsite` (organizations); `GymWebsite` (gym-website); `customDomainValue` (gym-website); `sslLabel` (gym-website); `WebsiteTemplate` (gym-website); `WebsiteTemplateList` (gym-website) |
| `staff` | `getStaff` (leads, gym-website); `staffTitleLabel` (audit-log); `StaffTitle` (audit-log); `getTrainers` (member-support) |
| `subscriptions` | `rupeesToPaise` (marketplace/addon, marketplace/catalog, members, marketplace/pickups, marketplace/payments, marketplace/support); `paiseToRupees` (marketplace/addon, marketplace/support, marketplace/catalog, members, marketplace/payments); `AdminSubscription` (admin-dashboard, platform-finance); `getOrganizationSubscriptions` (organizations, platform-website); `collectSubscriptions` (admin-dashboard); `OrganizationSubscription` (organizations); `PLAN_FEATURE_FIELDS` (organizations); `billingIntervalLabel` (organizations); `SubscriptionStatusText` (organizations); `getAvailablePlans` (organizations); `assignOrganizationPlan` (organizations); `changeOrganizationPlan` (organizations); `resumeOrganizationPlan` (organizations); `suspendOrganizationPlan` (organizations); `PlanFeatures` (organizations); `PlanChange` (organizations) |
| `users` | `OwnerProfile` (gym-setup) |

<details><summary>All cross-feature edges after the move (generated)</summary>



#### admin-dashboard -> audit-log (4)
- admin-dashboard.tsx -> audit-log/api/audit-log.fetchers.ts
- dashboard-summary.test.ts -> audit-log/types/audit-log.ts
- dashboard-summary.ts -> audit-log/components/audit-detail.ts
- dashboard-summary.ts -> audit-log/types/audit-log.ts

#### admin-dashboard -> subscriptions (3)
- admin-dashboard.tsx -> subscriptions/api/subscriptions.fetchers.ts
- dashboard-summary.test.ts -> subscriptions/types/subscription.ts
- dashboard-summary.ts -> subscriptions/types/subscription.ts

#### attendance -> members (3)
- attendance-reports.tsx -> members/components/members/member-access.ts
- attendance-reports.tsx -> members/components/members/member-gym-blocked.tsx
- attendance-reports.tsx -> members/components/members/member-query.tsx

#### audit-log -> staff (2)
- audit-detail.ts -> staff/schemas/staff-form-schema.ts
- audit-detail.ts -> staff/types/staff.ts

#### auth -> members (2)
- session-expired-dialog.test.tsx -> members/components/members/member-dialog.tsx
- session-expired-dialog.test.tsx -> members/types/member.ts

#### communications -> gym-finance (3)
- automations-panel.tsx -> gym-finance/components/finance-section.tsx
- message-history.tsx -> gym-finance/components/finance-section.tsx
- send-message-form.tsx -> gym-finance/components/finance-section.tsx

#### communications -> gym-setup (1)
- communication-gate.tsx -> gym-setup/api/gyms.fetchers.ts

#### communications -> members (1)
- send-message-form.tsx -> members/api/members.fetchers.ts

#### gym-finance -> gym-setup (1)
- gym-finance-gate.tsx -> gym-setup/api/gyms.fetchers.ts

#### gym-finance -> members (8)
- dashboard-model.ts -> members/types/member.ts
- constants.ts -> members/types/member.ts
- expense-form-schema.ts -> members/schemas/membership-payment-schema.ts
- expense-form-schema.ts -> members/types/member.ts
- expense-form.tsx -> members/types/member.ts
- finance-dues.tsx -> members/components/memberships/remind-member-dialog.tsx
- gym-finance.fetchers.ts -> members/types/member.ts
- finance.ts -> members/types/member.ts

#### gym-setup -> users (1)
- owner-profile.fetchers.ts -> users/types/owner.ts

#### gym-website -> attendance (1)
- website-trial-form.tsx -> attendance/components/attendance-form.ts

#### gym-website -> gym-setup (2)
- owner-website.tsx -> gym-setup/components/active-gym-setup-gate.tsx
- public-content.ts -> gym-setup/schemas/gym-form-schema.ts

#### gym-website -> leads (5)
- gym-site.tsx -> leads/components/lead-form.ts
- website-enquiry-form.tsx -> leads/components/lead-form.ts
- website-enquiry-form.tsx -> leads/api/leads.fetchers.ts
- website-trial-form.tsx -> leads/components/lead-form.ts
- website-trial-form.tsx -> leads/api/leads.fetchers.ts

#### gym-website -> members (1)
- website-content-editor.tsx -> members/api/membership-products.fetchers.ts

#### gym-website -> platform-website (5)
- gym-site-link.tsx -> platform-website/types/website.ts
- website-domain-panel.tsx -> platform-website/components/website-form.ts
- website-domain-panel.tsx -> platform-website/types/website.ts
- gym-website.fetchers.ts -> platform-website/types/website.ts
- gym-website.ts -> platform-website/types/website.ts

#### gym-website -> staff (1)
- website-content-editor.tsx -> staff/api/staff.fetchers.ts

#### leads -> attendance (2)
- lead-detail.tsx -> attendance/components/attendance-form.ts
- lead-form.ts -> attendance/components/attendance-form.ts

#### leads -> members (2)
- lead-detail.tsx -> members/components/members/member-query.tsx
- lead-list.tsx -> members/components/members/member-query.tsx

#### leads -> staff (1)
- lead-detail.tsx -> staff/api/staff.fetchers.ts

#### marketing -> attendance (1)
- marketing-form.ts -> attendance/components/attendance-form.ts

#### marketplace/activity -> marketplace/shared (3)
- marketplace-audit.tsx -> marketplace/shared/lib/rules.ts
- marketplace-notifications.tsx -> marketplace/shared/lib/rules.ts
- marketplace-report.tsx -> marketplace/shared/lib/rules.ts

#### marketplace/addon -> marketplace/admin (1)
- admin-gym-addon.tsx -> marketplace/admin/api/admin.fetchers.ts

#### marketplace/addon -> marketplace/shared (5)
- addon-form.ts -> marketplace/shared/components/marketplace-form.ts
- admin-gym-addon.tsx -> marketplace/shared/components/marketplace-form.ts
- admin-gym-addon.tsx -> marketplace/shared/lib/rules.ts
- addon.ts -> marketplace/shared/lib/rules.ts
- types.ts -> marketplace/shared/types.ts

#### marketplace/addon -> marketplace/support (1)
- admin-gym-addon.tsx -> marketplace/support/components/reason-dialog.tsx

#### marketplace/addon -> subscriptions (1)
- addon-form.ts -> subscriptions/schemas/plan-form-schema.ts

#### marketplace/admin -> marketplace/shared (6)
- admin-gyms.tsx -> marketplace/shared/components/restrictions.tsx
- admin-gyms.tsx -> marketplace/shared/lib/rules.ts
- admin-gyms.tsx -> marketplace/shared/types.ts
- admin-history.tsx -> marketplace/shared/lib/rules.ts
- admin.fetchers.ts -> marketplace/shared/lib/rules.ts
- admin.fetchers.ts -> marketplace/shared/types.ts

#### marketplace/admin -> marketplace/support (2)
- admin-gyms.tsx -> marketplace/support/components/reason-dialog.tsx
- admin-settings.tsx -> marketplace/support/components/reason-dialog.tsx

#### marketplace/catalog -> marketplace/admin (2)
- admin-categories.tsx -> marketplace/admin/api/admin.fetchers.ts
- owner-products.tsx -> marketplace/admin/api/admin.fetchers.ts

#### marketplace/catalog -> marketplace/inventory (4)
- catalog-editor.tsx -> marketplace/inventory/lib/inventory.ts
- owner-products.tsx -> marketplace/inventory/api/inventory.fetchers.ts
- owner-products.tsx -> marketplace/inventory/lib/inventory.ts
- owner-products.tsx -> marketplace/inventory/types.ts

#### marketplace/catalog -> marketplace/seller (2)
- owner-products.tsx -> marketplace/seller/api/seller.fetchers.ts
- owner-products.tsx -> marketplace/seller/lib/seller.ts

#### marketplace/catalog -> marketplace/shared (19)
- admin-categories.tsx -> marketplace/shared/components/marketplace-form.ts
- admin-categories.tsx -> marketplace/shared/lib/rules.ts
- admin-categories.tsx -> marketplace/shared/types.ts
- admin-policies.tsx -> marketplace/shared/components/marketplace-form.ts
- admin-products.tsx -> marketplace/shared/lib/rules.ts
- admin-products.tsx -> marketplace/shared/types.ts
- catalog-editor.tsx -> marketplace/shared/lib/compliance.ts
- catalog-editor.tsx -> marketplace/shared/types.ts
- catalog-form.test.ts -> marketplace/shared/types.ts
- catalog-form.ts -> marketplace/shared/components/marketplace-form.ts
- catalog-form.ts -> marketplace/shared/lib/compliance.ts
- catalog-form.ts -> marketplace/shared/types.ts
- owner-products.tsx -> marketplace/shared/components/restrictions.tsx
- owner-products.tsx -> marketplace/shared/lib/compliance.ts
- owner-products.tsx -> marketplace/shared/lib/rules.ts
- owner-products.tsx -> marketplace/shared/types.ts
- catalog.fetchers.ts -> marketplace/shared/types.ts
- catalog.test.ts -> marketplace/shared/types.ts
- catalog.ts -> marketplace/shared/types.ts

#### marketplace/catalog -> marketplace/support (2)
- admin-policies.tsx -> marketplace/support/components/reason-dialog.tsx
- admin-products.tsx -> marketplace/support/components/reason-dialog.tsx

#### marketplace/catalog -> subscriptions (2)
- catalog-form.ts -> subscriptions/schemas/plan-form-schema.ts
- owner-products.tsx -> subscriptions/schemas/plan-form-schema.ts

#### marketplace/inventory -> gym-setup (1)
- inventory-view.tsx -> gym-setup/api/gym-configuration.fetchers.ts

#### marketplace/inventory -> marketplace/shared (2)
- inventory-view.tsx -> marketplace/shared/lib/rules.ts
- types.ts -> marketplace/shared/types.ts

#### marketplace/payments -> marketplace/admin (1)
- payment-detail.tsx -> marketplace/admin/api/admin.fetchers.ts

#### marketplace/payments -> marketplace/pickups (1)
- payment-detail.tsx -> marketplace/pickups/lib/counter.ts

#### marketplace/payments -> marketplace/reservations (4)
- admin-payment-reviews.tsx -> marketplace/reservations/lib/reservation-flow.ts
- payment-detail.tsx -> marketplace/reservations/api/reservations.fetchers.ts
- payment-detail.tsx -> marketplace/reservations/lib/reservation-flow.ts
- payment-queue.tsx -> marketplace/reservations/lib/reservation-flow.ts

#### marketplace/payments -> marketplace/seller (3)
- payment-detail.tsx -> marketplace/seller/api/seller.fetchers.ts
- payment-instructions.tsx -> marketplace/seller/api/seller.fetchers.ts
- manual-upi.ts -> marketplace/seller/lib/seller.ts

#### marketplace/payments -> marketplace/shared (12)
- admin-payment-reviews.tsx -> marketplace/shared/components/private-image.tsx
- admin-payment-reviews.tsx -> marketplace/shared/lib/rules.ts
- admin-payment-reviews.tsx -> marketplace/shared/lib/compliance.ts
- owner-upi-screen.tsx -> marketplace/shared/components/marketplace-screen.tsx
- payment-detail.tsx -> marketplace/shared/components/private-image.tsx
- payment-detail.tsx -> marketplace/shared/components/restrictions.tsx
- payment-detail.tsx -> marketplace/shared/lib/rules.ts
- payment-detail.tsx -> marketplace/shared/lib/compliance.ts
- payment-instructions.tsx -> marketplace/shared/components/private-image.tsx
- payment-queue.tsx -> marketplace/shared/lib/rules.ts
- upi-payment-form.tsx -> marketplace/shared/lib/compliance.ts
- types.ts -> marketplace/shared/types.ts

#### marketplace/payments -> marketplace/support (1)
- payment-detail.tsx -> marketplace/support/components/reason-dialog.tsx

#### marketplace/payments -> subscriptions (1)
- manual-upi.ts -> subscriptions/schemas/plan-form-schema.ts

#### marketplace/pickups -> marketplace/admin (1)
- counter-desk.tsx -> marketplace/admin/api/admin.fetchers.ts

#### marketplace/pickups -> marketplace/reservations (3)
- counter-desk.tsx -> marketplace/reservations/api/reservations.fetchers.ts
- counter-desk.tsx -> marketplace/reservations/lib/reservation-flow.ts
- counter-queue.tsx -> marketplace/reservations/lib/reservation-flow.ts

#### marketplace/pickups -> marketplace/shared (3)
- counter-desk.tsx -> marketplace/shared/lib/rules.ts
- counter-receipt.tsx -> marketplace/shared/lib/rules.ts
- types.ts -> marketplace/shared/types.ts

#### marketplace/pickups -> marketplace/support (1)
- counter-desk.tsx -> marketplace/support/components/reason-dialog.tsx

#### marketplace/pickups -> members (2)
- counter-desk.tsx -> members/components/members/member-contact.ts
- counter-receipt.tsx -> members/components/members/member-contact.ts

#### marketplace/pickups -> subscriptions (1)
- counter.ts -> subscriptions/schemas/plan-form-schema.ts

#### marketplace/reservations -> gym-setup (1)
- product-reservations.tsx -> gym-setup/api/gym-configuration.fetchers.ts

#### marketplace/reservations -> marketplace/admin (1)
- product-reservations.tsx -> marketplace/admin/api/admin.fetchers.ts

#### marketplace/reservations -> marketplace/inventory (3)
- product-reservations.tsx -> marketplace/inventory/api/inventory.fetchers.ts
- product-reservations.tsx -> marketplace/inventory/lib/inventory.ts
- product-reservations.tsx -> marketplace/inventory/types.ts

#### marketplace/reservations -> marketplace/payments (2)
- product-reservations.tsx -> marketplace/payments/components/payment-instructions.tsx
- product-reservations.tsx -> marketplace/payments/lib/manual-upi.ts

#### marketplace/reservations -> marketplace/pickups (1)
- product-reservations.tsx -> marketplace/pickups/lib/counter.ts

#### marketplace/reservations -> marketplace/seller (1)
- product-reservations.tsx -> marketplace/seller/api/seller.fetchers.ts

#### marketplace/reservations -> marketplace/shared (5)
- product-reservations.tsx -> marketplace/shared/lib/rules.ts
- product-reservations.tsx -> marketplace/shared/lib/compliance.ts
- product-reservations.tsx -> marketplace/shared/types.ts
- reservations.fetchers.ts -> marketplace/shared/types.ts
- reservation-flow.ts -> marketplace/shared/types.ts

#### marketplace/reservations -> members (3)
- product-reservations.tsx -> members/api/members.fetchers.ts
- reservation-flow.test.ts -> members/types/member.ts
- reservation-flow.ts -> members/types/member.ts

#### marketplace/seller -> marketplace/shared (3)
- seller-form.ts -> marketplace/shared/components/marketplace-form.ts
- seller-form.ts -> marketplace/shared/lib/compliance.ts
- seller-profile.tsx -> marketplace/shared/components/private-image.tsx

#### marketplace/shared -> marketplace/admin (1)
- owner-status.tsx -> marketplace/admin/api/admin.fetchers.ts

#### marketplace/support -> marketplace/admin (3)
- cancellations.tsx -> marketplace/admin/api/admin.fetchers.ts
- complaints.tsx -> marketplace/admin/api/admin.fetchers.ts
- product-request-detail.tsx -> marketplace/admin/api/admin.fetchers.ts

#### marketplace/support -> marketplace/catalog (3)
- product-request-detail.tsx -> marketplace/catalog/components/catalog-editor.tsx
- product-request-detail.tsx -> marketplace/catalog/components/catalog-form.ts
- support.fetchers.ts -> marketplace/catalog/components/catalog-form.ts

#### marketplace/support -> marketplace/payments (2)
- cancellation-detail.tsx -> marketplace/payments/lib/manual-upi.ts
- support.ts -> marketplace/payments/lib/manual-upi.ts

#### marketplace/support -> marketplace/reservations (4)
- cancellation-detail.tsx -> marketplace/reservations/api/reservations.fetchers.ts
- cancellation-detail.tsx -> marketplace/reservations/lib/reservation-flow.ts
- complaints.tsx -> marketplace/reservations/lib/reservation-flow.ts
- product-requests.tsx -> marketplace/reservations/lib/reservation-flow.ts

#### marketplace/support -> marketplace/seller (2)
- product-request-detail.tsx -> marketplace/seller/api/seller.fetchers.ts
- support.ts -> marketplace/seller/lib/seller.ts

#### marketplace/support -> marketplace/shared (9)
- admin-complaints.tsx -> marketplace/shared/lib/rules.ts
- cancellation-detail.tsx -> marketplace/shared/lib/rules.ts
- cancellations.tsx -> marketplace/shared/lib/rules.ts
- complaint-clocks.tsx -> marketplace/shared/lib/rules.ts
- complaints.tsx -> marketplace/shared/lib/rules.ts
- product-request-detail.tsx -> marketplace/shared/components/private-image.tsx
- product-request-detail.tsx -> marketplace/shared/lib/rules.ts
- product-requests.tsx -> marketplace/shared/lib/rules.ts
- reason-dialog.tsx -> marketplace/shared/components/marketplace-form.ts

#### marketplace/support -> members (2)
- complaints.tsx -> members/api/members.fetchers.ts
- product-requests.tsx -> members/api/members.fetchers.ts

#### marketplace/support -> subscriptions (2)
- cancellation-detail.tsx -> subscriptions/schemas/plan-form-schema.ts
- support.ts -> subscriptions/schemas/plan-form-schema.ts

#### member-support -> members (3)
- support-boards.tsx -> members/components/members/member-query.tsx
- support-members.tsx -> members/api/members.fetchers.ts
- support-tickets.tsx -> members/components/members/member-query.tsx

#### member-support -> staff (1)
- support-boards.tsx -> staff/api/staff.fetchers.ts

#### members -> auth (1)
- suspended-member.test.tsx -> auth/api/auth.fetchers.ts

#### members -> communications (2)
- remind-member-dialog.tsx -> communications/constants.ts
- remind-member-dialog.tsx -> communications/api/communications.fetchers.ts

#### members -> gym-setup (2)
- member-profile.tsx -> gym-setup/api/gym-configuration.fetchers.ts
- members-gate.tsx -> gym-setup/api/gyms.fetchers.ts

#### members -> subscriptions (1)
- product-form-schema.test.ts -> subscriptions/schemas/plan-form-schema.ts

#### operations -> admin-dashboard (3)
- operations-dashboard.tsx -> admin-dashboard/api/admin-dashboard.fetchers.ts
- operations-dashboard.tsx -> admin-dashboard/types/dashboard.ts
- operations-model.ts -> admin-dashboard/types/dashboard.ts

#### organizations -> gym-setup (3)
- organization-actions.ts -> gym-setup/schemas/gym-form-schema.ts
- organization-create-form.tsx -> gym-setup/schemas/gym-form-schema.ts
- organization-dialogs.tsx -> gym-setup/schemas/gym-form-schema.ts

#### organizations -> platform-website (1)
- organization-profile.tsx -> platform-website/components/organization-website.tsx

#### organizations -> subscriptions (8)
- entitlement-actions.test.ts -> subscriptions/types/subscription.ts
- entitlement-actions.ts -> subscriptions/types/subscription.ts
- organization-entitlement.tsx -> subscriptions/schemas/plan-form-schema.ts
- organization-entitlement.tsx -> subscriptions/components/subscription-status-text.tsx
- organization-entitlement.tsx -> subscriptions/api/plans.fetchers.ts
- organization-entitlement.tsx -> subscriptions/api/subscriptions.fetchers.ts
- organization-entitlement.tsx -> subscriptions/types/plan.ts
- organization-entitlement.tsx -> subscriptions/types/subscription.ts

#### owner-dashboard -> gym-finance (4)
- dashboard-collection.tsx -> gym-finance/api/gym-finance.fetchers.ts
- dashboard-queries.ts -> gym-finance/api/gym-finance.fetchers.ts
- dashboard-summary.test.ts -> gym-finance/types/finance.ts
- dashboard-summary.ts -> gym-finance/types/finance.ts

#### owner-dashboard -> gym-setup (2)
- owner-dashboard.tsx -> gym-setup/api/gyms.fetchers.ts
- owner-dashboard.tsx -> gym-setup/api/owner-profile.fetchers.ts

#### owner-dashboard -> members (6)
- business-overview-copy.ts -> members/components/members/member-filter.ts
- dashboard-queries.ts -> members/components/members/member-filter.ts
- dashboard-queries.ts -> members/api/members.fetchers.ts
- dashboard-sections.tsx -> members/components/members/member-status-cards.tsx
- dashboard-summary.test.ts -> members/types/member.ts
- dashboard-summary.ts -> members/types/member.ts

#### platform-finance -> gym-finance (13)
- finance-kpis.tsx -> gym-finance/api/gym-finance.fetchers.ts
- finance-kpis.tsx -> gym-finance/types/finance.ts
- finance-model.test.ts -> gym-finance/types/finance.ts
- finance-model.ts -> gym-finance/types/finance.ts
- finance-toolbar.tsx -> gym-finance/constants.ts
- finance-toolbar.tsx -> gym-finance/types/finance.ts
- platform-finance-view.tsx -> gym-finance/api/gym-finance.fetchers.ts
- platform-payments.tsx -> gym-finance/constants.ts
- platform-payments.tsx -> gym-finance/api/gym-finance.fetchers.ts
- platform-payments.tsx -> gym-finance/types/finance.ts
- platform-report.tsx -> gym-finance/api/gym-finance.fetchers.ts
- platform-report.tsx -> gym-finance/types/finance.ts
- platform-settlements.tsx -> gym-finance/api/gym-finance.fetchers.ts

#### platform-finance -> subscriptions (2)
- finance-model.test.ts -> subscriptions/types/subscription.ts
- finance-model.ts -> subscriptions/types/subscription.ts

#### platform-support -> access-control (1)
- support-organization.tsx -> access-control/components/platform-role-form.ts

#### platform-support -> organizations (1)
- support-gym-select.tsx -> organizations/api/organizations.fetchers.ts

#### platform-website -> gym-setup (1)
- website-form.ts -> gym-setup/schemas/gym-form-schema.ts

#### platform-website -> gym-website (1)
- organization-website.tsx -> gym-website/components/owner/gym-site-link.tsx

#### platform-website -> organizations (2)
- organization-website.tsx -> organizations/components/entitlement-actions.ts
- websites.fetchers.ts -> organizations/api/organizations.fetchers.ts

#### platform-website -> subscriptions (1)
- organization-website.tsx -> subscriptions/api/subscriptions.fetchers.ts

#### reports -> members (1)
- reports-view.tsx -> members/components/members/member-query.tsx

#### security-audit -> access-control (1)
- security-audit-log.tsx -> access-control/components/platform-role-form.ts

#### shell -> auth (1)
- dashboard-shell.tsx -> auth/components/session-expired-dialog.tsx

#### shell -> gym-setup (2)
- dashboard-shell.tsx -> gym-setup/api/gyms.fetchers.ts
- dashboard-shell.tsx -> gym-setup/api/owner-profile.fetchers.ts

#### staff -> gym-setup (1)
- staff-gate.tsx -> gym-setup/api/gyms.fetchers.ts

#### subscriptions -> gym-finance (1)
- fail-subscription-dialog.tsx -> gym-finance/api/gym-finance.fetchers.ts

#### subscriptions -> gym-setup (1)
- subscription-overview.tsx -> gym-setup/api/gyms.fetchers.ts

#### users -> access-control (2)
- user-role-dialog.test.tsx -> access-control/api/roles.fetchers.ts
- user-role-dialog.tsx -> access-control/api/roles.fetchers.ts

#### users -> auth (2)
- owner-create-form.tsx -> auth/components/password-field.tsx
- user-role-dialog.test.tsx -> auth/api/auth.fetchers.ts

#### users -> gym-setup (1)
- owner-admin.ts -> gym-setup/schemas/gym-form-schema.ts

#### users -> organizations (2)
- owner-list.tsx -> organizations/components/organization-actions.ts
- user-profile.tsx -> organizations/components/organization-actions.ts

</details>

## 9. Routes and the components they render

Each page or layout in `app/` and the domain components and hooks it imports today. After the move it imports the same components from the destination in section 4. Shared UI (`components/ui`, `page-header`, `page-states`, `form-field`) is left out.

| Route file | Imports |
| --- | --- |
| `(auth)/forgot-password/page.tsx` | `components/auth/forgot-password-form.tsx` |
| `(auth)/layout.tsx` | `components/layout/theme-toggle.tsx` |
| `(auth)/login/page.tsx` |  |
| `(auth)/register/page.tsx` | `components/auth/redirect-if-signed-in.tsx`, `components/auth/register-form.tsx` |
| `(auth)/reset-password/page.tsx` | `components/auth/reset-password-form.tsx` |
| `(auth)/sign-in/page.tsx` | `components/auth/redirect-if-signed-in.tsx`, `components/auth/sign-in-form.tsx` |
| `(dashboard)/admin/audit-log/page.tsx` |  |
| `(dashboard)/admin/audit-security/page.tsx` | `components/admin/audit-log-table.tsx`, `components/admin/security-audit-access.tsx`, `components/admin/security-audit-log.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/admin/communications/page.tsx` | `components/admin/communications-view.tsx` |
| `(dashboard)/admin/finance/page.tsx` | `components/admin/platform-finance-view.tsx` |
| `(dashboard)/admin/gyms/pending/page.tsx` |  |
| `(dashboard)/admin/marketplace/addon/page.tsx` | `components/marketplace/admin-addon-catalog.tsx`, `components/marketplace/marketplace-screen.tsx` |
| `(dashboard)/admin/marketplace/audit/page.tsx` | `components/marketplace/marketplace-audit.tsx`, `components/marketplace/marketplace-screen.tsx`, `hooks/use-auth.ts` |
| `(dashboard)/admin/marketplace/categories/page.tsx` | `components/marketplace/admin-categories.tsx`, `components/marketplace/marketplace-screen.tsx` |
| `(dashboard)/admin/marketplace/complaints/page.tsx` | `components/marketplace/admin-complaints.tsx`, `components/marketplace/marketplace-screen.tsx`, `hooks/use-auth.ts` |
| `(dashboard)/admin/marketplace/gyms/[gymId]/addon/page.tsx` | `components/marketplace/admin-gym-addon.tsx`, `components/marketplace/marketplace-screen.tsx` |
| `(dashboard)/admin/marketplace/gyms/page.tsx` | `components/marketplace/admin-gyms.tsx`, `components/marketplace/marketplace-screen.tsx` |
| `(dashboard)/admin/marketplace/history/page.tsx` | `components/marketplace/admin-history.tsx`, `components/marketplace/marketplace-screen.tsx` |
| `(dashboard)/admin/marketplace/notifications/page.tsx` | `components/marketplace/marketplace-notifications.tsx`, `components/marketplace/marketplace-screen.tsx`, `hooks/use-auth.ts` |
| `(dashboard)/admin/marketplace/page.tsx` |  |
| `(dashboard)/admin/marketplace/payments/[reservationId]/page.tsx` | `components/marketplace/admin-payment-reviews.tsx`, `components/marketplace/marketplace-screen.tsx`, `hooks/use-auth.ts` |
| `(dashboard)/admin/marketplace/payments/page.tsx` | `components/marketplace/admin-payment-reviews.tsx`, `components/marketplace/marketplace-screen.tsx`, `hooks/use-auth.ts` |
| `(dashboard)/admin/marketplace/policies/page.tsx` | `components/marketplace/admin-policies.tsx`, `components/marketplace/marketplace-screen.tsx` |
| `(dashboard)/admin/marketplace/products/page.tsx` | `components/marketplace/admin-products.tsx`, `components/marketplace/marketplace-screen.tsx` |
| `(dashboard)/admin/marketplace/report/page.tsx` | `components/marketplace/marketplace-report.tsx`, `components/marketplace/marketplace-screen.tsx`, `hooks/use-auth.ts` |
| `(dashboard)/admin/marketplace/settings/page.tsx` | `components/marketplace/admin-settings.tsx`, `components/marketplace/marketplace-screen.tsx` |
| `(dashboard)/admin/onboarding/page.tsx` | `components/admin/saas-onboarding-view.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/admin/operations/page.tsx` | `components/admin/operations-dashboard.tsx` |
| `(dashboard)/admin/organizations/[id]/page.tsx` | `components/admin/gym-features.tsx`, `components/admin/organization-profile.tsx` |
| `(dashboard)/admin/organizations/new/page.tsx` | `components/admin/organization-create-form.tsx` |
| `(dashboard)/admin/organizations/page.tsx` | `components/admin/organization-list.tsx` |
| `(dashboard)/admin/page.tsx` | `components/admin/admin-dashboard.tsx` |
| `(dashboard)/admin/plans/page.tsx` | `components/admin/plan-dialog.tsx`, `components/admin/plans-table.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/admin/platform-roles/page.tsx` | `components/admin/permission-groups.tsx`, `components/admin/platform-role-audit.tsx`, `components/admin/platform-roles-view.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/admin/platform-settings/page.tsx` | `components/admin/platform-settings-view.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/admin/role-templates/page.tsx` | `components/admin/role-templates-table.tsx` |
| `(dashboard)/admin/roles/page.tsx` |  |
| `(dashboard)/admin/subscriptions/page.tsx` | `components/admin/subscriptions-view.tsx` |
| `(dashboard)/admin/support/page.tsx` | `components/admin/support-knowledge.tsx`, `components/admin/support-organization.tsx`, `components/admin/support-publishing.tsx`, `components/admin/support-tickets.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/admin/technical-operations/page.tsx` | `components/admin/technical-monitoring.tsx`, `components/admin/technical-records.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/admin/users/[id]/page.tsx` | `components/admin/user-profile.tsx` |
| `(dashboard)/admin/users/owners/new/page.tsx` | `components/admin/owner-create-form.tsx` |
| `(dashboard)/admin/users/owners/page.tsx` |  |
| `(dashboard)/admin/users/page.tsx` | `components/admin/users-view.tsx` |
| `(dashboard)/admin/website/page.tsx` | `components/admin/website-settings.tsx`, `components/admin/website-templates.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/layout.tsx` | `components/layout/dashboard-shell.tsx` |
| `(dashboard)/owner/attendance/page.tsx` | `components/owner/attendance-view.tsx`, `components/owner/member-capabilities.ts`, `components/owner/members-gate.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/owner/audit-log/page.tsx` | `components/admin/audit-log-table.tsx`, `components/owner/staff-gate.tsx`, `hooks/use-permissions.ts` |
| `(dashboard)/owner/communications/page.tsx` | `components/owner/communication-gate.tsx`, `components/owner/communications-view.tsx` |
| `(dashboard)/owner/configuration/page.tsx` | `components/owner/gym-configuration-view.tsx` |
| `(dashboard)/owner/finance/page.tsx` | `components/owner/gym-finance-gate.tsx`, `components/owner/gym-finance-view.tsx` |
| `(dashboard)/owner/leads/page.tsx` | `components/owner/leads-view.tsx`, `components/owner/member-capabilities.ts`, `components/owner/members-gate.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/owner/marketing/page.tsx` | `components/owner/marketing-view.tsx` |
| `(dashboard)/owner/marketplace/addon/page.tsx` | `components/marketplace/marketplace-screen.tsx`, `components/marketplace/owner-addon.tsx` |
| `(dashboard)/owner/marketplace/audit/page.tsx` | `components/marketplace/marketplace-audit.tsx`, `components/marketplace/owner-upi-screen.tsx` |
| `(dashboard)/owner/marketplace/cancellations/[cancellationId]/page.tsx` | `components/marketplace/cancellation-detail.tsx`, `components/marketplace/owner-upi-screen.tsx` |
| `(dashboard)/owner/marketplace/cancellations/page.tsx` | `components/marketplace/cancellations.tsx`, `components/marketplace/owner-upi-screen.tsx` |
| `(dashboard)/owner/marketplace/complaints/page.tsx` | `components/marketplace/complaints.tsx`, `components/marketplace/owner-upi-screen.tsx` |
| `(dashboard)/owner/marketplace/inventory/page.tsx` | `components/marketplace/inventory-view.tsx`, `components/marketplace/marketplace-screen.tsx` |
| `(dashboard)/owner/marketplace/notifications/page.tsx` | `components/marketplace/marketplace-notifications.tsx`, `components/marketplace/owner-upi-screen.tsx` |
| `(dashboard)/owner/marketplace/page.tsx` | `components/marketplace/marketplace-screen.tsx`, `components/marketplace/owner-status.tsx` |
| `(dashboard)/owner/marketplace/payments/[reservationId]/page.tsx` | `components/marketplace/owner-upi-screen.tsx`, `components/marketplace/payment-detail.tsx` |
| `(dashboard)/owner/marketplace/payments/page.tsx` | `components/marketplace/owner-upi-screen.tsx`, `components/marketplace/payment-queue.tsx` |
| `(dashboard)/owner/marketplace/pickups/[reservationId]/page.tsx` | `components/marketplace/counter-desk.tsx`, `components/marketplace/owner-upi-screen.tsx` |
| `(dashboard)/owner/marketplace/pickups/page.tsx` | `components/marketplace/counter-queue.tsx`, `components/marketplace/owner-upi-screen.tsx` |
| `(dashboard)/owner/marketplace/products/page.tsx` | `components/marketplace/marketplace-screen.tsx`, `components/marketplace/owner-products.tsx` |
| `(dashboard)/owner/marketplace/report/page.tsx` | `components/marketplace/marketplace-report.tsx`, `components/marketplace/owner-upi-screen.tsx` |
| `(dashboard)/owner/marketplace/requests/[requestId]/page.tsx` | `components/marketplace/owner-upi-screen.tsx`, `components/marketplace/product-request-detail.tsx` |
| `(dashboard)/owner/marketplace/requests/page.tsx` | `components/marketplace/owner-upi-screen.tsx`, `components/marketplace/product-requests.tsx` |
| `(dashboard)/owner/marketplace/reservations/page.tsx` | `components/marketplace/marketplace-screen.tsx`, `components/marketplace/product-reservations.tsx` |
| `(dashboard)/owner/marketplace/seller/page.tsx` | `components/marketplace/marketplace-screen.tsx`, `components/marketplace/seller-profile.tsx` |
| `(dashboard)/owner/members/[id]/page.tsx` | `components/owner/member-profile.tsx` |
| `(dashboard)/owner/members/page.tsx` | `components/owner/members-view.tsx` |
| `(dashboard)/owner/membership-products/page.tsx` | `components/owner/member-capabilities.ts`, `components/owner/members-gate.tsx`, `components/owner/product-dialog.tsx`, `components/owner/products-list.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/owner/memberships/page.tsx` | `components/owner/member-capabilities.ts`, `components/owner/members-gate.tsx`, `components/owner/membership-management.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/owner/overview/page.tsx` |  |
| `(dashboard)/owner/page.tsx` | `components/owner/owner-dashboard.tsx` |
| `(dashboard)/owner/profile/page.tsx` | `components/owner/owner-profile-view.tsx` |
| `(dashboard)/owner/reports/page.tsx` | `components/owner/reports-view.tsx`, `components/owner/member-capabilities.ts`, `components/owner/members-gate.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/owner/staff-management/page.tsx` |  |
| `(dashboard)/owner/staff/page.tsx` | `components/owner/staff-dialog.tsx`, `components/owner/staff-gate.tsx`, `components/owner/staff-table.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/owner/subscription/page.tsx` | `components/owner/subscription-overview.tsx` |
| `(dashboard)/owner/support/page.tsx` | `components/owner/support-view.tsx`, `components/owner/member-capabilities.ts`, `components/owner/members-gate.tsx`, `hooks/use-auth.ts`, `hooks/use-permissions.ts` |
| `(dashboard)/owner/website/page.tsx` | `components/owner/owner-website.tsx` |
| `enquire/page.tsx` | `components/public/website-enquiry-form.tsx` |
| `layout.tsx` | `components/layout/tab-brand.ts`, `components/layout/theme-sync.tsx` |
| `page.tsx` | `hooks/use-auth.ts` |
| `sites/[subdomain]/page.tsx` | `components/public/gym-site.tsx` |
| `staff-disabled/page.tsx` |  |

## 10. Flagged for the team (not changed)

| Item | Finding |
| --- | --- |
| `components/owner/business-overview.tsx` | No importers. `business-overview-copy.ts` and its test exist only for it. |
| `components/finance/figure-list.tsx` | No importers. Moves to `components/charts/` unless you want it removed. |
| `components/ui/alert.tsx`, `components/ui/card.tsx` | No importers. shadcn primitives, left unchanged. |
| `app/(auth)/login/page.tsx` | Redirect only, to `ROUTES.login`. |
| `app/(dashboard)/admin/roles/page.tsx` | Redirect only, to `ROUTES.adminPlatformRoles`. |
| Unused API functions | `getLedger` (finance), `getReconciliations` (marketplace-seller), `getReception` and `getManagers` (staff). `getGymIncome` and `getExpenses` are used only inside `finance.ts` by `collect*`. The three unused marketplace product wrappers are deleted by the merge (5.3). |
| Unused query keys | `gymLedger`, `reconciliations`, `staffReception` and `staffManagers` match the unused functions above. `gymExpenses` and `gymOutstanding` are prefixes with no reader or invalidator of their own. Their values are kept. |
| Path parameters | 83 fetcher paths interpolate a parameter without `encodeURIComponent` (10.1). |

### 10.1 Path parameters without encoding (follow-up, Q8)

Left unchanged in this restructure. These are 83 template paths in `lib/api/`. The 84th match is a test URL in `client.test.ts`, which is not a fetcher. 2 of the 6 in `marketplace.ts` (`updateGymMarketplaceProduct`, `publishGymMarketplaceProduct`) go away with the duplicate merge, which leaves 81. Each path moves with its fetcher, so the follow-up finds it in the destination given in section 4.

| Module (today) | Paths |
| --- | --- |
| `marketplace-activity.ts` (2) | ``/gym-marketplace/notifications/${id}/read`` (L40); ``/marketplace/notifications/${id}/read`` (L45) |
| `marketplace-addon.ts` (10) | ``/marketplace/gyms/${gymId}/addon`` (L27); ``/marketplace/gyms/${gymId}/addon/assign`` (L35); ``/marketplace/gyms/${gymId}/addon/mark-paid`` (L39); ``/marketplace/gyms/${gymId}/addon/renew`` (L43); ``/marketplace/gyms/${gymId}/addon/suspend`` (L47); ``/marketplace/gyms/${gymId}/addon/reactivate`` (L51); ``/marketplace/gyms/${gymId}/addon/revoke`` (L55); ``/marketplace/gyms/${gymId}/addon/complimentary`` (L62); ``/marketplace/gyms/${gymId}/addon/trial`` (L66); ``/marketplace/gyms/${gymId}/addon/history`` (L70) |
| `marketplace-catalog.ts` (11) | ``/gym-marketplace/products/${productId}`` (L65); ``/gym-marketplace/products/${productId}/publish`` (L70); ``/gym-marketplace/products/${productId}/pause`` (L75); ``/gym-marketplace/products/${productId}/resume`` (L80); ``/gym-marketplace/products/${productId}/archive`` (L85); ``/gym-marketplace/products/${productId}/images`` (L92); ``/gym-marketplace/products/${productId}/images/${imageId}`` (L97); ``/marketplace/products/${productId}/${action}`` (L114); ``/marketplace/products/${productId}/reports`` (L122); ``/marketplace/products/${productId}/document-requests`` (L130); ``/marketplace/product-policies/${policyId}`` (L147) |
| `marketplace-inventory.ts` (1) | ``/gym-marketplace/products/${productId}/branches/${branchId}/stock`` (L28) |
| `marketplace-payments.ts` (8) | ``/gym-marketplace/reservations/${reservationId}/verification`` (L16); ``/gym-marketplace/reservations/${reservationId}/payment-proof`` (L25); ``/gym-marketplace/reservations/${reservationId}/verify`` (L51); ``/gym-marketplace/reservations/${reservationId}/reject`` (L60); ``/gym-marketplace/reservations/${reservationId}/payment-notes`` (L69); ``/gym-marketplace/reservations/${reservationId}/reconciliation`` (L81); ``/marketplace/reservations/${reservationId}/verification`` (L94); ``/marketplace/payment-proofs/${proofId}`` (L99) |
| `marketplace-pickups.ts` (6) | ``/gym-marketplace/reservations/${reservationId}/counter`` (L25); ``/gym-marketplace/reservations/${reservationId}/balance-payments`` (L31); ``/gym-marketplace/reservations/${reservationId}/balance-adjustment`` (L43); ``/gym-marketplace/reservations/${reservationId}/unready`` (L52); ``/gym-marketplace/reservations/${reservationId}/handover`` (L61); ``/gym-marketplace/reservations/${reservationId}/receipt`` (L69) |
| `marketplace-reservations.ts` (2) | ``/gym-marketplace/reservations/${reservationId}`` (L57); ``/gym-marketplace/reservations/${reservationId}/ready`` (L62) |
| `marketplace-seller.ts` (2) | ``/gym-marketplace/reservations/${reservationId}/upi-qr`` (L50); ``/gym-marketplace/payment-proofs/${proofId}`` (L55) |
| `marketplace-support.ts` (15) | ``/gym-marketplace/product-requests/${requestId}`` (L31); ``/gym-marketplace/product-requests/${requestId}/status`` (L39); ``/gym-marketplace/product-requests/${requestId}/notes`` (L44); ``/gym-marketplace/product-requests/${requestId}/flag`` (L49); ``/gym-marketplace/product-requests/${requestId}/images`` (L56); ``/gym-marketplace/product-requests/${requestId}/images/${imageId}`` (L61); ``/gym-marketplace/product-requests/${requestId}/link-product`` (L66); ``/gym-marketplace/product-requests/${requestId}/product`` (L71); ``/gym-marketplace/cancellations/${cancellationId}/status`` (L88); ``/gym-marketplace/cancellations/${cancellationId}/refund`` (L93); ``/gym-marketplace/cancellations/${cancellationId}/refund-screenshot`` (L100); ``/gym-marketplace/complaints/${complaintId}/notes`` (L115); ``/gym-marketplace/complaints/${complaintId}/images`` (L122); ``/marketplace/complaints/${complaintId}/status`` (L132); ``/marketplace/complaints/${complaintId}/notes`` (L137) |
| `marketplace.ts` (6) | ``/marketplace/gyms/${gymId}`` (L37); ``/marketplace/gyms/${gymId}/${action}`` (L46); ``/marketplace/categories/${categoryId}`` (L71); ``/gym-marketplace/products/${productId}`` (L99); ``/gym-marketplace/products/${productId}/publish`` (L104); ``/gym-marketplace/reservations/${reservationId}/cancel`` (L114) |
| `organizations.ts` (8) | ``/organizations/${id}`` (L35); ``/organizations/${id}`` (L40); ``/organizations/${id}/owner`` (L45); ``/organizations/${id}/${action}`` (L50); ``/organizations/${id}/verify`` (L55); ``/organizations/${id}/unverify`` (L60); ``/organizations/${id}/history`` (L65); ``/organizations/${id}/branches`` (L72) |
| `users.ts` (12) | ``/users/${id}`` (L43); ``/users/${id}`` (L48); ``/users/${id}/${action}`` (L53); ``/users/${id}/verify`` (L58); ``/users/${id}/unverify`` (L63); ``/users/${id}/reset-access`` (L68); ``/users/${id}/logins`` (L73); ``/users/${id}/history`` (L80); ``/users/${id}/sessions`` (L87); ``/users/${id}/sessions/${sessionId}/revoke`` (L92); ``/users/${id}/sessions/revoke-all`` (L97); ``/users/${id}/organization`` (L102) |

### 10.2 Follow-ups after Phase 7

1. **Mutation hooks.** Convert the hand-written write handlers (7.2), one feature per PR, with the Q1 pattern. Toast order and request count stay exactly as today.
2. **Path parameters.** Encode the 81 parameters left in 10.1.
3. **Auth UI copy.** Split `AUTH_COPY` and `signInPath` out of `lib/session/flow.ts` into `features/auth`.
4. **Queries with a side effect.** `securityUserLoginsQuery` and `securityOrganizationActivityQuery` (security-audit) refresh the data-access list inside their `queryFn`, after loading. Rework them after the restructure, not before.

## 11. How this map was made

Scripts in the session scratchpad, not committed:
- `graph.mjs` builds the import graph, resolving `@/` and relative imports, `import()` and `vi.mock`.
- `assign.mjs` holds the destination rules in section 4.
- `edges.mjs` projects the graph onto the destinations (section 8).
- `keys.mjs` builds the key inventory (section 6).
- `calls.mjs` and `direct.mjs` list the inline calls (section 7).
- `handlers.mjs` finds handler calls that cross a feature line (7.2.1).

I can commit them under `scripts/restructure/` if you want to rerun them each phase. That is a new folder, so it needs your OK.
