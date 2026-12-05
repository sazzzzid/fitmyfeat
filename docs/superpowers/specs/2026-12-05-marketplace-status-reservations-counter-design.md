# Marketplace status, reservations, and counter

The summary or the list stays on the page. Forms open only when asked. The FitMyFeat API, request bodies, and confirmation dialogs stay as they are.

## Marketplace status

Route: `/owner/marketplace`. Screen copy stays: "Whether this gym can sell and manage products. This page cannot change it."

This page has no form. The availability card, the four facts, restrictions, and the conditions list stay on the page, including "All clear" or "N blocked." Loading, error, and "Gym was not found" stay. No dialog is added.

## Product reservations

Route: `/owner/marketplace/reservations`. Screen copy stays: "Quote the advance, then create one reservation for a member. The quote amounts are the amounts due."

The gate sentences stay on the page: activity not allowed, payment profile not active, missing UPI QR, configuration loading and error, and no pickup branch. The Payment reviews and Counter links stay.

**New reservation** is shown only when the quote form is shown today: marketplace activity is allowed and the seller profile is active with a stored QR code. It opens a dialog titled "New reservation" with the existing quote form, including blocked food lines, the quote, terms, and **Create reservation**. Success closes the dialog, shows the existing "Reservation created" toast, and refreshes the open list. The created reservation is not rendered a second time above the list.

**Open reservation** is a button. Its dialog asks for the reservation id and calls `getGymReservation`. Success closes that dialog and opens the details dialog for the returned reservation. A failed lookup keeps the error in the id dialog.

Each open reservation row shows the number, status, product, variant, quantity, due now, due at pickup, and the payment deadline when those values exist. **Mark ready** stays the row button when `reservationDecisions` includes `ready`, and it still calls `markReservationReady`. The payment link and the counter link stay on the row when their helpers return a label. **Actions** contains Details, then Cancel when `reservationDecisions` includes `cancel`. Cancel still calls `cancelGymMarketplaceReservation` with no new confirmation. The row error stays on the row.

Details holds the UPI id and beneficiary, the payment instruction, the business name, return policy, and grievance contact stored on the reservation, the sentence "Taken from this reservation. A later seller profile edit does not change them.", the escalation sentence, and the stored image names. Empty, loading, and error states stay, including "No open reservations."

## Counter

Route: `/owner/marketplace/pickups`. Screen copy stays: "Verified reservations are not picked up yet. Stock decreases only when handover succeeds, and only once."

The Awaiting, Confirmed, and Completed switcher still chooses the list. A row shows the number, status, member, product, balance due, "Balance recorded. Ready to hand over." when `readyForHandover` is true, and Open. Total, advance, and recorded amounts stay on the desk, not the row.

**Find a reservation** opens a dialog titled "Find a reservation" with the existing two fields and the sentence that both must match when both are filled. Matches, "No reservations matched.", and search errors render in that dialog. The search form is not on the page. Closing the dialog drops the search.

The counter desk at `/owner/marketplace/pickups/[reservationId]` keeps the queue and reservations links, the summary, warnings, the three money figures, the balance sentence, Mark ready, Not at the counter, and Cancel reservation. Payments, adjustments, and the receipt stay on the page. When `canRecordBalance` is true, three buttons open the existing forms in dialogs: **Adjust the balance**, **Record a payment**, and **Hand over**. The forms keep their checks, idempotency keys, and success toasts. Success closes that dialog. A stock failure still sets the handover block and leaves the error on the page.

## Tests

No new pure helper. Existing reservation and counter tests stay valid. `pnpm test`, `pnpm exec tsc --noEmit`, and `pnpm lint` pass. There are no component tests.

## Out of scope

A new endpoint, a change to quote, create, cancel, payment, adjustment, or handover bodies, search behavior, who may open these screens, and any redesign of the marketplace status page.
