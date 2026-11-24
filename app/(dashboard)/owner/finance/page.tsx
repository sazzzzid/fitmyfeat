import { GymFinanceGate } from "@/components/owner/gym-finance-gate";
import { GymFinanceView } from "@/components/owner/gym-finance-view";

export default function OwnerFinancePage() {
  return (
    <GymFinanceGate>
      <GymFinanceView />
    </GymFinanceGate>
  );
}
