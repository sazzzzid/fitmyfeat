"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, FormNotice, SubmitButton } from "@/components/auth/auth-card";
import { PasswordField } from "@/components/auth/password-field";
import { FormField } from "@/components/layout/form-field";
import { ROUTES } from "@/constants/routes";
import { getCurrentUser, signIn } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { AUTH_COPY, signInFormMessage } from "@/lib/auth/flow";
import { homePath } from "@/lib/auth/session";

interface SignInValues {
  email: string;
  password: string;
}

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const form = useForm<SignInValues>({
    defaultValues: { email: "", password: "" },
  });
  const resetNotice = searchParams.get("reset") === "1" ? AUTH_COPY.passwordReset : null;
  const error = form.formState.errors.root?.message ?? null;

  const onSubmit = form.handleSubmit(async (values) => {
    setPending(true);
    try {
      await signIn(values.email, values.password);
      const user = await getCurrentUser();
      queryClient.setQueryData(queryKeys.currentUser, user);
      router.replace(homePath(user) ?? ROUTES.home);
    } catch (caught) {
      form.setError("root", { message: signInFormMessage(getErrorMessage(caught)) });
    } finally {
      setPending(false);
    }
  });

  return (
    <AuthCard>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormField id="email" label="Email" type="email" autoComplete="email" {...form.register("email")} />
        <PasswordField
          id="password"
          label="Password"
          autoComplete="current-password"
          {...form.register("password")}
        />
        <Link href={ROUTES.forgotPassword} className="inline-block text-sm text-foreground underline-offset-4 hover:underline">
          Forgot Password?
        </Link>
        <SubmitButton pending={pending}>Sign In</SubmitButton>
        <FormNotice message={error ?? resetNotice} tone={error ? "error" : "success"} />
        <p className="text-sm text-muted-foreground">
          No account?{" "}
          <Link href={ROUTES.register} className="text-foreground underline-offset-4 hover:underline">
            Register
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
