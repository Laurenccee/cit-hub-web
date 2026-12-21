import type { ReactNode } from "react";

interface ListingHeaderProps {
  eyebrow: ReactNode;
  title: ReactNode;
  /** Search, create buttons, and other controls beside the headline. */
  actions?: ReactNode;
  /** Filter tapes and tab strips rendered under the headline. */
  children?: ReactNode;
}

/** Section headline with the heavy press rule that opens every registry. */
export function ListingHeader({
  eyebrow,
  title,
  actions,
  children,
}: ListingHeaderProps) {
  return (
    <div className="border-b-4 border-foreground pb-3">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="mb-0.5 block font-teletype text-xs font-bold uppercase tracking-widest text-primary">
            {eyebrow}
          </span>
          <h2 className="font-grotesque text-3xl font-bold uppercase leading-none tracking-tight text-foreground sm:text-4xl md:text-5xl">
            {title}
          </h2>
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
      {children}
    </div>
  );
}
