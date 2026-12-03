# Implementation Plan

The member contract below is the first Phase 3 build. Assign, renew, `leftAt`, switch, leave, restore, the status filter, and duplicate contacts have since changed. Follow `.kiro/specs/member-ledger-frontend/tasks.md` for the current API. Do not implement the endpoint table in this file.

## Overview
Shark's frontend is built phase by phase against the FitMyFeat backend. Each phase starts only after its backend contract exists.
- Phase 1: auth, owner profile, gym setup, gym approval, and administration of users and roles. Implemented.
- Phase 2: plans and subscriptions. Implemented in code. Its manual checks (9.2 and 9.3) are still open and are not part of this phase.
- Phase 3: member and membership management, described below. The source of truth is the backend spec in `fitmyfeat-backend/.kiro/specs/core-gym-management/` (`requirements.md`, `design.md`, `tasks.md`), plus §64 of `fitmyfeat-backend/AI_RULES.md`. The backend tasks are all complete.
In Phase 3, a Gym_Owner whose gym is `active` keeps a member list, defines membership products, and assigns, renews, freezes, and unfreezes one membership per member. A member cannot sign in. No package is added. No new UI primitive is needed.
## Backend contract (Phase 3)
Every route requires `manage_members` and the caller's own gym with status `active`. The request body never selects a gym.
| Endpoint | Request | Response |
| --- | --- | --- |
| `GET /members` | none | `{ members: Member[] }`, ordered by `createdAt` then `id` ascending |
| `POST /members` | `{ fullName, contact, notes? }` | `Member` (201), `membership` is `null` |
| `PATCH /members/:id` | at least one of `fullName`, `contact`, `notes` | `Member` |
| `GET /membership-products` | none | `{ products: MembershipProduct[] }`, same order |
| `POST /membership-products` | `{ name, pricePaise, durationDays, isActive? }` | `MembershipProduct` (201), `isActive` defaults to `true` |
| `PATCH /membership-products/:id` | at least one product field | `MembershipProduct` |
| `POST /members/:id/membership` | `{ productId }` | `Member` (201) |
| `POST /members/:id/membership/renew` | none | `Member` |
| `POST /members/:id/membership/freeze` | none | `Member` |
| `POST /members/:id/membership/unfreeze` | none | `Member` |
Shapes:
- `Member`: `id`, `fullName`, `contact`, `notes: string | null`, `createdAt`, `membership: Membership | null`.
- `Membership`: `id`, `status`, `productId`, `productName`, `pricePaise`, `durationDays`, `currentPeriodStart`, `currentPeriodEnd`, `frozenAt: string | null`. `productName`, `pricePaise`, and `durationDays` are the snapshot copied at assign or renew, not the product's current values.
- `MembershipProduct`: `id`, `name`, `pricePaise`, `durationDays`, `isActive`, `createdAt`.
- `MembershipStatus`: `"active" | "frozen" | "expired"`. The backend calculates `expired` when it reads the record. The stored states are `active` and `frozen`. A member with no membership has `membership: null` and no status.
Validation, which Zod mirrors and the backend enforces:
- Full name: 1 to 100 characters, at least one character other than space, tab, carriage return, or line feed. Stored exactly.
- Contact: 1 to 254 characters, same non-whitespace rule. It is not validated as a phone number or an email.
- Notes: omitted or `null` stores `null`. A string of 0 to 1000 characters is stored exactly, including whitespace.
- Product name: 1 to 64 characters, same non-whitespace rule.
- Price: whole paise from 0 to 2,147,483,647.
- Duration: whole days from 1 to 3650. One day is 24 hours (`86,400,000` ms), not a calendar month.
Backend error messages are shown as returned:
| Condition | Status | Message |
| --- | --- | --- |
| Invalid member field, or an update with no fields | 400 | `Member values are not valid` |
| Invalid product field, or a product update with no fields | 400 | `Membership product values are not valid` |
| Caller has no gym | 404 | `Gym was not found` |
| Gym is not `active` | 409 | `Member management requires an active gym` |
| `maxMembers` reached, including `0` and empty entitlements | 409 | `Member limit reached` |
| Member id missing, malformed, or not in this gym | 404 | `Member was not found` |
| Product id missing, malformed, or not in this gym | 404 | `Membership product was not found` |
| Product belongs to this gym but is inactive, on assign | 409 | `Membership product is not active` |
| Assign when a membership exists, including an expired one | 409 | `Member already has a membership` |
| Renew or freeze with no membership | 409 | `Member has no membership` |
| Renew while frozen | 409 | `Membership is frozen` |
| Freeze when the membership is not in effect | 409 | `Only an active membership can be frozen` |
| Unfreeze when the membership is not frozen | 409 | `Membership is not frozen` |
## Domain rules the UI follows
- `maxMembers` blocks member creation only. Edit, product writes, assign, renew, freeze, and unfreeze do not consume a seat. A limit lowered later does not remove stored members.
- A member has at most one membership. An existing membership, even an expired one, is extended with renew. The UI never offers a second assign.
- Renew keeps the product. There is no way to switch a membership to a different product.
- Renew of an in-effect membership adds the product's current duration to the stored end and keeps the start. Renew of an expired membership starts a new period at the current time. Both copy the product's current name, price, and duration.
- An inactive product cannot be assigned. Renew of a membership already on that product still works, so the renew action stays available when the product is inactive.
- Freeze is offered only for a membership the API reports as `active`. Unfreeze is offered only for `frozen`. Freeze and unfreeze ask for confirmation.
- There is no delete of a member or a product, and no attendance, QR, revenue, or Super_Admin view of members.
- Membership and product writes never change gym status or the platform subscription.
## Decisions
- D1. Pages live at `/owner/members` and `/owner/membership-products`, beside the other owner routes. The backend paths stay `/members` and `/membership-products`.
- D2. The frontend does not call `GET /subscriptions/me/entitlements` and does not count seats itself. `GET /members` has no total, and a membership expiring would make a cached count stale. The backend is the seat check. When it returns `Member limit reached`, the add-member dialog shows that message. The page does not predict the limit.
- D3. The price is entered in rupees with up to 2 decimals and sent as whole paise, reusing the Phase 2 conversion (`rupeesToPaise`, `paiseToRupees`, `formatPaise`).
- D4. Notes are a textarea. An empty textarea sends `notes: null` on create. On edit, clearing the textarea sends `notes: null`, because that is the only way to remove stored notes.
- D5. Membership actions live on the member list, one row per member. The row shows the member, the membership status or "No membership", the snapshot product name and price, and the period end. The products page is separate.
- D6. The assign dialog lists active products only. When the gym has no active product, the dialog says so and links to the products page instead of showing an empty select.
- D7. The renew confirmation states what will happen: an `active` membership is extended from its current end, and an `expired` membership starts a new period today. Both use the product's current duration, which the UI does not know, so the text does not quote a number of days or a resulting date.
- D8. A gym that is missing or not `active` sees one message on both pages, "Member management is available after your gym is approved.", plus a link to My gym. The pages still render for a user who has `manage_members`, and the backend stays the authority.
## Testing
`pnpm test` runs Vitest unit tests (`**/*.test.ts`, node environment) for pure logic only. This phase adds tests for the member form schema, the product form schema and its rupee conversion, `membershipActions`, and the `homePath` fallback for `manage_members`. There are no component tests. Every task also passes `pnpm exec tsc --noEmit` and `pnpm lint`.
## Phase 3: Members and memberships
Each task is a working feature slice. After each one, `pnpm test`, `pnpm exec tsc --noEmit`, and `pnpm lint` pass.
- [x] 1. Record Phase 3 in the project rules
  - [x] 1.1 Update `.kiro/steering/frontend-rules.md`. Add the Phase 3 scope: members, membership products, and the assign, renew, freeze, and unfreeze actions. Add `manage_members` to the permission lists, and state that it is enabled on Gym_Owner, disabled on Super_Admin, and not locked. Add the routes, the Members and Membership products menu items, the query keys, and the API function names. Move member management out of the out-of-scope list. Keep attendance, QR check-in, staff, branches, delete, and product switching out of scope.
- [x] 2. Permission, routing, and the active-gym gate
  - [x] 2.1 Add `MANAGE_MEMBERS: "manage_members"` to `constants/permissions.ts`, after `MANAGE_GYM_SUBSCRIPTION`, matching the backend order. Do not add it to `LOCKED_SUPER_ADMIN_PERMISSIONS`. The roles table grows from 11 rows to 12 and shows `manage_members` as "Locked" for no role.
  - [x] 2.2 Add `ownerMembers` and `ownerMembershipProducts` to `constants/routes.ts`. Add "Members" and "Membership products" to `OWNER_NAVIGATION`, both gated on `manage_members`, with Members first.
  - [x] 2.3 Extend `homePath` so a custom role whose only permission is `manage_members` lands on `/owner/members`. Keep every earlier fallback ahead of it.
  - [x] 2.4 `components/owner/members-gate.tsx`: a small wrapper used by both pages. It reads `["gym","me"]`. While the gym is loading, show `LoadingBlock`. When the gym is `null` or not `active`, show the D8 message and a link to My gym. Otherwise render the page.
  - [x] 2.5 Test: `lib/auth/session.test.ts` covers the `manage_members` fallback and confirms a Phase 1 or Phase 2 permission still wins when combined with it.
- [x] 3. Member list
  - [x] 3.1 `types/member.ts`: `Member`, `Membership`, `MembershipStatus`, and `MembersResponse`.
  - [x] 3.2 `lib/format.ts`: `formatDays(days)` returns "1 day" or "30 days".
  - [x] 3.3 `getMembers` in `lib/api/members.ts` and the query key `["members"]`.
  - [x] 3.4 `components/owner/members-table.tsx`: columns for name, contact, membership status, product, and period end. Status uses `StatusText` with `active` as success, `frozen` as info, and `expired` as warning. A member with no membership shows "No membership" in muted text. The period end uses `formatDate`. Loading, error, and empty states, with the empty text "No members yet."
  - [x] 3.5 `app/(dashboard)/owner/members/page.tsx` composing the gate, the header, and the table.
  - [x] 3.6 Test: `formatDays`.
- [x] 4. Add and edit a member
  - [x] 4.1 `components/owner/member-form-schema.ts`: the Zod schema from the contract, plus `toCreateRequest` and `toUpdateRequest`. `toCreateRequest` sends `notes: null` when the textarea is empty and omits `notes` when notes were not part of the form. `toUpdateRequest` sends only changed fields, sends `notes: null` when a stored note is cleared, and returns no fields when nothing changed (D4).
  - [x] 4.2 `components/owner/member-dialog.tsx`: one dialog for create and edit, with full name, contact, and a notes textarea. Wire `createMember` and `updateMember`. Invalidate `["members"]` and toast "Member added." or "Member updated."
  - [x] 4.3 The members page gets an "Add member" header action. Each row gets an "Edit" action. There is no delete action.
  - [x] 4.4 Backend errors render inside the dialog. `Member limit reached` and `Member values are not valid` are shown as returned (D2).
  - [x] 4.5 Tests: `components/owner/member-form-schema.test.ts` for the name, contact, and notes bounds, a whitespace-only name, `notes: null` on an empty create, a cleared note on edit, and an unchanged edit that sends nothing.
- [x] 5. Membership products
  - [x] 5.1 `types/membership-product.ts` and `lib/api/membership-products.ts`: `getMembershipProducts`, `createMembershipProduct`, `updateMembershipProduct`. Query key `["membership-products"]`.
  - [x] 5.2 `components/owner/product-form-schema.ts`: Zod schema, rupee conversion reused from the plan schema, `toCreateRequest`, and `toUpdateRequest`. Duration is a whole number of days. `toUpdateRequest` never sends a field the user did not change.
  - [x] 5.3 `components/owner/product-dialog.tsx` and `components/owner/products-list.tsx`: name, price, duration, and active state. "New product" in the header and "Edit" on the card. No delete.
  - [x] 5.4 `app/(dashboard)/owner/membership-products/page.tsx` behind the same gate. Empty text: "No membership products yet."
  - [x] 5.5 Deactivate asks for confirmation and says that existing memberships keep working and that the product can no longer be assigned. Activate applies immediately. Both send `PATCH` with `{ isActive }`, invalidate `["membership-products"]`, and toast.
  - [x] 5.6 Tests: `components/owner/product-form-schema.test.ts` for duration 0, 1, and 3651, a price above the paise ceiling, the rupee conversion both ways, and an update body that carries only the changed fields.
- [x] 6. Assign a membership
  - [x] 6.1 `components/owner/membership-actions.ts`: `membershipActions(membership)` returns the actions for the four states.
    - No membership: `assign`.
    - `active`: `renew` and `freeze`.
    - `frozen`: `unfreeze`.
    - `expired`: `renew`.
    - Assign is never returned once a membership exists.
  - [x] 6.2 `assignMembership(memberId, productId)` in `lib/api/members.ts`.
  - [x] 6.3 `components/owner/assign-membership-dialog.tsx`: lists active products by name and price. Confirms before sending. With no active product, show the D6 text and a link to the products page, with no submit button.
  - [x] 6.4 On success, invalidate `["members"]` and toast "Membership assigned." Show backend errors in the dialog, including `Member already has a membership` and `Membership product is not active`.
  - [x] 6.5 Tests: `components/owner/membership-actions.test.ts` for all four states.
- [x] 7. Renew, freeze, and unfreeze
  - [x] 7.1 `renewMembership`, `freezeMembership`, and `unfreezeMembership` in `lib/api/members.ts`. None of them sends a body.
  - [x] 7.2 One confirmation dialog, `components/owner/membership-action-dialog.tsx`, used for all three.
    - Renew: the D7 text, which differs for `active` and `expired`.
    - Freeze: "The membership pauses until you unfreeze it. The end date stays where it is until then."
    - Unfreeze: "The days paused are added back to the end date."
  - [x] 7.3 Each success invalidates `["members"]` and toasts "Membership renewed.", "Membership frozen.", or "Membership unfrozen." Backend errors stay in the dialog.
  - [x] 7.4 The row shows only the actions `membershipActions` returns. Renew stays available when the product is inactive.
- [x] 8. Final checks
  - [x] 8.1 `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build` pass. No unused files, imports, or debug logs.
  - [ ] 8.2 Manual check against the running Phase 3 backend:
    - The Roles page lists 12 permissions, and `manage_members` is not Locked on Super_Admin.
    - An owner with a pending gym sees the approval message on both pages.
    - An owner with an active gym adds a product, adds a member, and sees "No membership".
    - Assigning the product shows "● Active" and an end date one duration later.
    - Freeze then unfreeze keeps the status correct, and the end date moves forward by the paused time.
    - Renewing an active membership keeps the start date and moves the end date.
    - After the end date passes, the row shows "● Expired" and offers Renew but not Freeze.
    - Deactivating the product hides it from the assign dialog, and renewing the existing membership still works.
    - With `maxMembers` reached, adding a member shows "Member limit reached" and the list is unchanged.
  - [ ] 8.3 Mobile: both tables scroll horizontally, the dialogs fit the screen, and the notes textarea stays usable.
## Out of scope for Phase 3
Attendance, QR check-in, Super_Admin member monitoring, revenue, usage metrics, staff accounts, branches, deleting a member or a product, switching a membership to a different product, enforcing `maxStaff`, `maxBranches`, or feature flags, and any change to plans, subscriptions, or gym status.
