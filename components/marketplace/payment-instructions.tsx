"use client";

import { PrivateBlobImage } from "@/features/marketplace/shared";
import { getReservationUpiQr, getSellerQr, sellerKeys } from "@/features/marketplace/seller";
import { queryKeys } from "@/lib/api/query-keys";
import { formatPaise } from "@/lib/format";

export function PaymentInstructions({
  advancePaise,
  upiId,
  beneficiaryName,
  paymentInstruction,
  qr,
  purpose,
}: {
  advancePaise: number;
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
        <p className="text-2xl font-semibold tracking-tight">{formatPaise(advancePaise)}</p>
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
      queryKey={sellerKeys.sellerQr}
      queryFn={getSellerQr}
      alt="Payment QR code"
      missingMessage="UPI QR code is required"
    />
  );
}

export function ReservationQrImage({ reservationId }: { reservationId: string }) {
  return (
    <PrivateBlobImage
      queryKey={queryKeys.reservationUpiQr(reservationId)}
      queryFn={() => getReservationUpiQr(reservationId)}
      alt="Reservation QR code"
      missingMessage="UPI QR code is required"
    />
  );
}
