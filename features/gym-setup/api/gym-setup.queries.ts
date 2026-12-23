import { queryOptions } from "@tanstack/react-query";
import { getGymConfiguration } from "@/features/gym-setup/api/gym-configuration.fetchers";
import { gymSetupKeys } from "@/features/gym-setup/api/gym-setup.keys";
import { getMyGym } from "@/features/gym-setup/api/gyms.fetchers";
import { getOwnerProfile } from "@/features/gym-setup/api/owner-profile.fetchers";
import { isStatus } from "@/lib/api/client";

export function myGymQuery() {
  return queryOptions({
    queryKey: gymSetupKeys.gym,
    queryFn: getMyGym,
  });
}

export function gymConfigurationQuery() {
  return queryOptions({
    queryKey: gymSetupKeys.gymConfiguration,
    queryFn: getGymConfiguration,
  });
}

export function ownerProfileQuery() {
  return queryOptions({
    queryKey: gymSetupKeys.ownerProfile,
    queryFn: getOwnerProfile,
  });
}

/** For screens where the configuration is optional: at most two retries, and none after a 403. */
export function optionalGymConfigurationQuery() {
  return queryOptions({
    queryKey: gymSetupKeys.gymConfiguration,
    queryFn: getGymConfiguration,
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 403),
  });
}
