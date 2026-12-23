import { PlatformFinanceView } from "@/features/platform-finance";
import { PageHeader } from "@/components/layout/page-header";

export default function AdminFinancePage() {
  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <PageHeader
        title="Finance"
        description="Manage payments, refunds, commissions, settlements, and financial reports."
      />
      <PlatformFinanceView />
    </div>
  );
}
