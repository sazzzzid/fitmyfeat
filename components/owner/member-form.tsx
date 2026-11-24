"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  isDuplicateContactError,
  memberFormSchema,
  type MemberFormValues,
} from "@/components/owner/member-form-schema";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/lib/api/client";

export function MemberForm({
  mode,
  defaultValues,
  onSave,
  onCancel,
}: {
  mode: "create" | "edit";
  defaultValues: MemberFormValues;
  onSave: (values: MemberFormValues, allowDuplicate: boolean) => Promise<void>;
  onCancel: () => void;
}) {
  const form = useForm<MemberFormValues>({
    resolver: zodResolver(memberFormSchema),
    defaultValues,
  });
  const [duplicateMessage, setDuplicateMessage] = useState<string | null>(null);
  const [allowing, setAllowing] = useState(false);
  const errors = form.formState.errors;
  const submitting = form.formState.isSubmitting || allowing;
  const onSubmit = form.handleSubmit(async (values) => {
    setDuplicateMessage(null);
    try {
      await onSave(values, false);
    } catch (error) {
      if (mode === "create" && isDuplicateContactError(error)) {
        form.clearErrors("root");
        setDuplicateMessage(getErrorMessage(error));
        return;
      }
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  async function addAnyway() {
    const valid = await form.trigger();
    if (!valid) {
      setDuplicateMessage(null);
      return;
    }
    setAllowing(true);
    try {
      await onSave(form.getValues(), true);
    } catch (error) {
      setDuplicateMessage(null);
      form.setError("root", { message: getErrorMessage(error) });
    } finally {
      setAllowing(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {errors.root ? (
        <p className="text-sm text-destructive" role="alert">{errors.root.message}</p>
      ) : null}
      {duplicateMessage ? (
        <div className="space-y-3" role="alert">
          <p className="text-sm text-destructive">{duplicateMessage}</p>
          <Button type="button" variant="outline" disabled={submitting} onClick={() => void addAnyway()}>
            {allowing ? "Saving" : "Add anyway"}
          </Button>
        </div>
      ) : null}
      <FormField id="member-name" label="Full name" autoComplete="off" error={errors.fullName?.message} {...form.register("fullName")} />
      <FormField id="member-contact" label="Contact" autoComplete="off" error={errors.contact?.message} {...form.register("contact")} />
      <div className="space-y-2">
        <Label htmlFor="member-notes">Notes</Label>
        <Textarea
          id="member-notes"
          rows={3}
          aria-invalid={errors.notes ? true : undefined}
          {...form.register("notes")}
        />
        {errors.notes ? <p className="text-sm text-destructive">{errors.notes.message}</p> : null}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" disabled={submitting} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting && !allowing ? "Saving" : mode === "create" ? "Add member" : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  );
}
