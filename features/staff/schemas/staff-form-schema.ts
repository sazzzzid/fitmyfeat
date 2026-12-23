import { z } from "zod";
import { newPasswordMessage, newPasswordSchema, PASSWORD_MAX_LENGTH, PASSWORD_RULE_MESSAGE } from "@/lib/password-rules";
import type {
  CreateStaffRequest,
  RoleTemplateName,
  StaffMember,
  StaffTitle,
  UpdateStaffRequest,
} from "@/features/staff/types/staff";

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

export const staffPasswordSchema = newPasswordSchema;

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
  /** Blank leaves the password unchanged. */
  password: z.string().max(PASSWORD_MAX_LENGTH, PASSWORD_RULE_MESSAGE),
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

/** A password outside the rule returns null so the caller does not send it. */
export function toPasswordPatch(password: string): Pick<UpdateStaffRequest, "password"> | null {
  if (newPasswordMessage(password) !== null) {
    return null;
  }
  return { password };
}

export interface StaffEditPlan {
  /**
   * Sent in order. `template` is never in the same body as `view`, `create`, or `manage`:
   * the API rejects that combination.
   */
  accounts: UpdateStaffRequest[];
}

/**
 * One save. A blank password is left unchanged. When the template changes and the switches
 * still match that template, only the template is sent, because applying it sets the flags.
 */
export function staffEditPlan(
  staff: Pick<StaffMember, "fullName" | "title" | "template" | "view" | "create" | "manage">,
  values: EditStaffValues,
  templateFlags: { view: boolean; create: boolean; manage: boolean } | null,
): StaffEditPlan | { error: string } {
  const shared: UpdateStaffRequest = {};
  if (values.fullName !== staff.fullName) {
    shared.fullName = values.fullName;
  }
  if (values.title !== staff.title) {
    shared.title = values.title;
  }
  if (values.password.length > 0) {
    const parsed = staffPasswordSchema.safeParse(values.password);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? PASSWORD_RULE_MESSAGE };
    }
    shared.password = parsed.data;
  }

  const flags = { view: values.view, create: values.create, manage: values.manage };
  const templateChanged = values.template !== staff.template;
  if (templateChanged) {
    const withTemplate: UpdateStaffRequest = { ...shared, template: values.template };
    const followsTemplate =
      templateFlags !== null &&
      flags.view === templateFlags.view &&
      flags.create === templateFlags.create &&
      flags.manage === templateFlags.manage;
    if (followsTemplate) {
      return { accounts: [withTemplate] };
    }
    const flagsChanged = flags.view !== staff.view || flags.create !== staff.create || flags.manage !== staff.manage;
    return { accounts: flagsChanged ? [withTemplate, flags] : [withTemplate] };
  }

  const flagPatch = toFlagsPatch(flags, staff);
  const body: UpdateStaffRequest = { ...shared, ...(flagPatch ?? {}) };
  return { accounts: Object.keys(body).length > 0 ? [body] : [] };
}
