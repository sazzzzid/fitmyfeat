import { z } from "zod";

export function textLengthError(value: string, max: number, empty: string, long: string): string | null {
  const text = value.trim();
  if (text.length < 1) {
    return empty;
  }
  if (text.length > max) {
    return long;
  }
  return null;
}

function limitedText(max: number, empty: string, long: string) {
  return z.string().superRefine((value, ctx) => {
    const message = textLengthError(value, max, empty, long);
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  });
}

export const reasonSchema = z.object({
  reason: limitedText(500, "Enter a reason.", "Reason must be 500 characters or fewer."),
});

export const categoryNameSchema = z.object({
  name: limitedText(80, "Enter a category name.", "Name must be 80 characters or fewer."),
});

export const productFormSchema = z.object({
  name: limitedText(120, "Enter a product name.", "Name must be 120 characters or fewer."),
  categoryId: z.string().trim().min(1, "Choose a category."),
});

export type ReasonValues = z.infer<typeof reasonSchema>;
export type CategoryNameValues = z.infer<typeof categoryNameSchema>;
export type ProductFormValues = z.infer<typeof productFormSchema>;

export function categoryNamePatch(currentName: string, nextName: string): { name: string } | { error: string } {
  const name = nextName.trim();
  if (name === currentName) {
    return { error: "Change the name." };
  }
  return { name };
}

export function productPatch(
  current: { name: string; categoryId: string },
  next: { name: string; categoryId: string },
): { name?: string; categoryId?: string } | { error: string } {
  const name = next.name.trim();
  const patch: { name?: string; categoryId?: string } = {};
  if (name !== current.name) {
    patch.name = name;
  }
  if (next.categoryId !== current.categoryId) {
    patch.categoryId = next.categoryId;
  }
  if (patch.name === undefined && patch.categoryId === undefined) {
    return { error: "Change the name or the category." };
  }
  return patch;
}
