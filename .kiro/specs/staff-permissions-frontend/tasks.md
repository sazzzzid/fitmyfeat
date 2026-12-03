# Implementation Plan

## Overview

Phase 4 of the Shark frontend is staff accounts, role templates, and an audit log. The backend is already implemented. This list is only the frontend.

Source of truth, in this order:

- `fitmyfeat-backend/src/modules/staff/` (controllers, `staff-values.ts`, `staff.service.ts`)
- `fitmyfeat-backend/.kiro/specs/staff-permissions/` (`requirements.md`, `design.md`)
- §65 of `fitmyfeat-backend/AI_RULES.md`

Do not follow Phase 1–3 notes that still list staff as out of scope. Do not invent endpoints, fields, screens, or a second sign-in.

No new package. The only new UI primitive is a Switch on the `@base-ui/react/switch` that is already installed.

## Backend contract

There is still one sign-in: `POST /auth/sign-in` with `{ email, password }` returns `{ accessToken }`. Public registration still creates a Gym_Owner only.

`GET /auth/me` returns `id`, `email`, `role`, and `permissions` (enabled platform permissions only). When the account is a staff member it also returns:

```json
"staff": {
  "gymId": "...",
  "title": "trainer",
  "template": "Staff",
  "view": true,
  "create": false,
  "manage": false,
  "disabled": false
}
```

Accounts that are not staff omit `staff`. A Gym_Owner is not a staff member.

Errors stay `{ statusCode, message }`. Show `message`. 401 means signed out. 403 means signed in but not allowed.

| Endpoint | Permission | Success |
| --- | --- | --- |
| `GET /role-templates` | `manage_roles` | 200 `{ templates }` in Owner, Manager, Staff order |
| `PATCH /role-templates/:name` | `manage_roles` | 200 the template. Body is one or more of `view`, `create`, `manage` |
| `GET /staff` | `manage_staff` | 200 `{ staff }`, oldest first, including disabled |
| `POST /staff` | `manage_staff` | 201 `Staff` |
| `PATCH /staff/:id` | `manage_staff` | 200 `Staff` |
| `POST /staff/:id/disable` | `manage_staff` | 200 `Staff` |
| `POST /staff/:id/enable` | `manage_staff` | 200 `Staff` |
| `GET /audit-log?scope=platform` | `manage_roles` | 200 `{ entries }`, newest first, template rows only |
| `GET /audit-log?scope=gym` | `manage_staff`, active gym | 200 `{ entries }`, newest first, this gym's staff rows only |

Template: `{ name, view, create, manage }`. Names are only `Owner`, `Manager`, `Staff`. No create, rename, or delete.

Staff:

```json
{
  "id": "uuid",
  "email": "ria@gym.test",
  "fullName": "Ria Sen",
  "title": "trainer",
  "template": "Staff",
  "view": true,
  "create": false,
  "manage": false,
  "disabled": false,
  "createdAt": "2026-11-22T10:00:00.000Z"
}
```

No password and no password hash on any staff response.

Create body: `email`, `password` (1 to 128 characters), `fullName` (1 to 100 characters, not only space, tab, CR, or LF, stored exactly), `title` (`trainer` | `reception` | `accountant`), `template` (`Owner` | `Manager` | `Staff`). The flags are copied from the template at that moment. The title grants nothing.

Update body: at least one of `fullName`, `title`, `template`, `view`, `create`, `manage`, `password`. Sending `template` together with any flag is 400. Omitted fields stay as they are. `{ template }` recopies that template's current flags. Flags without `template` change those flags and leave the template name. `{ password }` sets a new password and the response still has none.

Seeded template flags, until an admin changes them: Owner has all three, Manager has view and create, Staff has view only. Editing a template does not change staff already created.

`disabled: true` means they cannot sign in. There is no delete. Disabled people do not use a `maxStaff` seat. Enabling can hit the limit. The frontend does not count seats.

Audit entry: `id`, `action`, `actorEmail`, `targetType`, `targetId`, `detail`, `createdAt`. Actions: `staff_created`, `staff_updated`, `staff_disabled`, `staff_enabled`, `template_updated`. Target types: `staff`, `role_template`. No edit or delete of a row.

`detail` shapes:

- `template_updated`: `{ name, before: { view, create, manage }, after: { view, create, manage } }`
- `staff_created`: `{ email, fullName, title, template, view, create, manage }`
- `staff_updated`: `{ before, after, passwordChanged?: true }`. `before` and `after` contain only the fields that changed. A password is never included.
- `staff_disabled` and `staff_enabled`: `{ email, fullName }`

Show these messages as returned:

| Condition | Status | Message |
| --- | --- | --- |
| Staff body empty, mixed template and flags, or a value that fails the rules above | 400 | `Staff values are not valid` |
| Template body empty or a value that is not a boolean | 400 | `Role template values are not valid` |
| `scope` missing or not `platform` or `gym` | 400 | `Audit log scope is not valid` |
| Template name is not one of the three | 404 | `Role template was not found` |
| Caller has no gym | 404 | `Gym was not found` |
| Staff id is not in the caller's gym | 404 | `Staff member was not found` |
| Gym is not `active` | 409 | `Staff management requires an active gym` |
| `maxStaff` is full on create or enable | 409 | `Staff limit reached` |
| Email already used | 409 | `Email_Address is already used` |
| Disable when already disabled | 409 | `Staff member is already disabled` |
| Enable when not disabled | 409 | `Staff member is not disabled` |
| Correct password, disabled account | 403 | `Staff account is disabled` |
| Wrong password, including a disabled account | 401 | `Email_Address and password do not match a User_Account` |
| Staff flag is off, or a staff caller hits any other protected route | 403 | `Permission is disabled` |
| Role change of an account that is staff | 409 | `Staff role cannot be changed` |
| Role assignment to `Gym_Staff` | 400 | `Role assignment is not valid` |

Sign-in does not check the three flags. A staff member with all flags off can still sign in.

Member routes for a staff caller, and only those routes:

| Flag | Routes |
| --- | --- |
| `view` | `GET /members`, `GET /membership-products` |
| `create` | `POST /members`, `POST /membership-products`, `POST /members/:id/membership` |
| `manage` | `PATCH /members/:id`, leave, restore, `PATCH /membership-products/:id`, renew, switch, freeze, unfreeze |

The flags are independent. Create does not include view. Manage does not include view or create. A Gym_Owner with `manage_members` keeps every current member screen. Ignore the flags for anyone who is not staff.

`manage_staff` is enabled on Gym_Owner and disabled on Super_Admin and Gym_Staff by default. It is not locked on Super_Admin. The existing locks stay as they are.

## Decisions

- D1. Phase 4 is recorded in `.kiro/steering/frontend-rules.md` (task 1). Staff leaves the out-of-scope list. Attendance, QR, branches, payroll, shifts, notifications, invite email, password reset, delete, and a Super Admin list of one gym's staff stay out.
- D2. Add `manage_staff` after `manage_members`. Add `ROLES.GYM_STAFF = "Gym_Staff"`. Do not add `manage_staff` to `LOCKED_SUPER_ADMIN_PERMISSIONS`.
- D3. `CurrentUser.staff` is optional. Absent means not a staff member. The staff shell is chosen by the presence of `staff`, not by scanning `permissions`. A platform permission on a staff account does not show dashboard, users, roles, plans, subscriptions, gym setup, or owner profile.
- D4. No staff sign-up and no second login page. The login form already shows `message` and does not call `startSession` when sign-in throws. Leave that path alone. A 403 `Staff account is disabled` during sign-in stays on the form. Do not send that response to the disabled screen, because no session was issued.
- D5. Two cases clear an existing session and open `/staff-disabled`, which sits outside the dashboard layout and does not call the API. One: `/auth/me` has `staff.disabled === true`. Two: a later response is 403 with message `Staff account is disabled` while a token is present. The 401 interceptor is unchanged. The new 403 branch runs only when a token is present. Do not `clearSession()` inside the dashboard and then let its "signed out" effect send the user to `/login`. Assign `/staff-disabled` in the same step as clearing the token, the way the 401 interceptor assigns `/login`.
- D6. `homePath` checks `staff` before any role or permission. Disabled, or all three flags false: `null`. Otherwise `/owner/members`. The home page, when `staff.disabled` is true, uses the D5 redirect instead of the "No access yet" copy. A non-staff user with only `manage_staff` falls through the existing checks to `/owner/staff`.
- D7. Staff navigation is Members and Membership products, and only when at least one flag is true. Owner links Staff and Audit log require `manage_staff` and a known `active` gym. The dashboard layout reads `GET /gyms/me` with the existing `["gym","me"]` key only when the user has `manage_gym_setup` and has no `staff`. While that request is loading or has failed, hide those two links. A `manage_staff` user who cannot read the gym still sees the links. Admin links Role templates and Audit log require `manage_roles`.
- D8. Staff and gym-audit pages use a gate with the same shape as `MembersGate`. When the user has `manage_gym_setup` and the gym is not `active`, show "Staff management is available after your gym is approved." and do not call `/staff` or `/audit-log`. When the user cannot read the gym, call the API and show its message, including `Staff management requires an active gym`.
- D9. The template page lists the three templates in the order returned. Each has View, Create, and Manage switches. Save sends only the booleans that differ from the loaded row. If nothing differs, do not call `PATCH`. There is no create, rename, or delete. The page says: "New staff copy these flags. People already added keep their own flags until you apply a template again."
- D10. Switches live in `components/ui/switch.tsx`, built on `@base-ui/react/switch`. No new dependency. The checked state uses the same primary token as Checkbox. No glow, and no second use of Switch outside template flags and staff access.
- D11. The staff table shows name, email, title, template, View, Create, Manage, and status, in the API order. Flags are the words On and Off. Status uses `StatusText`: Active or Disabled. No password column. Empty title: "No staff yet." Empty description: "Add someone who can sign in, then give them the password." Row actions are Edit, plus Disable or Enable. Never both, and never Delete.
- D12. Create sends `email`, `password`, `fullName`, `title`, and `template`. It never sends a flag. Password is 1 to 128 characters and is not trimmed. Email is trimmed the way the backend trims leading and trailing space, tab, CR, and LF. `fullName` is not trimmed. The dialog says: "Give this password to them. Shark does not email it."
- D13. An edit has four separate actions. No action sends `template` together with a flag.
  - Save details: only `fullName` or `title` that changed.
  - Apply template: `{ template }` only. The dialog says: "This replaces their view, create, and manage flags with the template's current flags."
  - Save access: only flags that changed.
  - Set password: `{ password }` only. The dialog says: "Give them the new password. It is not shown again."
- D14. Disable confirms: "They cannot sign in. This does not delete them, and they stop using a staff seat." Enable confirms: "They can sign in again. This uses a staff seat." `Staff limit reached` stays in the dialog. Do not count seats, do not read entitlements, and do not offer delete as a workaround.
- D15. Title labels are Trainer, Reception, and Accountant. The values sent are `trainer`, `reception`, and `accountant`. Template names are shown as returned: Owner, Manager, Staff.
- D16. Member capabilities come from one helper. When `staff` is present, use those three flags. Otherwise all three are true when `manage_members` is on, and all three are false when it is off. `membershipActions` stays the membership matrix. A second helper removes `assign` without create, and removes renew, switch, freeze, unfreeze, leave, and restore without manage. Edit needs manage. New product, and product edit, activate, and deactivate, follow create and manage. List requests run only when view is on. When view is off, do not call `GET /members` or `GET /membership-products`. If create is on, keep the add button and say "Viewing is turned off for this account." If only manage is on, say that and show no row actions. There is no member-by-id route, so do not add a lookup field.
- D17. Audit tables are read-only. One component takes `scope: "platform" | "gym"`. Columns are when, action, actor, and detail. Time uses a new `formatDateTime` (`en-IN`, medium date, short time). Action labels: Staff created, Staff updated, Staff disabled, Staff enabled, Template updated. `formatAuditDetail` never prints a value under `password` or `passwordHash`. `passwordChanged: true` adds "Password changed". A template row mentions only flags whose before and after differ. Unknown detail keys are skipped.
- D18. `GET /users` may include a staff email and the role `Gym_Staff`. That table is not a gym staff directory. Hide Change role when the role is `Gym_Staff`. Omit `Gym_Staff` from the role select. Only staff creation assigns that role. If a request is still sent, show `Staff role cannot be changed` or `Role assignment is not valid`.
- D19. Query keys: `["role-templates"]`, `["staff"]`, `["audit-log", "platform"]`, `["audit-log", "gym"]`. A template save invalidates `["role-templates"]` and the `["audit-log"]` prefix. Staff create, update, disable, and enable invalidate `["staff"]` and the `["audit-log"]` prefix.
- D20. Frontend checks are UX only. The backend remains the security boundary. Do not hide a staff limit by disabling Create from a count.

## Testing

`pnpm test` runs Vitest on `**/*.test.ts` in the node environment, for pure logic only. No component tests. Each task also passes `pnpm exec tsc --noEmit` and `pnpm lint`.

## Tasks

- [x] 1. Record the contract
  - [x] 1.1 In `.kiro/steering/frontend-rules.md`, add a Phase 4 section: source `fitmyfeat-backend/.kiro/specs/staff-permissions/` and §65; permission `manage_staff` (not locked); role `Gym_Staff`; routes `/admin/role-templates`, `/admin/audit-log`, `/owner/staff`, `/owner/audit-log`, `/staff-disabled`; API names `getRoleTemplates`, `updateRoleTemplate`, `getStaff`, `createStaff`, `updateStaff`, `disableStaff`, `enableStaff`, `getAuditLog`; query keys from D19.
  - [x] 1.2 State the staff shell: `staff` on `/auth/me` selects it; the three flags gate member screens; the owner ignores the flags; a disabled staff session is cleared and sent to `/staff-disabled`; sign-in 403 stays on the login form.
  - [x] 1.3 Remove staff from the out-of-scope list. Leave attendance, QR, branches, payroll, invite email, password reset, delete, and a Super Admin gym-staff list out of scope.
  - [x] 1.4 Navigation line: owner gains Staff and Audit log when `manage_staff` and the gym is active; admin gains Role templates and Audit log when `manage_roles`; staff see only the member links their flags allow.

- [x] 2. Types, constants, and API
  - [x] 2.1 `constants/permissions.ts`: `ROLES.GYM_STAFF`, `PERMISSIONS.MANAGE_STAFF` after `MANAGE_MEMBERS`. Not locked.
  - [x] 2.2 `constants/routes.ts`: `adminRoleTemplates`, `adminAuditLog`, `ownerStaff`, `ownerAuditLog`, `staffDisabled`.
  - [x] 2.3 `types/auth.ts`: optional `staff` with `gymId`, `title`, `template`, `view`, `create`, `manage`, `disabled`. Title and template are the unions in the contract.
  - [x] 2.4 `types/staff.ts`: `RoleTemplate`, `StaffMember`, `StaffTitle`, `RoleTemplateName`, `CreateStaffRequest`, `UpdateStaffRequest`, `UpdateTemplateRequest`. `UpdateStaffRequest` fields are all optional. Do not add a password field to `StaffMember`.
  - [x] 2.5 `types/audit-log.ts`: `AuditScope = "platform" | "gym"`, `AuditAction`, `AuditTargetType`, `AuditEntry` with `detail: unknown`.
  - [x] 2.6 `lib/api/staff.ts`: `getRoleTemplates`, `updateRoleTemplate(name, body)`, `getStaff`, `createStaff`, `updateStaff(id, body)`, `disableStaff(id)`, `enableStaff(id)`. Paths match the contract. `updateRoleTemplate` and `updateStaff` send the body they are given and do not fill in missing flags.
  - [x] 2.7 `lib/api/audit-log.ts`: `getAuditLog(scope)` calls `GET /audit-log?scope=`.
  - [x] 2.8 Query keys from D19. `auditLog` is the `["audit-log"]` prefix. `auditLogList(scope)` is the scoped key.

- [x] 3. Session, disabled account, and navigation
  - [x] 3.1 `lib/auth/session.ts`: `homePath` follows D6. Add `isStaffDisabled(user)` which is true only when `staff?.disabled === true`.
  - [x] 3.2 `lib/api/client.ts`: on 403 `Staff account is disabled`, and only when `getToken()` is set, clear the session and assign `ROUTES.staffDisabled` unless that is already the path. Do this before rejecting. Sign-in has no token, so the login form still receives the error.
  - [x] 3.3 `app/(dashboard)/layout.tsx`: when the loaded user is staff-disabled, assign `ROUTES.staffDisabled` and clear the session in that same step. Do not render children first. The existing signed-out redirect must not win that race (D5).
  - [x] 3.4 `app/staff-disabled/page.tsx`: "Staff account is disabled." and a link to sign in. No API call. It does not use the dashboard layout.
  - [x] 3.5 `app/page.tsx`: a signed-in disabled staff user takes the D5 path instead of "No access yet".
  - [x] 3.6 `constants/navigation.ts` grows the two admin items (Role templates, Audit log) and the two owner items (Staff, Audit log). Labels are those words. A pure `navigationFor` in `lib/auth/navigation.ts` applies D7: staff shell, active-gym filter, and the unknown-gym case. `AppSidebar`, `MobileSidebar`, and the layout pass the user and gym status into it. The sidebar does not start its own gym request.
  - [x] 3.7 The layout fetches `getMyGym` only for a non-staff user with `manage_gym_setup`, through `queryKeys.gym`.
  - [x] 3.8 Tests in `lib/auth/session.test.ts` and `lib/auth/navigation.test.ts`:
    - Staff with view, with only create, and with only manage go to `/owner/members`.
    - Staff with all flags false, and disabled staff, return `null` from `homePath`.
    - Staff with `view_dashboard` in `permissions` still do not go to `/admin`.
    - A non-staff user with only `manage_staff` goes to `/owner/staff`.
    - Existing Phase 1–3 `homePath` cases stay.
    - Staff nav is only the member links, and only when a flag is on.
    - Owner Staff and Audit log are hidden while the gym is `pending`, `setup_in_progress`, loading, or failed, and shown when it is `active`.
    - They are shown when the gym status is unknown and `manage_staff` is on.
    - Admin template and audit links need `manage_roles`.

- [x] 4. Role templates
  - [x] 4.1 `components/ui/switch.tsx` per D10.
  - [x] 4.2 `components/admin/template-changes.ts`: `changedFlags(current, next)` returns only `view`, `create`, or `manage` whose boolean differs. An equal pair returns `{}`.
  - [x] 4.3 `components/admin/role-templates-table.tsx`: load `getRoleTemplates`, render one row per template, three switches, one Save per row. Save is disabled when `changedFlags` is empty or a save is in flight. Success toast "Template updated." Invalidate D19. Backend errors stay on the page, including `Role template values are not valid` and `Role template was not found`. Loading, error, and retry use `QueryResult`. Empty is not a designed state; if `templates` is empty, use "No role templates found."
  - [x] 4.4 `app/(dashboard)/admin/role-templates/page.tsx` composes `PageHeader` and the table. Title "Role templates". Description is the D9 sentence. The page does not call `PATCH`.
  - [x] 4.5 Tests: no change returns an empty object; changing only manage returns `{ manage }` and omits the other keys; changing view and create returns both and omits manage.

- [x] 5. Staff list, create, edit, disable, enable
  - [x] 5.1 `components/owner/staff-form-schema.ts`:
    - `STAFF_TITLES`, `ROLE_TEMPLATE_NAMES`, and `staffTitleLabel`.
    - Create schema from D12. `toCreateRequest` returns the five create fields and has no flag key.
    - `toDetailsPatch`, `toTemplatePatch`, `toFlagsPatch`, `toPasswordPatch` from D13. `toFlagsPatch` and `toTemplatePatch` cannot be combined by either function. A patch with no change is `null`.
  - [x] 5.2 `components/owner/staff-form.tsx` and `staff-dialog.tsx`: create mode is one form (email, password, full name, title, template) with the D12 sentence. Edit mode is the four D13 actions, not one submit. Backend errors stay in the dialog. Toasts: "Staff added.", "Staff updated.", "Template applied.", "Access updated.", "Password updated."
  - [x] 5.3 `components/owner/staff-table.tsx`: the D11 columns and row actions. Disable and enable open confirm dialogs with the D14 copy. Toasts: "Staff disabled." and "Staff enabled." Invalidate `["staff"]` and `["audit-log"]` after every staff mutation. Loading, error, retry, and the D11 empty state.
  - [x] 5.4 `components/owner/staff-gate.tsx` per D8, used by the staff page and the gym audit page.
  - [x] 5.5 `app/(dashboard)/owner/staff/page.tsx`: header "Staff", description "People who can sign in to this gym.", primary action "Add staff", then the gate and the table. The page composes the dialogs. It does not build the request body.
  - [x] 5.6 Tests in `staff-form-schema.test.ts`:
    - Create omits flags. A whitespace-only name fails. A 101-character name fails. `" Ria "` is accepted and is not trimmed. Password `""` fails and a 128-character password passes. A 129-character password fails.
    - `toFlagsPatch` after flipping view returns `{ view: false }` and no `template`.
    - `toTemplatePatch` returns `{ template: "Manager" }` and no flags.
    - `toPasswordPatch` returns only `{ password }`.
    - `toDetailsPatch` returns only the changed name or title, or `null` when both match.
    - Title labels: trainer, reception, accountant.

- [x] 6. Audit log
  - [x] 6.1 `lib/format.ts`: `formatDateTime`.
  - [x] 6.2 `components/admin/audit-detail.ts`: `auditActionLabel` and `formatAuditDetail` per D17. Flag words are On and Off. Titles use `staffTitleLabel`.
  - [x] 6.3 `components/admin/audit-log-table.tsx`: props `{ scope: AuditScope }`. Read-only. Empty: "No audit entries yet." Loading, error, and retry. No filters, because the contract has no other query.
  - [x] 6.4 `app/(dashboard)/admin/audit-log/page.tsx` uses `scope="platform"`. Title "Audit log". Description "Template changes."
  - [x] 6.5 `app/(dashboard)/owner/audit-log/page.tsx` uses the staff gate and `scope="gym"`. Title "Audit log". Description "Staff changes for this gym."
  - [x] 6.6 Tests:
    - `formatDateTime` formats a fixed ISO timestamp with the `en-IN` medium date and short time. Pin the timezone with the `timeZone` option `UTC` inside the test expectation only if the formatter itself takes no zone; the helper uses the runtime zone, so assert the locale parts rather than a single golden string, or pass a formatter clock. The simplest check: the result contains the year and is not the date-only `formatDate` value for an instant whose local time is not midnight.
    - Template detail where only manage differs: the text names the template and manage, and does not claim view or create changed.
    - Staff updated with `passwordChanged: true` and a `before`/`after` name: the text includes the name change and "Password changed", and does not contain the word under a password key. Feed a hostile `detail.password` and `detail.passwordHash` and assert neither value appears.
    - Disabled detail prints email and full name.
    - Unknown action still returns a non-empty string and does not throw.

- [x] 7. What staff can do with members
  - [x] 7.1 `components/owner/member-capabilities.ts`: `memberCapabilities(user)` and `visibleMembershipActions(actions, capabilities)` per D16. Edit is not part of `membershipActions`; `canEditMember` is manage.
  - [x] 7.2 `members-view.tsx` and the products page take capabilities from `useCurrentUser`. Hide Add member and New product without create. Hide the status filter, search, and both list queries without view. When view is off and create is on, show the D16 sentence and the add button. When only manage is on, show the sentence and no actions.
  - [x] 7.3 `members-table.tsx` receives the visible row actions and `canEdit`. It does not start `getMembers` when view is off (the parent does not mount it).
  - [x] 7.4 `products-list.tsx` hides Edit, Activate, and Deactivate without manage. It does not call `getMembershipProducts` or `updateMembershipProduct` when the matching flag is off. The parent does not mount the list without view.
  - [x] 7.5 An owner with `manage_members` and no `staff` object keeps today's buttons. A staff member with view only sees the lists and no Add, Edit, Assign, Renew, Switch, Freeze, Unfreeze, Mark left, Restore, or product writes.
  - [x] 7.6 Tests: owner with `manage_members` gets all three capabilities; owner without it gets none; staff flags are copied independently; `visibleMembershipActions` drops `assign` when create is false and drops `renew` when manage is false; a view-only staff member keeps an empty action list for an active membership; create-only keeps `assign` and drops `leave`.

- [x] 8. Users and roles already on screen
  - [x] 8.1 `components/admin/assignable-roles.ts`: `canChangeUserRole(role)` is false for `Gym_Staff`. `assignableRoleNames(names)` removes `Gym_Staff` and keeps every other name, including custom roles.
  - [x] 8.2 `users-table.tsx` does not render Change role for a `Gym_Staff` row. `user-role-dialog.tsx` lists `assignableRoleNames` only. The users table still shows the email and the role text.
  - [x] 8.3 The roles permission table picks up `manage_staff` from `PERMISSION_LIST` with no other change. It is not Locked on Super_Admin.
  - [x] 8.4 Tests: `Gym_Staff` is not assignable and cannot be changed; `Gym_Owner`, `Super_Admin`, and `Front_Desk` stay assignable.

- [x] 9. Final checks
  - [x] 9.1 `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build` pass. No unused files, imports, or debug logs. No password is rendered from a staff or audit response.
  - [ ] 9.2 Manual check against the current backend:
    - Roles lists `manage_staff`. It is not Locked on Super_Admin. Disabling it on Gym_Owner hides Staff and the gym audit log.
    - Role templates show Owner, Manager, and Staff. Changing Manager's manage flag saves only that boolean. A staff member created earlier keeps the old flags. Applying Manager again updates that person.
    - Create a trainer with the Staff template. The row shows view on, create off, manage off. The response and the table have no password.
    - Sign in as that person. The nav is Members and Membership products. Lists load. Add, Edit, Assign, Renew, and product writes are absent. Opening `/admin` or `/owner/gym` does not show those screens in the nav.
    - Turn on create only. Add member is shown. The list is not requested. Assign is the only membership action once a list is available again.
    - Turn on manage and turn off view. Renew, switch, freeze, leave, and edit are not offered without a list, and no id lookup appears.
    - Disable the account. Sign-in with the right password shows `Staff account is disabled` and does not enter the app. The wrong password shows the 401 message. An already open session is sent to `/staff-disabled` and the token is cleared.
    - Enable hits `Staff limit reached` when the plan is full. The dialog does not offer delete. Disable removes the seat so a new create can succeed.
    - A non-active gym does not call `/staff`. The owner sees the approval message.
    - Platform audit shows the template change and not the staff change. Gym audit shows the staff change, newest first, and "Password changed" without a password.
    - Users shows the staff email as `Gym_Staff` with no Change role button. `Gym_Staff` is not in the select for anyone else.
  - [ ] 9.3 Mobile: the staff table and both audit tables scroll horizontally, dialogs fit, and the template switches stay on one row per template or wrap without overlapping.

## Out of scope

Attendance, QR check-in, branches, payroll, shifts, notifications, invite email, self-service password reset, deleting a staff member, deleting a template, deleting an audit row, a Super Admin list of one gym's staff, a second login page, a staff sign-up page, seat counting, enforcing `maxBranches` or feature flags, and any change to plans, subscriptions, payments, or gym status.
