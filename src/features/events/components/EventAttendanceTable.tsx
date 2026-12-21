"use client";

import { useMemo, useState } from "react";
import { SearchX } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { SearchField } from "@/components/shared/listing/SearchField";
import { downloadCsv } from "@/utils/download";
import { paginate } from "@/utils/listing";
import {
  attendanceCsv,
  filterByQuery,
  formatTapTime,
  rowProgram,
  rowProgramNote,
} from "../lib/attendance-rows";
import type { DeskCheckin } from "../types";
import { AttendanceFooter, AttendancePanel, AttendanceStudent } from "./AttendancePanel";

interface EventAttendanceTableProps {
  /** Attendance rows for this event, newest tap first. */
  records: DeskCheckin[];
  eventSlug: string;
}

const PAGE_SIZE = 8;

type StateFilter = "all" | "inside" | "out";

const STATE_FILTERS: { value: StateFilter; label: string }[] = [
  { value: "all", label: "All passes" },
  { value: "inside", label: "Inside" },
  { value: "out", label: "Checked out" },
];

function StateBadge({ checkedOut }: { checkedOut: boolean }) {
  return (
    <Badge
      variant="outline"
      size="sm"
      className={cn(
        "font-teletype uppercase tracking-label-wide",
        checkedOut
          ? "border-dashed border-foreground/50 bg-transparent text-muted-foreground"
          : "border-foreground bg-foreground text-background",
      )}
    >
      {checkedOut ? "Checked out" : "Inside"}
    </Badge>
  );
}

function AttendanceRow({ row }: { row: DeskCheckin }) {
  const checkedOut = Boolean(row.check_out);
  const note = rowProgramNote(row);

  return (
    <tr className="transition-colors hover:bg-accent">
      <td className="px-3 py-2.5">
        <AttendanceStudent row={row} />
      </td>
      <td className="px-2.5 py-2.5">
        <span className="block truncate font-teletype text-micro font-bold uppercase tracking-label-wide text-foreground">
          {rowProgram(row)}
        </span>
        {note && (
          <span className="mt-0.5 block break-words font-press-serif text-xs italic leading-relaxed text-muted-foreground">
            {note}
          </span>
        )}
      </td>
      <td className="whitespace-nowrap px-1.5 py-2.5 text-right font-teletype text-micro uppercase tracking-label-wide">
        <span className={row.check_in ? "font-bold text-foreground" : "text-muted-foreground/60"}>
          {formatTapTime(row.check_in)}
        </span>
      </td>
      <td className="whitespace-nowrap px-1.5 py-2.5 text-right font-teletype text-micro uppercase tracking-label-wide">
        <span
          className={
            checkedOut ? "font-bold text-foreground" : "text-muted-foreground/60"
          }
        >
          {formatTapTime(row.check_out)}
        </span>
      </td>
      <td className="px-2 py-2.5 text-right">
        <StateBadge checkedOut={checkedOut} />
      </td>
    </tr>
  );
}

function AttendanceMobileRow({ row }: { row: DeskCheckin }) {
  const checkedOut = Boolean(row.check_out);
  const note = rowProgramNote(row);

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex items-start gap-2.5">
        <AttendanceStudent row={row} className="min-w-0 flex-1" />
        <StateBadge checkedOut={checkedOut} />
      </div>

      <div>
        <p className="break-words font-teletype text-micro font-bold uppercase tracking-label-wide text-foreground">
          {rowProgram(row)}
        </p>
        {note && (
          <p className="mt-0.5 break-words font-press-serif text-xs italic leading-relaxed text-muted-foreground">
            {note}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-dashed border-foreground/40 pt-1.5 font-teletype text-micro uppercase tracking-label-wide">
        <span className="text-muted-foreground">
          In{" "}
          <span className={row.check_in ? "font-bold text-foreground" : ""}>
            {formatTapTime(row.check_in)}
          </span>
        </span>
        <span className="text-muted-foreground">
          Out{" "}
          <span className={checkedOut ? "font-bold text-foreground" : ""}>
            {formatTapTime(row.check_out)}
          </span>
        </span>
      </div>
    </li>
  );
}

/**
 * The event's full attendance record: who scanned in, when, and whether they
 * have scanned out. Mirrors the gate desk's roster so both surfaces read alike.
 */
export default function EventAttendanceTable({
  records,
  eventSlug,
}: EventAttendanceTableProps) {
  const [search, setSearch] = useState("");
  const [state, setState] = useState<StateFilter>("all");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const matching = filterByQuery(records, search);
    if (state === "all") return matching;
    return matching.filter((row) =>
      state === "inside" ? !row.check_out : Boolean(row.check_out),
    );
  }, [records, state, search]);

  const { rows, page: safePage, pageCount, from, to } = paginate(
    filtered,
    page,
    PAGE_SIZE,
  );

  const exportCsv = () =>
    downloadCsv(
      `${eventSlug}-attendance.csv`,
      attendanceCsv(records, "Checked out"),
    );

  const resetPage = () => setPage(1);

  return (
    <AttendancePanel
      title="Attendance Record"
      subtitle="Every scan at the gate, newest first"
      onExport={exportCsv}
      exportDisabled={records.length === 0}
    >
      {/* QUERY DESK */}
      <div className="flex flex-wrap items-center gap-2">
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
          placeholder="SEARCH NAME OR CIT ID..."
          aria-label="Search the attendance record"
          className="min-w-0 flex-1 sm:w-auto"
        />

        <div
          role="group"
          aria-label="Filter by pass status"
          className="flex shrink-0 items-stretch gap-1"
        >
          {STATE_FILTERS.map((option) => (
            <Button
              key={option.value}
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={state === option.value}
              onClick={() => {
                setState(option.value);
                resetPage();
              }}
              className={cn(
                state === option.value && "bg-foreground text-background",
              )}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {/* RECORD TABLE — table on sm+, stacked cards on phones */}
      {filtered.length > 0 ? (
        <>
          <ul className="divide-y-2 divide-foreground/20 sm:hidden">
            {rows.map((row) => (
              <AttendanceMobileRow key={row.id} row={row} />
            ))}
          </ul>
          <div className="hidden w-full sm:block">
            <table className="w-full table-fixed border-collapse text-xs">
              <colgroup>
                <col className="w-[30%]" />
                <col className="w-[26%]" />
                <col className="w-[13%]" />
                <col className="w-[13%]" />
                <col className="w-[18%]" />
              </colgroup>
              <thead>
                <tr className="border-b-2 border-foreground bg-secondary text-left font-teletype text-micro font-bold uppercase tracking-label-wider text-muted-foreground">
                  <th scope="col" className="px-3 py-2">
                    student
                  </th>
                  <th scope="col" className="px-2.5 py-2">
                    course
                  </th>
                  <th scope="col" className="whitespace-nowrap px-1.5 py-2 text-right">
                    check in
                  </th>
                  <th scope="col" className="whitespace-nowrap px-1.5 py-2 text-right">
                    check out
                  </th>
                  <th scope="col" className="px-2 py-2 text-right">
                    status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-border">
                {rows.map((row) => (
                  <AttendanceRow key={row.id} row={row} />
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <CardEmptyState
          icon={<SearchX className="h-4 w-4" />}
          title={records.length === 0 ? "No attendance yet" : "No passes match"}
          description={
            records.length === 0
              ? "Nobody has scanned in at this event's gate. Records appear here the moment the first student checks in."
              : "Nobody on this list matches that search or status. Clear the desk filters to see everyone."
          }
        />
      )}

      <AttendanceFooter
        from={from}
        to={to}
        filteredCount={filtered.length}
        totalCount={records.length}
        noun="passes"
        totalSuffix="logged"
        emptySuffix="passes shown"
        page={safePage}
        pageCount={pageCount}
        onPageChange={setPage}
        paginationLabel="Attendance record pages"
      />
    </AttendancePanel>
  );
}
