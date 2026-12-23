"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/client";
import { useCreateGym } from "@/features/gym-setup/api/gym-setup.hooks";
import { toast } from "@/components/ui/toast";

export function GymCreateForm() {
  const [message, setMessage] = useState<string | null>(null);
  const create = useCreateGym({
    onSuccess: () => {
      toast.add({ title: "Gym created", type: "success" });
    },
  });

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="font-medium">No gym created yet</p>
        <p className="text-sm text-muted-foreground">
          Create your gym to start managing members, memberships, and gym operations.
        </p>
      </div>
      {message ? (
        <p className="text-sm text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      <Button
        type="button"
        className="h-9"
        disabled={create.isPending}
        onClick={() => {
          setMessage(null);
          create.mutate(undefined, {
            onError: (error) => setMessage(getErrorMessage(error)),
          });
        }}
      >
        {create.isPending ? "Creating" : "Create gym"}
      </Button>
    </div>
  );
}
