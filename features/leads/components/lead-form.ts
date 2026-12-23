import { isUtcDay } from "@/components/owner/attendance-form";
import { API_MESSAGES } from "@/constants/api-messages";
import { ApiError, isStatus } from "@/lib/api/client";
import type { LeadDetail, LeadSource, LeadStage, TrialStatus } from "@/features/leads/types/lead";
import { LEAD_SOURCES, LEAD_STAGES, TRIAL_STATUSES } from "@/features/leads/types/lead";

export const LEAD_INVALID = "Lead values are not valid";
export const WEBSITE_NOT_FOUND = "Website was not found";

const SUBDOMAIN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const SOURCE_LABEL: Record<LeadSource, string> = {
  manual: "Manual",
  website: "Website",
  walk_in: "Walk-in",
};

export const STAGE_LABEL: Record<LeadStage, string> = {
  new: "New",
  contacted: "Contacted",
  trial: "Trial",
  converted: "Converted",
  lost: "Lost",
};

export const TRIAL_LABEL: Record<TrialStatus, string> = {
  scheduled: "Scheduled",
  attended: "Attended",
  missed: "Missed",
  cancelled: "Cancelled",
};

export function leadCreate(input: {
  fullName: string;
  contact: string;
  source: string;
  note: string;
}): { fullName: string; contact: string; source: LeadSource; note?: string } | { error: string } {
  if (!isText(input.fullName, 80) || !isText(input.contact, 80) || !isSource(input.source)) {
    return { error: LEAD_INVALID };
  }
  const body: { fullName: string; contact: string; source: LeadSource; note?: string } = {
    fullName: input.fullName,
    contact: input.contact,
    source: input.source,
  };
  if (input.note.length > 0) {
    if (!isText(input.note, 200)) {
      return { error: LEAD_INVALID };
    }
    body.note = input.note;
  }
  return body;
}

export function websiteEnquiry(input: {
  subdomain: string;
  fullName: string;
  contact: string;
  note: string;
}): { subdomain: string; fullName: string; contact: string; note?: string } | { error: string } {
  const lead = leadCreate({ ...input, source: "website" });
  if ("error" in lead || !SUBDOMAIN.test(input.subdomain)) {
    return { error: LEAD_INVALID };
  }
  return { subdomain: input.subdomain, fullName: lead.fullName, contact: lead.contact, ...(lead.note ? { note: lead.note } : {}) };
}

export function websiteTrial(input: {
  subdomain: string;
  fullName: string;
  contact: string;
  trialOn: string;
  note: string;
}): { subdomain: string; fullName: string; contact: string; trialOn: string; note?: string } | { error: string } {
  const enquiry = websiteEnquiry(input);
  if ("error" in enquiry || !isUtcDay(input.trialOn)) {
    return { error: LEAD_INVALID };
  }
  return { ...enquiry, trialOn: input.trialOn };
}

/** The public form uses one failure for an unknown, inactive, unpublished, or inactive-gym website. */
export function publicEnquiryMessage(error: unknown): string {
  if (error instanceof ApiError && (error.message === API_MESSAGES.enquiriesClosed || error.message === API_MESSAGES.trialsClosed)) {
    return error.message;
  }
  return isStatus(error, 400) ? LEAD_INVALID : WEBSITE_NOT_FOUND;
}

export function leadPatch(
  current: Pick<LeadDetail, "fullName" | "contact" | "stage" | "lostReason" | "memberId">,
  draft: { fullName: string; contact: string; stage: string; lostReason: string; memberId: string; clearMember: boolean },
): { fullName?: string; contact?: string; stage?: LeadStage; lostReason?: string; memberId?: string | null } | { error: string } {
  if (!isStage(draft.stage)) {
    return { error: LEAD_INVALID };
  }
  const body: { fullName?: string; contact?: string; stage?: LeadStage; lostReason?: string; memberId?: string | null } = {};
  if (draft.fullName !== current.fullName) {
    if (!isText(draft.fullName, 80)) {
      return { error: LEAD_INVALID };
    }
    body.fullName = draft.fullName;
  }
  if (draft.contact !== current.contact) {
    if (!isText(draft.contact, 80)) {
      return { error: LEAD_INVALID };
    }
    body.contact = draft.contact;
  }
  if (draft.stage !== current.stage) {
    body.stage = draft.stage;
  }
  if (draft.stage === "lost") {
    const reason = draft.lostReason;
    if ((body.stage || reason !== (current.lostReason ?? "")) && !isText(reason, 200)) {
      return { error: LEAD_INVALID };
    }
    if (body.stage || reason !== (current.lostReason ?? "")) {
      body.lostReason = reason;
      body.stage = "lost";
    }
  }
  if (draft.stage === "converted") {
    if (draft.clearMember) {
      body.memberId = null;
      body.stage = "converted";
    } else if (draft.memberId !== (current.memberId ?? "")) {
      if (!UUID.test(draft.memberId)) {
        return { error: LEAD_INVALID };
      }
      body.memberId = draft.memberId;
      body.stage = "converted";
    }
  }
  if (Object.keys(body).length === 0) {
    return { error: LEAD_INVALID };
  }
  return body;
}

export function followUpBody(input: { dueOn: string; note: string }): { dueOn: string; note: string } | { error: string } {
  if (!isUtcDay(input.dueOn) || !isText(input.note, 200)) {
    return { error: LEAD_INVALID };
  }
  return input;
}

export function trialBody(input: { trialOn: string; note: string }): { trialOn: string; note?: string } | { error: string } {
  if (!isUtcDay(input.trialOn)) {
    return { error: LEAD_INVALID };
  }
  if (input.note.length === 0) {
    return { trialOn: input.trialOn };
  }
  if (!isText(input.note, 200)) {
    return { error: LEAD_INVALID };
  }
  return { trialOn: input.trialOn, note: input.note };
}

export function trialPatch(input: {
  status: string;
  note: string;
  clearNote: boolean;
}): { status: TrialStatus; note?: string | null } | { error: string } {
  if (!isTrialStatus(input.status)) {
    return { error: LEAD_INVALID };
  }
  const body: { status: TrialStatus; note?: string | null } = { status: input.status };
  if (input.clearNote) {
    body.note = null;
  } else if (input.note.length > 0) {
    if (!isText(input.note, 200)) {
      return { error: LEAD_INVALID };
    }
    body.note = input.note;
  }
  return body;
}

export function noteBody(body: string): string | { error: string } {
  if (!isText(body, 200)) {
    return { error: LEAD_INVALID };
  }
  return body;
}

export function isLeadClosed(stage: LeadStage): boolean {
  return stage === "converted" || stage === "lost";
}

function isText(value: string, max: number): boolean {
  return value.length >= 1 && value.length <= max && /\S/.test(value);
}

function isSource(value: string): value is LeadSource {
  return (LEAD_SOURCES as readonly string[]).includes(value);
}

function isStage(value: string): value is LeadStage {
  return (LEAD_STAGES as readonly string[]).includes(value);
}

function isTrialStatus(value: string): value is TrialStatus {
  return (TRIAL_STATUSES as readonly string[]).includes(value);
}
