"use client";

import { isGymFeatureDisabled } from "@/features/members/components/members/member-access";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";

/** Staff screens. A disabled gym screen is not a lost staff flag. */
export function MemberQueryResult({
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
  if (!isLoading && isError && isGymFeatureDisabled(error)) {
    return <EmptyBlock title="This gym screen is turned off." />;
  }
  return (
    <QueryResult isLoading={isLoading} isError={isError} error={error} onRetry={onRetry}>
      {children}
    </QueryResult>
  );
}
