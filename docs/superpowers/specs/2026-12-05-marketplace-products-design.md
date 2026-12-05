# Marketplace products pages

The gym catalog and the admin review list stay the focus of each page. Create, edit, and images open only when asked. Extra row actions sit in one menu. The FitMyFeat API, status rules, and confirmation dialogs stay as they are.

## Gym catalog

Route: `/owner/marketplace/products`. Screen copy stays: "New products stay in draft. Publish, pause, or archive them. There is no delete."

When `productManagementAllowed` is true, the page shows the restriction list and a **New product** button. The create form is not on the page. The button opens a dialog titled "New product" containing the existing catalog editor, including opening quantity. **Create draft** still calls `createCatalogProduct`. Success closes the dialog, shows the existing "Product saved" toast, and refreshes the list. The next open starts from an empty form. Images are not part of create, because an image upload needs a saved product id.

When product changes are blocked, the button is absent and the page keeps the sentence "Product changes are blocked. The list is read only." The table has no actions column and no image blocks.

The table columns stay Name, SKU, Selling price, Quantity, and Status. Expiry, the expiry warning, and `catalogStatusNote` stay under the name and status as they do now. Empty, loading, and error states stay, including "No products yet." and "Gym was not found".

`catalogActions` is unchanged. A food listing issue still removes Publish, Submit for review, and Resume before the row is laid out. Pause and Archive stay available in that case.

`ownerCatalogRow` in `lib/marketplace/catalog.ts` takes that filtered action list and returns:

- `primary`: the first action that is not `archive`, or null
- `menu`: the remaining actions, in the same order

The row renders `primary` as the default button. It runs the same publish, submit, resume, or pause call as today, including the "Waiting for review." line after submit. While editing is allowed, the row also shows an **Actions** menu. The menu order is Edit, Images, then `menu`. Archive stays last because `catalogActions` already appends it last, and that menu item is destructive. Choosing Archive opens the existing archive dialog and `ARCHIVE_MESSAGE`. Choosing Edit opens the existing edit dialog and save path, including the review-again notice. A product with no status action, such as pending review, suspended, or archived, has no primary button. The menu is still there.

Images opens a dialog titled with the product name and "images". It uses the current upload and remove behavior, the eight-image cap, and the sentence "Uploaded images are saved. This page does not load them back as files." The page does not render an image section per product.

## Admin review

Route: `/admin/marketplace/products`. Screen copy stays: "Review products from every gym. Reinstate returns a product to approved. The gym publishes it again."

The status filter stays, including All statuses. Columns stay Gym, Product, Category, SKU, Price, Quantity, Status, and Actions. The reports section stays under the table. Loading, error, empty ("No products found." and "No product reports."), and "Document request sent." stay.

`adminCatalogRow` in `lib/marketplace/catalog.ts` takes a product status and returns:

| Status | Primary button | Actions menu |
| --- | --- | --- |
| `pending_review` | Approve | Reject, Suspend, Report, Request documents |
| `suspended` | Reinstate | Suspend, Report, Request documents |
| `archived` | none | Report, Request documents |
| every other status | none | Suspend, Report, Request documents |

Each choice opens the existing reason dialog with the current title and description. Approve, Reject, Suspend, and Reinstate still call `reviewAdminCatalogProduct`. Report still calls `reportAdminCatalogProduct`. Request documents still calls `requestCatalogDocuments`. A suspended product can still be suspended again.

## Tests

`ownerCatalogRow` and `adminCatalogRow` are pure and covered by Vitest. `ownerCatalogRow` is given the action list, not a status. Cases:

- Publish then Archive: primary Publish, menu Archive. Submit for review, Pause, and Resume use that same shape.
- Archive alone: primary null, menu Archive.
- An empty list: primary null, menu empty. The food filter still runs before this helper, so a draft that cannot be published is an empty list. A published product with a food issue is still Pause plus Archive, because that filter does not remove Pause.
- Admin rows match the table above, including Suspend on a suspended product and no Suspend on an archived product.

`catalogActions` tests stay valid. `pnpm test`, `pnpm exec tsc --noEmit`, and `pnpm lint` pass. There are no component tests.

## Out of scope

Search, a status filter on the gym catalog, loading saved images back onto the page, delete, pagination, a new endpoint, and any change to request bodies or to who may call these screens.
