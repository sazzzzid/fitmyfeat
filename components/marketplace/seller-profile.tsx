"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { PrivateImage } from "@/components/marketplace/private-image";
import {
  sellerFormValues,
  sellerProfileBody,
  sellerProfileSchema,
  type SellerProfileValues,
} from "@/components/marketplace/seller-form";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { StatusText } from "@/components/layout/status-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { API_MESSAGES } from "@/constants/api-messages";
import { optimizeImage } from "@/lib/images/optimize";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import {
  activateSellerProfile,
  disableSellerProfile,
  getSellerProfile,
  getSellerQr,
  testSellerQr,
  updateSellerProfile,
  uploadSellerQr,
} from "@/lib/api/marketplace-seller";
import { queryKeys } from "@/lib/api/query-keys";
import {
  PAUSE_UPI_MESSAGE,
  UPI_RETEST_MESSAGE,
  marketplaceImageError,
  qrTestBody,
  readMarketplaceImage,
  sellerStatusLabel,
  shouldWarnUpiRetest,
} from "@/lib/marketplace/seller";
import type { SellerProfile } from "@/types/marketplace-seller";

export function SellerProfileView() {
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: queryKeys.sellerProfile,
    queryFn: getSellerProfile,
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404) && !isStatus(error, 409),
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.sellerProfile });
    await queryClient.invalidateQueries({ queryKey: queryKeys.sellerQr });
  }

  if (profile.isPending) {
    return <LoadingBlock />;
  }
  if (profile.isError && isStatus(profile.error, 404)) {
    return <EmptyBlock title={API_MESSAGES.gymNotFound} description="This account has no gym." />;
  }
  if (profile.isError) {
    return <ErrorBlock message={getErrorMessage(profile.error)} onRetry={() => void profile.refetch()} />;
  }
  if (!profile.data) {
    return null;
  }
  return <SellerProfileScreen profile={profile.data} onSaved={refresh} />;
}

function profileKey(profile: SellerProfile): string {
  return [
    profile.status,
    profile.upiId ?? "",
    profile.qrUploaded,
    profile.qrTested,
    profile.qrTestResult ?? "",
    profile.authorizationRequired,
  ].join(":");
}

function SellerProfileScreen({ profile, onSaved }: { profile: SellerProfile; onSaved: () => Promise<void> }) {
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const authorize = profile.authorizationRequired;

  return (
    <div className="space-y-4">
      {authorize ? (
        <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm" role="status">
          The gym owner changed. Authorize this payment profile before saving.
        </p>
      ) : null}
      {notice ? <p className="text-sm" role="status">{notice}</p> : null}
      <div className={profile.status === "not_configured" ? "" : "grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.85fr)]"}>
        <ProfileCard profile={profile} onEdit={() => setEditing(true)} />
        {profile.status === "not_configured" ? null : (
          <QrSection key={profileKey(profile)} profile={profile} authorize={authorize} onSaved={onSaved} />
        )}
      </div>
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
          </DialogHeader>
          {editing ? (
            <SellerForm
              key={profileKey(profile)}
              profile={profile}
              onSubmit={async (values) => {
                const saved = await updateSellerProfile(sellerProfileBody(values, authorize));
                setNotice(shouldWarnUpiRetest(profile, sellerProfileBody(values, false), saved.status) ? UPI_RETEST_MESSAGE : null);
                toast.add({ title: "Seller profile saved", type: "success" });
                setEditing(false);
                await onSaved();
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProfileCard({ profile, onEdit }: { profile: SellerProfile; onEdit: () => void }) {
  return (
    <section className="rounded-xl border border-border bg-card px-6 py-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-semibold tracking-tight">{shown(profile.sellerDisplayName)}</h2>
            <StatusText
              label={sellerStatusLabel(profile.status)}
              tone={profile.status === "active" ? "success" : profile.status === "disabled" ? "warning" : "muted"}
            />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{shown(profile.businessName)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            UPI reservations {profile.upiReservationsEnabled ? "are enabled" : "are not enabled"}.
          </p>
        </div>
        <Button type="button" onClick={onEdit}>Edit profile</Button>
      </div>
      <dl className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
        <Fact label="Contact" value={profile.contactNumber} />
        <Fact label="Address" value={profile.address} />
      </dl>
      <ProfileBlock title="Payment">
        <p className="text-sm text-muted-foreground">{profile.guidance}</p>
        <dl className="grid gap-4 sm:grid-cols-2">
          <Fact label="UPI ID" value={profile.upiId} />
          <Fact label="Name the member should see" value={profile.beneficiaryName} />
          <Fact label="Payment instruction" value={profile.paymentInstruction} />
        </dl>
      </ProfileBlock>
      <ProfileBlock title="Pickup">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Fact label="Location" value={profile.pickupLocation} />
          <Fact label="Timing" value={profile.pickupTiming} />
        </dl>
      </ProfileBlock>
      <ProfileBlock title="Policies">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Fact label="Return policy" value={profile.returnPolicy} />
          <Fact label="Grievance contact" value={profile.grievanceContact} />
          <Fact label="FSSAI license" value={profile.fssaiLicense} />
        </dl>
      </ProfileBlock>
    </section>
  );
}

function ProfileBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-5 space-y-3 border-t border-border pt-5">
      <h3 className="text-sm font-medium">{title}</h3>
      {children}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium break-words">{shown(value)}</dd>
    </div>
  );
}

function shown(value: string | null | undefined): string {
  const text = value?.trim() ?? "";
  return text.length > 0 ? text : "Not set";
}

function SellerForm({
  profile,
  onSubmit,
}: {
  profile: SellerProfile;
  onSubmit: (values: SellerProfileValues) => Promise<void>;
}) {
  const form = useForm<SellerProfileValues>({
    resolver: zodResolver(sellerProfileSchema),
    defaultValues: sellerFormValues(profile),
  });
  const [message, setMessage] = useState<string | null>(null);
  const errors = form.formState.errors;

  return (
    <form
      className="grid gap-6"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        setMessage(null);
        try {
          await onSubmit(values);
        } catch (error) {
          setMessage(getErrorMessage(error));
        }
      })}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <FormGroup title="Business">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="seller-name" label="Seller name" error={errors.sellerDisplayName?.message} {...form.register("sellerDisplayName")} />
          <FormField id="seller-business" label="Business name" error={errors.businessName?.message} {...form.register("businessName")} />
          <FormField id="seller-contact" label="Contact number" error={errors.contactNumber?.message} {...form.register("contactNumber")} />
        </div>
        <LongField id="seller-address" label="Address" error={errors.address?.message} {...form.register("address")} />
      </FormGroup>
      <FormGroup title="Payment">
        <p className="text-sm text-muted-foreground">{profile.guidance}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="seller-upi" label="UPI ID" autoCapitalize="none" autoCorrect="off" error={errors.upiId?.message} {...form.register("upiId")} />
          <FormField id="seller-beneficiary" label="Name the member should see" error={errors.beneficiaryName?.message} {...form.register("beneficiaryName")} />
        </div>
        <LongField id="seller-instruction" label="Payment instruction" error={errors.paymentInstruction?.message} {...form.register("paymentInstruction")} />
      </FormGroup>
      <FormGroup title="Pickup">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="seller-pickup" label="Pickup location" error={errors.pickupLocation?.message} {...form.register("pickupLocation")} />
          <FormField id="seller-timing" label="Pickup timing" error={errors.pickupTiming?.message} {...form.register("pickupTiming")} />
        </div>
      </FormGroup>
      <FormGroup title="Policies">
        <LongField id="seller-returns" label="Return policy" error={errors.returnPolicy?.message} {...form.register("returnPolicy")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="seller-grievance" label="Grievance contact" error={errors.grievanceContact?.message} {...form.register("grievanceContact")} />
          <FormField id="seller-fssai" label="FSSAI license" autoCapitalize="characters" autoCorrect="off" error={errors.fssaiLicense?.message} {...form.register("fssaiLicense")} />
        </div>
        <p className="text-sm text-muted-foreground">Optional. 8 to 20 letters or digits. Leave it blank to clear it. This is the gym&apos;s license, not a FitMyFeat license.</p>
      </FormGroup>
      <Button type="submit" disabled={form.formState.isSubmitting} className="w-fit">
        {form.formState.isSubmitting ? "Saving" : "Save profile"}
      </Button>
    </form>
  );
}

function FormGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-4">
      <h2 className="text-sm font-medium">{title}</h2>
      {children}
    </section>
  );
}

function LongField({
  id,
  label,
  error,
  ...props
}: React.ComponentProps<"textarea"> & { id: string; label: string; error?: string }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Textarea id={id} aria-invalid={error ? true : undefined} {...props} />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

function QrSection({
  profile,
  authorize,
  onSaved,
}: {
  profile: SellerProfile;
  authorize: boolean;
  onSaved: () => Promise<void>;
}) {
  const qr = useQuery({
    queryKey: queryKeys.sellerQr,
    queryFn: getSellerQr,
    enabled: profile.qrUploaded,
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404),
  });
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [mismatch, setMismatch] = useState(false);
  const [mismatchWarning, setMismatchWarning] = useState(false);
  const canActivate = profile.qrUploaded && profile.qrTested;

  async function upload(picked: File) {
    setPending(true);
    const file = await optimizeImage(picked, "qr");
    setPending(false);
    const bytes = await readMarketplaceImage(file);
    const problem = marketplaceImageError({ size: file.size, bytes });
    if (problem) {
      setMessage(problem);
      return;
    }
    setPending(true);
    setMessage(null);
    try {
      await uploadSellerQr(file, authorize);
      toast.add({ title: "QR code uploaded", type: "success" });
      await onSaved();
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">QR code</h2>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {profile.qrUploaded && qr.data ? <PrivateImage blob={qr.data} alt="UPI QR code" /> : null}
      {profile.qrUploaded && qr.isError ? <ErrorBlock message={getErrorMessage(qr.error)} onRetry={() => void qr.refetch()} /> : null}
      <div className="space-y-2">
        <Label htmlFor="seller-qr">QR image</Label>
        <input
          id="seller-qr"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="block text-sm"
          disabled={pending}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) {
              void upload(file);
            }
          }}
        />
        <p className="text-sm text-muted-foreground">PNG, JPEG, or WEBP, up to 2 MB.</p>
      </div>
      {profile.qrTestResult === "match" ? <p className="text-sm">QR matches the UPI ID.</p> : null}
      {profile.qrTestResult === "unverified" ? (
        <p className="text-sm">The image could not be read automatically. Your scan confirmation was recorded.</p>
      ) : null}
      {profile.qrMismatchConfirmed ? <p className="text-sm">This QR was confirmed after a UPI ID mismatch.</p> : null}
      <Label className="items-start gap-2 font-normal">
        <Checkbox checked={scanned} onCheckedChange={(checked) => setScanned(checked === true)} />
        I opened this QR in a UPI app.
      </Label>
      {mismatchWarning ? (
        <Label className="items-start gap-2 font-normal">
          <Checkbox checked={mismatch} onCheckedChange={(checked) => setMismatch(checked === true)} />
          I have checked this QR and still want to use it.
        </Label>
      ) : null}
      <Button
        type="button"
        variant="outline"
        disabled={!profile.qrUploaded || !scanned || pending || (mismatchWarning && !mismatch)}
        onClick={() => {
          setPending(true);
          setMessage(null);
          void testSellerQr(qrTestBody({ confirmMismatch: mismatchWarning && mismatch, authorize }))
            .then(async (saved) => {
              setMismatchWarning(false);
              setMismatch(false);
              if (saved.qrTestResult === "unverified") {
                setMessage(null);
              }
              toast.add({ title: "QR test recorded", type: "success" });
              await onSaved();
            })
            .catch((error: unknown) => {
              if (getErrorMessage(error) === API_MESSAGES.upiQrMismatch) {
                setMismatchWarning(true);
              }
              setMessage(getErrorMessage(error));
            })
            .finally(() => setPending(false));
        }}
      >
        Record scan
      </Button>
      {profile.status === "pending_setup" || profile.status === "disabled" ? (
        <Button
          type="button"
          disabled={!canActivate || pending}
          onClick={() => {
            setPending(true);
            setMessage(null);
            void activateSellerProfile(authorize)
              .then(async () => {
                toast.add({ title: "UPI reservations activated", type: "success" });
                await onSaved();
              })
              .catch((error: unknown) => setMessage(getErrorMessage(error)))
              .finally(() => setPending(false));
          }}
        >
          Activate
        </Button>
      ) : null}
      {profile.status === "active" ? (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{PAUSE_UPI_MESSAGE}</p>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={() => {
              setPending(true);
              setMessage(null);
              void disableSellerProfile(authorize)
                .then(async () => {
                  toast.add({ title: "UPI reservations paused", type: "success" });
                  await onSaved();
                })
                .catch((error: unknown) => setMessage(getErrorMessage(error)))
                .finally(() => setPending(false));
            }}
          >
            Pause UPI reservations
          </Button>
        </div>
      ) : null}
    </section>
  );
}
