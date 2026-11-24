import { AuditLogTable } from "@/components/admin/audit-log-table";
import { PageHeader } from "@/components/layout/page-header";

export default function AdminAuditLogPage() {
  return (
    <>
      <PageHeader title="Audit log" description="Template changes." />
      <AuditLogTable scope="platform" />
    </>
  );
}
