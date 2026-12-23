# Restructure follow-ups

Work left after the move to `features/` (Phases 0 to 7, recorded in `docs/restructure-map.md`). The restructure changed no behavior, so each item below was left for its own PR. Do them one feature per PR, and keep query key values, toasts, redirects and request counts as they are unless the item says otherwise.

## 1. Write handlers to mutation hooks

236 write calls in 80 files call a fetcher from an event handler and keep their own pending state, toasts and cache refreshes. `docs/restructure-map.md` section 7.2 lists each one by file.

- Pattern (Q1): one mutation hook per endpoint in the feature's `api/<name>.hooks.ts`, a composite hook for chained calls, and an exposed `invalidate` where the order of refresh and screen callback matters.
- Keep the toast order, the request count and the await order of refreshes exactly as today. There are no mutation defaults, so a hook's `mutateAsync` sends one request with no retry, as the handlers do now.
- The three calls that crossed a feature line (7.2.1) already use the thin hooks `useMarkReservationReady` and `useCancelReservation` (Phase 6). Their handlers in `payment-detail` and `counter-desk` still refresh the cache themselves.
- Until a feature is converted, its handlers import fetchers from their own feature only.

## 2. Key exports kept for handlers

These indexes export their query keys only so that hand-written handlers in another feature can refresh or write those caches. Drop each export when the handlers that use it become hooks (item 1).

| Index | Export | Used by |
| --- | --- | --- |
| `features/operations` | `operationsKeys` | the organization lifecycle handler in `organization-dialogs` (refreshes `dashboardOperations`) |
| `features/marketplace/shared` | `marketplaceSharedKeys` | `owner-addon`, `owner-products` |
| `features/marketplace/inventory` | `inventoryKeys` | `payment-detail`, `counter-desk`, `product-reservations`, `cancellation-detail` |
| `features/marketplace/catalog` | `catalogKeys` | `product-request-detail` |
| `features/marketplace/reservations` | `reservationKeys` | `payment-detail`, `upi-payment-form`, `counter-desk`, `cancellation-detail` |
| `features/marketplace/admin` | `marketplaceAdminKeys` | `admin-gym-addon` |

## 3. Path parameters without encoding (Q8)

The restructure found 83 fetcher paths that interpolate a parameter without `encodeURIComponent`. Two went away with the catalog duplicate merge, which leaves 81:

| Fetcher file | Paths |
| --- | --- |
| `features/marketplace/activity/api/activity.fetchers.ts` | 2 |
| `features/marketplace/addon/api/addon.fetchers.ts` | 10 |
| `features/marketplace/admin/api/admin.fetchers.ts` | 2 |
| `features/marketplace/catalog/api/catalog.fetchers.ts` | 12 |
| `features/marketplace/inventory/api/inventory.fetchers.ts` | 1 |
| `features/marketplace/payments/api/payments.fetchers.ts` | 8 |
| `features/marketplace/pickups/api/pickups.fetchers.ts` | 6 |
| `features/marketplace/reservations/api/reservations.fetchers.ts` | 3 |
| `features/marketplace/seller/api/seller.fetchers.ts` | 2 |
| `features/marketplace/support/api/support.fetchers.ts` | 15 |
| `features/organizations/api/organizations.fetchers.ts` | 8 |
| `features/users/api/users.fetchers.ts` | 12 |

Section 10.1 of the map lists each path at its old location. Encoding changes the URL only for values with reserved characters. The ids are server-generated, so check the backend's id format first.

## 4. Queries with a side effect

`securityUserLoginsQuery` and `securityOrganizationActivityQuery` (`features/security-audit/api/security-audit.queries.ts`) refresh the data-access list inside their `queryFn`, after loading. A `queryFn` should only fetch. Move the refresh to where the screen needs it, and keep when it happens and how many requests it sends.

## 5. Content-Type on a bodyless publish

`publishCatalogProduct` posts to `/gym-marketplace/products/{id}/publish` with no body, and Axios sends `Content-Type: application/x-www-form-urlencoded` with it. `features/marketplace/catalog/api/catalog.requests.test.ts` records this header, so a change shows up there.

48 `post`, `put` and `patch` calls in the fetchers send no body. They probably send the same header, but only publish has been checked. Decide with the backend whether a bodyless write should send no Content-Type or `application/json`, then change all of them together and update the recorded test.

## 6. Split the auth UI copy out of `lib/session` (Q6)

`AUTH_COPY` (auth screen copy) and `signInPath` live in `lib/session/flow.ts`, because `flow.ts` moved whole. Move the copy the auth screens own into `features/auth`. Two things to keep in mind:

- `flow.ts` compares API messages with three `AUTH_COPY` entries (`staffDisabled`, `staffDisabledLine`, `resetInvalid`). Those are session logic and stay in `lib/`, for example in `constants/api-messages.ts`.
- `signInPath` is used by `lib/session/unauthorized.ts` (the 401 redirect) and `app/(dashboard)/layout.tsx`. It stays in `lib/session`, because shared layers can't import a feature.

## Resolved during the restructure

These were deferred during a phase and closed in a later one:

- `useLogout` moved to `features/auth/api/auth.hooks.ts` (Phase 4, auth).
- `gates.test.tsx` split into one test file beside each gate (Phase 3).
- `dashboard-shell` moved with `features/shell` (Phase 4, last). It imports auth and gym-setup through their index files.
- The `MemberListFilter` type import in `lib/api/query-keys.ts` went when the member keys moved (Phase 3).
- `lib/auth/session-bounce.ts` and `cookie-site.ts` moved to `lib/session/` (Phase 3).
- `members-gate` (`getMyGym`) and `member-profile` `Transfer` (`getGymConfiguration`) use the gym-setup hooks (Phase 4, gym-setup).
- `remind-member-dialog` reads `getMessageTemplates` through the communications hook and sends with `useSendGymMessage` (Phase 4, communications).
- `lead-detail` reads `getStaff` through the staff hooks (Phase 4, staff).
- `submitWebsiteEnquiry` and `submitWebsiteTrial` were cut out of the leads fetchers into `features/gym-website/api/public-website.fetchers.ts` (Phase 4, gym-website).
- Platform finance (Phase 5): its fetchers came out of the gym-finance fetchers, `chargeStatusLabel` came out of `gym-finance/constants.ts`, the 5 inline platform queries use 4 hooks, `types/platform-finance.ts` moved into the feature, and the mark-failed mutation uses `useMarkSubscriptionFailed`.
- The transitional lint lists emptied as each phase finished, and Phase 7 removed the block. Boundary violations are errors.
- `lib/api/query-keys.ts` is gone. Its last key, `currentUser`, is in `lib/session/session.keys.ts` (Phase 7).
