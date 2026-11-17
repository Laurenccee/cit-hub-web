import Link from "next/link";
import type { NewsItem } from "../types";

interface NewsWireTickerProps {
  news: NewsItem[];
  className?: string;
}

interface TickerItem {
  id: string;
  title: string;
  slug: string;
  createdAt?: string;
}

function ensureMinimumItems(list: TickerItem[], min = 6): TickerItem[] {
  if (list.length === 0) return [];
  let result = [...list];
  while (result.length < min) {
    result = [...result, ...list];
  }
  return result;
}

export function NewsWireTicker({ news, className = "" }: NewsWireTickerProps) {
  const baseItems: TickerItem[] = news.map((n) => ({
    id: n.id,
    title: n.title,
    slug: n.slug,
    createdAt: n.created_at,
  }));

  if (baseItems.length === 0) {
    return (
      <div
        className={`bg-foreground text-background border-b-2 border-foreground text-[11px] font-teletype flex items-stretch overflow-hidden select-none tracking-widest uppercase ${className}`}
      >
        <div className="bg-primary text-primary-foreground px-3 sm:px-4 py-2 font-bold shrink-0 z-10 flex items-center gap-2 border-r-2 border-foreground">
          <span className="whitespace-nowrap font-bold text-2xs">
            CIT WIRE BULLETIN
          </span>
        </div>
        <div className="flex min-w-0 flex-1 items-center px-4 py-2 font-semibold text-background/70">
          NO PUBLISHED DISPATCHES • CHECK BACK SOON
        </div>
      </div>
    );
  }

  const items = ensureMinimumItems(baseItems, 6);

  return (
    <div
      className={`bg-foreground text-background border-b-2 border-foreground text-[11px] font-[family-name:var(--font-teletype)] flex items-stretch overflow-hidden select-none tracking-widest uppercase ${className}`}
    >
      {/* Fixed wire badge */}
      <div className="bg-primary text-primary-foreground px-3 sm:px-4 py-2 font-bold shrink-0 z-10 flex items-center gap-2 border-r-2 border-foreground">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-foreground opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-foreground" />
        </span>
        <span className="whitespace-nowrap font-bold text-[10px]">CIT WIRE BULLETIN</span>
      </div>

      {/* Marquee viewport */}
      <div className="overflow-hidden flex-1 flex items-center relative py-2">
        <div className="animate-marquee flex items-center cursor-default">
          {/* Track A */}
          <div className="flex items-center gap-8 shrink-0 pr-8">
            {items.map((item, idx) => (
              <span key={`a-${item.id}-${idx}`} className="flex items-center gap-3">
                <span className="text-primary font-bold">+++</span>
                <Link
                  href={item.slug !== "#" ? `/bulletin/${item.slug}` : "#"}
                  className="hover:text-primary hover:underline transition-colors font-semibold whitespace-nowrap"
                >
                  {item.title.toUpperCase()}
                </Link>
                {item.createdAt && (
                  <span className="text-background/60 text-[10px] font-normal">
                    [{new Date(item.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase()}]
                  </span>
                )}
              </span>
            ))}
          </div>

          {/* Track B (clone for seamless infinite loop) */}
          <div className="flex items-center gap-8 shrink-0 pr-8" aria-hidden="true">
            {items.map((item, idx) => (
              <span key={`b-${item.id}-${idx}`} className="flex items-center gap-3">
                <span className="text-primary font-bold">+++</span>
                <Link
                  href={item.slug !== "#" ? `/bulletin/${item.slug}` : "#"}
                  tabIndex={-1}
                  className="hover:text-primary hover:underline transition-colors font-semibold whitespace-nowrap"
                >
                  {item.title.toUpperCase()}
                </Link>
                {item.createdAt && (
                  <span className="text-background/60 text-[10px] font-normal">
                    [{new Date(item.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase()}]
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Fixed metadata on desktop */}
      <div className="hidden md:flex items-center gap-3 px-4 py-2 text-[10px] text-background/70 border-l-2 border-foreground shrink-0 bg-foreground">
        <span>RELAY: CAMPUS-STN</span>
        <span>•</span>
        <span className="text-background font-bold bg-background/10 px-1.5 py-0.5">
          LIVE WIRE
        </span>
      </div>
    </div>
  );
}
