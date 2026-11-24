import Link from "next/link";
import { ROUTES } from "@/constants/routes";

export function MemberGymBlocked() {
  return (
    <div className="max-w-lg space-y-3 rounded-xl border border-border bg-card px-6 py-5">
      <p className="text-sm">Member management is available after your gym is approved.</p>
      <Link href={ROUTES.ownerProfile} className="text-sm underline-offset-4 hover:underline">
        Go to my gym
      </Link>
    </div>
  );
}
