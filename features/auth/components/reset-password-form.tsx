"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, FormNotice, SubmitButton } from "@/features/auth/components/auth-card";
import { PasswordField } from "@/features/auth/components/password-field";
import { ROUTES } from "@/constants/routes";
import { useRetryCooldown } from "@/hooks/use-retry-cooldown";
import { resetPassword } from "@/features/auth/api/auth.fetchers";
import { getErrorMessage } from "@/lib/api/client";
import { AUTH_COPY, offersNewResetLink, resetToken } from "@/lib/session/flow";
import { newPasswordMessage } from "@/lib/password-rules";
import { cooldownSeconds } from "@/lib/api/rate-limit";

interface ResetValues {
  password: string;
  confirm: string;
}

function ResetLink() {
  return (
    <Link href={ROUTES.forgotPassword} className="inline-block text-sm text-foreground underline-offset-4 hover:underline">
      Forgot Password?
    </Link>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = resetToken(searchParams.get("token"));
  const cooldown = useRetryCooldown();
  const [pending, setPending] = useState(false);
  const form = useForm<ResetValues>({
    defaultValues: { password: "", confirm: "" },
  });

  const { errors } = form.formState;
  const error = errors.root?.message ?? null;

  if (!token) {
    return (
      <AuthCard>
        <div className="space-y-5">
          <FormNotice message={AUTH_COPY.resetInvalid} tone="error" />
          <ResetLink />
        </div>
      </AuthCard>
    );
  }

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
      await resetPassword(token, values.password);
      router.replace(`${ROUTES.login}?reset=1`);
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
    <AuthCard>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <PasswordField
          id="password"
          label="New password"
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
          Reset password
        </SubmitButton>
        <FormNotice message={error} tone="error" />
        {error && offersNewResetLink(error) ? <ResetLink /> : null}
      </form>
    </AuthCard>
  );
}
