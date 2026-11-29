"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, FormNotice, SubmitButton } from "@/components/auth/auth-card";
import { PasswordField } from "@/components/auth/password-field";
import { FormField } from "@/components/layout/form-field";
import { toast } from "@/components/ui/toast";
import { ROUTES } from "@/constants/routes";
import { register } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { AUTH_COPY } from "@/lib/auth/flow";

interface RegisterValues {
  email: string;
  password: string;
  confirm: string;
}

export function RegisterForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const form = useForm<RegisterValues>({
    defaultValues: { email: "", password: "", confirm: "" },
  });
  const error = form.formState.errors.root?.message ?? null;

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root");
    if (values.password !== values.confirm) {
      form.setError("root", { message: AUTH_COPY.passwordMismatch });
      return;
    }
    setPending(true);
    try {
      await register(values.email, values.password);
      toast.add({ title: "Account created", type: "success" });
      router.push(ROUTES.login);
    } catch (caught) {
      form.setError("root", { message: getErrorMessage(caught) });
    } finally {
      setPending(false);
    }
  });

  return (
    <AuthCard backHref={ROUTES.login} description="Create a gym owner account. You can sign in after this.">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormField id="email" label="Email" type="email" autoComplete="email" {...form.register("email")} />
        <PasswordField id="password" label="Password" autoComplete="new-password" {...form.register("password")} />
        <PasswordField
          id="confirm"
          label="Confirm password"
          autoComplete="new-password"
          {...form.register("confirm")}
        />
        <SubmitButton pending={pending}>Create account</SubmitButton>
        <FormNotice message={error} tone="error" />
        <p className="text-sm text-muted-foreground">
          Already registered?{" "}
          <Link href={ROUTES.login} className="text-foreground underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
