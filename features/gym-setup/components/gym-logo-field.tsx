"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { logoFileError, logoImageUrl } from "@/lib/gym-identity";
import { LogoTile } from "@/components/layout/gym-logo-tile";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { optimizeImage } from "@/lib/images/optimize";
import { getErrorMessage } from "@/lib/api/client";
import { uploadGymLogo } from "@/features/gym-setup/api/gyms.fetchers";
import { gymSetupKeys } from "@/features/gym-setup/api/gym-setup.keys";
import { GYM_STATUS } from "@/constants/permissions";
import type { Gym } from "@/features/gym-setup/types/gym";

export function GymLogoField({ gym }: { gym: Gym }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const canUpload = gym.status === GYM_STATUS.SETUP_IN_PROGRESS;
  const current = logoImageUrl(gym.logoValue);

  async function onFile(picked: File | undefined) {
    if (!picked || !canUpload) {
      return;
    }
    const file = await optimizeImage(picked, "logo");
    const problem = logoFileError(file);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    const local = URL.createObjectURL(file);
    setPreview((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }
      return local;
    });
    setUploading(true);
    try {
      const saved = await uploadGymLogo(file);
      queryClient.setQueryData(gymSetupKeys.gym, saved);
      toast.add({ title: "Logo uploaded", type: "success" });
      setPreview((current) => {
        if (current) {
          URL.revokeObjectURL(current);
        }
        return null;
      });
    } catch (uploadError) {
      setPreview((current) => {
        if (current) {
          URL.revokeObjectURL(current);
        }
        return null;
      });
      setError(getErrorMessage(uploadError));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="gym-logo">Logo</Label>
      <div className="flex items-center gap-3">
        {preview ? (
          <div
            role="img"
            aria-label="Selected logo"
            className="size-14 shrink-0 rounded-xl border border-border bg-muted bg-contain bg-center bg-no-repeat"
            style={{ backgroundImage: `url("${preview}")` }}
          />
        ) : (
          <LogoTile name={gym.gymName} logoValue={gym.logoValue} />
        )}
        {canUpload ? (
          <input
            id="gym-logo"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            disabled={uploading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void onFile(file);
            }}
            className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-2.5 file:py-1 file:text-sm file:font-medium file:text-foreground"
          />
        ) : (
          <p className="text-sm text-muted-foreground">{current ? "Logo is locked." : "No logo."}</p>
        )}
      </div>
      {canUpload ? <p className="text-xs text-subtle-foreground">PNG, JPEG, WEBP, or GIF. Up to 2 MB.</p> : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </div>
  );
}
