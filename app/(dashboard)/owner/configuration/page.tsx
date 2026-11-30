import { GymConfigurationScreen } from "@/components/owner/gym-configuration-view";
import { PageHeader } from "@/components/layout/page-header";

export default function OwnerConfigurationPage() {
  return (
    <>
      <PageHeader
        title="Gym Settings"
        description="Public profile details stay as they were saved. Update contact, hours, holidays, and branches here."
      />
      <GymConfigurationScreen />
    </>
  );
}
