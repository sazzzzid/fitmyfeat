"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, FormNotice, SubmitButton } from "@/components/auth/auth-card";
import { FormField } from "@/components/layout/form-field";
import { ROUTES } from "@/constants/routes";
import { forgotPassword } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";

interface ForgotValues {
  email: string;
}

export function ForgotPasswordForm() {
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
      form.setError("root", { message: getErrorMessage(caught) });
    } finally {
      setPending(false);
    }
  });

  return (
    <AuthCard backHref={ROUTES.login} description="Enter your email and we will send a reset link.">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormField id="email" label="Email" type="email" autoComplete="email" {...form.register("email")} />
        <SubmitButton pending={pending}>Send reset link</SubmitButton>
        <FormNotice message={error ?? notice} tone={error ? "error" : "success"} />
      </form>
    </AuthCard>
  );
}
