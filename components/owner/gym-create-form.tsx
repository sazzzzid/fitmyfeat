"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/client";
import { createGym } from "@/lib/api/gyms";
import { queryKeys } from "@/lib/api/query-keys";
import { toast } from "@/components/ui/toast";

export function GymCreateForm() {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);
  const create = useMutation({
    mutationFn: createGym,
    onSuccess: async (gym) => {
      queryClient.setQueryData(queryKeys.gym, gym);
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
