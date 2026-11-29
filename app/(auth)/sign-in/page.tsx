import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/components/auth/redirect-if-signed-in";
import { SignInForm } from "@/components/auth/sign-in-form";

export default function SignInPage() {
  return (
    <RedirectIfSignedIn>
      <Suspense fallback={null}>
        <SignInForm />
      </Suspense>
    </RedirectIfSignedIn>
  );
}
