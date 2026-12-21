"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import { UserGroup03Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import {
  FilterTape,
  FilterTapeChip,
} from "@/components/shared/listing/FilterTape";
import {
  FolioFooter,
  FolioPagination,
} from "@/components/shared/listing/FolioPagination";
import { ListingHeader } from "@/components/shared/listing/ListingHeader";
import { SearchField } from "@/components/shared/listing/SearchField";
import type { PioneerRecord } from "../types";
import PioneerCard from "./PioneerCard";

const pageSize = 9;
const ALL_YEARS = "all";

interface PioneerDirectoryProps {
  pioneers: PioneerRecord[];
  academicYear: string;
}

/**
 * The Pioneers ledger desk: heavy-rule section headline with the query tape,
 * the year-level filter strip, the officer card grid, and folio pagination.
 */
export default function PioneerDirectory({
  pioneers,
  academicYear,
}: PioneerDirectoryProps) {
  const [search, setSearch] = useState("");
  const [year, setYear] = useState<string>(ALL_YEARS);
  const [page, setPage] = useState(1);

  const yearCounts = useMemo(() => {
    const counts: Record<string, number> = { [ALL_YEARS]: pioneers.length };
    for (const pioneer of pioneers) {
      counts[pioneer.yearLevel] = (counts[pioneer.yearLevel] ?? 0) + 1;
    }
    return counts;
  }, [pioneers]);

  // Only years actually present on the register, in the order they appear.
  const staffedYears = useMemo(() => {
    const seen: string[] = [];
    for (const pioneer of pioneers) {
      if (!seen.includes(pioneer.yearLevel)) seen.push(pioneer.yearLevel);
    }
    return seen;
  }, [pioneers]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return pioneers.filter((pioneer) => {
      if (year !== ALL_YEARS && pioneer.yearLevel !== year) return false;
      if (!needle) return true;
      const haystack = [
        pioneer.firstName,
        pioneer.lastName,
        pioneer.studentId,
        pioneer.course,
        pioneer.courseCode,
        pioneer.major,
        pioneer.majorCode,
        pioneer.yearLevel,
        pioneer.section,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [pioneers, search, year]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * pageSize;
  const visible = filtered.slice(start, start + pageSize);
  const showingFrom = filtered.length === 0 ? 0 : start + 1;
  const showingTo = Math.min(start + pageSize, filtered.length);

  const isEmptyCorps = pioneers.length === 0;

  const clearAll = () => {
    setSearch("");
    setYear(ALL_YEARS);
    setPage(1);
  };

  return (
    <section className="space-y-6">
      <ListingHeader
        eyebrow={<>Pioneer Corps • AY {academicYear}</>}
        title="Student Pioneers &amp; Officers"
        actions={
          <SearchField
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            onClear={() => {
              setSearch("");
              setPage(1);
            }}
            placeholder="SEARCH PIONEER OR COURSE..."
            aria-label="Search the Pioneer Corps register"
          />
        }
      >
        {/* YEAR-LEVEL FILTER TAPE */}
        {staffedYears.length > 0 && (
          <FilterTape>
            <FilterTapeChip
              label="All years"
              count={yearCounts[ALL_YEARS] ?? 0}
              active={year === ALL_YEARS}
              onClick={() => {
                setYear(ALL_YEARS);
                setPage(1);
              }}
            />
            {staffedYears.map((level) => (
              <FilterTapeChip
                key={level}
                label={level}
                count={yearCounts[level] ?? 0}
                active={year === level}
                onClick={() => {
                  setYear(level);
                  setPage(1);
                }}
              />
            ))}
          </FilterTape>
        )}

        {/* CORPS TICKER */}
        {!isEmptyCorps && (
          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-foreground pt-2">
            <span className="font-teletype text-xs font-bold uppercase text-foreground">
              Corps standing:
            </span>
            <span className="font-teletype text-xs uppercase tracking-wider text-muted-foreground">
              Registered pioneers
            </span>
            <span className="ml-auto font-press-serif text-[11px] italic text-muted-foreground">
              {filtered.length} {filtered.length === 1 ? "record" : "records"} in
              folio
            </span>
          </div>
        )}
      </ListingHeader>

      {/* DISPATCH GRID */}
      {visible.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((pioneer) => (
            <PioneerCard key={pioneer.id} pioneer={pioneer} />
          ))}
        </div>
      ) : isEmptyCorps ? (
        <CardEmptyState
          icon={<HugeiconsIcon icon={UserGroup03Icon} className="h-6 w-6" />}
          title="No pioneers on register"
          description="No student holds Pioneer standing yet. Administrators can promote a student from the student registry."
        />
      ) : (
        <CardEmptyState
          icon={<Search className="h-6 w-6" />}
          title="No pioneers match that query"
          description="Try another name, student ID, course, or clear the desk filters."
          action={
            <Button type="button" variant="outline" size="sm" onClick={clearAll}>
              Clear filters
            </Button>
          }
        />
      )}

      {/* PRESS FOLIO PAGINATION */}
      {visible.length > 0 && (
        <FolioFooter
          status={
            <>
              Section P • Sheet {safePage} of {pageCount} ({showingFrom}–
              {showingTo} of {filtered.length})
            </>
          }
        >
          <FolioPagination
            page={safePage}
            pageCount={pageCount}
            onPageChange={setPage}
            ariaLabel="Pioneer ledger sheets"
          />
        </FolioFooter>
      )}
    </section>
  );
}
