# Marketplace report

The gym and admin marketplace reports use the finance figure cards. The report stays one server snapshot. There is no date range, chart, export, or transaction list, because the report endpoint does not provide them.

## Gym report

Route: `/owner/marketplace/report`. Screen copy stays: "These counts and amounts come from the server. The sale value is the product total, not the advance plus the balance."

The money row is four finance figures, in this order:

| Label | Value | Line |
| --- | --- | --- |
| Advance verified | `advanceVerifiedPaise` | Deposits already checked. |
| Balance collected | `balanceCollectedPaise` | Recorded at the counter. |
| Outstanding balance | `outstandingBalancePaise` | Still due, not picked up. |
| Product sale value | `saleValuePaise` | Product total, not advance plus balance. |

Counts use the same card: label, number, and the definition that is already on the page. They are grouped:

- Catalog: Products, Active listings, Out of stock.
- Reservations: Pending reservations, Proofs to verify, Ready for pickup, Completed pickups.
- Support: Cancellation requests, Refunds pending, Product requests, Complaints.

`ownerCountHref` is unchanged. A card with a destination is a link and shows Open. A card without one is text. The generated time stays at the bottom: "Generated {time}. An unpaid reservation is not included in the money cards."

## Admin report

Route: `/admin/marketplace/report`. Screen copy stays: "Counts only. This report has no revenue, commission, or tax." The staff empty state stays. There is no money row.

Counts use the same card and these groups:

- Gyms: Enabled gyms, Subscribers.
- Catalog: Active products, Suspended products.
- Reservations: Reservations, Pending verifications, Confirmed, Completed pickups, Cancelled.
- Support: Pending complaints, Product requests.

`adminCountHref` is unchanged. Enabled gyms, subscribers, active products, suspended products, and pending complaints stay links and show Open. The other counts stay text.

## Loading and errors

While the report is loading, the money row and each count group show finance-style placeholders. An error keeps the message and retry. No new field is read from the response.

## Tests

No new pure helper. `pnpm test`, `pnpm exec tsc --noEmit`, and `pnpm lint` pass. There are no component tests.

## Out of scope

A date filter, a chart, an export, a transaction table, a new endpoint, and any change to which count links where.
