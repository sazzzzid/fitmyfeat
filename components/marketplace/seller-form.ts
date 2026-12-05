import { z } from "zod";
import { textLengthError } from "@/components/marketplace/marketplace-form";
import { fssaiLicenseError, normalizeFssaiLicense } from "@/lib/marketplace/compliance";
import { contactNumberError, upiIdError } from "@/lib/marketplace/seller";
import type { SellerProfile, SellerProfileBody } from "@/types/marketplace-seller";

function limited(max: number, empty: string) {
  return z.string().superRefine((value, ctx) => {
    const message = textLengthError(value, max, empty, `Use at most ${max} characters.`);
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  });
}

export const sellerProfileSchema = z.object({
  sellerDisplayName: limited(120, "Enter the seller name."),
  businessName: limited(120, "Enter the business name."),
  contactNumber: z.string().superRefine((value, ctx) => {
    const message = contactNumberError(value);
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  }),
  address: limited(300, "Enter the address."),
  upiId: z.string().superRefine((value, ctx) => {
    const message = upiIdError(value);
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  }),
  beneficiaryName: limited(120, "Enter the name the member should see."),
  paymentInstruction: limited(500, "Enter the payment instruction."),
  pickupLocation: limited(200, "Enter the pickup location."),
  pickupTiming: limited(120, "Enter the pickup timing."),
  returnPolicy: limited(1000, "Enter the return policy."),
  grievanceContact: limited(120, "Enter the grievance contact."),
  fssaiLicense: z.string().superRefine((value, ctx) => {
    const message = fssaiLicenseError(value);
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  }),
});

export type SellerProfileValues = z.infer<typeof sellerProfileSchema>;

export function emptySellerForm(): SellerProfileValues {
  return {
    sellerDisplayName: "",
    businessName: "",
    contactNumber: "",
    address: "",
    upiId: "",
    beneficiaryName: "",
    paymentInstruction: "",
    pickupLocation: "",
    pickupTiming: "",
    returnPolicy: "",
    grievanceContact: "",
    fssaiLicense: "",
  };
}

export function sellerFormValues(profile: SellerProfile): SellerProfileValues {
  return {
    sellerDisplayName: profile.sellerDisplayName ?? "",
    businessName: profile.businessName ?? "",
    contactNumber: profile.contactNumber ?? "",
    address: profile.address ?? "",
    upiId: profile.upiId ?? "",
    beneficiaryName: profile.beneficiaryName ?? "",
    paymentInstruction: profile.paymentInstruction ?? "",
    pickupLocation: profile.pickupLocation ?? "",
    pickupTiming: profile.pickupTiming ?? "",
    returnPolicy: profile.returnPolicy ?? "",
    grievanceContact: profile.grievanceContact ?? "",
    fssaiLicense: profile.fssaiLicense ?? "",
  };
}

export function sellerProfileBody(values: SellerProfileValues, authorize: boolean): SellerProfileBody {
  const body: SellerProfileBody = {
    sellerDisplayName: values.sellerDisplayName.trim(),
    businessName: values.businessName.trim(),
    contactNumber: values.contactNumber.trim(),
    address: values.address.trim(),
    upiId: values.upiId.trim(),
    beneficiaryName: values.beneficiaryName.trim(),
    paymentInstruction: values.paymentInstruction.trim(),
    pickupLocation: values.pickupLocation.trim(),
    pickupTiming: values.pickupTiming.trim(),
    returnPolicy: values.returnPolicy.trim(),
    grievanceContact: values.grievanceContact.trim(),
    fssaiLicense: normalizeFssaiLicense(values.fssaiLicense),
  };
  if (authorize) {
    body.authorize = true;
  }
  return body;
}
