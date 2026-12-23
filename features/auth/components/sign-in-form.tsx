"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, FormNotice, SubmitButton } from "@/features/auth/components/auth-card";
import { PasswordField } from "@/features/auth/components/password-field";
import { FormField } from "@/components/layout/form-field";
import { ROUTES } from "@/constants/routes";
import { useRetryCooldown } from "@/hooks/use-retry-cooldown";
import { signIn } from "@/features/auth/api/auth.fetchers";
import { getCurrentUser } from "@/lib/session/session.fetchers";
import { getErrorMessage } from "@/lib/api/client";
import { sessionKeys } from "@/lib/session/session.keys";
import { AUTH_COPY, safeNextPath, signInFormMessage } from "@/lib/session/flow";
import { cooldownSeconds } from "@/lib/api/rate-limit";
import { homePath, markSessionBounce } from "@/lib/session/session";

interface SignInValues {
  email: string;
  password: string;
}

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const cooldown = useRetryCooldown();
  const [pending, setPending] = useState(false);
  const form = useForm<SignInValues>({
    defaultValues: { email: "", password: "" },
  });

  const resetNotice = searchParams.get("reset") === "1" ? AUTH_COPY.passwordReset : null;
  const next = safeNextPath(searchParams.get("next"));
  const error = form.formState.errors.root?.message ?? null;

  const onSubmit = form.handleSubmit(async (values) => {
    setPending(true);
    try {
      await signIn(values.email, values.password);
      const user = await getCurrentUser();
      queryClient.setQueryData(sessionKeys.currentUser, user);
      markSessionBounce();
      router.replace(next ?? homePath(user) ?? ROUTES.home);
    } catch (caught) {
      const wait = cooldownSeconds(caught);
      if (wait !== null) {
        cooldown.start(wait);
        form.setError("root", { message: AUTH_COPY.tooManyAttempts });
      } else {
        form.setError("root", { message: signInFormMessage(getErrorMessage(caught)) });
      }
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
        <SubmitButton pending={pending} cooldownSeconds={cooldown.secondsLeft}>
          Sign In
        </SubmitButton>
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
