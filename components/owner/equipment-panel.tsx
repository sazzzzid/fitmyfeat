"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { CATEGORY_LABEL, STATUS_LABEL, equipmentCreate, equipmentPatch, repairBody, scheduleBody } from "@/components/owner/inventory-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { addRepair, addSchedule, completeSchedule, createEquipment, getEquipment, getEquipmentDetail, updateEquipment } from "@/lib/api/inventory";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDay, formatPaise } from "@/lib/format";
import type { EquipmentAsset, EquipmentCategory, EquipmentDetail } from "@/types/inventory";

export function EquipmentPanel() {
  const client = useQueryClient();
  const [category, setCategory] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const list = useQuery({
    queryKey: queryKeys.equipment(category),
    queryFn: () => getEquipment(category ? category as EquipmentCategory : undefined),
    retry: false,
  });
  const [draft, setDraft] = useState({ name: "", category: "cardio", status: "available", location: "", serial: "" });
  const [error, setError] = useState<string | null>(null);

  return (
    <DashboardCard title="Equipment">
      <p className="text-sm text-muted-foreground">One asset per row. A retired asset can still have a repair recorded.</p>
      <div className="max-w-xs space-y-2">
        <Label htmlFor="equipment-category-filter">Category</Label>
        <InsetSelect id="equipment-category-filter" value={category} onChange={setCategory}>
          <option value="">All</option>
          {Object.entries(CATEGORY_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </InsetSelect>
      </div>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = equipmentCreate(draft);
        if ("error" in body) return setError(body.error ?? "Inventory values are not valid");
        setError(null);
        void createEquipment(body).then(() => {
          setDraft({ name: "", category: "cardio", status: "available", location: "", serial: "" });
          void client.invalidateQueries({ queryKey: ["equipment"] });
          toast.add({ title: "Equipment saved", type: "success" });
        }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          <Choice label="Category" value={draft.category} options={CATEGORY_LABEL} onChange={(value) => setDraft({ ...draft, category: value })} />
          <Choice label="Status" value={draft.status} options={STATUS_LABEL} onChange={(status) => setDraft({ ...draft, status })} />
          <Text label="Location" value={draft.location} onChange={(location) => setDraft({ ...draft, location })} />
          <Text label="Serial" value={draft.serial} onChange={(serial) => setDraft({ ...draft, serial })} />
        </div>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit">Add equipment</Button>
      </form>
      <QueryResult isLoading={list.isLoading} isError={list.isError} error={list.error} onRetry={() => void list.refetch()}>
        <ul className="text-sm">
          {list.data?.equipment.map((asset) => (
            <li key={asset.id} className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
              <span>
                <span className="font-medium">{asset.name}</span>
                <span className="mt-0.5 block text-muted-foreground">{CATEGORY_LABEL[asset.category]} · {STATUS_LABEL[asset.status]}</span>
              </span>
              <Button type="button" variant="outline" size="sm" onClick={() => setSelected(asset.id)}>Open</Button>
            </li>
          ))}
        </ul>
      </QueryResult>
      {selected ? <EquipmentEditor id={selected} onClose={() => setSelected(null)} /> : null}
    </DashboardCard>
  );
}

function EquipmentEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const detail = useQuery({ queryKey: queryKeys.equipmentDetail(id), queryFn: () => getEquipmentDetail(id), retry: false });
  return (
    <QueryResult isLoading={detail.isLoading} isError={detail.isError} error={detail.error} onRetry={() => void detail.refetch()}>
      {detail.data ? <EquipmentDetailForm asset={detail.data} onClose={onClose} /> : null}
    </QueryResult>
  );
}

function EquipmentDetailForm({ asset, onClose }: { asset: EquipmentDetail; onClose: () => void }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState({ name: asset.name, category: asset.category, status: asset.status, location: asset.location ?? "", serial: asset.serial ?? "" });
  const [schedule, setSchedule] = useState({ name: "", everyDays: "", nextDue: "" });
  const [repair, setRepair] = useState({ repairedOn: "", note: "", rupees: "" });
  const [error, setError] = useState<string | null>(null);
  const retired = asset.status === "retired";

  function refresh() {
    void client.invalidateQueries({ queryKey: ["equipment"] });
  }

  return (
    <div className="space-y-4 border-t border-border pt-4">
      <div className="flex items-center justify-between"><p className="font-medium">{asset.name}</p><Button type="button" variant="outline" size="sm" onClick={onClose}>Close</Button></div>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = equipmentPatch(asset, draft);
        if ("error" in body) return setError(body.error ?? "Inventory values are not valid");
        setError(null);
        void updateEquipment(asset.id, body).then(refresh).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          <Choice label="Category" value={draft.category} options={CATEGORY_LABEL} onChange={(category) => setDraft({ ...draft, category: category as EquipmentAsset["category"] })} />
          <Choice label="Status" value={draft.status} options={STATUS_LABEL} onChange={(status) => setDraft({ ...draft, status: status as EquipmentAsset["status"] })} />
          <Text label="Location" value={draft.location} onChange={(location) => setDraft({ ...draft, location })} />
          <Text label="Serial" value={draft.serial} onChange={(serial) => setDraft({ ...draft, serial })} />
        </div>
        <Button type="submit">Save equipment</Button>
      </form>
      <div className="text-sm">
        {asset.schedules.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-3 first:border-t-0 first:pt-0">
            <span>
              <span className="font-medium">{item.name}</span>
              <span className="mt-0.5 block text-muted-foreground">Every {item.everyDays} days · due {formatDay(item.nextDue)}</span>
            </span>
            {retired ? null : <Button type="button" variant="outline" size="sm" onClick={() => void completeSchedule(item.id).then(refresh).catch((caught: unknown) => setError(getErrorMessage(caught)))}>Complete</Button>}
          </div>
        ))}
      </div>
      {retired ? <p className="text-sm text-muted-foreground">Schedules cannot be added or completed while the asset is retired.</p> : (
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          const body = scheduleBody(schedule);
          if ("error" in body) return setError(body.error ?? "Inventory values are not valid");
          setError(null);
          void addSchedule(asset.id, body).then(refresh).catch((caught: unknown) => setError(getErrorMessage(caught)));
        }}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Text label="Schedule" value={schedule.name} onChange={(name) => setSchedule({ ...schedule, name })} />
            <Text label="Every days" value={schedule.everyDays} onChange={(everyDays) => setSchedule({ ...schedule, everyDays })} />
            <Text label="Next due" value={schedule.nextDue} onChange={(nextDue) => setSchedule({ ...schedule, nextDue })} />
          </div>
          <Button type="submit">Add schedule</Button>
        </form>
      )}
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = repairBody(repair);
        if ("error" in body) return setError(body.error ?? "Inventory values are not valid");
        setError(null);
        void addRepair(asset.id, body).then(refresh).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Text label="Repaired on" value={repair.repairedOn} onChange={(repairedOn) => setRepair({ ...repair, repairedOn })} />
          <Text label="Repair note" value={repair.note} onChange={(note) => setRepair({ ...repair, note })} />
          <Text label="Cost in rupees" value={repair.rupees} onChange={(rupees) => setRepair({ ...repair, rupees })} />
        </div>
        <Button type="submit">Record repair</Button>
      </form>
      <ul className="text-sm">
        {asset.repairs.map((item) => (
          <li key={item.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            <span className="font-medium">{formatDay(item.repairedOn)}</span>
            <span className="mt-0.5 block text-muted-foreground">{item.note} · {item.costPaise === null ? "No cost" : formatPaise(item.costPaise)}</span>
          </li>
        ))}
      </ul>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </div>
  );
}

function InsetSelect({
  id,
  value,
  onChange,
  children,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        className="h-8 w-full appearance-none rounded-lg border border-input bg-transparent py-0 pr-10 pl-2.5 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
    </div>
  );
}

function Text({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function Choice({ label, value, options, onChange }: { label: string; value: string; options: Record<string, string>; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <InsetSelect value={value} onChange={onChange}>
        {Object.entries(options).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </InsetSelect>
    </div>
  );
}
