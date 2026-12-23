"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, UploadIcon, UserRoundIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  createMemberFormSchema,
  isDuplicateContactError,
  memberFormSchema,
  type MemberFormValues,
} from "@/features/members/schemas/member-form-schema";
import { GENDER_CHOICES, isMemberGender } from "@/features/members/components/members/member-gender";
import { MEMBER_IMAGE_INVALID, keepMemberImage, memberImageProblem, memberImageUrl } from "@/features/members/components/members/member-image";
import { isTag } from "@/features/members/components/members/member-record-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { optimizeImage } from "@/lib/images/optimize";
import { getErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

export function MemberForm({
  mode,
  defaultValues,
  imageValue,
  onSave,
  onCancel,
}: {
  mode: "create" | "edit";
  defaultValues: MemberFormValues;
  imageValue: string | null;
  onSave: (values: MemberFormValues, allowDuplicate: boolean, image: File | null) => Promise<void>;
  onCancel: () => void;
}) {
  const form = useForm<MemberFormValues>({
    resolver: zodResolver(mode === "create" ? createMemberFormSchema : memberFormSchema),
    defaultValues,
  });
  const [tag, setTag] = useState("");
  const [tags, setTags] = useState(defaultValues.tags);
  const [gender, setGender] = useState(defaultValues.gender);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const storedPhoto = memberImageUrl(imageValue);
  // The stored photo can fail with 401, 403, or 404. Then the placeholder shows instead.
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const currentPhoto = storedPhoto !== failedPhoto ? storedPhoto : null;
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);
  const [duplicateMessage, setDuplicateMessage] = useState<string | null>(null);
  const [allowing, setAllowing] = useState(false);
  const errors = form.formState.errors;
  const submitting = form.formState.isSubmitting || allowing;
  function chosenImage(): File | null {
    if (!image) {
      return null;
    }
    const problem = memberImageProblem(image);
    if (problem) {
      form.setError("root", { message: problem });
      return null;
    }
    return image;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setDuplicateMessage(null);
    const photo = chosenImage();
    if (mode === "create" && !photo) {
      form.setError("root", { message: MEMBER_IMAGE_INVALID });
      return;
    }
    if (image && !photo) {
      return;
    }
    try {
      await onSave(values, false, photo);
    } catch (error) {
      if (mode === "create" && isDuplicateContactError(error)) {
        form.clearErrors("root");
        setDuplicateMessage(getErrorMessage(error));
        return;
      }
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  async function addAnyway() {
    const valid = await form.trigger();
    if (!valid) {
      setDuplicateMessage(null);
      return;
    }
    const photo = chosenImage();
    if (!photo) {
      setDuplicateMessage(null);
      form.setError("root", { message: MEMBER_IMAGE_INVALID });
      return;
    }
    setAllowing(true);
    try {
      await onSave(form.getValues(), true, photo);
    } catch (error) {
      setDuplicateMessage(null);
      form.setError("root", { message: getErrorMessage(error) });
    } finally {
      setAllowing(false);
    }
  }

  function addTag() {
    const value = tag.trim();
    if (!value) {
      return;
    }
    if (!isTag(value) || tags.includes(value) || tags.length >= 10) {
      form.setError("tags", { message: "Member values are not valid" });
      return;
    }
    const next = [...tags, value];
    form.clearErrors("tags");
    setTags(next);
    form.setValue("tags", next, { shouldDirty: true });
    setTag("");
  }

  const shownPhoto = preview ?? currentPhoto;

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {errors.root ? (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {errors.root.message}
        </p>
      ) : null}
      {duplicateMessage ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2"
          role="alert"
        >
          <p className="text-sm text-destructive">{duplicateMessage}</p>
          <Button type="button" variant="outline" size="sm" disabled={submitting} onClick={() => void addAnyway()}>
            {allowing ? "Saving" : "Add anyway"}
          </Button>
        </div>
      ) : null}
      <div className="flex items-center gap-4 rounded-xl border border-dashed border-border bg-muted/30 p-4">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-background">
          {shownPhoto ? (
            // A local preview, or the private stored photo, which the API serves with the session cookie.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shownPhoto}
              alt=""
              width={64}
              height={64}
              className="size-full object-cover"
              onError={() => {
                if (shownPhoto === storedPhoto) {
                  setFailedPhoto(storedPhoto);
                }
              }}
            />
          ) : (
            <UserRoundIcon className="size-7 text-muted-foreground" aria-hidden />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <p className="text-sm font-medium">
              Photo{mode === "create" ? <span className="text-destructive"> *</span> : null}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {image ? image.name : "PNG, JPEG, WEBP, or GIF. At most 2 MB."}
            </p>
          </div>
          <input
            id="member-photo"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            disabled={submitting}
            className="peer sr-only"
            onChange={(event) => {
            const input = event.target;
            const picked = input.files?.[0];
            if (!picked) {
              return;
            }
            void optimizeImage(picked, "photo").then(keepMemberImage).then((next) => {
              input.value = "";
              if (!next) {
                form.setError("root", { message: MEMBER_IMAGE_INVALID });
                return;
              }
              form.clearErrors("root");
              setImage(next);
              setPreview((current) => {
                if (current) {
                  URL.revokeObjectURL(current);
                }
                return URL.createObjectURL(next);
              });
            });
            }}
          />
          <label
            htmlFor="member-photo"
            aria-disabled={submitting || undefined}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "cursor-pointer peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
              submitting && "pointer-events-none opacity-50",
            )}
          >
            <UploadIcon aria-hidden />
            {shownPhoto ? "Change photo" : "Upload photo"}
          </label>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="member-name" label="Full name" autoComplete="off" error={errors.fullName?.message} {...form.register("fullName")} />
        <FormField id="member-contact" label="Contact" autoComplete="off" error={errors.contact?.message} {...form.register("contact")} />
        <ChoiceSelect
          id="member-gender"
          label="Gender"
          value={gender}
          items={GENDER_CHOICES}
          placeholder={mode === "create" ? "Select gender" : "Unset"}
          error={errors.gender?.message}
          onChange={(next) => {
            if (next !== "" && !isMemberGender(next)) {
              return;
            }
            setGender(next);
            form.setValue("gender", next, { shouldDirty: true, shouldValidate: true });
          }}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="member-notes">
          Notes <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id="member-notes"
          rows={3}
          aria-invalid={errors.notes ? true : undefined}
          {...form.register("notes")}
        />
        {errors.notes ? <p className="text-sm text-destructive">{errors.notes.message}</p> : null}
      </div>
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <Label htmlFor="member-tag">
            Tags <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <span className="text-xs text-muted-foreground tabular-nums">{tags.length}/10</span>
        </div>
        <div className="flex gap-2">
          <Input
            id="member-tag"
            value={tag}
            placeholder="Type a tag and press Enter"
            className="h-9 min-w-0 flex-1"
            aria-invalid={errors.tags ? true : undefined}
            disabled={tags.length >= 10}
            onChange={(event) => setTag(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addTag();
              }
            }}
          />
          <Button type="button" variant="outline" size="lg" disabled={!tag.trim() || tags.length >= 10} onClick={addTag}>
            <PlusIcon aria-hidden />
            Add
          </Button>
        </div>
        {tags.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {tags.map((label) => (
              <li
                key={label}
                className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-muted/50 pr-1 pl-2.5 text-xs font-medium"
              >
                {label}
                <button
                  type="button"
                  aria-label={`Remove tag ${label}`}
                  className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  onClick={() => {
                    const next = tags.filter((item) => item !== label);
                    setTags(next);
                    form.setValue("tags", next, { shouldDirty: true });
                  }}
                >
                  <XIcon className="size-3" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="text-xs text-muted-foreground">Saving replaces the whole list.</p>
        {errors.tags?.message ? <p className="text-sm text-destructive">{errors.tags.message}</p> : null}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" disabled={submitting} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting && !allowing ? "Saving" : mode === "create" ? "Add member" : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  );
}
