import { RedirectIfSignedIn, RegisterForm } from "@/features/auth";

export default function RegisterPage() {
  return (
    <RedirectIfSignedIn>
      <RegisterForm />
    </RedirectIfSignedIn>
  );
}
