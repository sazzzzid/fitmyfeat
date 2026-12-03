# Implementation Plan

## Overview

Shark's frontend is built phase by phase against the FitMyFeat backend. Each phase starts only after its backend contract exists.

- Phase 1: auth, owner profile, gym setup, gym approval, and administration of users and roles. This phase is implemented.
- Phase 2: the plans and subscriptions described below. The source of truth is the backend spec in `fitmyfeat-backend/.kiro/specs/plan-subscription-engine/` (`requirements.md`, `design.md`, `tasks.md`), plus §63 of `fitmyfeat-backend/AI_RULES.md`.

In Phase 2, a Super_Admin manages plans and records payments by hand. A Gym_Owner whose gym is `active` can start a trial or request a plan. There is no payment gateway. No package is added in this phase. The only new UI primitive is the shadcn Checkbox, which runs on the existing `@base-ui/react`.

## Backend contract (Phase 2)

| Endpoint | Permission | Request | Response |
| --- | --- | --- | --- |
| `GET /plans` | `view_plans` | none | `{ plans: Plan[] }`, active plans only, sorted by price then code |
| `GET /plans/all` | `manage_plans` | none | `{ plans: Plan[] }`, every plan, same order |
| `POST /plans` | `manage_plans` | every Plan field except `currency`; `isActive` is optional (default `true`) | `Plan` (201) |
| `PATCH /plans/:code` | `manage_plans` | at least one Plan field; `code` in the body is rejected | `Plan` |
| `GET /subscriptions/me` | `manage_gym_subscription` | none | `{ current: Subscription \| null, pending: Subscription \| null, trialUsed: boolean }`; 404 when the owner has no gym |
| `POST /subscriptions/me/trial` | `manage_gym_subscription` | `{ planCode }` | `Subscription` (201) |
| `POST /subscriptions/me/plan-request` | `manage_gym_subscription` | `{ planCode }` | `Subscription` (201) |
| `GET /subscriptions?status=` | `manage_subscriptions` | optional `status` filter | `{ subscriptions: AdminSubscription[] }`, oldest first |
| `POST /subscriptions/:id/mark-paid` | `manage_subscriptions` | none | `AdminSubscription` |
| `GET /subscriptions/me/entitlements` | `manage_gym_subscription` | none | Not used in Phase 2 UI (decision D3) |

Shapes:

- `Plan`: `code`, `name`, `priceMonthlyPaise`, `currency: "INR"`, `trialDays`, `featureFlags: string[]`, `maxMembers`, `maxStaff`, `maxBranches` (`number | null`, where `null` means unlimited), `isActive`.
- `Subscription`: `id`, `status`, `planCode`, `planName`, `priceMonthlyPaise`, `currency`, `featureFlags`, `maxMembers`, `maxStaff`, `maxBranches`, `currentPeriodStart: string | null`, `currentPeriodEnd: string | null`, `createdAt`.
- `AdminSubscription`: `Subscription` plus `gymId`, `gymName: string | null`, `ownerEmail`.
- `SubscriptionStatus`: `"trialing" | "pending_payment" | "active" | "expired"`. The backend calculates `expired` when it reads the record, and reports an expired trial and an expired paid plan the same way.

Validation, which Zod mirrors and the backend enforces:

- Plan code: `^[a-z][a-z0-9_]{0,31}$`. It can't be changed after creation.
- Name: 1 to 64 characters, with at least one character that isn't whitespace.
- Price: whole paise from 0 to 2,147,483,647.
- Trial days: 0 to 365. The value 0 means no trial.
- Feature flags: each one matches `^[a-z][a-z0-9_]{0,63}$`. A plan has at most 50, with no duplicates.
- Limits: whole numbers from 0 to 2,147,483,647, or `null` for unlimited.

Backend error messages are shown as returned. They include `Plan values are not valid`, `Plan code is already used`, `Plan was not found`, `Plan selection requires an active gym`, `This plan has no trial`, `Trial already used`, `A subscription is already in effect`, `This plan is already in effect`, `A trial cannot be marked paid`, `Only the current subscription can be renewed`, `Subscription filter is not valid`, and `manage_plans and manage_subscriptions cannot be disabled on Super_Admin`.

## Decisions

- D1. The frontend rules gain a Phase 2 section (task 1.1).
- D2. The admin UI doesn't offer renewal on `expired` rows. Expired trials and expired paid plans look the same in the API, so the UI can't tell which rows allow it. To continue after expiry, the owner submits a plan request and the admin marks it paid.
- D3. The UI doesn't call `GET /subscriptions/me/entitlements`, because `GET /subscriptions/me` already returns the plan values the owner page shows.
- D4. Admins enter the price in rupees, up to 2 decimals. The form converts it to whole paise before sending.
- D5. Feature flags have no fixed list. Display surfaces (owner pages) show readable labels made from the snake_case key, so `advanced_reports` shows as "Advanced reports". The admin form shows and edits the raw keys.
- D6. Payment text: "The platform team will contact you to collect payment." It appears in the owner's pending-request message and in the "Request plan" confirmation.
- D7. An `isTrial` field on subscription responses would let the admin page offer renewal on expired paid plans. It is a possible backend change for later and is not part of this phase. The frontend doesn't assume it exists.

## Testing

`pnpm test` runs Vitest unit tests (`**/*.test.ts`, node environment) for pure logic only: formatting, the plan form schema and rupee/paise conversion, owner plan actions, admin subscription actions, and `homePath`. There are no component tests. Every task also passes `pnpm exec tsc --noEmit` and `pnpm lint`.

## Phase 1: Foundation (implemented)

- [x] Auth: register, sign in, `GET /auth/me`, and the session and token helpers
- [x] Owner: owner profile, create gym, gym profile, gym setup, complete setup, gym status card
- [x] Admin: dashboard stats, users and role assignment, roles and the permission table, pending gyms and activation
- [x] Layout: sidebar, mobile Sheet navigation, theme toggle, page states (`LoadingBlock`, `ErrorBlock`, `EmptyBlock`, `ForbiddenBlock`, `QueryResult`)

## Phase 2: Plans and subscriptions

Each task is a working feature slice. After each one, `pnpm test`, `pnpm exec tsc --noEmit`, and `pnpm lint` pass.

Status (2026-11-22): tasks 1 to 8 and check 9.1 are implemented. The Demo items and checks 9.2 and 9.3 need a backend running the Phase 2 build and are still open.

- [x] 0. Record Phase 2 in the project rules
  - [x] 0.1 Update `.kiro/steering/frontend-rules.md`: Phase 2 scope, the four permissions, routes, menu items, query keys, API function names, and domain rules. "SaaS billing" is no longer out of scope, but payment gateways stay out.

- [x] 1. Test runner, Phase 2 permissions, and spec update
  - [x] 1.1 Add `vitest.config.mts` (`@` alias, node environment, `**/*.test.ts`) and the `"test": "vitest run"` script.
  - [x] 1.2 `constants/permissions.ts`: add `view_plans`, `manage_plans`, `manage_subscriptions`, `manage_gym_subscription` in the backend's order; lock `manage_plans` and `manage_subscriptions` on Super_Admin; add `SUBSCRIPTION_STATUS` and `SubscriptionStatus`.
  - [x] 1.3 Add decisions D5 to D7, the testing section, and this checklist. Add the flag-label, payment-text, and `pnpm test` rules to `frontend-rules.md`.
  - [x] 1.4 Test: `lib/auth/session.test.ts` covers current `homePath` routing.
  - [ ] 1.5 Demo: the Roles page lists 11 permissions; `manage_plans` and `manage_subscriptions` are Locked on Super_Admin.

- [x] 2. Admin plans list (read-only)
  - [x] 2.1 `types/plan.ts`; `getAllPlans` in `lib/api/plans.ts`; query keys `["plans"]` and `["plans","all"]`.
  - [x] 2.2 `lib/format.ts`: `formatPaise` and `formatLimit`.
  - [x] 2.3 Extract `components/layout/status-text.tsx` and use it in `GymStatusCard` with no visual change.
  - [x] 2.4 `components/admin/plans-table.tsx` with loading, error, and empty ("No plans found.") states.
  - [x] 2.5 `app/(dashboard)/admin/plans/page.tsx`, `ROUTES.adminPlans`, the "Plans" menu item, and the `homePath` fallback for `manage_plans`.
  - [x] 2.6 Tests: `formatPaise`, `formatLimit`, and the `manage_plans` fallback.
  - [ ] 2.7 Demo: Basic, Pro, and Enterprise show as "● Inactive" at ₹0.00.

- [x] 3. Create and edit plans
  - [x] 3.1 Add the Checkbox (`components/ui/checkbox.tsx`) on `@base-ui/react`.
  - [x] 3.2 `components/admin/plan-form-schema.ts`: Zod schema, `parseFeatureFlags`, `rupeesToPaise`, `paiseToRupees`, `toCreateRequest`, `toUpdateRequest` (never sends `code`), and `toFormValues`.
  - [x] 3.3 `components/admin/plan-form.tsx` (Basics, Pricing, Limits with "Unlimited", Feature flags) and `components/admin/plan-dialog.tsx`.
  - [x] 3.4 `createPlan` and `updatePlan` in `lib/api/plans.ts`. "New plan" header action and "Edit" row action. Invalidate `["plans"]` and toast.
  - [x] 3.5 Tests: `components/admin/plan-form-schema.test.ts`.
  - [ ] 3.6 Demo: edit Pro to ₹1,499, 14-day trial, unlimited members, flag `advanced_reports`. Creating code `pro` shows "Plan code is already used".

- [x] 4. Activate and deactivate plans
  - [x] 4.1 "Activate" sends `PATCH { isActive: true }` right away. "Deactivate" confirms in `components/admin/deactivate-plan-dialog.tsx`.
  - [x] 4.2 Both invalidate `["plans"]` and toast. No delete action.
  - [ ] 4.3 Demo: Pro toggles between "● Active" and "● Inactive".

- [x] 5. Owner subscription page (read-only)
  - [x] 5.1 `types/subscription.ts`; `getAvailablePlans`; `getMySubscription` (404 → `null`); query key `["subscriptions","me"]`.
  - [x] 5.2 `lib/format.ts`: `formatDate` and `humanizeFlag`.
  - [x] 5.3 `app/(dashboard)/owner/subscription/page.tsx` and `components/owner/subscription-overview.tsx` with the no-gym, not-yet-active, and active states.
  - [x] 5.4 `components/owner/current-plan-card.tsx`: current plan from its snapshot, expired message, no-plan message, and the pending request with the payment text (D6).
  - [x] 5.5 `components/owner/plan-list.tsx`: plan cards with price, trial, limits, and readable flags. Empty: "No plans are available yet."
  - [x] 5.6 `ROUTES.ownerSubscription`, the "Subscription" menu item, the `homePath` fallback, and a "Choose a plan" link on the active `GymStatusCard`.
  - [x] 5.7 Tests: `humanizeFlag` and the `manage_gym_subscription` fallback.
  - [ ] 5.8 Demo: an active-gym owner sees Pro and "No plan yet". A pending-gym owner sees the approval message.

- [x] 6. Owner trial and plan request
  - [x] 6.1 `components/owner/plan-actions.ts`: `planActions(plan, me)` returns `canStartTrial` and the request state (`request`, `switch`, `requested`, `hidden`).
  - [x] 6.2 `startTrial` and `requestPlan` in `lib/api/subscriptions.ts`.
  - [x] 6.3 Confirmation dialogs for trial start and plan request (with the payment text). Invalidate `["subscriptions","me"]`, toast, and show backend errors in the dialog.
  - [x] 6.4 Tests: `components/owner/plan-actions.test.ts`.
  - [ ] 6.5 Demo: start a trial, request Basic, switch the request to Enterprise.

- [x] 7. Admin subscriptions list with a status filter
  - [x] 7.1 `getSubscriptions(status?)` and the `["subscriptions","list",status]` key.
  - [x] 7.2 `components/admin/subscription-actions.ts`: `parseStatusFilter` and the shared status label and tone maps.
  - [x] 7.3 `app/(dashboard)/admin/subscriptions/page.tsx` with the `?status=` Select filter (`useSearchParams` inside Suspense).
  - [x] 7.4 `components/admin/subscriptions-table.tsx` with loading, error, and filter-aware empty states.
  - [x] 7.5 `ROUTES.adminSubscriptions`, the "Subscriptions" menu item, and the `homePath` fallback.
  - [x] 7.6 Tests: `parseStatusFilter` and the `manage_subscriptions` fallback.
  - [ ] 7.7 Demo: the filter shows only matching rows and survives a refresh.

- [x] 8. Mark paid and renew
  - [x] 8.1 `subscriptionAction(status)`: `mark_paid` for `pending_payment`, `renew` for `active`, none for `trialing` and `expired` (D2).
  - [x] 8.2 `markSubscriptionPaid(id)` and `components/admin/mark-paid-dialog.tsx`. Invalidate `["subscriptions"]` and toast.
  - [x] 8.3 Tests: `subscriptionAction` for all four statuses.
  - [ ] 8.4 Demo: mark Enterprise paid (the trial shows Expired, the owner sees Enterprise Active); renew moves the end date one month.

- [ ] 9. Final checks and close-out
  - [x] 9.1 `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build` pass. No unused files, imports, or debug logs.
  - [ ] 9.2 Manual check against the running backend:
    - Admin: edit the seeded `pro` plan (price, trial days, limits, flags), then activate it.
    - Owner with an active gym: see the plan, start a trial, and confirm the trial button disappears.
    - Owner: request a plan, switch the request to another plan, and confirm the trial keeps running.
    - Admin: mark the request paid. Confirm the owner's trial has ended and the paid plan is active.
    - Admin: renew the active subscription and confirm the end date moves one month later.
    - Admin: deactivate the plan. Confirm it disappears for the owner and the subscription keeps working.
    - Admin: each status filter returns only matching rows.
    - Roles: disabling `manage_plans` on Super_Admin isn't offered.
    - Owner with a pending gym: sees the "after approval" message.
  - [ ] 9.3 Mobile: tables scroll horizontally, plan cards stack, and dialogs fit the screen.

## Out of scope for Phase 2

Payment gateways (Razorpay, UPI, Stripe), invoices, receipts, refunds, proration, coupons, add-ons, cancellation, yearly prices, currencies other than INR, enforcing limits or feature flags, notifications, and any change to Platform_Stats or gym status.
