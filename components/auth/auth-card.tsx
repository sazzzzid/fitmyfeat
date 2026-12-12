import { ArrowLeftIcon, Loader2Icon } from "lucide-react";
import { cn } from "cn";
import Image from "next/image";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";

export function AuthCard({
  children,
  description,
  backHref,
}: {
  children: React.ReactNode;
  description?: string;
  backHref?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card px-6 py-10">
      {backHref ? (
        <Link href={backHref} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mb-6")}>
          <ArrowLeftIcon aria-hidden="true" />
          Back
        </Link>
      ) : null}
      <div className="mb-8 flex flex-col items-center gap-4 text-center">
        <Image
          src="/fitmyfeat-logo.png"
          alt="FitMyFeat"
          width={176}
          height={64}
          style={{ width: "auto", height: "auto", maxHeight: "4rem" }}
          priority
        />
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}

export function FormNotice({ message, tone }: { message: string | null; tone: "error" | "success" }) {
  if (!message) {
    return null;
  }
  return (
    <p
      className={tone === "error" ? "text-sm text-destructive" : "text-sm text-foreground"}
      role={tone === "error" ? "alert" : "status"}
    >
      {message}
    </p>
  );
}

export function SubmitButton({
  pending,
  cooldownSeconds = 0,
  children,
}: {
  pending: boolean;
  /** Seconds left after a 429. The button stays disabled and shows the countdown. */
  cooldownSeconds?: number;
  children: React.ReactNode;
}) {
  const waiting = cooldownSeconds > 0;
  return (
    <Button type="submit" className="h-9 w-full" disabled={pending || waiting} aria-busy={pending}>
      {pending ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
      {waiting ? `Try again in ${cooldownSeconds}s` : children}
    </Button>
  );
}
