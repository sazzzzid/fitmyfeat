"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gymSetupKeys } from "@/features/gym-setup/api/gym-setup.keys";
import { completeGymSetup, createGym } from "@/features/gym-setup/api/gyms.fetchers";
import { updateOwnerProfile } from "@/features/gym-setup/api/owner-profile.fetchers";
import type { Gym } from "@/features/gym-setup/types/gym";
import type { OwnerProfile } from "@/features/gym-setup/types/owner";
import { optionalGymConfigurationQuery, gymConfigurationQuery, myGymQuery, ownerProfileQuery } from "@/features/gym-setup/api/gym-setup.queries";

export function useMyGym(enabled = true) {
  return useQuery({ ...myGymQuery(), enabled });
}

export function useGymConfiguration(enabled: boolean) {
  return useQuery({ ...gymConfigurationQuery(), enabled });
}

export function useOwnerProfile(enabled = true) {
  return useQuery({ ...ownerProfileQuery(), enabled });
}

export function useOptionalGymConfiguration(enabled: boolean) {
  return useQuery({ ...optionalGymConfigurationQuery(), enabled });
}

// Mutation hooks. Each writes the saved record into the cache, then calls `onSuccess`, as the screens did.

export function useSaveOwnerProfile(options: { onSuccess?: (saved: OwnerProfile) => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateOwnerProfile,
    onSuccess: async (saved) => {
      queryClient.setQueryData(gymSetupKeys.ownerProfile, saved);
      options.onSuccess?.(saved);
    },
  });
}

export function useCreateGym(options: { onSuccess?: (gym: Gym) => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createGym,
    onSuccess: async (gym) => {
      queryClient.setQueryData(gymSetupKeys.gym, gym);
      options.onSuccess?.(gym);
    },
  });
}

export function useCompleteGymSetup(options: { onSuccess?: (saved: Gym) => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: completeGymSetup,
    onSuccess: (saved) => {
      queryClient.setQueryData(gymSetupKeys.gym, saved);
      options.onSuccess?.(saved);
    },
  });
}
