"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { categoryNamePatch, categoryNameSchema, type CategoryNameValues } from "@/components/marketplace/marketplace-form";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { createMarketplaceCategory, getMarketplaceCategories, updateMarketplaceCategory } from "@/lib/api/marketplace";
import { queryKeys } from "@/lib/api/query-keys";
import { formatMarketplaceTime } from "@/lib/marketplace/rules";
import type { MarketplaceCategory } from "@/types/marketplace";

const DEACTIVATE_NOTE = "Deactivating does not remove products already using that category.";

export function AdminMarketplaceCategories() {
  const categories = useQuery({ queryKey: queryKeys.marketplaceCategories, queryFn: getMarketplaceCategories });

  return (
    <>
      {categories.isPending ? <LoadingBlock /> : null}
      {categories.isError ? (
        <ErrorBlock message={getErrorMessage(categories.error)} onRetry={() => void categories.refetch()} />
      ) : null}
      {categories.data ? <CategoryManager categories={categories.data.categories} /> : null}
    </>
  );
}

function CategoryManager({ categories }: { categories: MarketplaceCategory[] }) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState<MarketplaceCategory | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const form = useForm<CategoryNameValues>({
    resolver: zodResolver(categoryNameSchema),
    defaultValues: { name: "" },
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.marketplace });
  }

  function saveCategory(categoryId: string, body: { requiresApproval?: boolean; restricted?: boolean }) {
    setPendingId(categoryId);
    setMessage(null);
    void updateMarketplaceCategory(categoryId, body)
      .then(async () => {
        toast.add({ title: "Category saved", type: "success" });
        await refresh();
      })
      .catch((error: unknown) => setMessage(getErrorMessage(error)))
      .finally(() => setPendingId(null));
  }

  return (
    <div className="space-y-6">
      <form
        className="flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end"
        noValidate
        onSubmit={form.handleSubmit(async (values) => {
          setMessage(null);
          try {
            await createMarketplaceCategory(values.name.trim());
            form.reset({ name: "" });
            toast.add({ title: "Category saved", type: "success" });
            await refresh();
          } catch (error) {
            setMessage(getErrorMessage(error));
          }
        })}
      >
        <div className="min-w-0 flex-1">
          <FormField id="category-name" label="Name" autoComplete="off" error={form.formState.errors.name?.message} {...form.register("name")} />
        </div>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Saving" : "Add category"}
        </Button>
      </form>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <p className="max-w-xl text-sm text-muted-foreground">There is no delete. {DEACTIVATE_NOTE}</p>
      {categories.length === 0 ? <EmptyBlock title="No categories yet." /> : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Review</TableHead>
              <TableHead>Restricted</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((category) => (
              <TableRow key={category.id}>
                <TableCell>
                  <Button type="button" variant="link" className="h-auto px-0" onClick={() => setEditing(category)}>
                    {category.name}
                  </Button>
                </TableCell>
                <TableCell>{formatMarketplaceTime(category.createdAt)}</TableCell>
                <TableCell className="whitespace-normal">
                  <Label className="items-start gap-2 font-normal">
                    <Switch
                      checked={category.isActive}
                      disabled={pendingId === category.id}
                      aria-label={`${category.isActive ? "Deactivate" : "Activate"} ${category.name}`}
                      onCheckedChange={(checked) => {
                        setPendingId(category.id);
                        setMessage(null);
                        void updateMarketplaceCategory(category.id, { isActive: checked === true })
                          .then(async () => {
                            toast.add({ title: "Category saved", type: "success" });
                            await refresh();
                          })
                          .catch((error: unknown) => setMessage(getErrorMessage(error)))
                          .finally(() => setPendingId(null));
                      }}
                    />
                    <span>
                      <span className="block">{category.isActive ? "Active" : "Inactive"}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">{DEACTIVATE_NOTE}</span>
                    </span>
                  </Label>
                </TableCell>
                <TableCell>
                  <Label className="font-normal">
                    <Switch
                      checked={category.requiresApproval === true}
                      disabled={pendingId === category.id}
                      aria-label={`Review ${category.name}`}
                      onCheckedChange={(checked) => saveCategory(category.id, { requiresApproval: checked === true })}
                    />
                    Review
                  </Label>
                </TableCell>
                <TableCell className="whitespace-normal">
                  <Label className="items-start font-normal">
                    <Switch
                      checked={category.restricted === true}
                      disabled={pendingId === category.id}
                      aria-label={`Restrict ${category.name}`}
                      onCheckedChange={(checked) => saveCategory(category.id, { restricted: checked === true })}
                    />
                    <span>
                      <span className="block">Restricted</span>
                      <span className="mt-1 block text-xs text-muted-foreground">Owners cannot put new products in it.</span>
                    </span>
                  </Label>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename category</DialogTitle>
          </DialogHeader>
          {editing ? (
            <RenameForm
              key={editing.id}
              category={editing}
              onCancel={() => setEditing(null)}
              onSaved={async () => {
                setEditing(null);
                await refresh();
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RenameForm({
  category,
  onCancel,
  onSaved,
}: {
  category: MarketplaceCategory;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const form = useForm<CategoryNameValues>({
    resolver: zodResolver(categoryNameSchema),
    defaultValues: { name: category.name },
  });
  const [message, setMessage] = useState<string | null>(null);

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        const patch = categoryNamePatch(category.name, values.name);
        if ("error" in patch) {
          setMessage(patch.error);
          return;
        }
        setMessage(null);
        try {
          await updateMarketplaceCategory(category.id, patch);
          toast.add({ title: "Category saved", type: "success" });
          await onSaved();
        } catch (error) {
          setMessage(getErrorMessage(error));
        }
      })}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <FormField id="rename-category" label="Name" autoComplete="off" error={form.formState.errors.name?.message} {...form.register("name")} />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Saving" : "Save"}</Button>
      </DialogFooter>
    </form>
  );
}
