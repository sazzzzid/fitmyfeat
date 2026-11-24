import Link from "next/link";
import { ROUTES } from "@/constants/routes";

export default function StaffDisabledPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4">
      <div className="max-w-md space-y-4 text-center">
        <h1 className="text-xl font-semibold">Staff account is disabled.</h1>
        <Link href={ROUTES.login} className="text-sm underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
