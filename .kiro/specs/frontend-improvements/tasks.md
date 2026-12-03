# Implementation Plan

## Overview

Follow-up from the frontend review on 2026-11-30. FitMyFeat already loads, gates, and edits the FitMyFeat API. This list makes the existing screens faster, consistent, and checkable. It does not add an endpoint, a permission, a query parameter, or a product module.

Source of truth stays the FitMyFeat API. `.kiro/steering/frontend-rules.md` still governs the screens. This spec replaces two sentences in that file, and only those sentences: the list-paging bullet under Out of scope, and the testing bullet under Hygiene. Do not rewrite the checked tasks in earlier specs.

The product name is FitMyFeat (`PLATFORM_NAME` in `components/layout/tab-brand.ts`). The package, the logo file, the CSS tokens, the theme key, and the steering docs use it too. Only the backend cookie `shark.access-token` and the legacy token and theme keys keep the old name.

## Decisions

- D1. A table asks for one page. `limit` stays `100` from `LIST_LIMIT`. `cursor` is omitted on the first page and is the `cursor` search param after that. The page returns the existing list field plus `nextCursor`. The screen shows Next only when `nextCursor` is a non-empty string, and First when `cursor` is set. First deletes `cursor`. Next writes that `nextCursor` into `cursor`. Changing any other filter deletes `cursor`. Do not send `page`, `offset`, or `skip`. Do not invent a total. An empty page keeps the screen's current empty copy. A repeated cursor is still an error, checked on the one response the screen is holding, not by walking.
- D2. These functions stop walking and return one page. Each gains a `cursor?: string` argument and keeps `nextCursor` on the response: `getMembers`, `getUsers`, `getSubscriptions`, `getAuditLog`, `getPlatformPayments`, `getGymIncome`, `getExpenses`, `getOutstanding`, and the organization walk in `lib/api/websites.ts`. `collectPages` stays for any caller that still needs every row. The callers that still need every row are the owner dashboard counts (`useMemberList`, `useMembershipPayments`) and the member pickers (`SendMessageSection`, `support-members.tsx`). Those callers use `collectPages` through a separate function, `collectMemberPages` and `collectGymIncome`, so a table cannot accidentally download the whole list. Dashboard KPIs must not be computed from a single page.
- D3. Query keys for a paged list include the cursor. `membersList` gains a cursor argument. The same pattern applies to the user, subscription, audit, finance, and website list keys that back a table. Invalidating the prefix still refreshes every page. A mutation still invalidates the prefix, then the screen returns to the first page by deleting `cursor`.
- D4. `QueryProvider` is the only retry policy. It already skips 400, 401, 403, and 404, and retries anything else twice. Remove `retry: false` from every `useQuery` except `useCurrentUser`. The current-user query stays `retry: false` so a dead API does not delay the signed-out redirect. `refetchOnWindowFocus: false` on the operations dashboard stays.
- D5. The dashboard shell is still a client tree, because the gym query, the sidebar, and sign-out need the browser. The server layout reads the session before that tree paints. It calls `GET /auth/me` with the incoming `Cookie` header and `cache: "no-store"`. A 401 uses `redirect(ROUTES.login)`. Any other failure renders the shell with no initial user and lets the existing client query show the error. The user JSON is passed as `initialData` to `useCurrentUser`. The cookie value is never read in JavaScript and never passed as a prop. Do not send `Authorization` from the server.
- D6. Tests stay Vitest. Pure logic stays in `**/*.test.ts` on the node project. UI behavior that cannot be extracted gets `**/*.test.tsx` on a jsdom project. `@testing-library/react` is the one new devDependency. Do not add Playwright, Jest, or a component test for every screen. The three rendered cases are listed in task 6.
- D7. Jenkins is the only pipeline. `scripts/deploy.sh` runs `pnpm test`, `pnpm exec tsc --noEmit`, and `pnpm lint` after install and before `pnpm build`. A failure stops the script before `systemctl restart`. Do not add a GitHub Actions workflow.
- D8. The sidebar is one flat list with no section headings, in the original link order. Section headings were tried and removed on 2026-11-30. Owner and admin links stay separated by one divider.
- D9. User-facing copy says FitMyFeat. `components/owner/staff-form.tsx` replaces "Shark does not email it." with "FitMyFeat does not email it." The README title is FitMyFeat. The package is `fitmyfeat` and the logo is `/fitmyfeat-logo.png`. The theme key is `fitmyfeat.theme`, and `shark.theme` is still read so a saved theme survives.
- D10. Paged responses are checked at the envelope. `parsePage(body, key)` in `lib/api/pages.ts` accepts a JSON object whose `key` is an array and whose `nextCursor` is a string, `null`, or missing. Anything else throws `ApiError(0, "The server returned an unexpected response.")`. Extra fields are kept. Member, charge, and payment fields are not re-validated one by one. The request bodies already go through Zod.
- D11. Photos and the platform mark stay `<img>`. `next/image` is not used for them, because member photos and gym logos are uploaded URLs or data URLs and have no fixed remote host. Each `<img>` gets an explicit `width` and `height` that match the box it is shown in, and `alt` stays as it is. The member form photo keeps `alt=""`.
- D12. `app/error.tsx` keeps the sentence "This page could not be shown." When `error.digest` is a non-empty string, a second muted line says `Reference: ` plus that digest. The message, stack, and digest are not logged with `console`.

## Testing

`pnpm test` runs both Vitest projects. Node covers `**/*.test.ts`. jsdom covers `**/*.test.tsx`. Each task also passes `pnpm exec tsc --noEmit` and `pnpm lint`.

## Tasks

- [x] 1. One page for each table
  - [x] 1.1 `lib/api/pages.ts`: add `parsePage<T>(body: unknown, key: string): { items: T[]; nextCursor: string | null }`. Missing `nextCursor` becomes `null`. A non-object body, a missing array, or a `nextCursor` that is not a string or `null` throws `ApiError`. Tests in `lib/api/pages.test.ts` cover a valid page, a missing cursor, an extra field kept on the object, a missing array, and a numeric cursor.
  - [x] 1.2 `getMembers`, `getUsers`, `getSubscriptions`, `getAuditLog`, `getPlatformPayments`, `getGymIncome`, `getExpenses`, `getOutstanding`, and the website organization list each request one page and run `parsePage`. `cursor` is optional and forwarded only when non-empty. `collectPages` remains exported.
  - [x] 1.3 `collectMemberPages` and `collectGymIncome` in the same API modules wrap `collectPages` for the dashboard and the two member pickers. `useMemberList` and `useMembershipPayments` call those. `SendMessageSection` and `components/owner/support-members.tsx` call `collectMemberPages`. Their query keys stay the unpaged keys they use now.
  - [x] 1.4 `membersList`, `usersList`, `subscriptionsList`, and the audit, finance, and website list keys include the cursor. The members table, users table, subscriptions table, audit log table, platform payments panel, gym finance tables, and the website organization list read `cursor` from `useSearchParams`, pass it to the query, and render First and Next per D1. A filter change deletes `cursor` and keeps the other params.
  - [x] 1.5 Replace the list-paging bullet in `.kiro/steering/frontend-rules.md` with D1 and D2. The sentence that says the client follows `nextCursor` until it is null applies only to `collectMemberPages` and `collectGymIncome`.

- [x] 2. Server session before the dashboard shell
  - [x] 2.1 `lib/auth/server-session.ts`: `getServerUser()` reads `cookies()` from `next/headers`, fetches `${NEXT_PUBLIC_API_URL}/auth/me` with that `Cookie` header and `cache: "no-store"`, and returns the parsed `CurrentUser`, `"signed-out"` on 401, or `null` on any other failure. It does not import `apiClient`. A missing `NEXT_PUBLIC_API_URL` returns `null`.
  - [x] 2.2 `app/(dashboard)/layout.tsx` becomes a server layout. On `"signed-out"` it calls `redirect(ROUTES.login)`. Otherwise it renders the current client shell with `initialUser` set to the user or `null`.
  - [x] 2.3 `useCurrentUser` accepts that `initialData` only when it is a `CurrentUser`. `null` leaves the query to fetch on the client. The query key stays `queryKeys.currentUser`. `retry: false` stays on this query only.
  - [x] 2.4 A node test for the response mapping lives next to a pure `mapMeResponse(status, body)` used by `getServerUser`: 200 with a user object returns the user, 401 returns `"signed-out"`, 500 and a non-object 200 return `null`.

- [x] 3. One retry policy
  - [x] 3.1 Remove `retry: false` from every `useQuery` outside `hooks/use-auth.ts`. Do not change `retry` inside `providers/query-provider.tsx`. Do not change `refetchOnWindowFocus` on `components/admin/operations-dashboard.tsx`.
  - [x] 3.2 Search `*.ts` and `*.tsx` for `retry: false`. The only hit is `useCurrentUser`.

- [x] 4. Sidebar order (headings removed, see D8)
  - [x] 4.1 `OWNER_NAVIGATION` keeps its original order. `ADMIN_NAVIGATION` is the one admin list for every role, in the original super admin order with the merged screens beside their neighbors.

- [x] 5. FitMyFeat copy and the README
  - [x] 5.1 In `components/owner/staff-form.tsx`, the password hint reads "Give this password to them. FitMyFeat does not email it."
  - [x] 5.2 `README.md` uses this structure and no other claims. Title `FitMyFeat`. One sentence: the frontend for FitMyFeat, a gym SaaS. Setup: `pnpm install`, then `pnpm dev`, which serves http://localhost:3001. Environment: `NEXT_PUBLIC_API_URL` points at the FitMyFeat API. Checks: `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`. Roles: a super admin lands on `/admin`, a gym owner on `/owner`, a staff member with a member flag on `/owner/members`, and a disabled staff member on `/staff-disabled`. Do not list unbuilt phases as available.

- [x] 6. Tests for the three risky screens
  - [x] 6.1 Add `@testing-library/react` as a devDependency. In `vitest.config.mts`, keep the node project on `**/*.test.ts` and add a jsdom project on `**/*.test.tsx`. `pnpm test` runs both.
  - [x] 6.2 `components/layout/page-states.test.tsx` renders `QueryResult`. A loading flag shows the skeleton and not the child. A 403 `ApiError` shows "You do not have access." An `ApiError` with another status shows the API message and calls `onRetry` when Try again is clicked.
  - [x] 6.3 `components/owner/members-table.test.tsx` renders the table with a mocked `getMembers` that returns one member and a `nextCursor`. The member name is visible. Next writes the cursor. A second render with that cursor requests it. `collectMemberPages` is not called.
  - [x] 6.4 `components/owner/assign-membership-dialog.test.tsx` renders the dialog closed by default, opens it, and blocks submit until product, amount, date, and method are present. It does not assert a network call. The payment schema tests stay in `membership-payment-schema.test.ts`.

- [x] 7. Stop the deploy when checks fail
  - [x] 7.1 `scripts/deploy.sh` runs `pnpm test`, `pnpm exec tsc --noEmit`, and `pnpm lint` after `pnpm install --frozen-lockfile` and before `pnpm build`. `set -eu` already exits on a non-zero status, so `systemctl restart` does not run after a failed check.
  - [x] 7.2 `Jenkinsfile` is unchanged. It still runs `bash scripts/deploy.sh` on a GitHub push.

- [x] 8. Stable image boxes
  - [x] 8.1 `SidebarBrand` sets `width={240}` and `height={64}` on the platform logo. The class stays `h-16 w-auto max-w-full object-contain object-left`. `alt` stays `FitMyFeat`.
  - [x] 8.2 The member photo in `components/owner/member-form.tsx` and `components/owner/members-table.tsx` sets `width` and `height` to the pixel size of the box it fills. `alt` is unchanged. Do not import `next/image` in those files.

- [x] 9. Error reference
  - [x] 9.1 `app/error.tsx` still renders `ErrorBlock` with "This page could not be shown." When `digest` is a non-empty string, the block description includes a line `Reference: <digest>`. Add an optional `detail` string to `ErrorBlock` for that line. Screens that omit `detail` look the same as they do now.
  - [x] 9.2 A jsdom test renders `AppError` with a digest and without one.

- [x] 10. Final checks
  - [x] 10.1 `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build` pass. No unused imports or debug logs. `retry: false` appears only in `hooks/use-auth.ts`.
  - [ ] 10.2 Manual check against the running backend:
    - Members, users, subscriptions, audit, finance, and website lists show the first page without a second request. Next requests `cursor` and First returns to the unscoped URL.
    - The owner dashboard counts still include members past the first page.
    - Send message can still choose a member who is not on the first page.
    - A signed-in refresh of `/owner` paints the shell without a flash of the signed-out redirect. A signed-out visit to `/owner` lands on `/login`.
    - A 500 from a list shows Try again and retries. A 403 shows "You do not have access."
    - The owner sidebar has no section headings. A pending gym still hides Finance, Communications, Marketing, Inventory, Website, and Member App.
    - The staff password hint says FitMyFeat. A thrown page error with a digest shows `Reference:`.

## Out of scope

A new backend endpoint, a new permission, a total count, offset paging, splitting `manage_members` so attendance or classes can be granted alone, Playwright, GitHub Actions, renaming the npm package or the logo file, `next/image` for uploaded photos, Zod for every response field, and moving TanStack Query or gym fetching onto the server. The open manual checks in earlier task lists are not moved here.
