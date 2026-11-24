"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { register } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import { ROUTES } from "@/constants/routes";

const schema = z.object({
  email: z.string().trim().min(1, "Email is required"),
  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Password must be 128 characters or fewer"),
});

type FormValues = z.infer<typeof schema>;

export function RegisterForm() {
  const router = useRouter();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await register(values.email, values.password);
      toast.add({ title: "Account created", type: "success" });
      router.push(ROUTES.login);
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <p className="text-sm font-medium text-primary-strong">Shark</p>
        <h1 className="text-[1.75rem] leading-9 font-semibold tracking-tight">Create account</h1>
        <p className="text-sm text-muted-foreground">Register as a gym owner. You can sign in after this.</p>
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
        autoComplete="new-password"
        error={form.formState.errors.password?.message}
        {...form.register("password")}
      />
      {form.formState.errors.root ? (
        <p className="text-sm text-destructive" role="alert">
          {form.formState.errors.root.message}
        </p>
      ) : null}
      <Button type="submit" className="h-9 w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Creating account" : "Create account"}
      </Button>
      <p className="text-sm text-muted-foreground">
        Already registered?{" "}
        <Link href={ROUTES.login} className="text-foreground underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
