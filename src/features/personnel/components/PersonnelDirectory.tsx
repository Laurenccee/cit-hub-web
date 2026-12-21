"use client";

import { Search } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import { UserGroup03Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import {
  FilterTape,
  FilterTapeChip,
} from "@/components/shared/listing/FilterTape";
import { FilterTickerLink } from "@/components/shared/listing/FilterTicker";
import {
  FolioFooter,
  FolioPagination,
} from "@/components/shared/listing/FolioPagination";
import { ListingHeader } from "@/components/shared/listing/ListingHeader";
import { SearchField } from "@/components/shared/listing/SearchField";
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
      <ListingHeader
        eyebrow="Corps of Professors &amp; Departmental Directors"
        title="Faculty Registry &amp; Chair Directory"
        actions={
          <>
            <SearchField
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              onClear={() => {
                setSearch("");
                resetPage();
              }}
              placeholder="SEARCH PROFESSOR OR DEPT..."
              aria-label="Search the faculty registry"
            />
            <RegisterPersonnelButton />
          </>
        }
      >
        {/* DESIGNATION FILTER TAPE */}
        <FilterTape>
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
        </FilterTape>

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
      </ListingHeader>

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
        <CardEmptyState
          icon={<Search className="h-6 w-6" />}
          title="No records match that query"
          description="Try another name, employee ID, office, or clear the desk filters."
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
              Section F • Sheet {safePage} of {pageCount} ({showingFrom}–
              {showingTo} of {filtered.length})
            </>
          }
          summary="Academic roster teletype operator: STN-4"
        >
          <FolioPagination
            page={safePage}
            pageCount={pageCount}
            onPageChange={setPage}
            ariaLabel="Faculty registry sheets"
          />
        </FolioFooter>
      )}
    </section>
  );
}
