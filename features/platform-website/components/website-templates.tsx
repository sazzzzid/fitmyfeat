"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { isSiteName, isTemplateCode } from "@/features/platform-website/components/website-form";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { API_MESSAGES } from "@/constants/api-messages";
import { getErrorMessage } from "@/lib/api/client";
import { platformWebsiteKeys } from "@/features/platform-website/api/platform-website.keys";
import {
  createWebsiteTemplate,
  deleteWebsiteTemplate,
  updateWebsiteTemplate,
} from "@/features/platform-website/api/websites.fetchers";
import type { WebsiteTemplate } from "@/types/gym-website-host";
import { useWebsiteTemplates } from "@/features/platform-website/api/platform-website.hooks";

export function WebsiteTemplates() {
  const queryClient = useQueryClient();
  const templates = useWebsiteTemplates();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<WebsiteTemplate | null>(null);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: platformWebsiteKeys.websiteTemplates });
  }

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <div>
        <h2 className="text-base font-semibold">Templates</h2>
        <p className="mt-1 text-sm text-muted-foreground">An inactive template stays in this list and cannot be newly assigned to a gym.</p>
      </div>
      {templates.isPending ? <LoadingBlock /> : null}
      {templates.isError ? <ErrorBlock message={getErrorMessage(templates.error)} onRetry={() => void templates.refetch()} /> : null}
      {templates.data && templates.data.templates.length === 0 ? <EmptyBlock title="No templates." /> : null}
      {templates.data && templates.data.templates.length > 0 ? (
        <>
        <p className="text-sm text-muted-foreground">
          {templates.data.templates.length === 1 ? "1 template" : `${templates.data.templates.length} templates`}
        </p>
        <div className="overflow-hidden rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">Delete</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {templates.data.templates.map((template) => (
              <TableRow key={template.code}>
                <TableCell>
                  <p className="font-medium">{template.name}</p>
                  <p className="text-xs text-muted-foreground">{template.code}</p>
                </TableCell>
                <TableCell>
                  <Label className="font-normal">
                    <Switch
                      checked={template.isActive}
                      disabled={pending !== null}
                      aria-label={`Active for ${template.name}`}
                      onCheckedChange={(checked) => {
                        setPending(template.code);
                        setMessage(null);
                        void updateWebsiteTemplate(template.code, { isActive: checked === true })
                          .then(refresh)
                          .catch((error: unknown) => setMessage(getErrorMessage(error)))
                          .finally(() => setPending(null));
                      }}
                    />
                  </Label>
                </TableCell>
                <TableCell className="text-right">
                  <Button type="button" variant="outline" onClick={() => setDeleting(template)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </div>
        </>
      ) : null}
      <form
        className="grid max-w-2xl items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!isTemplateCode(code) || !isSiteName(name)) {
            setMessage(API_MESSAGES.websiteValuesInvalid);
            return;
          }
          setPending("create");
          setMessage(null);
          void createWebsiteTemplate({ code, name })
            .then(async () => {
              setCode("");
              setName("");
              toast.add({ title: "Template created", type: "success" });
              await refresh();
            })
            .catch((error: unknown) => setMessage(getErrorMessage(error)))
            .finally(() => setPending(null));
        }}
      >
        <FormField id="template-code" label="Code" value={code} autoComplete="off" onChange={(event) => setCode(event.target.value)} />
        <FormField id="template-name" label="Name" value={name} onChange={(event) => setName(event.target.value)} />
        <Button type="submit" disabled={pending !== null}>{pending === "create" ? "Creating" : "Create template"}</Button>
      </form>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <DeleteTemplateDialog
        template={deleting}
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
          }
        }}
      />
    </section>
  );
}

function DeleteTemplateDialog({
  template,
  open,
  onOpenChange,
}: {
  template: WebsiteTemplate | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this template?</AlertDialogTitle>
          <AlertDialogDescription>
            {template ? `${template.name} can be deleted only while no gym uses it.` : "This template can be deleted only while it is unused."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={!template || pending}
            onClick={() => {
              if (!template) {
                return;
              }
              setPending(true);
              setMessage(null);
              void deleteWebsiteTemplate(template.code)
                .then(async () => {
                  toast.add({ title: "Template deleted", type: "success" });
                  await queryClient.invalidateQueries({ queryKey: platformWebsiteKeys.websiteTemplates });
                  onOpenChange(false);
                })
                .catch((error: unknown) => setMessage(getErrorMessage(error)))
                .finally(() => setPending(false));
            }}
          >
            {pending ? "Deleting" : "Delete template"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
