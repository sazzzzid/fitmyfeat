"use client";

import { PrivateBlobImage } from "@/features/marketplace/shared";
import { reservationUpiQrQuery, sellerQrQuery } from "@/features/marketplace/seller";
import { formatRupees } from "@/lib/format";

export function PaymentInstructions({
  advanceAmount,
  upiId,
  beneficiaryName,
  paymentInstruction,
  qr,
  purpose,
}: {
  advanceAmount: number;
  upiId: string | null;
  beneficiaryName: string | null;
  paymentInstruction: string | null;
  qr?: React.ReactNode;
  purpose?: string | null;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div>
        <p className="text-sm text-muted-foreground">Payable now</p>
        <p className="text-2xl font-semibold tracking-tight">{formatRupees(advanceAmount)}</p>
      </div>
      <p className="text-sm text-muted-foreground">
        Show this account to the member. Recording what they paid does not mean the money has arrived.
      </p>
      <dl className="space-y-2 text-sm">
        <div>
          <dt className="text-muted-foreground">Beneficiary</dt>
          <dd>{beneficiaryName || "Not stored"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">UPI ID</dt>
          <dd className="font-medium">{upiId || "Not stored"}</dd>
        </div>
      </dl>
      {paymentInstruction ? <p className="text-sm">{paymentInstruction}</p> : null}
      {purpose ? <p className="text-sm">{purpose}</p> : null}
      {qr}
    </div>
  );
}

export function SellerQrImage() {
  return (
    <PrivateBlobImage
      query={sellerQrQuery()}
      alt="Payment QR code"
      missingMessage="UPI QR code is required"
    />
  );
}

export function ReservationQrImage({ reservationId }: { reservationId: string }) {
  return (
    <PrivateBlobImage
      query={reservationUpiQrQuery(reservationId)}
      alt="Reservation QR code"
      missingMessage="UPI QR code is required"
    />
  );
}
