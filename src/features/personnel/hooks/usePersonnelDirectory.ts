"use client";

import { useMemo, useState } from "react";
import type { Personnel } from "../types";

const PAGE_SIZE = 6;

/** Sentinel for the "everyone" chip in the designation and rank filters. */
export const ALL_FILTER = "ALL";

interface UsePersonnelDirectoryProps {
  personnel: Personnel[];
}

interface UsePersonnelDirectoryReturn {
  search: string;
  setSearch: (value: string) => void;
  designation: string;
  setDesignation: (value: string) => void;
  rank: string;
  setRank: (value: string) => void;
  setPage: (page: number) => void;
  designationCounts: Record<string, number>;
  rankCounts: Record<string, number>;
  filtered: Personnel[];
  visible: Personnel[];
  showingFrom: number;
  showingTo: number;
  pageCount: number;
  safePage: number;
  clearAll: () => void;
  resetPage: () => void;
}

function designationKey(person: Personnel) {
  return person.designations?.id ?? person.designation_id ?? null;
}

function rankKey(person: Personnel) {
  return person.ranks?.id ?? person.rank_id ?? null;
}

function countBy(
  personnel: Personnel[],
  keyOf: (person: Personnel) => string | null,
) {
  const result: Record<string, number> = { [ALL_FILTER]: personnel.length };
  for (const person of personnel) {
    const key = keyOf(person);
    if (!key) continue;
    result[key] = (result[key] ?? 0) + 1;
  }
  return result;
}

function searchableText(person: Personnel) {
  return [
    `${person.first_name} ${person.last_name}`,
    person.employee_id,
    person.office,
    person.contact_number,
    person.ranks?.name,
    person.designations?.name,
    ...(person.education ?? []).flatMap((entry) => [
      entry.degree,
      entry.major,
      entry.institution,
    ]),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/** Search, designation and rank filtering, and folio pagination for the registry. */
export function usePersonnelDirectory({
  personnel,
}: UsePersonnelDirectoryProps): UsePersonnelDirectoryReturn {
  const [search, setSearch] = useState("");
  const [designation, setDesignation] = useState<string>(ALL_FILTER);
  const [rank, setRank] = useState<string>(ALL_FILTER);
  const [page, setPage] = useState(1);

  const designationCounts = useMemo(
    () => countBy(personnel, designationKey),
    [personnel],
  );
  const rankCounts = useMemo(() => countBy(personnel, rankKey), [personnel]);

  const normalizedSearch = search.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      personnel.filter((person) => {
        if (
          designation !== ALL_FILTER &&
          designationKey(person) !== designation
        ) {
          return false;
        }
        if (rank !== ALL_FILTER && rankKey(person) !== rank) return false;
        if (!normalizedSearch) return true;
        return searchableText(person).includes(normalizedSearch);
      }),
    [personnel, designation, rank, normalizedSearch],
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  const resetPage = () => setPage(1);

  const clearAll = () => {
    setSearch("");
    setDesignation(ALL_FILTER);
    setRank(ALL_FILTER);
    setPage(1);
  };

  const showingFrom = filtered.length === 0 ? 0 : start + 1;
  const showingTo = Math.min(start + PAGE_SIZE, filtered.length);

  return {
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
  };
}
