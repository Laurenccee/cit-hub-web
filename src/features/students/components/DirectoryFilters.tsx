"use client";

import { FilterTapeChip } from "@/components/shared/listing/FilterTape";
import { FilterTickerLink } from "@/components/shared/listing/FilterTicker";
import type { DirectoryFiltersProps, MajorFilter } from "../types";
import { RFID_OPTIONS, YEAR_LEVELS } from "../hooks/useStudentDirectory";

/**
 * The registry's filter tape: a segmented major control plus the year-level and
 * credential ticker rows. Only majors that actually hold students are printed,
 * so the tape stays readable instead of listing the whole catalogue.
 */
export default function DirectoryFilters({
  majors,
  major,
  onMajorChange,
  counts,
  yearFilter,
  onYearFilterChange,
  yearCounts,
  rfidFilter,
  onRfidFilterChange,
  rfidCounts,
  onResetPage,
}: DirectoryFiltersProps) {
  const selectMajor = (value: MajorFilter) => {
    onMajorChange(value);
    onResetPage();
  };

  const staffedMajors = majors.filter((m) => (counts[m.code] ?? 0) > 0);
  const knownCodes = new Set(majors.map((m) => m.code));
  // Guard against codes present on students but missing from the catalogue.
  const orphanCodes = Object.entries(counts)
    .filter(([code, count]) => code !== "ALL" && count > 0 && !knownCodes.has(code))
    .map(([code]) => code);

  const presentYears = YEAR_LEVELS.filter(
    (level) => (yearCounts[level.value] ?? 0) > 0,
  );

  return (
    <>
      {/* MAJOR FILTER TAPE */}
      <div className="mt-3 flex flex-wrap items-stretch border-2 border-foreground bg-card font-teletype text-xs uppercase">
        <FilterTapeChip
          label="All students"
          count={counts.ALL ?? 0}
          active={major === "ALL"}
          onClick={() => selectMajor("ALL")}
        />
        {staffedMajors.map((m) => (
          <FilterTapeChip
            key={m.id}
            label={`${m.code} • ${m.name}`}
            count={counts[m.code] ?? 0}
            active={major === m.code}
            onClick={() => selectMajor(m.code)}
          />
        ))}
        {orphanCodes.map((code) => (
          <FilterTapeChip
            key={code}
            label={code}
            count={counts[code] ?? 0}
            active={major === code}
            onClick={() => selectMajor(code)}
          />
        ))}
      </div>

      {/* YEAR LEVEL + CREDENTIAL TICKER */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-foreground pt-2">
        <span className="font-teletype text-xs font-bold uppercase text-foreground">
          Year level:
        </span>
        <FilterTickerLink
          label="All years"
          count={yearCounts.all ?? 0}
          active={yearFilter === "all"}
          onClick={() => {
            onYearFilterChange("all");
            onResetPage();
          }}
        />
        {presentYears.map((level) => (
          <FilterTickerLink
            key={level.value}
            label={level.label}
            count={yearCounts[level.value] ?? 0}
            active={yearFilter === level.value}
            onClick={() => {
              onYearFilterChange(level.value);
              onResetPage();
            }}
          />
        ))}

        <span aria-hidden="true" className="hidden h-3 w-px bg-foreground/40 sm:block" />

        <span className="font-teletype text-xs font-bold uppercase text-foreground">
          Credential:
        </span>
        <FilterTickerLink
          label="All"
          count={rfidCounts.all ?? 0}
          active={rfidFilter === "all"}
          onClick={() => {
            onRfidFilterChange("all");
            onResetPage();
          }}
        />
        {RFID_OPTIONS.map((option) => (
          <FilterTickerLink
            key={option.value}
            label={option.label}
            count={rfidCounts[option.value] ?? 0}
            active={rfidFilter === option.value}
            onClick={() => {
              onRfidFilterChange(option.value);
              onResetPage();
            }}
          />
        ))}
      </div>
    </>
  );
}
