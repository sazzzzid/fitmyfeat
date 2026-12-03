# Implementation Plan

## Overview

Shark already implements Phases 1 to 3. This list is the follow-up from the frontend review on 2026-11-22. It does not add an endpoint, a permission, a query parameter, or a dependency.

Source of truth stays the FitMyFeat API. `.kiro/steering/frontend-rules.md` still governs the screens. `.kiro/specs/member-ledger-frontend/tasks.md` decision D13 said the member row keeps separate buttons. This spec replaces that for the row actions only. Do not rewrite the checked tasks in the earlier specs. Their open manual checks (plan-subscription 9.2 and 9.3, member-ledger 9.2 and 9.3) stay in those files.

Three custom-role paths are wrong today:

| Screen | Permission the page is for | Call that blocks a narrower role |
| --- | --- | --- |
| `/owner/members` and `/owner/membership-products` | `manage_members` | `GET /gyms/me` requires `manage_gym_setup` |
| `/owner/subscription` | `manage_gym_subscription` | `GET /gyms/me` requires `manage_gym_setup` |
| Change role on `/admin/users` | `manage_users` | `GET /roles` requires `manage_roles` |

`GET /members` and `GET /membership-products` already return 404 `Gym was not found` when the owner has no gym, and 409 `Member management requires an active gym` otherwise. `GET /subscriptions/me` returns 404 when the owner has no gym, and returns the subscription for a gym that is not `active`. Trial and plan request still return 409 `Plan selection requires an active gym`. There is no role-name list on `manage_users`.

## Decisions

- D1. Read the gym only when the signed-in user has `manage_gym_setup`. A `manage_members` user without that permission skips `GET /gyms/me` and renders the member or product screen. A 404 `Gym was not found` or a 409 `Member management requires an active gym` shows the existing sentence, "Member management is available after your gym is approved.", and the link to My gym. Any other error, including 403 and `Member limit reached`, stays on the existing error and forbidden states. Do not call `GET /subscriptions/me/entitlements` and do not count seats.
- D2. The subscription page keeps today's gym gate when the user has `manage_gym_setup`. Without that permission, and with `manage_gym_subscription`, it skips `GET /gyms/me` and loads `GET /subscriptions/me`. Null (the existing 404 mapping) still shows "Create your gym first." A gym that is not `active` can show the plan list. Trial and request keep their confirmation dialogs, and the 409 stays in the dialog. Do not invent a gym status.
- D3. The users table shows Change role only when the user also has `manage_roles`. Without it, the user list stays, the button is absent, and one line says "Role changes need the manage_roles permission." The dialog is the only caller of `GET /roles` on this page, so that call does not run. Do not add a role-name endpoint and do not type a role by hand.
- D4. Member search matches `fullName` and `contact`. An empty query leaves the list unchanged. The page stores it as `q` beside `status`, so a refresh and the finance "View member" link keep it, and changing status does not drop `q`. `q` is now sent to `GET /members` after trim. A list that has members but no search match says "No members match this search." The status empty states stay as they are.
- D5. A member with notes shows those notes under the name, muted, one truncated line. The left date stays. Column order does not change with the status filter. Notes are the stored string, not a derived call list.
- D6. Assign stays the primary button when `membershipActions` returns it. Every other row action, including Edit, goes in one menu labeled "Actions", using the existing dropdown menu. Edit stays outside `membershipActions`. The helper's returned set does not change. Mark left stays an ordinary menu item. The menu items use the current labels: Renew, Switch, Freeze, Unfreeze, Mark left, Restore, Edit.
- D7. When the current subscription status is `expired`, the current-plan card keeps the snapshot limits and adds this sentence above them: "This plan has ended. These limits are not in effect. Member adds wait until a trial or a paid plan is running." Trialing, active, and pending payment stay as they are. Do not compute `expired` and do not read entitlements.
- D8. On an `active` gym, the subscription link says "Subscription" and goes to `/owner/subscription` when the user has `manage_gym_subscription`. Members and Membership products links show when the user has `manage_members`. Setup in progress still offers "Continue setup" only. Pending still has no action link. Do not fetch the subscription to choose the label.
- D9. The Accounts count links to `/admin/users` only when the user has `manage_users`. The Pending count links to `/admin/gyms/pending` only when the user has `review_gyms`. Setup in progress and Active stay text. The link is a real anchor on the card. Those two counts have no list endpoint.
- D10. After a successful role assignment, invalidate `["current-user"]` when the changed email is the signed-in email. After a successful permission update, invalidate `["current-user"]` when the changed role name is the signed-in role. Do not clear the token and do not reload the page. Other users' changes still invalidate only `["users"]` or `["roles"]`, as they do now.
- D11. Remove `recharts` and `zustand`. Nothing imports them. The README states what Shark is, `pnpm dev` on port 3001, and `NEXT_PUBLIC_API_URL`. Sign-in rejects a password over 128 characters with "Password must be 128 characters or fewer", matching registration.
- D12. The admin Dashboard still reads only `GET /dashboard`. No new field, chart, or list. The page description is "Accounts and gyms by status. Pending gyms need approval." When `pendingCount` is above zero, one line above the counts says "1 gym is waiting for approval." or "N gyms are waiting for approval." That line has a Review button to `/admin/gyms/pending` only with `review_gyms`. At zero, the line is absent. Accounts is its own section with one card. Gyms is a section whose description is the sum of the three status counts: "No gyms", "1 gym", or "N gyms". A zero count says "No accounts", "None in setup", "None waiting", or "None approved". A non-zero count keeps "Registered accounts", "Still filling in setup", "Waiting for approval", or "Approved gyms". The pending number uses the accent color only when it is above zero. A linked Accounts card says "View users". A linked Pending card says "Review". Setup in progress and Active stay text.

## Testing

`pnpm test` runs Vitest on `**/*.test.ts` in the node environment, for pure logic only. No component tests. Each task also passes `pnpm exec tsc --noEmit` and `pnpm lint`.

## Tasks

- [x] 1. Member and product access without gym setup
  - [x] 1.1 `components/owner/member-access.ts`: `isMemberGymBlocked(error)` is true only for 404 `Gym was not found` and 409 `Member management requires an active gym`. A 403, a 409 `Member limit reached`, and a 400 are false.
  - [x] 1.2 `MembersGate` takes `canReadGym`. When it is true, keep the current `GET /gyms/me` path. When it is false, render `children`. Both member pages pass `can(PERMISSIONS.MANAGE_GYM_SETUP)`.
  - [x] 1.3 The members table and the products list, when `isMemberGymBlocked` is true, show the D1 sentence and the My gym link instead of the generic error. Loading, retry, and other errors stay.
  - [x] 1.4 Tests for each matching and non-matching error.

- [x] 2. Subscription access without gym setup
  - [x] 2.1 `SubscriptionOverview` loads `GET /gyms/me` only when the user has `manage_gym_setup`. The forbidden state for a missing `manage_gym_subscription` stays first.
  - [x] 2.2 Without gym setup, render the current subscription view from D2. Null still shows "Create your gym first." Do not add a new empty state for a pending gym.
  - [x] 2.3 Trial, request, and switch-request dialogs are unchanged. A 409 from those posts remains in the dialog.

- [x] 3. Change role only with both permissions
  - [x] 3.1 `UsersTable` shows Change role only when `can(PERMISSIONS.MANAGE_ROLES)`. Otherwise show the D3 line and do not mount the dialog.
  - [x] 3.2 `UserRoleDialog` is unchanged when it is mounted. It still loads `GET /roles` and still invalidates `["users"]`.

- [x] 4. Search the loaded member list and show notes
  - [x] 4.1 `filterMembers(members, query)` in `components/owner/member-filter.ts`, per D4. Tests: empty and whitespace queries return the same rows; a name match and a contact match are case-insensitive; a miss returns an empty array; surrounding spaces are ignored.
  - [x] 4.2 `MembersView` keeps the status select and adds a search field. The search does not change `getMembers`. It is stored as `q` when the field blurs and when the status changes, and a `q` already in the URL is kept.
  - [x] 4.3 The name cell shows notes per D5. A search miss uses "No members match this search." A status miss keeps the current empty copy.

- [x] 5. One menu for the secondary member actions
  - [x] 5.1 The row renders Assign as the primary button only when `membershipActions` includes `assign`. The menu lists the other returned actions, then Edit, per D6.
  - [x] 5.2 Choosing a menu item runs the same `runAction` and edit handler as the buttons do now. Confirm, payment, and assign dialogs stay.
  - [x] 5.3 `membership-actions.test.ts` stays valid without new action names. Do not return `edit` from the helper.

- [x] 6. Expired plan limits
  - [x] 6.1 `CurrentPlanCard` adds the D7 sentence when `current.status` is `expired`, directly above `PlanDetails`. The snapshot values still render.
  - [x] 6.2 Trialing, active, and the pending-payment block do not gain that sentence.

- [x] 7. Active gym points at the next screens
  - [x] 7.1 `components/owner/gym-home-actions.ts`: `gymHomeActions(status, permissions)` returns the links from D8 in this order: Continue setup, Subscription, Members, Membership products. Only the links that apply are returned.
  - [x] 7.2 `GymStatusCard` renders those links. Subscription uses the primary button. Members and Membership products use the outline button. Tests cover setup in progress, pending, active with both permissions, active with only members, and active with neither.

- [x] 8. Dashboard counts that have a destination
  - [x] 8.1 `components/admin/dashboard-links.ts`: `dashboardHref(key, permissions)` returns `/admin/users` for `userCount` with `manage_users`, `/admin/gyms/pending` for `pendingCount` with `review_gyms`, and null otherwise.
  - [x] 8.2 `DashboardStats` wraps a card in a link only when the href is non-null. The number and label stay. Tests cover each count with the permission present and absent.

- [x] 9. Refresh the signed-in user after their own access changes
  - [x] 9.1 `shouldRefreshSession` in `lib/auth/session.ts`, per D10. Tests: the same email refreshes; another email does not; the same role name refreshes; another role does not; a missing email or role name does not.
  - [x] 9.2 The role dialog and the permissions table invalidate `queryKeys.currentUser` when the helper returns true, after the existing list invalidation. The token stays.

- [x] 10. Hygiene
  - [x] 10.1 `pnpm remove recharts zustand`. No source file imports either package.
  - [x] 10.2 Replace `README.md` with a short description, the dev command, and `NEXT_PUBLIC_API_URL`. Do not document unbuilt phases as available.
  - [x] 10.3 The sign-in password schema uses `.max(128, "Password must be 128 characters or fewer")`. Registration already has this cap.

- [x] 11. Final checks
  - [x] 11.1 `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build` pass. No unused imports or debug logs.
  - [ ] 11.2 Manual check against the running backend:
    - Gym Owner still opens members, products, and subscription, and a gym that is not `active` still sees the approval or plan-after-approval message.
    - A role with only `manage_members` opens the member list when the gym is `active`, and sees the approval sentence when it is not.
    - A role with only `manage_gym_subscription` opens the subscription page.
    - A role with `manage_users` and without `manage_roles` sees users and no Change role button.
    - Search narrows the loaded filter, notes show on the row, and Assign stays the only primary action.
    - An expired subscription shows the D7 sentence. An active one does not.
    - The active gym page links to Subscription, Members, and Membership products according to permissions.
    - Accounts and Pending link only with their permissions. Changing the signed-in user's role refreshes the sidebar without a reload.

- [x] 12. Dashboard hierarchy
  - [x] 12.1 `components/admin/dashboard-summary.ts`: gym total and its label, the pending attention sentence, zero and non-zero support copy, the link cue, and whether the pending number is emphasized, per D12. Tests cover zero, one, and many.
  - [x] 12.2 `DashboardStats` renders the attention line, the Accounts section, and the Gyms section. `dashboardHref` is unchanged. The page description matches D12.

## Out of scope

A new backend endpoint, payment history, receipts, an entitlements page, a seat counter, client pagination, a longer query cache, moving the JWT into a cookie, attendance, staff, branches, and any change to plan, subscription, or member request bodies. The open manual checks in the Phase 2 and member-ledger task lists are not moved here.
