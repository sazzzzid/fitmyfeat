"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { templateOptionLabel } from "@/components/communications/labels";
import { FinanceSection } from "@/components/finance/finance-section";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { getMessageTemplates, sendGymMessage } from "@/lib/api/communications";
import { collectMemberPages } from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";

export function SendMessageSection() {
  const queryClient = useQueryClient();
  const [memberId, setMemberId] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const members = useQuery({
    queryKey: queryKeys.membersCollected("current"),
    queryFn: () => collectMemberPages(),
  });
  const templates = useQuery({ queryKey: queryKeys.messageTemplates, queryFn: getMessageTemplates });
  const send = useMutation({
    mutationFn: sendGymMessage,
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.gymMessages });
      const title = saved.status === "failed"
        ? `Message stored as failed.${saved.failureReason ? ` ${saved.failureReason}` : ""}`
        : "Message stored.";
      toast.add({ title, type: "success" });
      setFormError(null);
    },
  });

  const currentMembers = (members.data?.members ?? [])
    .filter((member) => member.leftAt === null)
    .slice()
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
  const activeTemplates = (templates.data?.templates ?? []).filter((template) => template.isActive);
  const memberItems = currentMembers.map((member) => ({ value: member.id, label: member.fullName }));
  const templateItems = activeTemplates.map((template) => ({
    value: template.id,
    label: templateOptionLabel(template),
  }));
  const canSend = memberId.length > 0 && templateId.length > 0 && !members.isError && !templates.isError;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSend) {
      setFormError("Choose a member and an active template.");
      return;
    }
    setFormError(null);
    send.mutate({ memberId, templateId });
  }

  return (
    <FinanceSection title="Send" description="The channel and the text come from the template. This stores a row. It does not open WhatsApp, SMS, or a phone notification.">
      <div className="max-w-xl space-y-2 text-sm text-muted-foreground">
        <p>WhatsApp and SMS are stored as sent when the member contact has at least 8 digits. Otherwise the row is stored as failed: Contact cannot receive this channel.</p>
        <p>Push is always stored as failed: Member has no push destination.</p>
      </div>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {formError || send.isError ? (
          <p className="text-sm text-destructive" role="alert">{formError ?? getErrorMessage(send.error)}</p>
        ) : null}
        {members.isLoading ? <p className="text-sm text-muted-foreground">Loading members.</p> : null}
        {members.isError ? (
          <div className="space-y-2" role="alert">
            <p className="text-sm text-muted-foreground">{getErrorMessage(members.error)}</p>
            <Button type="button" variant="outline" onClick={() => void members.refetch()}>Try again</Button>
          </div>
        ) : null}
        {members.data && currentMembers.length === 0 ? <p className="text-sm text-muted-foreground">No current members.</p> : null}
        {templates.isLoading ? <p className="text-sm text-muted-foreground">Loading templates.</p> : null}
        {templates.isError ? (
          <div className="space-y-2" role="alert">
            <p className="text-sm text-muted-foreground">{getErrorMessage(templates.error)}</p>
            <Button type="button" variant="outline" onClick={() => void templates.refetch()}>Try again</Button>
          </div>
        ) : null}
        {templates.data && activeTemplates.length === 0 ? <p className="text-sm text-muted-foreground">No active templates.</p> : null}
        <ChoiceSelect
          id="send-member"
          label="Member"
          value={memberId}
          items={memberItems}
          placeholder="Choose a member"
          disabled={members.isLoading || members.isError}
          onChange={setMemberId}
        />
        <ChoiceSelect
          id="send-template"
          label="Template"
          value={templateId}
          items={templateItems}
          placeholder="Choose an active template"
          disabled={templates.isLoading || templates.isError}
          onChange={setTemplateId}
        />
        <Button type="submit" disabled={send.isPending || !canSend}>
          {send.isPending ? "Storing" : "Store message"}
        </Button>
      </form>
    </FinanceSection>
  );
}
