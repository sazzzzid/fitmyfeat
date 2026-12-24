import { formatRupees } from "@/lib/format";
import { memberContactText } from "@/features/members";
import { formatMarketplaceTime } from "@/features/marketplace/shared";
import {
  collectedByLabel,
  counterKindLabel,
  counterMethodLabel,
  membershipCounterLabel,
} from "@/features/marketplace/pickups/lib/counter";
import type { PickupReceipt } from "@/features/marketplace/pickups/types/marketplace-pickup";

export function CounterReceipt({ receipt }: { receipt: PickupReceipt }) {
  return (
    <section className="max-w-xl space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Receipt</h2>
        <p className="text-sm text-muted-foreground">{receipt.reservationNumber}</p>
      </div>
      <dl className="space-y-2 text-sm">
        <Row label="Picked up" value={formatMarketplaceTime(receipt.pickedUpAt)} />
        <Row label="Member" value={`${receipt.memberName} · ${memberContactText(receipt.memberContact)}`} />
        <Row label="Membership" value={membershipCounterLabel(receipt.membershipStatus)} />
        <Row label="Collected by" value={collectedByLabel(receipt.collectedBy)} />
        <Row label="Product" value={receipt.productSku ? `${receipt.productName} · ${receipt.productSku}` : receipt.productName} />
        <Row label="Quantity" value={String(receipt.quantity)} />
        <Row label="Product total" value={formatRupees(receipt.totalAmount)} />
        <Row label="Advance" value={formatRupees(receipt.advanceAmount)} />
        <Row label="Balance" value={formatRupees(receipt.balanceAmount)} />
        <Row label="Adjustments" value={formatRupees(receipt.adjustmentAmount)} />
        <Row label="Final amount" value={formatRupees(receipt.finalAmount)} />
        {receipt.branchChanged ? <Row label="Branch" value="The member's branch differed. Pickup stayed on the reservation branch." /> : null}
      </dl>
      <ul className="space-y-2">
        {receipt.payments.map((payment) => (
          <li key={payment.id} className="text-sm">
            <p>
              {counterKindLabel(payment.kind)} · {counterMethodLabel(payment.method)} · {formatRupees(payment.amount)}
            </p>
            {payment.note ? <p className="text-muted-foreground">{payment.note}</p> : null}
            <p className="text-muted-foreground">{formatMarketplaceTime(payment.createdAt)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
