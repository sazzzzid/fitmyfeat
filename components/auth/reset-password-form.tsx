"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, FormNotice, SubmitButton } from "@/components/auth/auth-card";
import { PasswordField } from "@/components/auth/password-field";
import { ROUTES } from "@/constants/routes";
import { resetPassword } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { AUTH_COPY, offersNewResetLink, resetPasswordClientMessage, resetToken } from "@/lib/auth/flow";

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
  const [pending, setPending] = useState(false);
  const form = useForm<ResetValues>({
    defaultValues: { password: "", confirm: "" },
  });
  const error = form.formState.errors.root?.message ?? null;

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
    const clientMessage = resetPasswordClientMessage(values.password, values.confirm);
    form.clearErrors("root");
    if (clientMessage) {
      form.setError("root", { message: clientMessage });
      return;
    }
    setPending(true);
    try {
      await resetPassword(token, values.password);
      router.replace(`${ROUTES.login}?reset=1`);
    } catch (caught) {
      form.setError("root", { message: getErrorMessage(caught) });
    } finally {
      setPending(false);
    }
  });

  return (
    <AuthCard>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <PasswordField id="password" label="New password" autoComplete="new-password" {...form.register("password")} />
        <PasswordField
          id="confirm"
          label="Confirm password"
          autoComplete="new-password"
          {...form.register("confirm")}
        />
        <SubmitButton pending={pending}>Reset password</SubmitButton>
        <FormNotice message={error} tone="error" />
        {error && offersNewResetLink(error) ? <ResetLink /> : null}
      </form>
    </AuthCard>
  );
}
