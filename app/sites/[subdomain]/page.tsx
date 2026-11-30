import { Suspense } from "react";
import { GymSiteRoute } from "@/components/public/gym-site";

export default function PublicGymPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-16 text-sm">Loading</main>}>
      <GymSiteRoute />
    </Suspense>
  );
}
