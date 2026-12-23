import type {
  GymEligibility,
  GymMarketplaceConditions,
  MarketplaceProduct,
  MarketplaceReservation,
  MarketplaceReservationStatus,
} from "@/features/marketplace/shared/types/marketplace";

export const GYM_ACTIONS = [
  {
    id: "enable",
    label: "Enable",
    title: "Enable gym permission",
    description: "This sets the gym permission only. It does not clear a suspension.",
  },
  {
    id: "disable",
    label: "Disable",
    title: "Disable gym permission",
    description: "This turns the gym permission off. It does not clear a suspension and does not remove products.",
  },
  {
    id: "grant-products",
    label: "Grant products",
    title: "Grant product permission",
    description: "This grants only the owner product permission.",
  },
  {
    id: "revoke-products",
    label: "Revoke products",
    title: "Revoke product permission",
    description: "This revokes only the owner product permission.",
  },
  {
    id: "suspend",
    label: "Suspend",
    title: "Suspend marketplace",
    description: "This reason is shown later as the suspension reason.",
  },
  {
    id: "restore",
    label: "Restore",
    title: "Restore marketplace",
    description: "This clears only the marketplace suspension. It does not change gym status and does not enable the gym permission.",
  },
] as const;

export type GymMarketplaceAction = (typeof GYM_ACTIONS)[number]["id"];

export interface GymListFilters {
  query: string;
  access: "all" | "allowed" | "blocked";
  activation: "all" | "enabled" | "disabled" | "suspended";
  addonMissing: boolean;
  gymNotActive: boolean;
}

export const EMPTY_GYM_FILTERS: GymListFilters = {
  query: "",
  access: "all",
  activation: "all",
  addonMissing: false,
  gymNotActive: false,
};

export function gymFiltersActive(filters: GymListFilters): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.access !== "all" ||
    filters.activation !== "all" ||
    filters.addonMissing ||
    filters.gymNotActive
  );
}

export function gymSummary(gyms: readonly GymEligibility[]): {
  total: number;
  allowed: number;
  blocked: number;
  suspended: number;
  addonMissing: number;
} {
  return {
    total: gyms.length,
    allowed: gyms.filter((gym) => gym.accessAllowed).length,
    blocked: gyms.filter((gym) => !gym.accessAllowed).length,
    suspended: gyms.filter((gym) => gym.activationStatus === "suspended").length,
    addonMissing: gyms.filter((gym) => !gym.addonActive).length,
  };
}

const ACTION_LABELS: Record<string, string> = {
  platform_enabled: "Platform enabled",
  platform_disabled: "Platform disabled",
  gym_enabled: "Gym enabled",
  gym_disabled: "Gym disabled",
  owner_permission_granted: "Owner product permission granted",
  owner_permission_revoked: "Owner product permission revoked",
  marketplace_suspended: "Marketplace suspended",
  marketplace_restored: "Marketplace restored",
  category_created: "Category created",
  category_updated: "Category updated",
};

export function marketplaceActionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

export function marketplaceWords(value: string): string {
  return value
    .split("_")
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function gymListName(gym: { gymName: string | null; gymId: string }): string {
  const name = gym.gymName?.trim() ?? "";
  return name.length > 0 ? name : gym.gymId;
}

export function primaryGymAction(
  gym: Pick<GymEligibility, "suspended" | "permissionEnabled" | "ownerPermissionGranted">,
): GymMarketplaceAction | null {
  if (gym.suspended) {
    return "restore";
  }
  if (!gym.permissionEnabled) {
    return "enable";
  }
  if (!gym.ownerPermissionGranted) {
    return "grant-products";
  }
  return null;
}

export function historySubject(
  gymId: string | null,
  gyms: readonly { gymId: string; gymName: string | null }[],
): string {
  if (gymId === null) {
    return "Platform or category";
  }
  const gym = gyms.find((item) => item.gymId === gymId);
  return gym ? gymListName(gym) : gymId;
}

export function filterGyms(gyms: readonly GymEligibility[], filters: GymListFilters): GymEligibility[] {
  const query = filters.query.trim().toLowerCase();
  return gyms.filter((gym) => {
    if (query.length > 0 && !(gym.gymName ?? "").toLowerCase().includes(query) && !gym.gymId.toLowerCase().includes(query)) {
      return false;
    }
    if (filters.access === "allowed" && !gym.accessAllowed) {
      return false;
    }
    if (filters.access === "blocked" && gym.accessAllowed) {
      return false;
    }
    if (filters.activation !== "all" && gym.activationStatus !== filters.activation) {
      return false;
    }
    if (filters.addonMissing && gym.addonActive) {
      return false;
    }
    if (filters.gymNotActive && gym.gymStatus === "active") {
      return false;
    }
    return true;
  });
}

export interface ConditionRow {
  label: string;
  blocked: boolean;
  detail: string;
}

export function marketplaceConditionRows(conditions: GymMarketplaceConditions): ConditionRow[] {
  return [
    {
      label: "Platform switch",
      blocked: !conditions.platformEnabled,
      detail: conditions.platformEnabled ? "On" : "Off",
    },
    {
      label: "Gym permission",
      blocked: !conditions.gymPermissionEnabled,
      detail: conditions.gymPermissionEnabled ? "On" : "Off",
    },
    {
      label: "Add-on",
      blocked: !conditions.addonActive,
      detail: conditions.addonActive ? "Included" : "Marketplace add-on is not active",
    },
    {
      label: "Gym status",
      blocked: !conditions.gymActive,
      detail: marketplaceWords(conditions.gymStatus),
    },
    {
      label: "Owner product grant",
      blocked: !conditions.ownerPermissionGranted,
      detail: conditions.ownerPermissionGranted ? "Granted" : "Missing",
    },
    {
      label: "Suspension",
      blocked: conditions.suspended,
      detail: conditions.suspended ? "Suspended" : "Not suspended",
    },
  ];
}

export function reservationActions(status: MarketplaceReservationStatus): { pay: boolean; fulfil: boolean; cancel: boolean } {
  return {
    pay: status === "reserved",
    fulfil: status === "paid",
    cancel: status === "reserved" || status === "paid",
  };
}

/** Paid rows come from the list. A reservation created in this visit stays visible until it leaves `reserved`. */
export function reservationQueue(input: {
  listed: readonly MarketplaceReservation[];
  created: readonly MarketplaceReservation[];
}): { reserved: MarketplaceReservation[]; listed: MarketplaceReservation[] } {
  const listedIds = new Set(input.listed.map((item) => item.id));
  return {
    reserved: input.created.filter((item) => item.status === "reserved" && !listedIds.has(item.id)),
    listed: [...input.listed],
  };
}

export function publishedProducts(products: readonly MarketplaceProduct[]): MarketplaceProduct[] {
  return products.filter((product) => product.status === "published");
}

export function reservableProducts(products: readonly MarketplaceProduct[]): MarketplaceProduct[] {
  return products.filter((product) => product.status === "published" && product.availability && product.quantity > 0);
}

export function namedProduct(products: readonly { id: string; name: string }[], productId: string): string {
  return products.find((product) => product.id === productId)?.name ?? productId;
}

export function formatMarketplaceTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}
