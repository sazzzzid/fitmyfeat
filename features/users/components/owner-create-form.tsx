"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ownerCreateMessage } from "@/features/users/components/owner-admin";
import { PasswordField } from "@/features/auth";
import { FormField } from "@/components/layout/form-field";
import { PageHeader } from "@/components/layout/page-header";
import { ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permissions";
import { userPath } from "@/constants/routes";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { getErrorMessage } from "@/lib/api/client";
import { createGymOwner } from "@/features/users/api/users.fetchers";

export function OwnerCreateForm() {
  const router = useRouter();
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.MANAGE_USERS);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (user.isPending) {
    return <LoadingBlock />;
  }
  if (!allowed) {
    return <ForbiddenBlock />;
  }

  return (
    <>
      <PageHeader
        title="Create gym owner"
        description="This creates a Gym_Owner account only. It does not create a gym, and it does not choose a role."
      />
      <form
        className="max-w-md space-y-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const clientMessage = ownerCreateMessage(email, password);
          if (clientMessage) {
            setMessage(clientMessage);
            return;
          }
          setPending(true);
          setMessage(null);
          void createGymOwner(email, password)
            .then((created) => {
              setPassword("");
              router.push(userPath(created.id));
            })
            .catch((error: unknown) => {
              setMessage(getErrorMessage(error));
              setPending(false);
            });
        }}
      >
        {message ? (
          <p className="text-sm text-destructive" role="alert">
            {message}
          </p>
        ) : null}
        <FormField
          id="owner-email"
          label="Email"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <PasswordField
          id="owner-password"
          label="Password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Creating" : "Create gym owner"}
        </Button>
      </form>
    </>
  );
}
