"use client";

import { AutomationsSection } from "@/components/owner/automations-panel";
import { MessageHistorySection } from "@/components/owner/message-history";
import { SendMessageSection } from "@/components/owner/send-message-form";

export function GymCommunicationsView() {
  return (
    <div className="space-y-8">
      <MessageHistorySection />
      <SendMessageSection />
      <AutomationsSection />
    </div>
  );
}
