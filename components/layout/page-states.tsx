import { errorReference, getErrorMessage, isStatus } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingBlock() {
  return (
    <div className="space-y-3" aria-busy="true" aria-live="polite">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}

export function ErrorBlock({
  message,
  onRetry,
  detail,
}: {
  message: string;
  onRetry?: () => void;
  detail?: string;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card px-6 py-5" role="alert">
      <p className="font-medium">Something went wrong.</p>
      <p className="text-sm text-muted-foreground">{message}</p>
      {detail ? <p className="text-sm text-muted-foreground">{detail}</p> : null}
      {onRetry ? (
        <Button type="button" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyBlock({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card px-6 py-5">
      <p className="font-medium">{title}</p>
      {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      {action}
    </div>
  );
}

export function ForbiddenBlock() {
  return (
    <div className="space-y-2 rounded-xl border border-border bg-card px-6 py-5" role="alert">
      <p className="font-medium">You do not have access.</p>
      <p className="text-sm text-muted-foreground">Your account cannot view this page.</p>
    </div>
  );
}

export function QueryResult({
  isLoading,
  isError,
  error,
  onRetry,
  children,
}: {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  children: React.ReactNode;
}) {
  if (isLoading) {
    return <LoadingBlock />;
  }
  if (isError && isStatus(error, 403)) {
    return <ForbiddenBlock />;
  }
  if (isError) {
    return <ErrorBlock message={getErrorMessage(error)} detail={errorReference(error)} onRetry={onRetry} />;
  }
  return children;
}
