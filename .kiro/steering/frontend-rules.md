# FitMyFeat Gym SaaS: Frontend Engineering Rules

Mandatory unless the project owner explicitly overrides them. The frontend is a Next.js app that consumes the FitMyFeat Backend Phase 1, Phase 2, Phase 3, Phase 4, Phase 5, and Phase 6 API.

## Source of truth
- The backend API contract is the source of truth. Never invent endpoints, request/response fields, permissions, roles, status values, validation rules, business rules, or auth behavior.
- If the contract doesn't define something, say "The backend contract does not currently define this." Ask or inspect the project. Don't guess or fake it.
- Don't change request shapes to make the frontend easier. Don't add fields to types "because they seem useful".
- No fake data to hide a missing API. Show loading, error, or empty states.

## Scope
### Phase 1
- Auth: register, sign in.
- Gym owner: owner profile, create one gym, gym profile, gym setup, complete setup, view gym status.
- Super admin: dashboard (counts of users, gyms in setup, pending gyms, active gyms), users, assign roles, roles, permissions, pending gyms, activate gyms.

### Phase 2: plans and subscriptions
- Source of truth: `fitmyfeat-backend/.kiro/specs/plan-subscription-engine/` and §63 of `fitmyfeat-backend/AI_RULES.md`. Task list: `.kiro/specs/plan-subscription-frontend/tasks.md`.
- Super admin: list all plans, create a plan, edit a plan, activate or deactivate a plan, list subscriptions with a status filter, and mark a subscription paid (activates a plan request or renews an active subscription).
- Gym owner (gym must be `active`): view available plans, view own subscription and pending request, start a free trial, request a plan or switch the request.
- Payment is recorded by hand by a Super Admin. There is no payment gateway.

### Phase 3: members and memberships
- Source of truth: `fitmyfeat-backend/src/modules/members/` and §64 of `fitmyfeat-backend/AI_RULES.md`. Task list: `.kiro/specs/member-ledger-frontend/tasks.md`. `.kiro/specs/core-gym-management-frontend/tasks.md` describes the first contract and is not current for payments, leave, or switch.
- Gym owner (gym must be `active`): members, membership products, and assign, renew, switch, freeze, unfreeze, leave, and restore.
- Assign, renew, and switch send a payment: `amountReceivedPaise` (whole paise), `paidOn` (`YYYY-MM-DD`), and `method` (`cash`, `upi`, or `card`). Renew does not send `productId`. The API stores the payment and does not return it. There is no payment history screen. The member row shows the snapshot list price, not the amount received.
- `leftAt` is `null` until the member is marked left. Leave hides them from the default list and frees their seat. The membership stays. Restore brings them back.
- `GET /members?status=` accepts `active`, `expiring`, `expired`, `frozen`, `none`, and `left`. Omitting `status` is the current list. `expiring` is the 7-day call list. The frontend does not compute the filter.
- Creating a member whose contact is already used returns 409 `Contact is already used by <name>`. Confirm, then resend with `allowDuplicateContact: true`. Edit does not send that flag.

### Phase 4: staff, role templates, and audit
- Source of truth: `fitmyfeat-backend/.kiro/specs/staff-permissions/` and §65 of `fitmyfeat-backend/AI_RULES.md`. Task list: `.kiro/specs/staff-permissions-frontend/tasks.md`.
- Permission `manage_staff` is enabled on Gym_Owner by default, disabled on Super_Admin and Gym_Staff, and not locked. The role `Gym_Staff` is assigned only by staff creation.
- Super admin with `manage_roles`: role templates (`/admin/role-templates`) and the platform audit log (`/admin/audit-log`).
- Gym owner with `manage_staff`, and only when the gym is `active`: staff (`/owner/staff`) and the gym audit log (`/owner/audit-log`).
- `GET /auth/me` includes `staff` only for a staff account. That object selects the staff shell. The three flags (`view`, `create`, `manage`) are independent and gate the existing member screens. A Gym_Owner is not staff and ignores the flags.
- A disabled staff sign-in stays on the login form (`403 Staff account is disabled`, no token). A session that is already open is cleared and sent to `/staff-disabled`.
- API names: `getRoleTemplates`, `updateRoleTemplate`, `getStaff`, `createStaff`, `updateStaff`, `disableStaff`, `enableStaff`, `getAuditLog`.
- Query keys: `["role-templates"]`, `["staff"]`, `["audit-log", "platform"]`, `["audit-log", "gym"]`. Template and staff mutations also invalidate the `["audit-log"]` prefix.
- There is no staff sign-up, invite email, password reset, or delete. The owner sets the password and gives it to the person. A template edit does not change staff already created. Do not send `template` together with `view`, `create`, or `manage`.

### Phase 5: finance
- Source of truth: the fetchers in `features/gym-finance/api/gym-finance.fetchers.ts` and `features/platform-finance/api/platform-finance.fetchers.ts`, and the types in those features' `types/` folders.
- Permission `manage_platform_finance` is locked on Super_Admin. Permission `manage_gym_finance` is for the gym owner. Staff never reach gym finance.
- Super admin (`/admin/finance`): platform charges, a full refund of a paid charge, a failed charge on a `pending_payment` subscription, one settlement per month, and the platform report. Gym names and plan names are joined from `GET /subscriptions`. A charge does not carry them.
- Gym owner (`/owner/finance`), and only when the gym is `active`: income from membership payments, expenses, outstanding dues, the gym report, an invoice, and a receipt. There is no separate way to add income.
- Prices stay in whole paise. Export writes the rows on screen as CSV. Do not show an export control that cannot run. Admin export is on the payments panel and uses the filtered charges. Owner export uses the activity rows in the selected range.
- A refund does not change the subscription end date. The server calculates the settlement amount.

### Phase 6: communications
- Source of truth: `features/communications/api/communications.fetchers.ts` and `features/communications/types/communication.ts`.
- Permission `manage_message_templates` is locked on Super_Admin. Permission `manage_communications` is for the gym owner. Staff never reach gym communications. The owner screens require an `active` gym.
- Super admin (`/admin/communications`): message templates and delivery analytics for a date range. Channels are `whatsapp`, `sms`, and `push`. A template update sends only the fields that changed and never sends `channel`. Placeholders are only `{{memberName}}`, `{{gymName}}`, `{{endDate}}`, and `{{unpaidAmount}}`.
- Gym owner (`/owner/communications`): message history for a date range, send a message by `memberId` and `templateId` (the channel and body come from the template), and automations for `expiry`, `payment`, and `inactive`. A stored message keeps the body from send time. Running reminders invalidates the message list.

### Later areas
- Source of truth for each: its feature's `api/*.fetchers.ts` and `types/` (marketplace: `features/marketplace/<sub>/`). Routes and gating permissions are in `constants/navigation.ts`. These owner screens need an `active` gym when the status is known. Staff reach only the member links.
- Marketplace. Super admin (`/admin/marketplace/*`, `manage_marketplace`): gym access, categories, product moderation, payment reviews, policies, complaints, add-on, notifications, history, audit, settings. Gym owner (`/owner/marketplace/*`, `manage_gym_marketplace`): products, inventory, reservations, manual UPI payment verification, pickups, product requests, cancellations, complaints, seller UPI settings, report, notifications, audit. There is no payment gateway: an owner verifies each UPI payment by hand.
- Leads and CRM (`/owner/leads`, `leads`). Public website enquiries and trial requests create leads.
- Marketing (`/owner/marketing`, `marketing`): offers, coupons, campaigns, loyalty.
- Gym website (`/owner/website`, `gym_website`) and the public site at `{subdomain}.{SITE_APEX_DOMAIN}` (`/sites/[subdomain]`). The super admin manages templates and domain settings (`/admin/website`). Owner text renders as plain text. Public pages and forms use `publicApiClient`, which sends no cookie.
- Support. Super admin (`/admin/support`): tickets, announcements, release notes, articles, feedback. Gym owner (`/owner/support`, `member_support`): member tickets, feedback, trainer messages, announcements.
- Attendance (`/owner/attendance`, `attendance`) and organization branches follow their API modules.

### Out of scope
- Payment gateways (Razorpay, UPI, Stripe), proration, subscription cancellation, yearly prices, currencies other than INR, enforcing plan limits or feature flags, diet plans, paid services, extra analytics, multi-gym, payroll, invite email, deleting staff or templates, and a Super Admin list of one gym's staff.
- Uploads exist only where an API module sends `FormData` (gym logo, member photo, website gallery, gym configuration, marketplace products, payment proofs, seller QR, support images). Do not add another without a contract.
- These lists accept optional `limit` (1 through 100) and `cursor`. A table sends `limit` and one `cursor`, and renders that page. `cursor` is omitted on the first page. Next is shown only when `nextCursor` is a non-empty string. First deletes `cursor`. Changing a filter deletes `cursor`. Do not send `page`, `offset`, or `skip`. Do not invent a total. `collectMemberPages` and `collectGymIncome` are the callers that follow `nextCursor` until it is null, because dashboard counts and member pickers need every row. A table must not call them. Omitting `limit` still returns the full list. A 400 is shown and is not retried.
  - `GET /members` also accepts `q` (name and contact). It does not replace `status`.
  - `GET /users` accepts `q` (email).
  - `GET /subscriptions` accepts `q` (gym name and owner email) in addition to `status`.
  - `GET /audit-log` accepts inclusive `from` and `to` (`YYYY-MM-DD`).
  - `GET /platform-finance/payments` accepts inclusive `from` and `to`, and `gymId`, in addition to `status`. Each charge includes `gymName` (`string | null`) and `planName`. Do not join the subscription list to name them.
  - `GET /gym-finance/income` and `GET /gym-finance/expenses` accept inclusive `from` and `to`.
  - `GET /gym-finance/outstanding` accepts `q` (member name). `totalPaise` is the filtered total. Each member includes `productName`, `dueOn`, and `membershipStatus`. Do not derive those in the browser.
- `GET /dashboard` stays the current snapshot. `GET /dashboard/activity?from=&to=` returns `accountsCreated`, `gymsSubmitted`, `gymsActivated`, `subscriptionsStarted`, and `subscriptionsExpired` for a caller with `view_dashboard`. Do not compute those counts from the audit log or the snapshot.
- The browser session is only the HttpOnly cookie `shark.access-token`, sent with credentials. `POST /auth/sign-in` may still return `{ accessToken }`; ignore it. Never store a token in memory, `localStorage`, or `sessionStorage`, and never send `Authorization: Bearer`. Do not read the cookie from JavaScript. `POST /auth/sign-out` returns 204. A 403 `Staff account is disabled` is not a session.
- A 401 on a change opens the session dialog and the change is sent once more after the same account signs in. A 401 on a query with data on screen opens the dialog; with nothing on screen it goes to `/sign-in?next=<path>` (`safeNextPath` checks `next`).
- Every new password is 10 to 128 characters, not trimmed (`lib/password-rules.ts`). Sign-in checks no length. A 429 shows "Too many attempts, try again later" and disables submit until `Retry-After`; it is never retried.
- Build nothing for a later phase until its contract exists.

## Stack
- Next.js (App Router), React, TypeScript (strict), Tailwind, shadcn/ui, React Hook Form, Zod, TanStack Query, Axios. Zustand is optional.
- Don't add a dependency if the existing stack, React/Next, Tailwind/shadcn, or TanStack Query can do it.

## Structure
- Code is organized by business domain under `features/<name>/` (marketplace: `features/marketplace/<sub>/`). Each feature has `api/` (`<name>.fetchers.ts`, `<name>.keys.ts`, `<name>.queries.ts`, `<name>.hooks.ts`), `components/`, and as needed `lib/`, `schemas/`, `types/`, `constants.ts`, behind an `index.ts` with named exports only (no `export *`).
- Imports point one way: `app/` → `features/` → `components/`, `lib/`, `hooks/`, `constants/`, `types/`, `providers/`. Shared folders never import a feature or `app/`. A feature or `app/` uses another feature only through its `index.ts`. Only `app/` imports `features/shell`. `pnpm lint` fails on a violation.
- Where a new file goes: an endpoint call is a fetcher in the owning feature's `api/`; a read is query options plus a hook; a write is a mutation hook; a screen goes in the feature's `components/`; a form schema in `schemas/`; an API type in the feature's `types/`. Domain-free UI goes in `components/`, infrastructure in `lib/`, generic hooks in `hooks/`. The full table is in `docs/feature-structure.md`.

## Code conventions
- Absolute imports only (`@/*`). No `../../` traversal. Adjacent relative imports only when clearly clearer.
- No `any` (use `unknown`). Model backend values as unions, e.g. `GymStatus = "setup_in_progress" | "pending" | "active"`. No arbitrary status strings.
- Files kebab-case, components PascalCase, functions camelCase, types PascalCase.
- API functions use verb names: `register`, `signIn`, `signOut`, `getOwnerProfile`, `updateOwnerProfile`, `createGym`, `getMyGym`, `updateGymProfile`, `updateGymSetup`, `completeGymSetup`, `getDashboard`, `getUsers`, `updateUserRole`, `getRoles`, `createRole`, `updateRolePermission`, `getPendingGyms`, `activateGym`. Phase 2: `getAvailablePlans`, `getAllPlans`, `createPlan`, `updatePlan`, `getMySubscription`, `startTrial`, `requestPlan`, `getSubscriptions`, `markSubscriptionPaid`. Phase 3: `getMembers`, `createMember`, `updateMember`, `getMembershipProducts`, `createMembershipProduct`, `updateMembershipProduct`, `assignMembership`, `renewMembership`, `switchMembership`, `freezeMembership`, `unfreezeMembership`, `leaveMember`, `restoreMember`. Phase 4: `getRoleTemplates`, `updateRoleTemplate`, `getStaff`, `createStaff`, `updateStaff`, `disableStaff`, `enableStaff`, `getAuditLog`. Phase 5: `getPlatformPayments`, `refundPlatformCharge`, `markSubscriptionFailed`, `getSettlements`, `createSettlement`, `getPlatformReport`, `getGymIncome`, `getExpenses`, `createExpense`, `getOutstanding`, `getLedger`, `getInvoice`, `getReceipt`, `getGymReport`, `getDashboardActivity`. Phase 6: `getMessageTemplates`, `createMessageTemplate`, `updateMessageTemplate`, `getCommunicationAnalytics`, `getGymMessages`, `sendGymMessage`, `getAutomations`, `updateAutomations`, `runReminders`.
- No dead code, unused imports, commented-out code, or `console.log`. Comment only non-obvious backend behavior, business rules, or workarounds.
- No premature `useMemo`/`useCallback`/virtualization.

## API and data
- All backend calls are fetchers in a feature's `api/<name>.fetchers.ts` (the current user: `lib/session/session.fetchers.ts`). Components and pages never import `apiClient`, `publicApiClient` or Axios.
- One Axios client (`lib/api/client.ts`): base URL (`NEXT_PUBLIC_API_URL`), auth header, common config, normalized errors. Components never write `Authorization: Bearer ...`.
- Session handling is centralized in `lib/session/session.ts`, `lib/session/session-expiry.ts`, and `lib/session/unauthorized.ts`. `lib/session/token.ts` only removes tokens older clients stored. The JWT carries no permissions. Don't invent claims.
- Server state goes through TanStack Query. Components read it through feature hooks (`api/*.hooks.ts`) built on query options (`api/*.queries.ts`), never `useQuery` with an inline function. Writes use mutation hooks; the hand-written handlers that remain are listed in `docs/restructure-follow-ups.md`. Don't copy API data into Zustand. Use Zustand only for client-only global state (sidebar, UI prefs).
- Query keys are defined in each feature's `api/*.keys.ts`, on the roots in `lib/api/query-key-roots.ts` (the current user: `lib/session/session.keys.ts`). A feature refreshing another feature's data uses the root constant. Values: `["owner-profile"]`, `["gym","me"]`, `["dashboard"]`, `["users"]`, `["roles"]`, `["gyms","pending"]`. Phase 2: `["plans"]` (available), `["plans","all"]`, `["subscriptions","me"]`, `["subscriptions","list",status]`. Phase 3: `["members", filter]` (invalidating `["members"]` refreshes every filter), `["membership-products"]`. Phase 4: `["role-templates"]`, `["staff"]`, `["audit-log","platform"]`, `["audit-log","gym"]` (invalidating `["audit-log"]` refreshes both). Phase 5: `["platform-finance"]` (payments, settlements, report) and `["gym-finance"]` (income, expenses, outstanding, ledger, report, invoice, receipt). Phase 6: `["message-templates"]`, `["communications","analytics",from,to]`, `["gym-communications","messages"]`, `["gym-communications","automations"]`.
- After mutations, invalidate affected queries (e.g. activate gym invalidates `["gyms","pending"]` and `["dashboard"]`; plan create/update invalidates `["plans"]`; trial and plan request invalidate `["subscriptions","me"]`; mark paid invalidates `["subscriptions"]` and `["platform-finance"]`; member create, edit, leave, restore, and every membership action invalidate `["members"]`; product create, edit, and activation invalidate `["membership-products"]`; a refund, a failed charge, or a settlement invalidates `["platform-finance"]`; an expense invalidates `["gym-finance"]`; a template create or edit invalidates `["message-templates"]`; a sent message, a reminder run, or an automation change invalidates `["gym-communications","messages"]`). Never reload the page.
- Member search is sent as `q` on `GET /members` after trim. The members page also stores it beside `status`, so a refresh and the finance "View member" link keep it. Changing status must not drop `q`.
- The admin dashboard date range drives `GET /dashboard/activity` and the audit preview. Account, gym, and subscription cards stay the current `GET /dashboard` snapshot.
- No secrets in the frontend. `NEXT_PUBLIC_*` is public.

## Forms
- React Hook Form + Zod + shadcn for all forms. No many-`useState` forms.
- Zod gives friendly frontend validation. The backend stays authoritative, and its validation errors must be displayed.
- Form components live in `features/<name>/components/`, their Zod schemas in `features/<name>/schemas/`. Pages only compose them.
- Split complex forms into logical sections inside one file. Don't make a component per input.

## UI
- shadcn is the foundation (Button, Input, Label, Card, Dialog, Sheet, Table, Badge, Select, Skeleton, Alert). Don't rebuild what it provides. Use custom Tailwind for product-specific UI (KPIs, status visualization, permission matrix).
- Use semantic tokens (`bg-background`, `text-muted-foreground`, `border-border`, `bg-card`), not hardcoded colors.
- Every API-driven view needs loading (Skeleton), error (meaningful message + Retry), and empty states ("No users found.").
- Toasts for meaningful mutation feedback only. Confirmation dialogs for important actions (e.g. Activate Gym).
- Responsive on desktop, tablet, and mobile. Sidebar collapses to a Sheet on small screens.
- Accessible: semantic HTML, labeled inputs, keyboard-accessible controls. No `div onClick`.
- Tables: start with plain shadcn Table. Add pagination, sorting, and filtering only when required.
- Server Components by default. `"use client"` only when needed (state, handlers, RHF, TanStack hooks, browser APIs).
- Pages handle route composition, loading/error states, and layout. They don't hold large UI implementations.

## Domain rules
- Gym status flow is only `setup_in_progress -> pending -> active`. Never imply any backward transition.
- From `pending` on, the owner can't edit setup. Disable editing, hide edit actions, show current values and approval status.
- Permissions (Phase 1): owner `create_gym`, `manage_owner_profile`, `manage_gym_setup`. Admin `view_dashboard`, `manage_users`, `manage_roles`, `review_gyms`. Use a reusable helper (`can("manage_roles")`), not scattered checks.
- Permissions (Phase 2): owner `view_plans`, `manage_gym_subscription`. Admin `manage_plans`, `manage_subscriptions`. Super_Admin has `view_plans` disabled by default, so admin UI reads `GET /plans/all`, never `GET /plans`.
- Permissions (Phase 3): owner `manage_members`, enabled on Gym_Owner and disabled on Super_Admin by default. It is not locked on any role.
- Permissions (Phase 4): owner `manage_staff`, enabled on Gym_Owner and disabled on Super_Admin and Gym_Staff by default. It is not locked. Staff member screens use the three flags on `staff`, not `manage_members`.
- Permissions (Phase 5): admin `manage_platform_finance`, owner `manage_gym_finance`.
- Permissions (Phase 6): admin `manage_message_templates`, owner `manage_communications`.
- Locked on Super_Admin (shown as Locked in the permission table): `view_dashboard`, `manage_users`, `manage_roles`, `review_gyms`, `manage_plans`, `manage_subscriptions`, `manage_platform_finance`, `manage_message_templates`.
- Frontend permission checks are UX only. The backend is the security boundary.
- Navigation is permission-aware. Owner: Dashboard, Profile, Subscription, Members, Membership products. Admin: Dashboard, Users, Roles, Pending Gyms, Plans, Subscriptions. Phase 4: a Gym_Owner with `manage_staff` also sees Staff and Audit log, and those links need an active gym when the status is known. A Super_Admin with `manage_roles` also sees Role templates and Audit log. A staff account sees only Members and Membership products, and only when view, create, or manage is on. Phase 5 and 6: Finance and Communications show for the owner only while the gym is `active`.
- Owner gym page is `/owner/gym`, backed by `/gyms/me`. Owner subscription page is `/owner/subscription`, backed by `/subscriptions/me`. Owner member page is `/owner/members`, backed by `/members`. Owner membership products page is `/owner/membership-products`, backed by `/membership-products`. Admin pages are `/admin/plans` and `/admin/subscriptions`. Use dynamic routes only when the backend needs an ID.

### Plans and subscriptions (Phase 2)
- Subscription status is `trialing | pending_payment | active | expired`. `expired` is computed by the backend on read. Never compute or store status in the frontend.
- Prices are whole paise in INR (`priceMonthlyPaise`). Format with `en-IN` currency formatting. Admin forms take rupees and convert to paise.
- Limits are `maxMembers`, `maxStaff`, `maxBranches`. `null` means unlimited and is shown as "Unlimited". Limits and feature flags are display-only; nothing in the UI enforces them.
- Feature flags have no fixed list. Display surfaces show a readable label made from the snake_case key (`advanced_reports` → "Advanced reports", via `humanizeFlag` in `lib/format.ts`). The admin plan form shows and edits the raw keys.
- Payment text, used in the owner's pending-request message and the "Request plan" confirmation: "The platform team will contact you to collect payment." Don't promise anything else about payment.
- A subscription shows its own snapshot values, not the plan's current values. A pending request shows its plan's current values.
- Plan selection (trial or request) only for an `active` gym. Each gym gets one trial ever. A gym has at most one pending request; requesting again switches it.
- Plans are never deleted. Deactivating hides a plan from owners; existing subscriptions keep working.
- A trial can't be marked paid. Admin actions: "Mark paid" on `pending_payment`, "Renew" on `active`. No action on `trialing` or `expired` rows.
- Mark paid, trial start, plan request, and plan deactivation each use a confirmation dialog.
- Subscriptions never change gym status. Don't imply they do.

## Simplicity
- Prefer the simplest implementation that satisfies the requirement. No generic CRUD/form/table factories, service/repository layers, or extra providers.
- Duplication beats premature abstraction. Extract at three or more real repetitions, and only if it's clearer.
- Split components by responsibility, not line count.
- Shared components only with real reuse (PageHeader, EmptyState, ConfirmDialog, StatusBadge, LoadingState), in `components/`. Domain UI stays in its feature's `components/`.
- Custom hooks only for meaningful reusable behavior: data hooks in a feature's `api/*.hooks.ts`, session hooks in `lib/session/` (`useCurrentUser`, `usePermissions`), generic hooks in `hooks/` (`use-retry-cooldown`).
- App-wide constants in `constants/` (`permissions.ts`, `routes.ts`, `navigation.ts`). Constants used by one feature go in its `constants.ts`.
- Before creating a file or adding a dependency, check that nothing existing solves it.
- Keep changes focused. No unrelated refactors.

## Hygiene
- Don't commit `node_modules/`, `.next/`, `*.tsbuildinfo`, `.env*`.
- pnpm only. No `package-lock.json`.
- Don't hand-edit generated files (`next-env.d.ts`, `tsconfig.tsbuildinfo`).
- Tests only when requested, using the existing stack. Prioritize auth, permission logic, form validation, and state transitions.
- `pnpm test` runs two Vitest projects. `**/*.test.ts` stays on the node project for pure logic. `**/*.test.tsx` runs on jsdom for the few screens that cannot be tested as plain functions. Keep testable logic in plain `.ts` files next to the components that use it.

## Definition of done
TypeScript and ESLint pass. API paths, request bodies, and response handling match the contract. Loading, error, and empty states exist. Permissions are respected. Layout works on mobile. Form validation and success feedback work. No debug logs, unused files, new dependencies, or unrelated changes.

## Principle
The frontend stays thin. The backend owns auth, authorization, permissions, business rules, state transitions, and data integrity. Don't duplicate backend business logic in the frontend.
