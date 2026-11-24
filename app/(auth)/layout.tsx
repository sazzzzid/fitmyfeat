import { RedirectIfSignedIn } from "@/components/auth/redirect-if-signed-in";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <RedirectIfSignedIn>
      <div className="relative flex flex-1 items-center justify-center px-4 py-16">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </RedirectIfSignedIn>
  );
}
