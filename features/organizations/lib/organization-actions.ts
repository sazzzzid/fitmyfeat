import type { GymFormValues } from "@/features/gym-setup";
import type {
  CreateOrganizationRequest,
  LifecycleAction,
  OrganizationProfile,
  OrganizationStatus,
  UpdateOrganizationRequest,
} from "@/features/organizations/types/organization";
import { ORGANIZATION_STATUSES } from "@/features/organizations/types/organization";

const LABELS: Record<OrganizationStatus, string> = {
  setup_in_progress: "Setup in progress",
  pending: "Pending",
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
  archived: "Archived",
};

const ACTIONS: Record<OrganizationStatus, readonly LifecycleAction[]> = {
  setup_in_progress: [],
  pending: ["activate"],
  active: ["deactivate", "suspend"],
  inactive: ["restore", "archive"],
  suspended: ["restore"],
  archived: ["restore"],
};

const ACTION_LABELS: Record<LifecycleAction, string> = {
  activate: "Activate",
  deactivate: "Deactivate",
  suspend: "Suspend",
  restore: "Restore",
  archive: "Archive",
};

const HISTORY_LABELS: Record<string, string> = {
  organization_created: "Created",
  organization_updated: "Updated",
  organization_owner_assigned: "Owner assigned",
  organization_activated: "Activated",
  organization_deactivated: "Deactivated",
  organization_suspended: "Suspended",
  organization_restored: "Restored",
  organization_archived: "Archived",
  organization_verified: "Verified",
  organization_unverified: "Verification removed",
};

export function organizationStatusLabel(status: string): string {
  return status in LABELS ? LABELS[status as OrganizationStatus] : status;
}

export function lifecycleActions(status: string): readonly LifecycleAction[] {
  return status in ACTIONS ? ACTIONS[status as OrganizationStatus] : [];
}

export function lifecycleLabel(action: LifecycleAction): string {
  return ACTION_LABELS[action];
}

export function lifecycleNeedsConfirm(action: LifecycleAction): boolean {
  return action === "deactivate" || action === "suspend" || action === "archive";
}

export function organizationIsArchived(status: string): boolean {
  return status === "archived";
}

export function historyActionLabel(action: string): string {
  return HISTORY_LABELS[action] ?? action;
}

/** A short reading of the history detail. Password fields are never shown. */
export function historyDetailText(detail: Record<string, unknown> | null): string {
  if (!detail) {
    return "";
  }
  if (typeof detail.from === "string" && typeof detail.to === "string") {
    return `${organizationStatusLabel(detail.from)} to ${organizationStatusLabel(detail.to)}`;
  }
  if (Array.isArray(detail.fields)) {
    return detail.fields.filter((field): field is string => typeof field === "string" && field !== "password").join(", ");
  }
  if (typeof detail.ownerEmail === "string") {
    return detail.ownerEmail;
  }
  return "";
}

export function branchLimitText(maxBranches: number | null): string {
  if (maxBranches === null) {
    return "The plan has no branch limit.";
  }
  if (maxBranches === 0) {
    return "The current plan allows no branches.";
  }
  return maxBranches === 1 ? "The plan allows 1 branch." : `The plan allows ${maxBranches} branches.`;
}

function optionalValue(value: string): string | null | undefined {
  return value.length === 0 ? undefined : value;
}

export function toCreateOrganizationBody(
  values: GymFormValues & { ownerEmail: string },
): CreateOrganizationRequest {
  const body: CreateOrganizationRequest = {
    ownerEmail: values.ownerEmail,
    gymName: values.gymName,
    address: values.address,
    contact: values.contact,
    timing: values.timing,
  };
  const contactEmail = optionalValue(values.contactEmail);
  const description = optionalValue(values.description);
  const mapsUrl = optionalValue(values.mapsUrl);
  if (contactEmail) {
    body.contactEmail = contactEmail;
  }
  if (description) {
    body.description = description;
  }
  if (mapsUrl) {
    body.mapsUrl = mapsUrl;
  }
  return body;
}

export function toOrganizationFormValues(organization: OrganizationProfile): GymFormValues {
  return {
    gymName: organization.gymName ?? "",
    address: organization.address ?? "",
    contact: organization.contact ?? "",
    timing: organization.timing ?? "",
    contactEmail: organization.contactEmail ?? "",
    description: organization.description ?? "",
    mapsUrl: organization.mapsUrl ?? "",
  };
}

export function toOrganizationPatch(
  values: GymFormValues,
  organization: OrganizationProfile,
): UpdateOrganizationRequest | null {
  const current = toOrganizationFormValues(organization);
  const patch: UpdateOrganizationRequest = {};
  if (values.gymName !== current.gymName) {
    patch.gymName = values.gymName;
  }
  if (values.address !== current.address) {
    patch.address = values.address;
  }
  if (values.contact !== current.contact) {
    patch.contact = values.contact;
  }
  if (values.timing !== current.timing) {
    patch.timing = values.timing;
  }
  if (values.contactEmail !== current.contactEmail) {
    patch.contactEmail = values.contactEmail === "" ? null : values.contactEmail;
  }
  if (values.description !== current.description) {
    patch.description = values.description === "" ? null : values.description;
  }
  if (values.mapsUrl !== current.mapsUrl) {
    patch.mapsUrl = values.mapsUrl === "" ? null : values.mapsUrl;
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

export const ALL_ORGANIZATIONS = "all";

export const STATUS_FILTERS = [
  { value: ALL_ORGANIZATIONS, label: "All except archived" },
  ...ORGANIZATION_STATUSES.map((status) => ({ value: status, label: organizationStatusLabel(status) })),
] as const;
