import { Badge } from "@/components/ui/badge";

interface EventCategoryBadgeProps {
  color?: string | null;
  label: string;
}

/** Category chips carry an author-defined hex from the DB, so the tint is applied inline. */
export function EventCategoryBadge({ color, label }: EventCategoryBadgeProps) {
  return (
    <Badge
      variant="outline"
      className="max-w-fit rounded-none border-2 px-2 py-0.5 font-teletype text-micro font-bold uppercase tracking-label-wider"
      style={
        color
          ? {
              color,
              borderColor: color,
              backgroundColor: `color-mix(in oklab, ${color} 12%, transparent)`,
            }
          : undefined
      }
    >
      {label}
    </Badge>
  );
}
