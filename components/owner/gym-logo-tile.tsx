import { gymInitials, logoImageUrl } from "@/components/owner/gym-identity";
import { cn } from "@/lib/utils";

/** An image when `logoValue` is an uploaded path. Otherwise the gym's initials. */
export function LogoTile({
  name,
  logoValue,
  className,
}: {
  name: string | null;
  logoValue: string | null;
  className?: string;
}) {
  const url = logoImageUrl(logoValue);
  return (
    <div
      className={cn(
        "relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted text-base font-semibold text-muted-foreground",
        className,
      )}
    >
      {url ? (
        <span
          role="img"
          aria-label={name ? `${name} logo` : "Gym logo"}
          className="absolute inset-0 bg-card bg-contain bg-center bg-no-repeat"
          style={{ backgroundImage: `url("${url}")` }}
        />
      ) : (
        <span aria-hidden="true">{gymInitials(name)}</span>
      )}
    </div>
  );
}
