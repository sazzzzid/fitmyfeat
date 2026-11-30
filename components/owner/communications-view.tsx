"use client";

import { AutomationsSection } from "@/components/owner/automations-panel";
import { MessageHistorySection } from "@/components/owner/message-history";
import { SendMessageSection } from "@/components/owner/send-message-form";

export function GymCommunicationsView() {
  return (
    <div className="space-y-8">
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <SendMessageSection />
        <AutomationsSection />
      </div>
      <MessageHistorySection />
    </div>
  );
}
