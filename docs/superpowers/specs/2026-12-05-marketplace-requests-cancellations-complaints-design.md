# Requests, cancellations, and complaints

The list stays on the page. Creating a record, adding a note, adding an image, and updating an admin complaint status open only when asked. The FitMyFeat API and request bodies stay as they are. The request detail page and the cancellation detail page stay as they are.

## Product requests

Route: `/owner/marketplace/requests`. Screen copy stays: "Record what a member asked for. A request is not an order, a reservation, or a payment." The sentence "A request is not an order. It does not reserve stock or take payment." stays on the page.

**New request** opens a dialog titled "New request" with the existing form. Members load when that dialog is open. A member load error and its retry stay in the dialog. **Record request** still calls `createProductRequest`. Success closes the dialog, shows the existing toast "Request recorded. This is not an order.", and refreshes the list. The next open starts from an empty form. When the response includes possible duplicates, the existing notice stays on the page, with the same sentence and links. The notice is not inside the dialog.

The status filter and the member search stay on the page. They still choose the list. Rows stay: number, status, member, product, brand, quantity, time, the 7-day line, the flagged line, and Open. Empty, loading, and error states stay, including "No product requests."

## Cancellations

Route: `/owner/marketplace/cancellations`. Screen copy stays. The sentence "Recording a cancellation does not cancel the reservation. Approval does that later, and it does not mark money as refunded." stays on the page.

**New cancellation** opens a dialog titled "New cancellation" with the existing reservation, reason, and note fields. Open reservations load when that dialog is open. A reservation load error and its retry stay in the dialog. **Record cancellation** still calls `createCancellation`. Success closes the dialog, shows the existing toast "Cancellation requested. The reservation is still open.", and refreshes the list.

The status filter stays on the page. Rows stay: number, status, reason, time, the 7-day line, the refund line, and Open. Empty, loading, and error states stay, including "No cancellations."

## Complaints

Owner route: `/owner/marketplace/complaints`. Admin route: `/admin/marketplace/complaints`. Screen copy stays on both. The owner sentence "A complaint does not change a reservation or send a message. Status is changed by the platform team." stays on the page. The staff empty state stays.

**New complaint** on the owner page opens a dialog titled "New complaint" with the existing member, optional reservation, category, and description fields. Members and open reservations load when that dialog is open. **Record complaint** still calls `createComplaint`. Success closes the dialog, shows the existing ticket toast, and refreshes the list.

A complaint row, on both pages, keeps the ticket number, status, category, description, clocks, time, the 7-day line, the escalated-status line, and the resolution. The admin row also keeps the gym id.

**Add note** opens a dialog with the existing note field. It still calls `addComplaintNote` or `addAdminComplaintNote`. Success closes the dialog and shows the existing toast. **Add image** on the owner row opens a dialog with the existing file input and the sentence "Up to 3 JPG, PNG, or WebP images, 5 MB each. A fourth image is rejected and the complaint stays." It still calls `uploadComplaintImage`. Success closes the dialog and shows the existing toast. An image or note error stays in its dialog.

**Update status** on an admin row is shown only when `nextComplaintStatuses` returns at least one status. It opens a dialog with the existing next-status field and the resolution field when the selected status is `resolved`. It still calls `updateAdminComplaintStatus`. Success closes the dialog and shows the existing toast. "Resolution notes are required" stays in that dialog.

## Tests

No new pure helper. Existing support tests stay valid. `pnpm test`, `pnpm exec tsc --noEmit`, and `pnpm lint` pass. There are no component tests.

## Out of scope

The request detail page, the cancellation detail page, a new endpoint, a change to create or update bodies, who may open these screens, and hiding a complaint description behind another dialog.
