"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { CommunicationAnalyticsSection } from "@/features/communications/components/admin/communication-analytics";
import { CommunicationOverview } from "@/features/communications/components/admin/communication-overview";
import { activeTemplateCount, channelSent, type DeliveryFilters } from "@/features/communications/components/admin/communications-model";
import { MessageTemplateDialog } from "@/features/communications/components/admin/message-template-dialog";
import { MessageTemplatesSection } from "@/features/communications/components/admin/message-templates-table";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/lib/session/use-permissions";
import { currentLocalMonthRange } from "@/lib/finance-range";
import type { MessageTemplate } from "@/features/communications/types/communication";
import { useCommunicationAnalytics, useMessageTemplates } from "@/features/communications/api/communications.hooks";

export function CommunicationsView() {
  const { can } = usePermissions();
  const allowed = can(PERMISSIONS.MANAGE_MESSAGE_TEMPLATES);
  const [initial] = useState<DeliveryFilters>(() => ({ ...currentLocalMonthRange(), channel: "all" }));
  const [applied, setApplied] = useState<DeliveryFilters>(initial);
  const [editing, setEditing] = useState<MessageTemplate | null>(null);
  const [open, setOpen] = useState(false);

  const templates = useMessageTemplates(allowed);
  const analytics = useCommunicationAnalytics(applied.from, applied.to, allowed);

  function openDialog(template: MessageTemplate | null) {
    setEditing(template);
    setOpen(true);
  }

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <PageHeader
        title="Communications"
        description="Manage communication templates and monitor message delivery across channels."
        actions={
          allowed ? (
            <Button type="button" className="h-9 px-3" onClick={() => openDialog(null)}>
              <Plus />
              New template
            </Button>
          ) : null
        }
      />
      {allowed ? (
        <div className="space-y-10">
          <CommunicationOverview
            activeTemplates={templates.data ? activeTemplateCount(templates.data.templates) : null}
            templatesLoading={templates.isLoading}
            whatsappSent={channelSent(analytics.data, "whatsapp")}
            smsSent={channelSent(analytics.data, "sms")}
            failed={analytics.data ? analytics.data.failed : null}
            deliveryLoading={analytics.isLoading}
          />
          <MessageTemplatesSection templates={templates} onNew={() => openDialog(null)} onEdit={openDialog} />
          <CommunicationAnalyticsSection
            initial={initial}
            applied={applied}
            onApply={setApplied}
            analytics={analytics}
          />
          <MessageTemplateDialog open={open} template={editing} onOpenChange={setOpen} />
        </div>
      ) : (
        <ForbiddenBlock />
      )}
    </div>
  );
}
