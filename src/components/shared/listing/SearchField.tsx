"use client";

import type { ComponentProps } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface SearchFieldProps extends Omit<ComponentProps<typeof Input>, "type"> {
  /** When provided, a clear button appears while the field has a value. */
  onClear?: () => void;
}

/**
 * The registry search box. Shared by every listing so the field, its clear
 * control, and the placeholder treatment look and behave the same on each desk.
 */
export function SearchField({
  className,
  onClear,
  value,
  defaultValue,
  ...props
}: SearchFieldProps) {
  const hasValue = String(value ?? defaultValue ?? "") !== "";

  return (
    <div className={cn("relative min-w-[220px] sm:w-72", className)}>
      <Input
        type="search"
        value={value}
        defaultValue={defaultValue}
        className={cn("uppercase tracking-wider", onClear && "pr-8")}
        {...props}
      />
      {onClear && hasValue ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Clear search"
          onClick={onClear}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground"
        >
          <X />
        </Button>
      ) : null}
    </div>
  );
}
