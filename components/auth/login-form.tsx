"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { getCurrentUser, signIn } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { homePath, startSession } from "@/lib/auth/session";
import { ROUTES } from "@/constants/routes";

const schema = z.object({
  email: z.string().trim().min(1, "Email is required"),
  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Password must be 128 characters or fewer"),
});

type FormValues = z.infer<typeof schema>;

export function LoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const session = await signIn(values.email, values.password);
      startSession(session.accessToken);
      const user = await getCurrentUser();
      queryClient.setQueryData(queryKeys.currentUser, user);
      router.replace(homePath(user) ?? ROUTES.home);
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <p className="text-sm font-medium text-primary-strong">Shark</p>
        <h1 className="text-[1.75rem] leading-9 font-semibold tracking-tight">Sign in</h1>
        <p className="text-sm text-muted-foreground">Use the email and password for your account.</p>
      </div>
      <FormField
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />
      <FormField
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        error={form.formState.errors.password?.message}
        {...form.register("password")}
      />
      {form.formState.errors.root ? (
        <p className="text-sm text-destructive" role="alert">
          {form.formState.errors.root.message}
        </p>
      ) : null}
      <Button type="submit" className="h-9 w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Signing in" : "Sign in"}
      </Button>
      <p className="text-sm text-muted-foreground">
        No account?{" "}
        <Link href={ROUTES.register} className="text-foreground underline-offset-4 hover:underline">
          Register
        </Link>
      </p>
    </form>
  );
}
