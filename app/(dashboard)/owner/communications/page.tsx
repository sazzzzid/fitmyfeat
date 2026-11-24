import { PageHeader } from "@/components/layout/page-header";
import { CommunicationGate } from "@/components/owner/communication-gate";
import { GymCommunicationsView } from "@/components/owner/communications-view";

export default function OwnerCommunicationsPage() {
  return (
    <>
      <PageHeader
        title="Communications"
        description="Messages stored for this gym. Reminders are saved only when you run them."
      />
      <CommunicationGate>
        <GymCommunicationsView />
      </CommunicationGate>
    </>
  );
}
