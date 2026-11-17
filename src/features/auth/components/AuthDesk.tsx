import type { ReactNode } from "react";

interface AuthDeskProps {
  /** Small teletype line above the panel title. */
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  /** Optional panel footer, e.g. a link back to sign in. */
  footer?: ReactNode;
}

/**
 * The account desk. Sign in, forgot password and reset password are the same
 * press panel under the paper's nameplate, so the credential screens read as
 * part of the paper instead of a separate product.
 */
export default function AuthDesk({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthDeskProps) {
  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-8 sm:px-8">
        <div className="mx-auto w-full max-w-md border-2 border-foreground bg-card press-shadow">
          <header className="border-b-2 border-foreground px-5 py-4">
            <p className="font-teletype text-2xs font-bold uppercase tracking-widest text-primary">
              {eyebrow}
            </p>
            <h2 className="mt-1.5 font-grotesque text-3xl font-bold uppercase leading-none tracking-tight text-foreground">
              {title}
            </h2>
            <p className="mt-2 font-press-serif text-sm italic leading-relaxed text-muted-foreground">
              {description}
            </p>
          </header>

          <div className="px-5 py-5">{children}</div>

          {footer ? (
            <div className="border-t border-foreground/40 px-5 py-3">{footer}</div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
