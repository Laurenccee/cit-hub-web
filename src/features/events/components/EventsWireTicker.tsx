import Link from "next/link";
import { academicYearLabel } from "@/utils/formatters";
import type { EventItem } from "../types";

interface EventsWireTickerProps {
  events: EventItem[];
  todayFormatted: string;
  className?: string;
}

interface TickerItem {
  id: string;
  label: string;
  href?: string;
  stamp?: string;
}

const MAX_DISPATCHES = 8;

function formatStamp(value: string) {
  return new Date(value)
    .toLocaleDateString("en-US", { month: "short", day: "numeric" })
    .toUpperCase();
}

function ensureMinimumItems(list: TickerItem[], min = 6): TickerItem[] {
  if (list.length === 0) return [];
  let result = [...list];
  while (result.length < min) {
    result = [...result, ...list];
  }
  return result;
}

export function EventsWireTicker({
  events,
  todayFormatted,
  className = "",
}: EventsWireTickerProps) {
  const dispatches: TickerItem[] = events.slice(0, MAX_DISPATCHES).map((event) => ({
    id: event.id,
    label: event.title.toUpperCase(),
    href: `/events/${event.slug}`,
    stamp: formatStamp(event.start_date),
  }));

  const baseItems: TickerItem[] =
    dispatches.length > 0
      ? [{ id: "bulletin", label: `CAMPUS EVENT BULLETIN • ${todayFormatted}` }, ...dispatches]
      : [
          { id: "bulletin", label: `CAMPUS EVENT BULLETIN • ${todayFormatted}` },
          { id: "empty", label: "NO CAMPUS EVENTS PUBLISHED • CHECK BACK SOON" },
        ];

  const items = ensureMinimumItems(baseItems, 6);

  return (
    <div
      className={`bg-foreground text-background border-b-2 border-foreground text-[11px] font-teletype flex items-stretch overflow-hidden select-none tracking-widest uppercase ${className}`}
    >
      {/* Fixed wire badge */}
      <div className="bg-primary text-primary-foreground px-3 sm:px-4 py-2 font-bold shrink-0 z-10 flex items-center gap-2 border-r-2 border-foreground">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-foreground opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-foreground" />
        </span>
        <span className="whitespace-nowrap font-bold text-2xs">CIT EVENTS</span>
      </div>

      {/* Marquee viewport */}
      <div className="overflow-hidden flex-1 flex items-center relative py-2">
        <div className="animate-marquee flex items-center cursor-default">
          {/* Track A */}
          <div className="flex items-center gap-8 shrink-0 pr-8">
            {items.map((item, idx) => (
              <span key={`a-${item.id}-${idx}`} className="flex items-center gap-3">
                <span className="text-primary font-bold">+++</span>
                {item.href ? (
                  <Link
                    href={item.href}
                    className="hover:text-primary hover:underline transition-colors font-semibold whitespace-nowrap"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="font-semibold whitespace-nowrap">{item.label}</span>
                )}
                {item.stamp && (
                  <span className="text-background/60 text-[10px] font-normal">
                    [{item.stamp}]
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
                {item.href ? (
                  <Link
                    href={item.href}
                    tabIndex={-1}
                    className="hover:text-primary hover:underline transition-colors font-semibold whitespace-nowrap"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="font-semibold whitespace-nowrap">{item.label}</span>
                )}
                {item.stamp && (
                  <span className="text-background/60 text-[10px] font-normal">
                    [{item.stamp}]
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Fixed metadata on desktop */}
      <div className="hidden md:flex items-center gap-3 px-4 py-2 text-[10px] text-background/70 border-l-2 border-foreground shrink-0 bg-foreground">
        <span>PORTAL: CIT ACADEMIC GATEWAY</span>
        <span>•</span>
        <span className="text-background font-bold bg-background/10 px-1.5 py-0.5">
          AY {academicYearLabel()}
        </span>
      </div>
    </div>
  );
}
