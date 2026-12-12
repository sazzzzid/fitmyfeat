/**
 * Backend error messages the frontend recognizes. Compare an ApiError message only with these,
 * never with an inline string. `constants/api-messages.test.ts` fails when one of these is
 * written out as a string literal anywhere else, so a backend wording change has one place to update.
 */
export const API_MESSAGES = {
  staffDisabled: "Staff account is disabled",
  resetInvalid: "Password reset is not valid",
  gymNotFound: "Gym was not found",
  gymNotActive: "Member management requires an active gym",
  permissionDisabled: "Permission is disabled",
  /** Followed by the member's name. */
  contactUsedPrefix: "Contact is already used by ",
  enquiriesClosed: "Enquiries are closed",
  trialsClosed: "Trials are closed",
  productNotForPickup: "Product is not available for pickup",
  upiQrMismatch: "QR code does not match the UPI ID",
  websiteValuesInvalid: "Website values are not valid",
  reservationExpired: "Reservation expired",
} as const;
