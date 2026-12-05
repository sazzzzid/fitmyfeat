import { RoleTemplatesTable } from "@/components/admin/role-templates-table";
import { PageHeader } from "@/components/layout/page-header";

export default function RoleTemplatesPage() {
  return (
    <>
      <PageHeader
        title="Role Templates"
        description="New staff copy these flags. People already added keep their own flags until you apply a template again."
      />
      <RoleTemplatesTable />
    </>
  );
}
