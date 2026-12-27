"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ChevronRight, LogOut, Menu, X } from "lucide-react";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { getVisibleNavLinks } from "@/utils/constants/links";
import { academicYearLabel } from "@/utils/formatters";
import { cn } from "@/lib/utils";

interface MobileNavProps {
  onSignOut: () => Promise<void>;
  isPending: boolean;
  isAuthenticated: boolean;
  role: number | null;
}

export function MobileNav({
  onSignOut,
  isPending,
  isAuthenticated,
  role,
}: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const visibleNavLinks = getVisibleNavLinks(role);

  // Close the drawer on navigation. Adjusting state during render (rather than
  // in an effect) avoids the extra commit + flash of a stale open drawer.
  const [renderedPathname, setRenderedPathname] = useState(pathname);
  if (renderedPathname !== pathname) {
    setRenderedPathname(pathname);
    setOpen(false);
  }

  return (
    <div className="lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon-lg" aria-label="Open menu">
            <Menu className="h-4 w-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" showCloseButton={false} className="w-full max-w-sm gap-0 p-0">
          <SheetHeader className="flex-row items-center justify-between gap-3 border-b-2 border-foreground bg-foreground p-4 text-background">
            <div className="min-w-0">
              <span className="font-teletype text-[9px] font-bold uppercase tracking-label-wider text-background/60">
                CIT Desk Index
              </span>
              <SheetTitle className="mt-0.5 text-background">Menu</SheetTitle>
            </div>
            <SheetClose asChild>
              <Button
                variant="ghost"
                size="icon-lg"
                aria-label="Close menu"
                className="shrink-0 border-background text-background hover:bg-background hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </Button>
            </SheetClose>
          </SheetHeader>

          <nav aria-label="Primary" className="press-scrollbar flex-1 overflow-y-auto p-4">
            {visibleNavLinks.length > 0 ? (
              <ul className="flex flex-col">
                {visibleNavLinks.map(({ label, href }, index) => {
                  const active = pathname === href || pathname.startsWith(`${href}/`);

                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "flex items-center justify-between gap-3 border-b border-foreground/15 px-2 py-3 outline-none transition-colors last:border-b-0",
                          active
                            ? "bg-primary text-primary-foreground"
                            : "hover:bg-secondary hover:text-foreground focus-visible:bg-secondary focus-visible:text-foreground",
                        )}
                      >
                        <span className="flex min-w-0 items-baseline gap-3">
                          <span
                            className={cn(
                              "font-teletype text-[10px] font-bold tracking-label-wide",
                              active ? "text-primary-foreground/70" : "text-muted-foreground",
                            )}
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="truncate font-grotesque text-base font-bold uppercase tracking-wide">
                            {label}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="border-2 border-dashed border-foreground/30 p-4 font-press-serif text-xs italic text-muted-foreground">
                No sections are open to this account.
              </p>
            )}
          </nav>

          <SheetFooter className="gap-3 border-t-2 border-foreground p-4">
            <div className="flex items-center justify-between font-teletype text-[10px] font-bold uppercase tracking-label-wide text-muted-foreground">
              <span>Academic Year</span>
              <span className="text-foreground">{academicYearLabel()}</span>
            </div>
            {isAuthenticated && (
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={onSignOut}
                disabled={isPending}
              >
                <LogOut className="h-3.5 w-3.5" />
                {isPending ? "Signing out" : "Sign out"}
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
