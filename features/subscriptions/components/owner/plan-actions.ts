import { SUBSCRIPTION_STATUS } from "@/constants/permissions";
import type { Plan } from "@/features/subscriptions/types/plan";
import type { MySubscriptionResponse } from "@/features/subscriptions/types/subscription";

/**
 * - `request`: no pending request yet.
 * - `switch`: a request is pending for a different plan; requesting replaces it.
 * - `requested`: this plan is the pending request.
 * - `hidden`: this plan is the active plan in effect.
 */
export type RequestAction = "request" | "switch" | "requested" | "hidden";

export interface PlanActions {
  canStartTrial: boolean;
  request: RequestAction;
}

/**
 * Decides which buttons a plan card shows. This is UX only: the backend enforces one trial per gym,
 * no trial while a plan is in effect, and no request for the active plan, and its errors are shown.
 */
export function planActions(plan: Pick<Plan, "code" | "trialDays">, me: MySubscriptionResponse | null): PlanActions {
  if (!me) {
    return { canStartTrial: false, request: "hidden" };
  }
  const { current, pending, trialUsed } = me;
  const running =
    current !== null &&
    (current.status === SUBSCRIPTION_STATUS.TRIALING || current.status === SUBSCRIPTION_STATUS.ACTIVE);

  const canStartTrial = plan.trialDays > 0 && !trialUsed && !running;

  let request: RequestAction = "request";
  if (current?.status === SUBSCRIPTION_STATUS.ACTIVE && current.planCode === plan.code) {
    request = "hidden";
  } else if (pending?.planCode === plan.code) {
    request = "requested";
  } else if (pending) {
    request = "switch";
  }

  return { canStartTrial, request };
}
