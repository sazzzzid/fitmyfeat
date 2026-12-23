import { Suspense } from "react";
import { RedirectIfSignedIn, SignInForm } from "@/features/auth";

export default function SignInPage() {
  return (
    <RedirectIfSignedIn>
      <Suspense fallback={null}>
        <SignInForm />
      </Suspense>
    </RedirectIfSignedIn>
  );
}
