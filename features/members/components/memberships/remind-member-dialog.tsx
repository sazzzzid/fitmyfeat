"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { templateOptionLabel } from "@/components/communications/labels";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { getMessageTemplates, sendGymMessage } from "@/lib/api/communications";
import { queryKeys } from "@/lib/api/query-keys";

export function RemindMemberDialog({
  member,
  onOpenChange,
}: {
  member: { memberId: string; fullName: string } | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [templateId, setTemplateId] = useState("");
  const open = member !== null;
  const templates = useQuery({
    queryKey: queryKeys.messageTemplates,
    queryFn: getMessageTemplates,
    enabled: open,
  });
  const send = useMutation({
    mutationFn: sendGymMessage,
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.gymMessages });
      const title = saved.status === "failed"
        ? `Message stored as failed.${saved.failureReason ? ` ${saved.failureReason}` : ""}`
        : "Message stored.";
      toast.add({ title, type: "success" });
      setTemplateId("");
      onOpenChange(false);
    },
  });
  const active = (templates.data?.templates ?? []).filter((template) => template.isActive);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setTemplateId("");
          onOpenChange(false);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Remind {member?.fullName}</DialogTitle>
          <DialogDescription>
            Choose a template. The channel and the text come from the template. This stores a message. It does not open WhatsApp or SMS.
          </DialogDescription>
        </DialogHeader>
        {templates.isError ? <p className="text-sm text-destructive">{getErrorMessage(templates.error)}</p> : null}
        {send.isError ? <p className="text-sm text-destructive">{getErrorMessage(send.error)}</p> : null}
        {templates.data && active.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active templates.</p>
        ) : (
          <ChoiceSelect
            id="remind-template"
            label="Template"
            value={templateId}
            items={active.map((template) => ({ value: template.id, label: templateOptionLabel(template) }))}
            placeholder="Choose an active template"
            disabled={templates.isLoading || templates.isError}
            onChange={setTemplateId}
          />
        )}
        <Button
          type="button"
          disabled={templateId.length === 0 || send.isPending || member === null}
          onClick={() => {
            if (member) {
              send.mutate({ memberId: member.memberId, templateId });
            }
          }}
        >
          {send.isPending ? "Sending" : "Store reminder"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
