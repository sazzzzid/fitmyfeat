// Public surface of the communications feature. Other features, legacy folders and app/ import only from here.
export { useMessageTemplates, useSendGymMessage } from "@/features/communications/api/communications.hooks";
export { CommunicationsView } from "@/features/communications/components/admin/communications-view";
export { CommunicationGate } from "@/features/communications/components/owner/communication-gate";
export { GymCommunicationsView } from "@/features/communications/components/owner/communications-view";
export { templateOptionLabel } from "@/features/communications/constants";
