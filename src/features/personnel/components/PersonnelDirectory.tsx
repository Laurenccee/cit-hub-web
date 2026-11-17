"use client";

import { Search, X } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import { UserGroup03Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { FilterTapeChip } from "@/components/shared/listing/FilterTape";
import { FilterTickerLink } from "@/components/shared/listing/FilterTicker";
import { FolioPagination } from "@/components/shared/listing/FolioPagination";
import type { Designation, Personnel, Rank } from "../types";
import {
  ALL_FILTER,
  usePersonnelDirectory,
} from "../hooks/usePersonnelDirectory";
import PersonnelCard from "./PersonnelCard";
import EditPersonnelButton from "./EditPersonnelButton";
import RegisterPersonnelButton from "./RegisterPersonnelButton";

interface PersonnelDirectoryProps {
  personnel: Personnel[];
  ranks: Rank[];
  designations: Designation[];
}

/**
 * The faculty registry desk: heavy-rule section headline with the query tape,
 * the dispatch-card grid, and press folio pagination.
 */
export default function PersonnelDirectory({
  personnel,
  ranks,
  designations,
}: PersonnelDirectoryProps) {
  const {
    search,
    setSearch,
    designation,
    setDesignation,
    rank,
    setRank,
    setPage,
    designationCounts,
    rankCounts,
    filtered,
    visible,
    showingFrom,
    showingTo,
    pageCount,
    safePage,
    clearAll,
    resetPage,
  } = usePersonnelDirectory({ personnel });

  const isEmptyRegistry = personnel.length === 0;

  // Only surfaces desks and ranks that are actually staffed, so the tape and
  // ticker stay readable instead of listing every catalogue entry.
  const staffedDesignations = designations.filter(
    (d) => (designationCounts[d.id] ?? 0) > 0,
  );
  const staffedRanks = ranks.filter((r) => (rankCounts[r.id] ?? 0) > 0);

  return (
    <section className="space-y-6">
      {/* SECTION HEADLINE + QUERY DESK */}
      <div className="border-b-4 border-foreground pb-3">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="mb-0.5 block font-teletype text-xs font-bold uppercase tracking-widest text-primary">
              Corps of Professors &amp; Departmental Directors
            </span>
            <h2 className="font-grotesque text-3xl font-bold uppercase leading-none tracking-tight text-foreground sm:text-4xl md:text-5xl">
              Faculty Registry &amp; Chair Directory
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px]">
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  resetPage();
                }}
                placeholder="SEARCH PROFESSOR OR DEPT..."
                aria-label="Search the faculty registry"
                className="w-full border-2 border-foreground bg-card px-3 py-1.5 font-teletype text-xs uppercase tracking-wider text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch("");
                    resetPage();
                  }}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 border border-foreground/40 bg-background p-0.5 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <RegisterPersonnelButton />
          </div>
        </div>

        {/* DESIGNATION FILTER TAPE */}
        <div className="mt-3 flex flex-wrap items-stretch border-2 border-foreground bg-card font-teletype text-xs uppercase">
          <FilterTapeChip
            label="All faculty"
            count={designationCounts[ALL_FILTER] ?? 0}
            active={designation === ALL_FILTER}
            onClick={() => {
              setDesignation(ALL_FILTER);
              resetPage();
            }}
          />
          {staffedDesignations.map((d) => (
            <FilterTapeChip
              key={d.id}
              label={d.name}
              count={designationCounts[d.id] ?? 0}
              active={designation === d.id}
              onClick={() => {
                setDesignation(d.id);
                resetPage();
              }}
            />
          ))}
        </div>

        {/* TENURE RANK TICKER */}
        {staffedRanks.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-foreground pt-2">
            <span className="font-teletype text-xs font-bold uppercase text-foreground">
              Tenure rank:
            </span>
            <FilterTickerLink
              label="All ranks"
              count={rankCounts[ALL_FILTER] ?? 0}
              active={rank === ALL_FILTER}
              onClick={() => {
                setRank(ALL_FILTER);
                resetPage();
              }}
            />
            {staffedRanks.map((r) => (
              <FilterTickerLink
                key={r.id}
                label={r.name}
                count={rankCounts[r.id] ?? 0}
                active={rank === r.id}
                onClick={() => {
                  setRank(r.id);
                  resetPage();
                }}
              />
            ))}
            <span className="ml-auto font-press-serif text-[11px] italic text-muted-foreground">
              {filtered.length} modular{" "}
              {filtered.length === 1 ? "profile" : "profiles"} in folio
            </span>
          </div>
        )}
      </div>

      {/* DISPATCH GRID */}
      {visible.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((person) => (
            <PersonnelCard
              key={person.id}
              data={person}
              editTarget={person}
              ranks={ranks}
              designations={designations}
              actions={
                <EditPersonnelButton
                  personnel={person}
                  ranks={ranks}
                  designations={designations}
                />
              }
            />
          ))}
        </div>
      ) : isEmptyRegistry ? (
        <CardEmptyState
          icon={<HugeiconsIcon icon={UserGroup03Icon} className="h-6 w-6" />}
          title="No personnel on record"
          description="The registry is empty. Register a faculty or staff member to open the folio."
        />
      ) : (
        <div className="flex flex-col items-center gap-3">
          <CardEmptyState
            icon={<Search className="h-6 w-6" />}
            title="No records match that query"
            description="Try another name, employee ID, office, or clear the desk filters."
          />
          <Button type="button" variant="outline" size="sm" onClick={clearAll}>
            Clear filters
          </Button>
        </div>
      )}

      {/* PRESS FOLIO PAGINATION */}
      {visible.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-t-4 border-foreground py-3 font-teletype text-xs uppercase">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Section folio:</span>
            <span className="font-bold text-foreground">
              Section F • Sheet {safePage} of {pageCount} ({showingFrom}–
              {showingTo} of {filtered.length})
            </span>
          </div>
          <FolioPagination
            page={safePage}
            pageCount={pageCount}
            onPageChange={setPage}
            ariaLabel="Faculty registry sheets"
          />
          <div className="text-[11px] font-bold text-muted-foreground">
            Academic roster teletype operator: STN-4
          </div>
        </div>
      )}
    </section>
  );
}
