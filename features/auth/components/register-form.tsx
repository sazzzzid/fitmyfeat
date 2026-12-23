"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, FormNotice, SubmitButton } from "@/features/auth/components/auth-card";
import { PasswordField } from "@/features/auth/components/password-field";
import { FormField } from "@/components/layout/form-field";
import { toast } from "@/components/ui/toast";
import { ROUTES } from "@/constants/routes";
import { useRetryCooldown } from "@/hooks/use-retry-cooldown";
import { register } from "@/features/auth/api/auth.fetchers";
import { getErrorMessage } from "@/lib/api/client";
import { AUTH_COPY } from "@/lib/session/flow";
import { newPasswordMessage } from "@/lib/password-rules";
import { cooldownSeconds } from "@/lib/api/rate-limit";

interface RegisterValues {
  email: string;
  password: string;
  confirm: string;
}

export function RegisterForm() {
  const router = useRouter();
  const cooldown = useRetryCooldown();
  const [pending, setPending] = useState(false);
  const form = useForm<RegisterValues>({
    defaultValues: { email: "", password: "", confirm: "" },
  });

  const { errors } = form.formState;
  const error = errors.root?.message ?? null;

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors();
    const passwordMessage = newPasswordMessage(values.password);
    if (passwordMessage) {
      form.setError("password", { message: passwordMessage });
      return;
    }
    if (values.password !== values.confirm) {
      form.setError("confirm", { message: AUTH_COPY.passwordMismatch });
      return;
    }
    setPending(true);
    try {
      await register(values.email, values.password);
      toast.add({ title: "Account created", type: "success" });
      router.push(ROUTES.login);
    } catch (caught) {
      const wait = cooldownSeconds(caught);
      if (wait !== null) {
        cooldown.start(wait);
      }
      form.setError("root", { message: wait !== null ? AUTH_COPY.tooManyAttempts : getErrorMessage(caught) });
    } finally {
      setPending(false);
    }
  });

  return (
    <AuthCard backHref={ROUTES.login} description="Create a gym owner account. You can sign in after this.">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormField id="email" label="Email" type="email" autoComplete="email" {...form.register("email")} />
        <PasswordField
          id="password"
          label="Password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...form.register("password")}
        />
        <PasswordField
          id="confirm"
          label="Confirm password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...form.register("confirm")}
        />
        <SubmitButton pending={pending} cooldownSeconds={cooldown.secondsLeft}>
          Create account
        </SubmitButton>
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
