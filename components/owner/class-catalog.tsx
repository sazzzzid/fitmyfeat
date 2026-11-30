"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { classCreate, classPatch, slotsBody, WEEKDAY_LABEL, type SlotDraft } from "@/components/owner/class-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/hooks/use-permissions";
import { getErrorMessage } from "@/lib/api/client";
import { createClass, getClasses, replaceClassSchedule, updateClass } from "@/lib/api/classes";
import { queryKeys } from "@/lib/api/query-keys";
import { getStaff } from "@/lib/api/staff";
import type { GymClass } from "@/types/gym-class";

export function ClassCatalog({
  canCreate,
  canManage,
  selectedId,
  onSelect,
}: {
  canCreate: boolean;
  canManage: boolean;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const classes = useQuery({ queryKey: queryKeys.gymClasses, queryFn: getClasses, retry: false });
  const selected = classes.data?.classes.find((item) => item.id === selectedId) ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DashboardCard title="Classes">
        <QueryResult isLoading={classes.isLoading} isError={classes.isError} error={classes.error} onRetry={() => void classes.refetch()}>
          {(classes.data?.classes.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No classes.</p>
          ) : (
            <ul className="space-y-2">
              {classes.data?.classes.map((item) => (
                <li key={item.id}>
                  <button type="button" className="text-left text-sm" onClick={() => onSelect(item.id)}>
                    <span className="font-medium">{item.name}</span>
                    <span className="text-muted-foreground">
                      {" "}· {item.capacity} seats · {item.active ? "Active" : "Inactive"}
                      {item.trainer ? ` · ${item.trainer.fullName}` : ""}
                      {item.slots.length > 0 ? ` · ${item.slots.length} slots` : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </QueryResult>
      </DashboardCard>
      {selected && !canManage ? <ClassRead gymClass={selected} /> : null}
      {canCreate && !(selected && canManage) ? <ClassCreateForm /> : null}
      {canManage && selected ? <ClassEditForm key={selected.id} gymClass={selected} onNew={() => onSelect("")} /> : null}
      {canManage && selected ? <ScheduleForm key={`${selected.id}:slots`} gymClass={selected} /> : null}
    </div>
  );
}

export function ClassCreateForm() {
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [capacity, setCapacity] = useState("12");
  const [trainerId, setTrainerId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = classCreate({ name, description, capacity, trainerId });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await createClass(body);
      void client.invalidateQueries({ queryKey: queryKeys.gymClasses });
      void client.invalidateQueries({ queryKey: queryKeys.gymOverview });
      setName("");
      setDescription("");
      toast.add({ title: "Class added", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="New class">
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <Field label="Name" value={name} maxLength={80} onChange={setName} />
        <Area label="Description" value={description} onChange={setDescription} />
        <Field label="Capacity" value={capacity} inputMode="numeric" onChange={setCapacity} />
        <TrainerField trainerId={trainerId} onChange={setTrainerId} />
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" disabled={pending}>Add class</Button>
      </form>
    </DashboardCard>
  );
}

function ClassRead({ gymClass }: { gymClass: GymClass }) {
  return (
    <DashboardCard title={gymClass.name}>
      <p className="text-sm text-muted-foreground">{gymClass.description ?? "No description."}</p>
      <p className="text-sm">{gymClass.capacity} seats · {gymClass.active ? "Active" : "Inactive"}{gymClass.trainer ? ` · ${gymClass.trainer.fullName}` : ""}</p>
      {gymClass.slots.length === 0 ? <p className="text-sm text-muted-foreground">No weekly slots.</p> : (
        <ul className="space-y-1 text-sm">
          {gymClass.slots.map((slot) => (
            <li key={`${slot.weekday}:${slot.starts}`}>{WEEKDAY_LABEL[slot.weekday]} · {slot.starts}–{slot.ends}</li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}

function ClassEditForm({ gymClass, onNew }: { gymClass: GymClass; onNew: () => void }) {
  const client = useQueryClient();
  const [name, setName] = useState(gymClass.name);
  const [description, setDescription] = useState(gymClass.description ?? "");
  const [capacity, setCapacity] = useState(String(gymClass.capacity));
  const [trainerId, setTrainerId] = useState(gymClass.trainer?.id ?? "");
  const [clearTrainer, setClearTrainer] = useState(false);
  const [active, setActive] = useState(gymClass.active);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = classPatch(gymClass, { name, description, capacity, trainerId, clearTrainer, active });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await updateClass(gymClass.id, body);
      void client.invalidateQueries({ queryKey: queryKeys.gymClasses });
      void client.invalidateQueries({ queryKey: queryKeys.gymOverview });
      toast.add({ title: "Class saved", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Edit class" action={<Button type="button" variant="outline" size="sm" onClick={onNew}>New</Button>}>
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <Field label="Name" value={name} maxLength={80} onChange={setName} />
        <Area label="Description" value={description} onChange={setDescription} />
        <Field label="Capacity" value={capacity} inputMode="numeric" onChange={setCapacity} />
        <TrainerField trainerId={trainerId} onChange={setTrainerId} disabled={clearTrainer} />
        <Label className="flex items-center gap-2 font-normal">
          <Checkbox checked={clearTrainer} onCheckedChange={(checked) => setClearTrainer(checked === true)} />
          Clear trainer
        </Label>
        <Label className="flex items-center gap-2 font-normal">
          <Checkbox checked={active} onCheckedChange={(checked) => setActive(checked === true)} />
          Active
        </Label>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" disabled={pending}>Save class</Button>
      </form>
    </DashboardCard>
  );
}

function ScheduleForm({ gymClass }: { gymClass: GymClass }) {
  const client = useQueryClient();
  const [rows, setRows] = useState<SlotDraft[]>(
    gymClass.slots.map((slot) => ({ weekday: String(slot.weekday), starts: slot.starts, ends: slot.ends })),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = slotsBody(rows);
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await replaceClassSchedule(gymClass.id, body.slots);
      void client.invalidateQueries({ queryKey: queryKeys.gymClasses });
      void client.invalidateQueries({ queryKey: queryKeys.gymOverview });
      toast.add({ title: "Schedule saved", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Weekly schedule">
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        {rows.map((row, index) => (
          <div key={index} className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_8rem_8rem_auto]">
            <div className="space-y-2">
              <Label>Day</Label>
              <InsetSelect value={row.weekday} onChange={(weekday) => update(index, { weekday })}>
                {WEEKDAY_LABEL.map((label, weekday) => <option key={label} value={weekday}>{label}</option>)}
              </InsetSelect>
            </div>
            <Field label="Starts" type="time" value={row.starts} onChange={(starts) => update(index, { starts })} />
            <Field label="Ends" type="time" value={row.ends} onChange={(ends) => update(index, { ends })} />
            <Button type="button" variant="outline" size="sm" onClick={() => setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))}>Remove</Button>
          </div>
        ))}
        <p className="text-xs text-muted-foreground">Sunday is 0 and Saturday is 6, in UTC. Saving replaces the whole week. An empty week clears it.</p>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <div className="flex gap-2">
          <Button type="button" variant="outline" disabled={rows.length >= 14} onClick={() => setRows((current) => [...current, { weekday: "1", starts: "06:00", ends: "07:00" }])}>Add slot</Button>
          <Button type="submit" disabled={pending}>Save schedule</Button>
        </div>
      </form>
    </DashboardCard>
  );

  function update(index: number, patch: Partial<SlotDraft>) {
    setRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row));
  }
}

function TrainerField({
  trainerId,
  onChange,
  disabled,
}: {
  trainerId: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const { can } = usePermissions();
  const staff = useQuery({
    queryKey: queryKeys.staff,
    queryFn: getStaff,
    enabled: can(PERMISSIONS.MANAGE_STAFF),
    retry: false,
  });
  const trainers = staff.data?.staff.filter((person) => person.title === "trainer" && !person.disabled) ?? [];

  if (!can(PERMISSIONS.MANAGE_STAFF)) {
    return <Field label="Trainer id" value={trainerId} disabled={disabled} onChange={onChange} />;
  }

  return (
    <div className="space-y-2">
      <Label>Trainer</Label>
      <InsetSelect value={trainerId} disabled={disabled} onChange={onChange}>
        <option value="">No trainer</option>
        {trainers.map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}
      </InsetSelect>
    </div>
  );
}

function Field({
  label,
  value,
  maxLength,
  type = "text",
  inputMode,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  maxLength?: number;
  type?: string;
  inputMode?: "numeric";
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input type={type} value={value} maxLength={maxLength} inputMode={inputMode} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function Area({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Textarea value={value} maxLength={500} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function InsetSelect({
  value,
  disabled,
  onChange,
  children,
}: {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        className="h-8 w-full appearance-none rounded-lg border border-input bg-transparent py-0 pr-10 pl-2.5 text-sm disabled:opacity-50"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
    </div>
  );
}
