"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, FormNotice, SubmitButton } from "@/features/auth/components/auth-card";
import { FormField } from "@/components/layout/form-field";
import { ROUTES } from "@/constants/routes";
import { useRetryCooldown } from "@/hooks/use-retry-cooldown";
import { forgotPassword } from "@/features/auth/api/auth.fetchers";
import { getErrorMessage } from "@/lib/api/client";
import { AUTH_COPY } from "@/lib/session/flow";
import { cooldownSeconds } from "@/lib/api/rate-limit";

interface ForgotValues {
  email: string;
}

export function ForgotPasswordForm() {
  const cooldown = useRetryCooldown();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const form = useForm<ForgotValues>({
    defaultValues: { email: "" },
  });

  const error = form.formState.errors.root?.message ?? null;

  const onSubmit = form.handleSubmit(async (values) => {
    setPending(true);
    setNotice(null);
    form.clearErrors("root");
    try {
      const message = await forgotPassword(values.email);
      setNotice(message);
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
    <AuthCard backHref={ROUTES.login} description="Enter your email and we will send a reset link.">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormField id="email" label="Email" type="email" autoComplete="email" {...form.register("email")} />
        <SubmitButton pending={pending} cooldownSeconds={cooldown.secondsLeft}>
          Send reset link
        </SubmitButton>
        <FormNotice message={error ?? notice} tone={error ? "error" : "success"} />
      </form>
    </AuthCard>
  );
}
