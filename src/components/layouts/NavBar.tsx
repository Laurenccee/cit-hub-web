"use client";

import { getVisibleNavLinks } from "@/utils/constants/links";
import { ThemeToggle } from "../shared/theme-toggle";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { MobileNav } from "./MobileNavBar";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { useTransition } from "react";
import { toast } from "sonner";
import { usePathname, useRouter } from "next/navigation";
import { signOutAction } from "@/features/auth/action";
import { ROUTES } from "@/utils/constants/routes";
import { ArrowRight, LogOut, Bell } from "lucide-react";

function HeaderShell({ children }: { children: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-50 w-full border-b-2 border-foreground bg-card/95 backdrop-blur font-[family-name:var(--font-teletype)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 md:px-8">
        {children}
      </div>
    </header>
  );
}

function BrandMark({ withText = true }: { withText?: boolean }) {
  return (
    <Link href={ROUTES.HOME} className="flex items-center gap-2.5 group transition-opacity">
      {/* CIT badge chip — solid crimson, press-style */}
      <span className="flex h-8 w-8 items-center justify-center bg-primary text-primary-foreground font-[family-name:var(--font-grotesque)] font-bold text-xs border border-foreground shadow-[1px_1px_0px_currentColor]">
        CIT
      </span>
      {withText && (
        <div className="flex flex-col leading-none">
          <span className="font-[family-name:var(--font-grotesque)] font-bold uppercase tracking-wider text-sm text-foreground group-hover:text-primary transition-colors leading-tight">
            CIT Academic Gateway
          </span>
          <span className="text-[9px] uppercase tracking-widest text-muted-foreground leading-none mt-0.5">
            Central Collegiate Portal
          </span>
        </div>
      )}
    </Link>
  );
}

function AcademicYearBadge() {
  return (
    <span className="hidden sm:inline-flex items-center gap-1 border border-foreground bg-secondary px-2 py-0.5 text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
      AY 2025–26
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
    <nav className="hidden items-center md:flex border-l border-r border-border divide-x divide-border ml-2">
      {links.map(({ label, href }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "px-3 py-1 font-[family-name:var(--font-grotesque)] font-bold uppercase tracking-wider text-[11px] transition-colors",
            pathname === href
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-primary",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

function SignOutButton({ onSignOut, isPending }: { onSignOut: () => void; isPending: boolean }) {
  return (
    <button
      onClick={onSignOut}
      disabled={isPending}
      className="hover:text-primary transition-colors flex items-center gap-1 font-bold text-[10px] uppercase tracking-wider text-muted-foreground"
    >
      <LogOut className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">Sign Out</span>
    </button>
  );
}

function SignInButton({ isPending }: { isPending: boolean }) {
  const router = useRouter();
  return (
    <Button
      onClick={() => router.push(ROUTES.SIGN_IN)}
      size="sm"
      className="gap-1.5 font-[family-name:var(--font-grotesque)] font-bold uppercase tracking-wider text-xs"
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
    <>
      <button className="relative p-1 hover:text-primary transition-colors" title="Notifications">
        <Bell className="h-4 w-4" />
      </button>
      <div className="h-4 w-px bg-border" />
      <SignOutButton onSignOut={onSignOut} isPending={isPending} />
    </>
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
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <SignOutButton onSignOut={handleSignOut} isPending={isPending} />
        </div>
      </HeaderShell>
    );
  }

  return (
    <HeaderShell>
      <div className="flex items-center gap-6">
        <BrandMark />
        {isAuthenticated && navLinks}
      </div>
      <div className="flex items-center gap-3 text-[11px]">
        <AcademicYearBadge />
        <ThemeToggle />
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
