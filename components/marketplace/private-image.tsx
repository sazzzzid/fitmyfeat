"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage, isStatus } from "@/lib/api/client";

export function PrivateImage({ blob, alt }: { blob: Blob; alt: string }) {
  const url = useMemo(() => URL.createObjectURL(blob), [blob]);
  useEffect(() => {
    return () => URL.revokeObjectURL(url);
  }, [url]);
  return (
    // Object URLs are private bytes. next/image cannot load them.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} className="max-h-64 max-w-full rounded-lg border border-border" />
  );
}

/** Loads image bytes with the API client. Do not point an img at the URL. */
export function PrivateBlobImage({
  queryKey,
  queryFn,
  alt,
  missingMessage,
}: {
  queryKey: readonly unknown[];
  queryFn: () => Promise<Blob>;
  alt: string;
  missingMessage: string;
}) {
  const image = useQuery({
    queryKey,
    queryFn,
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404),
  });
  if (image.isLoading) {
    return <Skeleton className="h-40 w-40" />;
  }
  if (image.isError) {
    const message = isStatus(image.error, 404) ? missingMessage : getErrorMessage(image.error);
    return <p className="text-sm text-destructive">{message}</p>;
  }
  if (!image.data) {
    return null;
  }
  return <PrivateImage blob={image.data} alt={alt} />;
}
