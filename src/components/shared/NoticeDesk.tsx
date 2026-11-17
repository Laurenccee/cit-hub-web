import type { ReactNode } from "react";

interface NoticeDeskProps {
  /** The notice code printed in the rail and as the display numeral, e.g. "404". */
  code: string;
  title: string;
  description: string;
  /** Error digest, shown as a wire reference when the boundary provides one. */
  reference?: string;
  actions: ReactNode;
}

/**
 * The wire desk notice: the shared frame for dead ends (404, route errors).
 * Kept presentational so a server page and a client error boundary can print
 * the same panel.
 */
export function NoticeDesk({
  code,
  title,
  description,
  reference,
  actions,
}: NoticeDeskProps) {
  return (
    <section className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg border-2 border-foreground bg-card press-shadow">
        <div className="flex items-center justify-between gap-3 border-b-2 border-foreground bg-foreground px-4 py-1.5 font-teletype text-2xs font-bold uppercase tracking-widest text-background">
          <span>Wire Desk Notice</span>
          <span>{code}</span>
        </div>

        <div className="px-5 py-6 text-center">
          <p className="font-teletype text-5xl font-bold leading-none text-primary">
            {code}
          </p>
          <h1 className="mt-3 font-grotesque text-2xl font-bold uppercase leading-none tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mx-auto mt-3 max-w-sm font-press-serif text-sm italic leading-relaxed text-muted-foreground">
            {description}
          </p>

          {reference ? (
            <p className="mt-3 font-teletype text-2xs uppercase tracking-widest text-muted-foreground">
              Reference: {reference}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {actions}
          </div>
        </div>
      </div>
    </section>
  );
}
