"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { FormField } from "@/components/layout/form-field";
import { branchBody, branchesIncluded, holidayBody } from "@/features/gym-setup/components/gym-configuration-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { addGymBranch, addGymHoliday, deleteGymBranch, deleteGymHoliday } from "@/features/gym-setup/api/gym-configuration.fetchers";
import { gymSetupKeys } from "@/features/gym-setup/api/gym-setup.keys";
import { formatDay } from "@/lib/format";
import type { GymConfiguration } from "@/features/gym-setup/types/gym-configuration";

export function GymConfigurationRecords({ configuration }: { configuration: GymConfiguration }) {
  return (
    <div className="space-y-6">
      <Holidays configuration={configuration} />
      <Branches configuration={configuration} />
    </div>
  );
}

function Holidays({ configuration }: { configuration: GymConfiguration }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [holidayOn, setHolidayOn] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function addHoliday() {
    const body = holidayBody({ name, holidayOn, note });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const saved = await addGymHoliday(body);
      queryClient.setQueryData(gymSetupKeys.gymConfiguration, saved);
      setName("");
      setHolidayOn("");
      setNote("");
      toast.add({ title: "Holiday added", type: "success" });
    } catch (addError) {
      setError(getErrorMessage(addError));
    } finally {
      setPending(false);
    }
  }

  async function removeHoliday(id: string) {
    setError(null);
    try {
      await deleteGymHoliday(id);
      await queryClient.invalidateQueries({ queryKey: gymSetupKeys.gymConfiguration });
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    }
  }

  return (
    <DashboardCard title="Holidays">
      {configuration.holidays.length === 0 ? (
        <p className="text-sm text-muted-foreground">No holidays.</p>
      ) : (
        <ul className="space-y-3">
          {configuration.holidays.map((holiday) => (
            <li key={holiday.id} className="flex items-start justify-between gap-3 text-sm">
              <div>
                <p className="font-medium">{holiday.name}</p>
                <p className="text-muted-foreground">
                  {formatDay(holiday.holidayOn)}
                  {holiday.note ? ` · ${holiday.note}` : ""}
                </p>
              </div>
              <Button type="button" variant="outline" onClick={() => void removeHoliday(holiday.id)}>
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField id="holiday-name" label="Name" value={name} onChange={(event) => setName(event.target.value)} />
        <FormField
          id="holiday-date"
          label="Date"
          type="date"
          value={holidayOn}
          onChange={(event) => setHolidayOn(event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="holiday-note">Note</Label>
        <Textarea id="holiday-note" value={note} onChange={(event) => setNote(event.target.value)} />
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="button" disabled={pending} onClick={() => void addHoliday()}>
        {pending ? "Adding" : "Add holiday"}
      </Button>
    </DashboardCard>
  );
}

function Branches({ configuration }: { configuration: GymConfiguration }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [isPrimary, setPrimary] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const included = branchesIncluded(configuration.maxBranches);

  async function addBranch() {
    const body = branchBody({ name, address, phone, isPrimary });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const saved = await addGymBranch(body);
      queryClient.setQueryData(gymSetupKeys.gymConfiguration, saved);
      setName("");
      setAddress("");
      setPhone("");
      setPrimary(false);
      toast.add({ title: "Branch added", type: "success" });
    } catch (addError) {
      setError(getErrorMessage(addError));
    } finally {
      setPending(false);
    }
  }

  async function removeBranch(id: string) {
    setError(null);
    try {
      await deleteGymBranch(id);
      await queryClient.invalidateQueries({ queryKey: gymSetupKeys.gymConfiguration });
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    }
  }

  return (
    <DashboardCard title="Branches">
      <p className="text-sm text-muted-foreground">{branchAllowance(configuration.maxBranches)}</p>
      {configuration.branches.length === 0 ? (
        <p className="text-sm text-muted-foreground">No branches.</p>
      ) : (
        <ul className="space-y-3">
          {configuration.branches.map((branch) => (
            <li key={branch.id} className="flex items-start justify-between gap-3 text-sm">
              <div>
                <p className="font-medium">
                  {branch.name}
                  {branch.isPrimary ? " · Primary" : ""}
                </p>
                <p className="text-muted-foreground">{branch.address}</p>
                {branch.phone ? <p className="text-muted-foreground">{branch.phone}</p> : null}
              </div>
              <Button type="button" variant="outline" onClick={() => void removeBranch(branch.id)}>
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
      {included ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="branch-name" label="Name" value={name} onChange={(event) => setName(event.target.value)} />
            <FormField id="branch-phone" label="Phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
          </div>
          <FormField id="branch-address" label="Address" value={address} onChange={(event) => setAddress(event.target.value)} />
          <Label className="flex items-center gap-2">
            <Checkbox checked={isPrimary} onCheckedChange={(checked) => setPrimary(checked === true)} />
            Primary branch
          </Label>
          {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
          <Button type="button" disabled={pending} onClick={() => void addBranch()}>
            {pending ? "Adding" : "Add branch"}
          </Button>
        </>
      ) : null}
    </DashboardCard>
  );
}

function branchAllowance(maxBranches: number | null): string {
  if (maxBranches === null) {
    return "The plan has no branch limit.";
  }
  if (maxBranches === 0) {
    return "The current plan does not include branches.";
  }
  return maxBranches === 1 ? "The plan allows 1 branch." : `The plan allows ${maxBranches} branches.`;
}
