"use client";

import { DietTemplates } from "@/components/owner/diet-templates";
import { ExerciseLibrary } from "@/components/owner/exercise-library";
import { MemberCoaching } from "@/components/owner/member-coaching";
import { memberCapabilities } from "@/components/owner/member-capabilities";
import { WorkoutTemplates } from "@/components/owner/workout-templates";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { useCurrentUser } from "@/hooks/use-auth";

export function WorkoutView() {
  const user = useCurrentUser();
  if (!user.data) {
    return null;
  }
  const capabilities = memberCapabilities(user.data);
  if (!capabilities.view) {
    return <ForbiddenBlock />;
  }
  return (
    <div className="space-y-8">
      <p className="max-w-2xl text-sm text-muted-foreground">
        A member has one current workout and one current diet. Assigning again replaces that plan. Weights are shown in kilograms.
      </p>
      <ExerciseLibrary canManage={capabilities.manage} />
      <WorkoutTemplates canManage={capabilities.manage} />
      <DietTemplates canManage={capabilities.manage} />
      <MemberCoaching canManage={capabilities.manage} />
    </div>
  );
}
