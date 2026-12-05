"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ReasonDialog } from "@/components/marketplace/reason-dialog";
import { RestrictionList } from "@/components/marketplace/restrictions";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { StatusText, type StatusTone } from "@/components/layout/status-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { marketplaceGymAddonPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { getMarketplaceGym, getMarketplaceGyms, updateGymMarketplace } from "@/lib/api/marketplace";
import { queryKeys } from "@/lib/api/query-keys";
import {
  EMPTY_GYM_FILTERS,
  GYM_ACTIONS,
  filterGyms,
  gymFiltersActive,
  gymListName,
  gymSummary,
  marketplaceWords,
  primaryGymAction,
  type GymListFilters,
  type GymMarketplaceAction,
} from "@/lib/marketplace/rules";
import { cn } from "@/lib/utils";
import type { GymEligibility } from "@/types/marketplace";

const ACCESS_FILTERS = [
  { value: "all", label: "Any access" },
  { value: "allowed", label: "Access allowed" },
  { value: "blocked", label: "Access blocked" },
];

const ACTIVATION_FILTERS = [
  { value: "all", label: "Any activation" },
  { value: "enabled", label: "Enabled" },
  { value: "disabled", label: "Disabled" },
  { value: "suspended", label: "Suspended" },
];

export function AdminMarketplaceGyms() {
  const gyms = useQuery({ queryKey: queryKeys.marketplaceGyms, queryFn: getMarketplaceGyms });

  return (
    <>
      {gyms.isPending ? <LoadingBlock /> : null}
      {gyms.isError ? <ErrorBlock message={getErrorMessage(gyms.error)} onRetry={() => void gyms.refetch()} /> : null}
      {gyms.data ? <GymTable platformEnabled={gyms.data.platformEnabled} gyms={gyms.data.gyms} /> : null}
    </>
  );
}

function GymTable({ platformEnabled, gyms }: { platformEnabled: boolean; gyms: GymEligibility[] }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [filters, setFilters] = useState<GymListFilters>(EMPTY_GYM_FILTERS);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [request, setRequest] = useState<{ gym: GymEligibility; action: GymMarketplaceAction } | null>(null);
  const [detail, setDetail] = useState<GymEligibility | null>(null);
  const visible = filterGyms(gyms, filters);
  const action = GYM_ACTIONS.find((item) => item.id === request?.action);

  const filtering = gymFiltersActive(filters);
  const summary = gymSummary(gyms);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <p className="text-sm text-muted-foreground">Platform switch</p>
          <StatusText className="mt-1.5 block text-base" label={platformEnabled ? "On" : "Off"} tone={platformEnabled ? "success" : "warning"} />
        </div>
        <SummaryCard label="Total gyms" value={summary.total} active={false} onClick={() => setFilters(EMPTY_GYM_FILTERS)} />
        <SummaryCard
          label="Access allowed"
          value={summary.allowed}
          active={filters.access === "allowed"}
          onClick={() => setFilters({ ...filters, access: filters.access === "allowed" ? "all" : "allowed" })}
        />
        <SummaryCard
          label="Access blocked"
          value={summary.blocked}
          active={filters.access === "blocked"}
          onClick={() => setFilters({ ...filters, access: filters.access === "blocked" ? "all" : "blocked" })}
        />
        <SummaryCard
          label="Suspended"
          value={summary.suspended}
          active={filters.activation === "suspended"}
          onClick={() => setFilters({ ...filters, activation: filters.activation === "suspended" ? "all" : "suspended" })}
        />
        <SummaryCard
          label="Add-on missing"
          value={summary.addonMissing}
          active={filters.addonMissing}
          onClick={() => setFilters({ ...filters, addonMissing: !filters.addonMissing })}
        />
      </div>
      <p className="text-sm text-muted-foreground">Enabling a gym does not grant product permission and does not clear a suspension.</p>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3 rounded-xl border border-border bg-card px-4 py-3">
        <div className="w-full space-y-2 sm:w-64">
          <Label htmlFor="marketplace-gym-search">Search</Label>
          <Input
            id="marketplace-gym-search"
            type="search"
            placeholder="Gym name or id"
            value={filters.query}
            onChange={(event) => setFilters({ ...filters, query: event.target.value })}
          />
        </div>
        <div className="w-full sm:w-44">
          <ChoiceSelect
            id="marketplace-access-filter"
            label="Access"
            value={filters.access}
            items={ACCESS_FILTERS}
            onChange={(value) => setFilters({ ...filters, access: value === "blocked" ? "blocked" : value === "allowed" ? "allowed" : "all" })}
          />
        </div>
        <div className="w-full sm:w-44">
          <ChoiceSelect
            id="marketplace-activation-filter"
            label="Activation"
            value={filters.activation}
            items={ACTIVATION_FILTERS}
            onChange={(value) => {
              const activation = value === "enabled" || value === "disabled" || value === "suspended" ? value : "all";
              setFilters({ ...filters, activation });
            }}
          />
        </div>
        <Label className="mb-2 items-center gap-2 font-normal">
          <Checkbox
            checked={filters.addonMissing}
            onCheckedChange={(checked) => setFilters({ ...filters, addonMissing: checked === true })}
          />
          Add-on missing
        </Label>
        <Label className="mb-2 items-center gap-2 font-normal">
          <Checkbox
            checked={filters.gymNotActive}
            onCheckedChange={(checked) => setFilters({ ...filters, gymNotActive: checked === true })}
          />
          Gym status not active
        </Label>
        {filtering ? (
          <div className="mb-1 ml-auto flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{visible.length} of {gyms.length}</span>
            <Button type="button" variant="ghost" size="sm" onClick={() => setFilters(EMPTY_GYM_FILTERS)}>
              Clear
            </Button>
          </div>
        ) : null}
      </div>
      {visible.length === 0 ? (
        <EmptyBlock title={gyms.length === 0 ? "No gyms found." : "No gyms match these filters."} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Gym</TableHead>
              <TableHead>Gym status</TableHead>
              <TableHead>Activation</TableHead>
              <TableHead>Access allowed</TableHead>
              <TableHead>Restrictions</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((gym) => {
              const primaryId = primaryGymAction(gym);
              const primary = GYM_ACTIONS.find((item) => item.id === primaryId) ?? null;
              return (
                <TableRow key={gym.gymId}>
                  <TableCell className="whitespace-normal">
                    <p className="font-medium">{gymListName(gym)}</p>
                    {gym.gymName?.trim() ? <p className="text-xs text-muted-foreground">{gym.gymId}</p> : null}
                  </TableCell>
                  <TableCell>{marketplaceWords(gym.gymStatus)}</TableCell>
                  <TableCell className="whitespace-normal">
                    <StatusText label={marketplaceWords(gym.activationStatus)} tone={activationTone(gym.activationStatus)} />
                    {gym.suspensionReason ? <p className="mt-1 max-w-xs text-xs text-muted-foreground">{gym.suspensionReason}</p> : null}
                  </TableCell>
                  <TableCell>
                    <OnOff on={gym.accessAllowed} onLabel="Allowed" offLabel="Blocked" />
                  </TableCell>
                  <TableCell className="max-w-xs whitespace-normal text-sm text-muted-foreground">
                    {gym.restrictions.length === 0 ? "None" : (
                      <>
                        {gym.restrictions[0]}
                        {gym.restrictions.length > 1 ? (
                          <button type="button" className="ml-1 text-primary-strong underline-offset-4 hover:underline" onClick={() => setDetail(gym)}>
                            +{gym.restrictions.length - 1} more
                          </button>
                        ) : null}
                      </>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <div className="flex flex-wrap gap-2">
                      {primary ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={pendingId === gym.gymId}
                          onClick={() => setRequest({ gym, action: primary.id })}
                        >
                          {primary.label}
                        </Button>
                      ) : null}
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button type="button" variant="outline" size="sm" />}>
                          Actions
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setDetail(gym)}>Details</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => router.push(marketplaceGymAddonPath(gym.gymId))}>Add-on</DropdownMenuItem>
                          {GYM_ACTIONS.filter((item) => item.id !== primaryId).map((item) => (
                            <DropdownMenuItem
                              key={item.id}
                              variant={item.id === "suspend" || item.id === "disable" || item.id === "revoke-products" ? "destructive" : "default"}
                              disabled={pendingId === gym.gymId}
                              onClick={() => setRequest({ gym, action: item.id })}
                            >
                              {item.label}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      <Dialog open={detail !== null} onOpenChange={(open) => { if (!open) setDetail(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{detail ? gymListName(detail) : "Gym"}</DialogTitle>
          </DialogHeader>
          {detail ? (
            <dl className="grid gap-4 sm:grid-cols-2">
              <Fact label="Gym permission">
                <OnOff on={detail.permissionEnabled} onLabel="Enabled" offLabel="Disabled" />
              </Fact>
              <Fact label="Owner product grant">
                <OnOff on={detail.ownerPermissionGranted} onLabel="Granted" offLabel="Missing" />
              </Fact>
              <Fact label="Add-on">
                {detail.addonActive ? (
                  <OnOff on onLabel="Included" offLabel="Missing" />
                ) : (
                  <p className="text-sm">Marketplace add-on is not active.</p>
                )}
              </Fact>
              <Fact label="Subscription">{marketplaceWords(detail.subscriptionStatus)}</Fact>
              {detail.suspensionReason ? <Fact label="Suspension reason"><p className="text-sm">{detail.suspensionReason}</p></Fact> : null}
              <Fact label="Restrictions">
                {detail.restrictions.length === 0 ? <p className="text-sm">None</p> : <RestrictionList restrictions={detail.restrictions} />}
              </Fact>
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>
      <ReasonDialog
        open={request !== null && action !== undefined}
        title={action?.title ?? "Update gym"}
        description={action?.description}
        onOpenChange={(open) => {
          if (!open) {
            setRequest(null);
          }
        }}
        onConfirm={async (reason) => {
          if (!request) {
            return;
          }
          setPendingId(request.gym.gymId);
          try {
            await updateGymMarketplace(request.gym.gymId, request.action, reason);
            await getMarketplaceGym(request.gym.gymId).catch(() => undefined);
            toast.add({ title: "Gym marketplace updated", type: "success" });
            setRequest(null);
            await queryClient.invalidateQueries({ queryKey: queryKeys.marketplace });
          } finally {
            setPendingId(null);
          }
        }}
      />
    </div>
  );
}

function SummaryCard({ label, value, active, onClick }: { label: string; value: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-accent",
        active && "border-sidebar-primary/60 bg-sidebar-primary/10",
      )}
    >
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
    </button>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function OnOff({ on, onLabel, offLabel }: { on: boolean; onLabel: string; offLabel: string }) {
  return <StatusText label={on ? onLabel : offLabel} tone={on ? "success" : "warning"} />;
}

function activationTone(status: GymEligibility["activationStatus"]): StatusTone {
  if (status === "enabled") {
    return "success";
  }
  if (status === "suspended") {
    return "warning";
  }
  return "muted";
}
