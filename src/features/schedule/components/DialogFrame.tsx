"use client";

import type { ReactNode } from "react";
import { AlertTriangle, type LucideIcon } from "lucide-react";

import {
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** The Gazette's field voice: teletype, small caps, wide tracking. */
export const fieldLabel =
  "font-teletype text-2xs font-bold uppercase tracking-widest text-muted-foreground";

/**
 * A registrar dialog panel: fixed header, scrollable body, pinned footer.
 * The header/footer never scroll, so a long form can never hide its buttons.
 */
export function ScheduleDialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DialogContent>) {
  return (
    <DialogContent
      className={cn(
        "flex max-h-[calc(100dvh-2rem)] w-full flex-col gap-0 overflow-hidden border-2 border-foreground bg-popover p-0 text-xs/relaxed press-shadow-heavy sm:max-w-150",
        className,
      )}
      {...props}
    >
      {children}
    </DialogContent>
  );
}

interface ScheduleDialogHeaderProps {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  meta?: string;
  actions?: ReactNode;
}

export function ScheduleDialogHeader({
  icon: Icon,
  eyebrow,
  title,
  description,
  meta,
  actions,
}: ScheduleDialogHeaderProps) {
  return (
    <header className="flex shrink-0 items-start gap-3 overflow-hidden border-b-2 border-foreground bg-secondary/40 p-5 pr-12 sm:p-6">
      <div className="flex size-10 shrink-0 items-center justify-center border-2 border-foreground bg-card text-primary">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <span className="font-teletype text-2xs font-bold uppercase tracking-widest text-primary">
          {eyebrow}
        </span>
        <DialogTitle className="mt-1 font-grotesque text-lg font-bold uppercase leading-none tracking-wide text-foreground sm:text-xl">
          {title}
        </DialogTitle>
        <DialogDescription className="mt-1.5 font-press-serif text-xs italic leading-relaxed text-muted-foreground">
          {description}
        </DialogDescription>
        {actions ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
      {meta ? (
        <span className="hidden shrink-0 border border-foreground/40 px-1.5 py-0.5 font-teletype text-2xs uppercase tracking-widest text-muted-foreground sm:block">
          {meta}
        </span>
      ) : null}
    </header>
  );
}

export function ScheduleDialogBody({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-5 sm:p-6",
        className,
      )}
      {...props}
    />
  );
}

export function ScheduleDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col-reverse gap-2 border-t-2 border-foreground bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6",
        className,
      )}
      {...props}
    />
  );
}

interface FormSectionProps {
  index: string;
  title: string;
  hint?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Numbered section heading, matching the event dispatch form. */
export function FormSection({
  index,
  title,
  hint,
  action,
  className,
  children,
}: FormSectionProps) {
  return (
    <section className={cn("min-w-0 space-y-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-teletype text-2xs font-bold uppercase tracking-widest text-foreground">
          <span className="flex size-5 shrink-0 items-center justify-center border-2 border-foreground bg-secondary font-bold text-primary">
            {index}
          </span>
          {title}
        </h3>
        {action}
      </div>
      {hint ? (
        <p className="font-press-serif text-xs italic leading-snug text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {children}
    </section>
  );
}

interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}

export function Field({
  label,
  htmlFor,
  hint,
  optional,
  className,
  children,
}: FieldProps) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <Label htmlFor={htmlFor} className={fieldLabel}>
        {label}
        {optional ? (
          <span className="ml-1 font-normal tracking-normal normal-case text-muted-foreground/70">
            (optional)
          </span>
        ) : null}
      </Label>
      {children}
      {hint ? (
        <p className="font-press-serif text-xs italic leading-snug text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function PrerequisiteNotice({
  title = "Prerequisites missing",
  items,
}: {
  title?: string;
  items: string[];
}) {
  if (items.length === 0) return null;

  return (
    <div className="flex items-start gap-2 border-2 border-dashed border-destructive/60 bg-destructive/5 p-3">
      <AlertTriangle
        className="mt-0.5 size-4 shrink-0 text-destructive"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="font-teletype text-2xs font-bold uppercase tracking-widest text-destructive">
          {title}
        </p>
        <ul className="mt-1 space-y-0.5 font-teletype text-xs text-foreground">
          {items.map((item) => (
            <li key={item}>· {item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function DialogDocket({
  rows,
  footer,
}: {
  rows: Array<{ label: string; value: string }>;
  footer: string;
}) {
  return (
    <div className="border-2 border-dashed border-foreground/50 bg-secondary/20 p-3">
      <span className="font-teletype text-2xs font-bold uppercase tracking-widest text-muted-foreground">
        Docket Preview
      </span>
      <dl className="mt-1.5 grid min-w-0 gap-x-4 gap-y-1 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="flex min-w-0 items-baseline gap-1.5">
            <dt className="shrink-0 font-teletype text-2xs font-bold uppercase tracking-widest text-muted-foreground">
              {row.label}
            </dt>
            <dd className="min-w-0 truncate font-teletype text-xs text-foreground">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-1.5 border-t border-foreground/20 pt-1.5 font-teletype text-xs font-bold break-words text-primary">
        {footer}
      </p>
    </div>
  );
}
