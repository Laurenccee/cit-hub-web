"use client";

import { getVisibleNavLinks } from "@/utils/constants/links";
import { ThemeToggle } from "../shared/theme-toggle";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { MobileNav } from "./MobileNavBar";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";
import { useTransition } from "react";
import { toast } from "sonner";
import { usePathname, useRouter } from "next/navigation";
import { signOutAction } from "@/features/auth/action";
import { ROUTES } from "@/utils/constants/routes";
import { academicYearLabel } from "@/utils/formatters";
import { ArrowRight, LogOut } from "lucide-react";
import { PageContainer } from "./PageLayout";

/** Thin ink rule that separates the control clusters in the desk bar. */
function HeaderRule({ className }: { className?: string }) {
  return <span aria-hidden className={cn("h-6 w-px shrink-0 bg-foreground/25", className)} />;
}

function HeaderShell({ children }: { children: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-50 w-full border-b-2 border-foreground bg-card/95 backdrop-blur print:hidden">
      <PageContainer className="h-14 flex-row items-center justify-between gap-4">
        {children}
      </PageContainer>
    </header>
  );
}

function BrandMark({ withText = true }: { withText?: boolean }) {
  return (
    <Link
      href={ROUTES.HOME}
      aria-label="CIT Academic Gateway — home"
      className="group flex min-w-0 shrink-0 items-center gap-2.5"
    >
      {/* Press plate — square ink frame with the offset-shadow lift on hover. */}
      <span className="flex size-8 shrink-0 items-center justify-center border-2 border-foreground bg-primary font-grotesque text-[13px] font-bold leading-none tracking-label-tight text-primary-foreground press-shadow-sm transition-transform duration-150 group-hover:-translate-y-0.5 group-active:translate-x-[2px] group-active:translate-y-[2px] group-active:shadow-none">
        CIT
      </span>
      {withText && (
        <span className="hidden min-w-0 flex-col leading-none sm:flex">
          <span className="truncate font-grotesque text-[13px] font-bold uppercase leading-none tracking-label-wide text-foreground transition-colors group-hover:text-primary">
            CIT Academic Gateway
          </span>
          <span className="mt-1 hidden truncate font-teletype text-[9px] font-bold uppercase leading-none tracking-label-wider text-muted-foreground md:block">
            Central Collegiate Portal
          </span>
        </span>
      )}
    </Link>
  );
}

function AcademicYearBadge() {
  return (
    <span className="hidden h-8 items-center gap-1.5 border-2 border-foreground bg-secondary px-2 font-teletype text-[10px] font-bold uppercase tracking-label-wide text-foreground xl:inline-flex">
      <span className="text-muted-foreground">AY</span>
      {academicYearLabel()}
    </span>
  );
}

function isSetupPath(pathname: string) {
  return pathname.startsWith("/personnel/setup") || pathname.startsWith("/student/setup");
}

function useSignOut() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSignOut = async () => {
    startTransition(async () => {
      try {
        const result = await signOutAction();
        if (result?.success === false) {
          toast.error(result.message || "Logout failed");
          return;
        }
        toast.success("Signed out");
        router.refresh();
      } catch {
        toast.error("An unexpected error occurred");
      }
    });
  };

  return { isPending, handleSignOut };
}

function NavLinks({
  links,
  pathname,
}: {
  links: ReturnType<typeof getVisibleNavLinks>;
  pathname: string;
}) {
  return (
    <nav
      aria-label="Primary"
      className="hidden items-center gap-1 lg:flex"
    >
      {links.map(({ label, href }) => {
        // Prefix match keeps the desk lit on nested routes (/events/[slug]).
        const active = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center border-2 px-3 font-teletype text-label font-bold uppercase tracking-label-wide outline-none transition-[background-color,color,border-color,box-shadow,transform] focus-visible:ring-2 focus-visible:ring-ring/40",
              active
                ? "border-foreground bg-primary text-primary-foreground press-shadow-sm"
                : "border-transparent text-foreground/80 hover:bg-secondary hover:text-foreground focus-visible:bg-secondary focus-visible:text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function SignOutButton({ onSignOut, isPending }: { onSignOut: () => void; isPending: boolean }) {
  return (
    <Button
      variant="ghost"
      size="default"
      onClick={onSignOut}
      disabled={isPending}
      className="gap-1.5 px-2.5 text-muted-foreground hover:text-foreground"
    >
      {isPending ? (
        <Spinner className="size-3.5" />
      ) : (
        <LogOut className="h-3.5 w-3.5" />
      )}
      <span className="hidden sm:inline">{isPending ? "Signing out" : "Sign out"}</span>
      <span className="sr-only sm:hidden">Sign out</span>
    </Button>
  );
}

function SignInButton({ isPending }: { isPending: boolean }) {
  const router = useRouter();
  return (
    <Button
      onClick={() => router.push(ROUTES.SIGN_IN)}
      size="default"
      className="gap-1.5 px-2.5"
      disabled={isPending}
    >
      Sign In
      <ArrowRight className="h-3.5 w-3.5" />
    </Button>
  );
}

function AuthAction({
  isAuthenticated,
  onSignOut,
  isPending,
}: {
  isAuthenticated: boolean;
  onSignOut: () => void;
  isPending: boolean;
}) {
  return isAuthenticated ? (
    <SignOutButton onSignOut={onSignOut} isPending={isPending} />
  ) : (
    <SignInButton isPending={isPending} />
  );
}

export default function NavigationBar() {
  const { isAuthenticated, role } = useAuth();
  const { isPending, handleSignOut } = useSignOut();
  const pathname = usePathname();

  const navLinks = <NavLinks links={getVisibleNavLinks(role)} pathname={pathname} />;
  const authAction = (
    <AuthAction
      isAuthenticated={isAuthenticated}
      onSignOut={handleSignOut}
      isPending={isPending}
    />
  );

  // Setup wizard: strip navigation, keep only brand and sign-out.
  if (isSetupPath(pathname)) {
    return (
      <HeaderShell>
        <BrandMark withText={false} />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <HeaderRule />
          <SignOutButton onSignOut={handleSignOut} isPending={isPending} />
        </div>
      </HeaderShell>
    );
  }

  return (
    <HeaderShell>
      <div className="flex min-w-0 items-center gap-4">
        <BrandMark />
        {isAuthenticated && navLinks}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <AcademicYearBadge />
        <ThemeToggle />
        <HeaderRule className="hidden sm:block" />
        {authAction}
        <MobileNav
          onSignOut={handleSignOut}
          isPending={isPending}
          isAuthenticated={isAuthenticated}
          role={role}
        />
      </div>
    </HeaderShell>
  );
}
