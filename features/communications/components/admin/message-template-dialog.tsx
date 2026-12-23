"use client";

import { useQueryClient } from "@tanstack/react-query";
import { MessageTemplateForm } from "@/features/communications/components/admin/message-template-form";
import {
  toCreateTemplateRequest,
  toTemplateFormValues,
  toUpdateTemplateRequest,
  type MessageTemplateFormValues,
} from "@/features/communications/schemas/message-template-form-schema";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { createMessageTemplate, updateMessageTemplate } from "@/features/communications/api/communications.fetchers";
import { communicationKeys } from "@/features/communications/api/communications.keys";
import type { MessageTemplate } from "@/features/communications/types/communication";

export function MessageTemplateDialog({
  open,
  template,
  onOpenChange,
}: {
  open: boolean;
  template: MessageTemplate | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();

  async function create(values: MessageTemplateFormValues) {
    await createMessageTemplate(toCreateTemplateRequest(values));
    await queryClient.invalidateQueries({ queryKey: communicationKeys.messageTemplates });
    toast.add({ title: "Template created.", type: "success" });
    onOpenChange(false);
  }

  async function update(values: MessageTemplateFormValues) {
    if (!template) {
      return;
    }
    const body = toUpdateTemplateRequest(values, template);
    if (!body) {
      throw new Error("No changes to save.");
    }
    await updateMessageTemplate(template.id, body);
    await queryClient.invalidateQueries({ queryKey: communicationKeys.messageTemplates });
    toast.add({ title: "Template updated.", type: "success" });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{template ? `Edit ${template.name}` : "Create template"}</DialogTitle>
          <DialogDescription>
            {template
              ? "The channel cannot change. A message already stored keeps its original text."
              : "An active template can be used by a gym. Inactive templates stay in this list."}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <MessageTemplateForm
            key={template?.id ?? "new"}
            mode={template ? "edit" : "create"}
            defaultValues={template ? toTemplateFormValues(template) : undefined}
            onCreate={create}
            onUpdate={update}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
