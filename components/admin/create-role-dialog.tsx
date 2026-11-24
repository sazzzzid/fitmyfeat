"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { createRole } from "@/lib/api/roles";

const schema = z.object({
  name: z
    .string()
    .min(1, "Role name is required")
    .max(64, "Role name must be 64 characters or fewer")
    .refine((name) => !name.startsWith(" ") && !name.endsWith(" ") && /[^ ]/.test(name), "Role name is not valid"),
});

type FormValues = z.infer<typeof schema>;

export function CreateRoleDialog({ onCreated }: { onCreated: (name: string) => void }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "" },
  });
  const create = useMutation({
    mutationFn: createRole,
    onSuccess: async (role) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.roles });
      toast.add({ title: "Role created", type: "success" });
      onCreated(role.name);
      form.reset();
      setOpen(false);
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await create.mutateAsync(values);
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button type="button" className="h-9" />}>Create role</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create role</DialogTitle>
          <DialogDescription>New roles start with every permission disabled.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormField id="role-name" label="Role name" error={form.formState.errors.name?.message} {...form.register("name")} />
          {form.formState.errors.root ? (
            <p className="text-sm text-destructive" role="alert">{form.formState.errors.root.message}</p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Creating" : "Create role"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
