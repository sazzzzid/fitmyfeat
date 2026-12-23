import { GymFinanceGate, GymFinanceView } from "@/features/gym-finance";

export default function OwnerFinancePage() {
  return (
    <GymFinanceGate>
      <GymFinanceView />
    </GymFinanceGate>
  );
}
