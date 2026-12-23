"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { importBody, type ImportDraftRow } from "@/features/members/components/members/member-record-form";
import { GENDER_CHOICES, isMemberGender } from "@/features/members/components/members/member-gender";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { importMembers } from "@/features/members/api/members.fetchers";
import { memberKeys } from "@/features/members/api/members.keys";

const EMPTY_ROW: ImportDraftRow = { fullName: "", contact: "", gender: "", notes: "", tag: "" };

export function MemberImportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [rows, setRows] = useState<ImportDraftRow[]>([{ ...EMPTY_ROW }]);
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update(index: number, patch: Partial<ImportDraftRow>) {
    setRows((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));
  }

  async function submit() {
    const body = importBody(rows, allowDuplicate);
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const result = await importMembers(body);
      await queryClient.invalidateQueries({ queryKey: memberKeys.members });
      toast.add({ title: `Imported ${result.imported} members.`, type: "success" });
      setRows([{ ...EMPTY_ROW }]);
      setAllowDuplicate(false);
      onOpenChange(false);
    } catch (importError) {
      setError(getErrorMessage(importError));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import members</DialogTitle>
          <DialogDescription>1 to 100 rows. The whole batch fails if one row is invalid or the seat limit is reached. This does not create logins.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {rows.map((row, index) => (
            <div key={index} className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-2">
              <FormField id={`import-name-${index}`} label="Full name" value={row.fullName} onChange={(event) => update(index, { fullName: event.target.value })} />
              <FormField id={`import-contact-${index}`} label="Contact" value={row.contact} onChange={(event) => update(index, { contact: event.target.value })} />
              <ChoiceSelect
                id={`import-gender-${index}`}
                label="Gender"
                value={row.gender}
                items={GENDER_CHOICES}
                placeholder="Select gender"
                onChange={(next) => {
                  if (next !== "" && !isMemberGender(next)) {
                    return;
                  }
                  update(index, { gender: next });
                }}
              />
              <FormField id={`import-notes-${index}`} label="Notes" value={row.notes} onChange={(event) => update(index, { notes: event.target.value })} />
              <FormField id={`import-tag-${index}`} label="Tag" value={row.tag} onChange={(event) => update(index, { tag: event.target.value })} />
            </div>
          ))}
          {rows.length < 100 ? (
            <Button type="button" variant="outline" onClick={() => setRows((current) => [...current, { ...EMPTY_ROW }])}>
              Add row
            </Button>
          ) : null}
          <Label className="flex items-center gap-2">
            <Checkbox checked={allowDuplicate} onCheckedChange={(checked) => setAllowDuplicate(checked === true)} />
            Allow a contact that is already used
          </Label>
          {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
          <Button type="button" disabled={pending} onClick={() => void submit()}>
            {pending ? "Importing" : "Import"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
