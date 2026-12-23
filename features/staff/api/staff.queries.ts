import { queryOptions } from "@tanstack/react-query";
import { getRoleTemplates, getStaff, getStaffProfile, getTrainers } from "@/features/staff/api/staff.fetchers";
import { staffKeys } from "@/features/staff/api/staff.keys";

export function staffQuery() {
  return queryOptions({
    queryKey: staffKeys.staff,
    queryFn: getStaff,
  });
}

export function roleTemplatesQuery() {
  return queryOptions({
    queryKey: staffKeys.roleTemplates,
    queryFn: getRoleTemplates,
  });
}

export function staffProfileQuery(staffId: string | undefined) {
  return queryOptions({
    queryKey: staffKeys.staffProfile(staffId ?? ""),
    queryFn: () => getStaffProfile(staffId ?? ""),
  });
}

export function trainersQuery() {
  return queryOptions({
    queryKey: staffKeys.staffTrainers,
    queryFn: getTrainers,
  });
}
