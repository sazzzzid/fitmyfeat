// Public surface of the staff feature. Other features, legacy folders and app/ import only from here.
export { useStaff, useTrainers } from "@/features/staff/api/staff.hooks";
export { RoleTemplatesTable } from "@/features/staff/components/admin/role-templates-table";
export { StaffDialog } from "@/features/staff/components/owner/staff-dialog";
export { StaffGate } from "@/features/staff/components/owner/staff-gate";
export { StaffTable } from "@/features/staff/components/owner/staff-table";
export { staffTitleLabel } from "@/features/staff/schemas/staff-form-schema";
export type { StaffMember, StaffTitle } from "@/features/staff/types/staff";
