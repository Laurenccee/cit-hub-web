import Link from "next/link";
import { cn } from "@/lib/utils";

interface LinkTab {
  label: string;
  href: string;
  active: boolean;
}

interface LinkTabsProps {
  tabs: LinkTab[];
  ariaLabel: string;
  className?: string;
}

/** Bordered tab strip whose segments are real links, so filters survive a reload. */
export function LinkTabs({ tabs, ariaLabel, className }: LinkTabsProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "flex overflow-x-auto border-2 border-foreground bg-card font-teletype text-xs uppercase",
        className,
      )}
    >
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "whitespace-nowrap border-l border-foreground px-3 py-1.5 font-bold outline-none transition-colors first:border-l-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
            tab.active
              ? "bg-foreground text-background"
              : "text-foreground hover:bg-primary hover:text-primary-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
