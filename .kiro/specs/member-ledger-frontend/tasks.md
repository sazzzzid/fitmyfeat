# Implementation Plan

## Overview

The member API changed after the first Phase 3 frontend. This list is only that delta. Members, products, freeze, and unfreeze stay as they are, except where a task below says otherwise.

Source of truth: `fitmyfeat-backend/src/modules/members/` and §64 of `fitmyfeat-backend/AI_RULES.md`. `fitmyfeat-backend/.kiro/specs/core-gym-management/` and `.kiro/specs/core-gym-management-frontend/tasks.md` still describe the first contract (assign sends only `productId`, renew has no body, no `leftAt`, no switch). Do not follow those for the items in this file.

No new route, permission, or dependency. Payment rows are stored by the API and are not returned. Do not build a payment history, receipt, refund, or ledger screen.

## What is broken today

These three calls fail against the current backend if left as first built.

| Call | First contract | Current contract |
| --- | --- | --- |
| `POST /members/:id/membership` | `{ productId }` | `{ productId, amountReceivedPaise, paidOn, method }` |
| `POST /members/:id/membership/renew` | no body | `{ amountReceivedPaise, paidOn, method }`. Do not send `productId`. |
| `Member` | no `leftAt` | `leftAt: string \| null`. `null` until the member is marked left. |

## Backend contract

Every route still requires `manage_members` and the caller's own gym with status `active`. The body never selects a gym. Success responses are the same `Member` as before, plus `leftAt`.

| Endpoint | Request | Success |
| --- | --- | --- |
| `GET /members` | no query | `{ members }` of members who have not left, any membership |
| `GET /members?status=` | one of `active`, `expiring`, `expired`, `frozen`, `none`, `left` | `{ members }` matching that filter |
| `POST /members` | `{ fullName, contact, notes?, allowDuplicateContact? }` | `Member` (201), `membership` is `null`, `leftAt` is `null` |
| `PATCH /members/:id` | at least one of `fullName`, `contact`, `notes` | `Member` |
| `POST /members/:id/leave` | no body | `Member`. Sets `leftAt`. Membership is unchanged. |
| `POST /members/:id/restore` | no body | `Member`. Clears `leftAt`. Membership is unchanged. |
| `POST /members/:id/membership` | product id plus the payment fields | `Member` (201) |
| `POST /members/:id/membership/renew` | payment fields only | `Member` |
| `POST /members/:id/membership/switch` | product id plus the payment fields | `Member` |
| `POST /members/:id/membership/freeze` | no body | `Member` |
| `POST /members/:id/membership/unfreeze` | no body | `Member` |

Payment fields, required together on assign, renew, and switch:

- `amountReceivedPaise`: whole paise from 0 to 2,147,483,647. It may be lower than, equal to, or higher than the product's list price. The API does not compare them.
- `paidOn`: `YYYY-MM-DD`. A real calendar date. Future dates are accepted. `2026-02-31` is rejected.
- `method`: `cash`, `upi`, or `card`.

The API writes one payment row (list price, amount received, date, method, and `assign`, `renew`, or `switch`) and does not return it. The member's `membership.pricePaise` stays the snapshot list price copied from the product at that action. The row keeps showing that snapshot, never the amount received.

`allowDuplicateContact` is read on create only. Omitted or `false` rejects a contact already stored for this gym, including a member who has left. `true` stores the member anyway. Update does not check the contact, and an `allowDuplicateContact` field on `PATCH` is ignored.

Filters, applied by the backend. The frontend sends the value and does not recompute it.

- No `status`: every member with `leftAt === null`.
- `left`: every member with `leftAt` set. A left member is excluded from every other filter.
- `none`: not left, and `membership` is `null`.
- `frozen`: not left, and the reported status is `frozen` (even if the end date has passed).
- `expired`: not left, stored `active`, and the end is not later than now.
- `active`: not left and in effect (stored `active`, end later than now). This includes members who are also expiring.
- `expiring`: in effect and the end is within 7 days (`currentPeriodEnd <= now + 7 days`). This is the call list. Frozen and expired memberships are not expiring.

Invalid `status` is 400 `Member filter is not valid`. Do not send `all` or any other value. The default list is a request with the query omitted.

Backend errors are shown as returned:

| Condition | Status | Message |
| --- | --- | --- |
| Payment field missing or not valid | 400 | `Payment is not valid` |
| Invalid member filter | 400 | `Member filter is not valid` |
| Create with a contact already used, unless allowed | 409 | `Contact is already used by <name>` |
| Assign, renew, switch, freeze, or unfreeze on a left member | 409 | `Member has left` |
| Leave when `leftAt` is already set | 409 | `Member has already left` |
| Restore when `leftAt` is null | 409 | `Member has not left` |
| Switch or renew with no membership | 409 | `Member has no membership` |
| Switch or assign of an inactive product | 409 | `Membership product is not active` |
| Renew while frozen | 409 | `Membership is frozen` |

The earlier messages still apply: `Member already has a membership`, `Only an active membership can be frozen`, `Membership is not frozen`, `Member limit reached`, `Member was not found`, `Membership product was not found`, `Member values are not valid`.

Behavior the UI must not contradict:

- Switch starts a new period at the current time on the chosen active product, copies that product's current name, price, and duration, and drops unused days. There is no credit and no refund. A frozen membership can be switched; the pause is cleared (`frozenAt` null, status `active`). An expired membership can be switched. Switch is rejected when there is no membership.
- Renew still does not take a product. An in-effect renew extends the stored end. An expired renew starts today. Both copy the product's current name, price, and duration. Renew of an inactive product still succeeds. Renew while frozen is rejected.
- Leave sets `leftAt` and does not change the membership. The member drops off the default list. A left member does not use a seat, so a later create can succeed under `maxMembers`. Restore clears `leftAt` and does not check `maxMembers`. Edit, assign, renew, switch, freeze, and unfreeze do not consume a seat. Assign and the other membership actions are rejected while the member is left.
- The seat check stays on the backend. Do not count seats, and do not call `GET /subscriptions/me/entitlements`.

## Decisions

- D1. One payment form, used by assign, renew, and switch. Amount is entered in rupees with up to 2 decimals and sent as whole paise through the existing `rupeesToPaise` and `paiseToRupees`. `0` is allowed. Do not cap the amount at the list price. Show the list price beside the field as supporting text (`formatPaise`). The list still shows the snapshot price after save.
- D2. Prefill the amount from the product's current `pricePaise`, not from the membership snapshot. Assign and switch use the selected product. Renew looks up `membership.productId` in `GET /membership-products`, including inactive products. Changing the selected product replaces the amount with that product's price. If the product is not in the list, or the products request has not returned, leave the amount empty. A failed products request does not block renew. Assign and switch already cannot be submitted without an active product.
- D3. `paidOn` is an `<input type="date">`. Default it to today's local calendar date (`getFullYear`, `getMonth`, `getDate`), not the UTC date from `toISOString`. Zod rejects anything that is not a real `YYYY-MM-DD`. Do not reject future dates.
- D4. Method is a required select with no default. Labels are Cash, UPI, and Card. The values sent are `cash`, `upi`, and `card`.
- D5. Assign sends `{ productId, amountReceivedPaise, paidOn, method }`. Switch sends the same shape. Renew sends only the three payment fields.
- D6. Each of those three dialogs says that the member list keeps the list price and does not show the amount received. Assign says the membership starts today. Renew keeps the current text: an active membership is extended from its end, and an expired one starts a new period today. Do not quote a day count or a resulting end date. Switch says unused days are dropped and the new product starts today. When the membership is frozen, switch also says the pause is cleared. Do not mention a credit or a refund.
- D7. Remove the assign sentence "It can be renewed later, not replaced." Switching is now a real action.
- D8. The status filter follows the subscriptions page. `app/(dashboard)/owner/members/page.tsx` becomes a server page: header, then `Suspense` around a client view. The view reads `?status=` and writes it with `router.replace`, omitting the param for the default list. Unknown values fall back to the default list and are not sent.
- D9. Filter labels: Current (no param), Active, Expiring in 7 days, Expired, Frozen, No membership, Left. Query key for a list is `["members", filter]`, where the default filter is `"current"`. Mutations still invalidate the `["members"]` prefix, so every filter refreshes.
- D10. Empty text: Current uses "No current members." Left uses "No members have left." Any other filter uses "No members match this filter."
- D11. A left row shows the membership columns as they are, plus the left date from `leftAt` via `formatDate` (muted, "Left 22 Nov 2026"). Left is not a membership status and does not get a new tone.
- D12. `membershipActions` takes `{ leftAt, membership }` and returns the row actions. Edit stays outside it and is always shown.
  - Left: `restore`.
  - No membership: `assign`, `leave`.
  - `active`: `renew`, `switch`, `freeze`, `leave`.
  - `frozen`: `switch`, `unfreeze`, `leave`. Not `renew`.
  - `expired`: `renew`, `switch`, `leave`. Not `freeze`.
  - Assign is never returned once a membership exists. Switch is never returned without one. Leave and restore never appear together.
- D13. Button labels: Assign, Renew, Switch, Freeze, Unfreeze, Mark left, Restore, Edit. All outline except Assign, which stays the primary button. Mark left is not a destructive style. Leave is reversible. The row keeps buttons; the table already scrolls horizontally. Do not add a menu.
- D14. Mark left confirms: "This frees their seat and removes them from the current list. Their membership is not changed." Restore confirms: "They show on the current list again. Their membership is unchanged." Toasts: "Member marked as left." and "Member restored." Neither dialog collects a payment.
- D15. A repeated contact is create-only. On 409 whose message starts with `Contact is already used by `, keep the dialog open, show that message, and offer "Add anyway". Confirm resends the same body with `allowDuplicateContact: true`. Do not send the flag on the first try, and do not send it on edit. Edit does not warn. If the second request fails (for example `Member limit reached`), show that message and do not treat it as another duplicate prompt. The other member may already be on the Left filter. Do not look them up.
- D16. Switch lists active products only, including the member's current product. The API accepts the current product and still starts today. With no active product, reuse the assign empty state: say so, link to the products page, and hide the submit button.

## Testing

`pnpm test` runs Vitest on `**/*.test.ts` in the node environment, for pure logic only. No component tests. Each task also passes `pnpm exec tsc --noEmit` and `pnpm lint`.

## Tasks

- [x] 1. Record the current contract
  - [x] 1.1 In `.kiro/steering/frontend-rules.md`, add `leaveMember`, `restoreMember`, and `switchMembership` to the Phase 3 API names. Change the members query key to `["members", filter]`, and state that invalidating `["members"]` covers every filter. Add a short Phase 3 note: assign, renew, and switch send a payment (paise, `YYYY-MM-DD`, `cash` | `upi` | `card`); the payment is not returned and is not a screen; the row shows the snapshot list price; `leftAt` hides a member from the default list; `GET /members?status=` is the filter above; a 409 `Contact is already used by <name>` is confirmed and then resent with `allowDuplicateContact: true`.
  - [x] 1.2 Take Members out of the out-of-scope list. Leave attendance, QR, staff, branches, delete, refunds, and payment history out of scope.
  - [x] 1.3 The pointer at the top of `.kiro/specs/core-gym-management-frontend/tasks.md` stays. Do not rewrite that file's checked tasks.

- [x] 2. Types and API
  - [x] 2.1 `types/member.ts`: add `leftAt: string | null` to `Member`. Add `PaymentMethod = "cash" | "upi" | "card"` and `MembershipPayment` with `amountReceivedPaise`, `paidOn`, and `method`. Add `MemberFilter` as the six status values. Add optional `allowDuplicateContact?: boolean` to `CreateMemberRequest` only.
  - [x] 2.2 `lib/api/members.ts`:
    - `getMembers(status?: MemberFilter)` sends no query when `status` is omitted, otherwise `GET /members?status=`.
    - `assignMembership(memberId, body)` posts the product id and the payment.
    - `renewMembership(memberId, payment)` posts the payment and nothing else.
    - `switchMembership(memberId, body)` posts to `/members/:id/membership/switch`.
    - `leaveMember(memberId)` and `restoreMember(memberId)` post no body.
    - Freeze and unfreeze stay body-less.
  - [x] 2.3 `queryKeys.members` stays `["members"]` for invalidation. Add `queryKeys.membersList(filter)` as `["members", filter]`.
  - [x] 2.4 Add `leftAt: null` to the member fixture in `components/owner/member-form-schema.test.ts`.

- [x] 3. Payment form
  - [x] 3.1 `components/owner/membership-payment-schema.ts`: Zod schema and `toPaymentRequest`. Reuse `rupeesToPaise`. Amount uses the product price rules (rupees, up to 2 decimals, paise from 0 to 2,147,483,647) and is not compared with the list price. `paidOn` uses the backend calendar check: the `YYYY-MM-DD` string must round-trip through `Date.UTC`. `method` is the three-value union. `todayPaidOn()` returns the local calendar date.
  - [x] 3.2 `components/owner/membership-payment-fields.tsx`: amount, paid on, and method, plus the list-price line from D1. This is the only new presentational piece. Assign, renew, and switch render it. Do not make a component per input.
  - [x] 3.3 Tests in `membership-payment-schema.test.ts`: `0` and `0.00` become 0; `1500.50` becomes 150050; a value above 2,147,483,647 rupees-in-paise is rejected; an amount below and above a sample list price is still accepted by the schema; `cash` / `upi` / `card` pass and any other method fails; `2026-02-31` fails; `2026-11-22` passes; `todayPaidOn()` matches the local year, month, and day.

- [x] 4. Fix assign and renew
  - [x] 4.1 `assign-membership-dialog.tsx` collects the payment fields (D1–D4), sends them with `productId`, and uses the D6 and D7 copy. Toast stays "Membership assigned." Backend errors, including `Payment is not valid` and `Membership product is not active`, stay in the dialog.
  - [x] 4.2 `membership-action-dialog.tsx` collects the same fields for renew only. Freeze and unfreeze stay as they are, with no payment. Renew sends the payment body and no `productId`. Prefill from D2. Toast stays "Membership renewed."
  - [x] 4.3 Both still invalidate `queryKeys.members`.

- [x] 5. Switch
  - [x] 5.1 Extend `membershipActions` with the D12 matrix, but leave and restore can land in task 6 if this task only adds `switch` for members who have a membership and are not left. By the end of task 6 the full matrix is in place. Update `membership-actions.test.ts` with each case, including "no assign once a membership exists" and "no renew while frozen".
  - [x] 5.2 Switch reuses the assign dialog in a `switch` mode rather than a second product picker. Title "Switch membership?". Copy from D6. Active products only, current product included (D16). Same empty-product state as assign. Submit calls `switchMembership`. Toast "Membership switched." Invalidate `["members"]`.
  - [x] 5.3 The row shows Switch only when `membershipActions` returns it.

- [x] 6. Leave and restore
  - [x] 6.1 Finish the D12 matrix: `leave` and `restore`, plus `leftAt` on the helper input. Tests cover a left member (restore only), a current member with no membership (assign and leave), and that leave and restore are never both returned.
  - [x] 6.2 Add Mark left and Restore to the confirm dialog, with the D14 copy and no payment body. Errors such as `Member has left`, `Member has already left`, and `Member has not left` stay in the dialog.
  - [x] 6.3 The member cell shows the left date for a row with `leftAt` set (D11). The membership, product, and end columns do not change. A left row has Restore and Edit only.

- [x] 7. Status filter
  - [x] 7.1 `components/owner/member-filter.ts`: `MemberListFilter` is `"current"` or a `MemberFilter`. `parseMemberFilter` maps `null`, `""`, and any unknown string to `"current"`, and passes the six known values through. `membersQueryStatus` returns `undefined` for `"current"` and the status otherwise.
  - [x] 7.2 `components/owner/members-view.tsx` reads and writes `?status=` the way `SubscriptionsView` does (D8, D9). The members page is a server page with `Suspense` and `LoadingBlock`, and the view keeps the gate, the add button, the filter, and the table.
  - [x] 7.3 `MembersTable` takes the filter, calls `getMembers(membersQueryStatus(filter))`, and uses `queryKeys.membersList(filter)`. Empty copy from D10. Loading, error, and retry stay.
  - [x] 7.4 Tests: each known status round-trips; `all`, `cancelled`, and `null` become `"current"`; `"current"` does not produce a query value.

- [x] 8. Repeated contact
  - [x] 8.1 `isDuplicateContactError` in `components/owner/member-form-schema.ts` (or a sibling `.ts` file): true only when `isStatus(error, 409)` and the message starts with `Contact is already used by `.
  - [x] 8.2 `toCreateRequest(values, allowDuplicate)` adds `allowDuplicateContact: true` only when `allowDuplicate` is true. The first submit omits it. `toUpdateRequest` never adds it.
  - [x] 8.3 The add dialog, on that error, shows the backend message and an "Add anyway" button (D15). Confirm creates once more with the flag, then toasts "Member added." and closes. Any other error replaces the prompt. Edit is unchanged.
  - [x] 8.4 Tests: the flag is omitted by default and present when requested; a 409 with that prefix matches; a 409 `Member limit reached` does not; a 400 does not; an edit body never contains the flag.

- [x] 9. Final checks
  - [x] 9.1 `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build` pass. No unused files, imports, or debug logs. No payment type is rendered as a list or a history.
  - [ ] 9.2 Manual check against the current backend:
    - Assign without a payment is no longer possible from the UI. Assign with a lower amount than the list price succeeds, and the row shows the list price, not the amount entered.
    - Renew sends no `productId`. An active renew keeps the start. An expired renew starts a new period. Renew is not offered while frozen.
    - Switch on an active membership starts today, changes the snapshot to the new product, and the confirm text says unused days are dropped.
    - Switch on a frozen membership is offered, and afterwards the row is active with no freeze.
    - Mark left removes the member from Current, shows them under Left with the membership still there, and a new member can be added when that leave freed the last seat.
    - Restore puts them back. Assign, renew, and switch are not offered while they are left.
    - Expiring in 7 days shows only in-effect memberships ending within 7 days.
    - Creating a member with an existing contact shows `Contact is already used by <name>` and Add anyway stores them. Edit of a contact does not show that prompt.
  - [ ] 9.3 Mobile: the filter select fits, the table scrolls horizontally, and the payment fields and notes stay usable in the dialogs.

## Out of scope

Attendance, QR check-in, staff, branches, deleting a member or a product, refunds, editing or deleting a payment, a payment history or receipt screen, invoices, showing the amount received on the member row, a seat counter, and any change to plans, subscriptions, or gym status.
