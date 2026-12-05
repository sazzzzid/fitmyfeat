# Marketplace add-on

The summary stays on the page. Request, catalog edit, and assign open only when asked. The action rules and request bodies stay as they are.

## Gym add-on

Route: `/owner/marketplace/addon`. Screen copy stays.

Status, price, current access, the block sentence, pending payment, and renewal stay on the page. The Marketplace status link stays. **Start trial** stays a button and still calls `startGymMarketplaceAddonTrial` only when `trialAvailable` is true.

**Request add-on** is shown only when `canRequestAddon` is true and a catalog is present. It opens a dialog titled "Request add-on" with the billing interval and the prices. **Request {interval} at {price}** still calls `requestGymMarketplaceAddon`. Success closes the dialog, shows "Marketplace add-on requested", and applies the returned view. A 409 still refetches. The error stays in the dialog.

## Admin catalog

Route: `/admin/marketplace/addon`. Screen copy stays.

A saved catalog shows monthly, quarterly, and yearly prices, trial days, and "Available to new customers" or "Not available to new customers". The sentence "Saving a new price does not change add-ons that were already purchased." stays on the page. **Edit add-on** opens the existing form. Save still calls `updateMarketplaceAddon`. Success closes the dialog and shows "Marketplace add-on saved".

When the catalog is missing, the page says "No marketplace add-on yet." **Create add-on** opens the existing create form and still calls `createMarketplaceAddon`. A conflict stays on the page. Other errors keep the message and retry.

## Gym assignment

Route: `/admin/marketplace/gyms/[gymId]/addon`. Screen copy stays. The gym link, summary, and both history tables stay.

`primaryAdminAddonAction` returns the first of Mark paid, Renew, Reactivate, and Assign that `visibleAdminAddonActions` includes, or null. That action is the button. Its label stays the current one: Mark paid with the interval and price, Renew at the locked price, Reactivate, or Assign. Every other returned action is in **Actions**, in the same order, with the current labels. Revoke is the destructive item.

Assign opens a dialog titled "Assign add-on" with the interval and a reason. It still calls `assignMarketplaceAddon`. The other actions keep the reason dialog. Revoke still uses "Revoke add-on" and "This stops marketplace access. Existing reservations stay and can still be fulfilled." Complimentary keeps its dialog. A 409 still refreshes.

## Tests

`primaryAdminAddonAction` is covered for Mark paid, Renew ahead of Assign, Reactivate, Assign, and a list with none of those. `pnpm test`, `pnpm exec tsc --noEmit`, and `pnpm lint` pass. There are no component tests.

## Out of scope

A new endpoint, a change to who may request or assign, and any change to the history tables.
