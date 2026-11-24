import { z } from "zod";
import type {
  CreateStaffRequest,
  RoleTemplateName,
  StaffTitle,
  UpdateStaffRequest,
} from "@/types/staff";

export const STAFF_TITLES = ["trainer", "reception", "accountant"] as const satisfies readonly StaffTitle[];

export const ROLE_TEMPLATE_NAMES = ["Owner", "Manager", "Staff"] as const satisfies readonly RoleTemplateName[];

const TITLE_LABEL: Record<StaffTitle, string> = {
  trainer: "Trainer",
  reception: "Reception",
  accountant: "Accountant",
};

const NOT_ONLY_WHITESPACE = /[^ \t\r\n]/;

export function staffTitleLabel(title: StaffTitle): string {
  return TITLE_LABEL[title];
}

/** The backend trims only space, tab, CR, and LF from the ends, then stores that email. */
export function trimStaffEmail(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && isEdgeWhitespace(value[start] ?? "")) {
    start += 1;
  }
  while (end > start && isEdgeWhitespace(value[end - 1] ?? "")) {
    end -= 1;
  }
  return value.slice(start, end);
}

function isEdgeWhitespace(character: string): boolean {
  return character === " " || character === "\t" || character === "\r" || character === "\n";
}

function isEmail(value: string): boolean {
  const email = trimStaffEmail(value);
  if (email.length < 3 || email.length > 254) {
    return false;
  }
  if (/[ \t\r\n]/.test(email)) {
    return false;
  }
  const at = email.indexOf("@");
  return at > 0 && at < email.length - 1 && email.indexOf("@", at + 1) === -1;
}

export const staffPasswordSchema = z
  .string()
  .min(1, "Password is required")
  .max(128, "Password must be 128 characters or fewer");

const fullNameSchema = z
  .string()
  .min(1, "Full name is required")
  .max(100, "Full name must be 100 characters or fewer")
  .regex(NOT_ONLY_WHITESPACE, "Full name is required");

export const createStaffSchema = z.object({
  email: z.string().refine(isEmail, "Enter a valid email"),
  password: staffPasswordSchema,
  fullName: fullNameSchema,
  title: z.enum(STAFF_TITLES, "Choose a title"),
  template: z.enum(ROLE_TEMPLATE_NAMES, "Choose a template"),
});

export type CreateStaffValues = z.infer<typeof createStaffSchema>;

export const editStaffSchema = z.object({
  fullName: fullNameSchema,
  title: z.enum(STAFF_TITLES, "Choose a title"),
  template: z.enum(ROLE_TEMPLATE_NAMES, "Choose a template"),
  view: z.boolean(),
  create: z.boolean(),
  manage: z.boolean(),
  password: z.string().max(128, "Password must be 128 characters or fewer"),
});

export type EditStaffValues = z.infer<typeof editStaffSchema>;

/** Flags are copied from the template. They are never sent on create. */
export function toCreateRequest(values: CreateStaffValues): CreateStaffRequest {
  return {
    email: trimStaffEmail(values.email),
    password: values.password,
    fullName: values.fullName,
    title: values.title,
    template: values.template,
  };
}

export function toDetailsPatch(
  values: Pick<EditStaffValues, "fullName" | "title">,
  staff: Pick<EditStaffValues, "fullName" | "title">,
): Pick<UpdateStaffRequest, "fullName" | "title"> | null {
  const body: Pick<UpdateStaffRequest, "fullName" | "title"> = {};
  if (values.fullName !== staff.fullName) {
    body.fullName = values.fullName;
  }
  if (values.title !== staff.title) {
    body.title = values.title;
  }
  return Object.keys(body).length > 0 ? body : null;
}

/** Recopies the template. Must not include view, create, or manage. */
export function toTemplatePatch(template: RoleTemplateName): Pick<UpdateStaffRequest, "template"> {
  return { template };
}

/** Sets flags and leaves the template name. Must not include template. */
export function toFlagsPatch(
  values: Pick<EditStaffValues, "view" | "create" | "manage">,
  staff: Pick<EditStaffValues, "view" | "create" | "manage">,
): Pick<UpdateStaffRequest, "view" | "create" | "manage"> | null {
  const body: Pick<UpdateStaffRequest, "view" | "create" | "manage"> = {};
  if (values.view !== staff.view) {
    body.view = values.view;
  }
  if (values.create !== staff.create) {
    body.create = values.create;
  }
  if (values.manage !== staff.manage) {
    body.manage = values.manage;
  }
  return Object.keys(body).length > 0 ? body : null;
}

/** Empty or too long returns null so the caller does not send a password. */
export function toPasswordPatch(password: string): Pick<UpdateStaffRequest, "password"> | null {
  if (password.length < 1 || password.length > 128) {
    return null;
  }
  return { password };
}
