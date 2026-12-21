"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SearchField } from "./SearchField";

interface SearchFormProps {
  /** Listing path the query is submitted to (GET). */
  action: string;
  /** Current search term; the field remounts when it changes. */
  search: string;
  placeholder: string;
  ariaLabel: string;
  /** Other active filters to carry along; empty values are skipped. */
  hiddenFields?: Record<string, string | undefined>;
  onClear?: () => void;
  className?: string;
}

/** Server-driven search: a GET form that keeps the other listing filters. */
export function SearchForm({
  action,
  search,
  placeholder,
  ariaLabel,
  hiddenFields = {},
  onClear,
  className,
}: SearchFormProps) {
  return (
    <form
      action={action}
      method="get"
      role="search"
      className={cn("flex gap-2", className)}
    >
      {Object.entries(hiddenFields).map(([name, value]) =>
        value ? <input key={name} type="hidden" name={name} value={value} /> : null,
      )}
      <SearchField
        key={search}
        name="q"
        defaultValue={search}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onClear={onClear}
        className="flex-1"
      />
      <Button type="submit" variant="outline">
        Search
      </Button>
    </form>
  );
}
