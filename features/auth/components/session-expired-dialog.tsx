"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { FormNotice, SubmitButton } from "@/features/auth/components/auth-card";
import { PasswordField } from "@/features/auth/components/password-field";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ROUTES } from "@/constants/routes";
import { useLogout } from "@/features/auth/api/auth.hooks";
import { useRetryCooldown } from "@/hooks/use-retry-cooldown";
import { signIn } from "@/features/auth/api/auth.fetchers";
import { getCurrentUser } from "@/lib/session/session.fetchers";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import { sessionKeys } from "@/lib/session/session.keys";
import { AUTH_COPY, signInFormMessage } from "@/lib/session/flow";
import { cooldownSeconds } from "@/lib/api/rate-limit";
import { homePath } from "@/lib/session/session";
import {
  isSessionDialogOpen,
  sessionAbandoned,
  sessionRestored,
  subscribeSessionDialog,
} from "@/lib/session/session-expiry";
import type { CurrentUser } from "@/lib/session/types";

interface SessionValues {
  email: string;
  password: string;
}

const SIGNED_OUT = new ApiError(401, AUTH_COPY.sessionEnded);

/**
 * Shown when the session ends while a page is open. The page stays mounted, so unsaved form
 * values survive. Changes that got the 401 are sent again after the same account signs in.
 */
export function SessionExpiredDialog({ user }: { user: CurrentUser | undefined }) {
  const open = useSyncExternalStore(subscribeSessionDialog, isSessionDialogOpen, () => false);
  if (!open) {
    return null;
  }
  return <SessionSignIn user={user} />;
}

function SessionSignIn({ user }: { user: CurrentUser | undefined }) {
  const queryClient = useQueryClient();
  const logout = useLogout();
  const cooldown = useRetryCooldown();
  const [pending, setPending] = useState(false);
  const form = useForm<SessionValues>({ defaultValues: { email: user?.email ?? "", password: "" } });
  const error = form.formState.errors.root?.message ?? null;

  const onSubmit = form.handleSubmit(async (values) => {
    setPending(true);
    try {
      await signIn(values.email, values.password);
      const next = await getCurrentUser();
      if (user && next.id !== user.id) {
        // Another account must never see the data on this page.
        sessionAbandoned(SIGNED_OUT);
        queryClient.clear();
        window.location.assign(homePath(next) ?? ROUTES.home);
        return;
      }
      queryClient.setQueryData(sessionKeys.currentUser, next);
      sessionRestored();
      void queryClient.invalidateQueries({ predicate: (query) => query.state.status === "error" });
    } catch (caught) {
      const wait = cooldownSeconds(caught);
      if (wait !== null) {
        cooldown.start(wait);
      }
      form.setError("root", {
        message: wait !== null ? AUTH_COPY.tooManyAttempts : signInFormMessage(getErrorMessage(caught)),
      });
    } finally {
      setPending(false);
    }
  });

  return (
    // Escape and outside clicks do nothing: a waiting change must end in sign-in or sign-out.
    <Dialog open onOpenChange={() => undefined}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{AUTH_COPY.sessionEnded}</DialogTitle>
          <DialogDescription>{AUTH_COPY.sessionEndedLine} Your unsaved changes stay on this page.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormField id="session-email" label="Email" type="email" autoComplete="email" {...form.register("email")} />
          <PasswordField
            id="session-password"
            label="Password"
            autoComplete="current-password"
            autoFocus
            {...form.register("password")}
          />
          <FormNotice message={error} tone="error" />
          <SubmitButton pending={pending} cooldownSeconds={cooldown.secondsLeft}>
            Sign in
          </SubmitButton>
        </form>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              sessionAbandoned(SIGNED_OUT);
              logout();
            }}
          >
            Log out
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
