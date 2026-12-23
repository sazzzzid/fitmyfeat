// Public surface of the gym-setup feature. Other features, legacy folders and app/ import only from here.
export { useGymConfiguration, useOptionalGymConfiguration, useMyGym, useOwnerProfile } from "@/features/gym-setup/api/gym-setup.hooks";
export { ActiveGymSetupGate } from "@/features/gym-setup/components/active-gym-setup-gate";
export { GymConfigurationScreen } from "@/features/gym-setup/components/gym-configuration-view";
export { OwnerProfileView } from "@/features/gym-setup/components/owner-profile-view";
export { gymFormSchema, isGymEmail, isMapsUrl } from "@/features/gym-setup/schemas/gym-form-schema";
export type { GymFormValues } from "@/features/gym-setup/schemas/gym-form-schema";
