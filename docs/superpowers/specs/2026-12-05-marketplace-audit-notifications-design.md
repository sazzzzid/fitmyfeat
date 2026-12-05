# Marketplace audit and notifications

The lists are tables. Audit detail opens only when asked. The newest 100 audit events stay the whole list. There is no cursor and no paging. Events stay read-only.

## Audit

Routes: `/owner/marketplace/audit` and `/admin/marketplace/audit`. Screen copy stays. The staff empty state stays.

Columns are When, Action, Entity, and Actor. The admin table adds Gym after Actor. Entity is `{entityType} · {entityId}`, or `{entityType} · No entity id` when the id is missing. Gym is the gym id, or "None" when it is missing.

**Details** opens a dialog titled with the action. The dialog shows the reason, then Previous and Next. A missing value still says None. `jsonValueLines` is unchanged. Closing the dialog does not call the API.

Empty, loading, and error stay, including "No audit events."

## Notifications

Routes: `/owner/marketplace/notifications` and `/admin/marketplace/notifications`. Screen copy stays. The staff empty state stays.

Columns are When, Notice, Title, Status, and a last column for Open. Notice is `notificationKindLabel`. Status is Read when `readAt` is set, and Unread otherwise. Unread is medium weight. A `subscription_expiring` row keeps "This is not a message to the member." under the title.

**Open** still marks an unread notification read with the existing owner or admin call, refreshes the list, and goes to `notificationDestination` when that returns a path. A read notification is not marked again. The error stays above the table. The button says Saving while that row is in flight.

Empty, loading, and error stay, including "No notifications."

## Tests

No new pure helper. `pnpm test`, `pnpm exec tsc --noEmit`, and `pnpm lint` pass. There are no component tests.

## Out of scope

Paging, editing or deleting an event, a new endpoint, and any change to how a notification is marked read or where Open goes.
