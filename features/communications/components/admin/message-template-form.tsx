"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  EMPTY_TEMPLATE_FORM,
  TEMPLATE_PLACEHOLDERS,
  isChannel,
  messageTemplateFormSchema,
  type MessageTemplateFormValues,
} from "@/features/communications/schemas/message-template-form-schema";
import { channelLabel } from "@/features/communications/constants";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { CHANNELS } from "@/features/communications/types/communication";

const CHANNEL_ITEMS = CHANNELS.map((channel) => ({ value: channel, label: channelLabel(channel) }));
const MAX_BODY = 500;

export function MessageTemplateForm({
  mode,
  defaultValues = EMPTY_TEMPLATE_FORM,
  onCreate,
  onUpdate,
  onCancel,
}: {
  mode: "create" | "edit";
  defaultValues?: MessageTemplateFormValues;
  onCreate: (values: MessageTemplateFormValues) => Promise<void>;
  onUpdate: (values: MessageTemplateFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const form = useForm<MessageTemplateFormValues>({
    resolver: zodResolver(messageTemplateFormSchema),
    defaultValues,
  });
  const errors = form.formState.errors;
  const submitting = form.formState.isSubmitting;
  const bodyLength = (useWatch({ control: form.control, name: "body" }) ?? "").length;
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (mode === "create") {
        await onCreate(values);
      } else {
        await onUpdate(values);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      form.setError("root", { message });
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {errors.root ? (
        <p className="text-sm text-destructive" role="alert">{errors.root.message}</p>
      ) : null}
      <FormField
        id="template-name"
        label="Template name"
        autoComplete="off"
        error={errors.name?.message}
        {...form.register("name")}
      />
      {mode === "create" ? (
        <Controller
          control={form.control}
          name="channel"
          render={({ field, fieldState }) => (
            <ChoiceSelect
              id="template-channel"
              label="Channel"
              value={field.value}
              items={CHANNEL_ITEMS}
              placeholder="Choose a channel"
              error={fieldState.error?.message}
              onChange={field.onChange}
            />
          )}
        />
      ) : (
        <div className="space-y-1">
          <p className="text-sm font-medium">Channel</p>
          <p className="text-sm text-muted-foreground">
            {isChannel(defaultValues.channel) ? channelLabel(defaultValues.channel) : defaultValues.channel}
          </p>
        </div>
      )}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <Label htmlFor="template-body">Message</Label>
          <span
            className={`text-xs tabular-nums ${bodyLength > MAX_BODY ? "text-destructive" : "text-muted-foreground"}`}
            aria-live="polite"
          >
            {bodyLength} / {MAX_BODY}
          </span>
        </div>
        <Textarea
          id="template-body"
          autoComplete="off"
          className="min-h-28"
          aria-invalid={errors.body ? true : undefined}
          {...form.register("body")}
        />
        {errors.body ? <p className="text-sm text-destructive">{errors.body.message}</p> : null}
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer select-none">Available placeholders</summary>
          <ul className="mt-2 space-y-1">
            {TEMPLATE_PLACEHOLDERS.map((item) => (
              <li key={item.token}>
                <span className="text-foreground">{item.token}</span> {item.hint}
              </li>
            ))}
          </ul>
        </details>
      </div>
      <Controller
        control={form.control}
        name="isActive"
        render={({ field }) => (
          <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-4 py-3">
            <div className="space-y-0.5">
              <Label htmlFor="template-active" className="font-medium">
                Status
              </Label>
              <p className="text-xs text-muted-foreground">
                {field.value ? "Active. Gyms can use this template." : "Inactive. Hidden from gyms."}
              </p>
            </div>
            <Switch
              id="template-active"
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(checked === true)}
            />
          </div>
        )}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={submitting} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving" : mode === "create" ? "Create template" : "Save template"}
        </Button>
      </div>
    </form>
  );
}
