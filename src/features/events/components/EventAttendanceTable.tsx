"use client";

import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  SearchX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import type { DeskCheckin } from "../types";
import StudentAvatar from "./StudentAvatar";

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

function rowName(row: DeskCheckin) {
  return row.student
    ? `${row.student.first_name} ${row.student.last_name}`
    : "Unknown card";
}

function rowProgram(row: DeskCheckin) {
  return (
    row.student?.course_code ??
    row.student?.course_name ??
    row.student?.major_name ??
    "—"
  );
}

/** Second line under the program code: the major, else the long course name. */
function rowProgramNote(row: DeskCheckin) {
  const major = row.student?.major_name;
  if (major) return `Major in ${major}`;
  return row.student?.course_name ?? null;
}

function rowInitials(row: DeskCheckin) {
  if (!row.student) return "?";
  return `${row.student.first_name.charAt(0)}${row.student.last_name.charAt(0)}`.toUpperCase();
}

function formatTapTime(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function pageNumbers(page: number, pageCount: number): (number | "…")[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const window = [page - 1, page, page + 1].filter(
    (n) => n > 1 && n < pageCount,
  );
  const items: (number | "…")[] = [1];
  if (window[0] > 2) items.push("…");
  items.push(...window);
  if (window[window.length - 1] < pageCount - 1) items.push("…");
  items.push(pageCount);
  return items;
}

function toCsv(rows: DeskCheckin[]) {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const lines = [
    "Name,Student ID,Program,Check In,Check Out,State",
    ...rows.map((row) =>
      [
        escape(rowName(row)),
        escape(row.student?.student_id ?? "Unregistered"),
        escape(rowProgram(row)),
        escape(row.check_in ?? ""),
        escape(row.check_out ?? ""),
        escape(row.check_out ? "Checked out" : "Inside"),
      ].join(","),
    ),
  ];
  return lines.join("\n");
}

function matchesQuery(row: DeskCheckin, query: string) {
  return [
    rowName(row),
    row.student?.student_id,
    row.student?.year_level,
    row.student?.course_code,
    row.student?.course_name,
    row.student?.major_code,
    row.student?.major_name,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(query);
}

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
  const name = rowName(row);
  const checkedOut = Boolean(row.check_out);
  const yearLevel = row.student?.year_level;
  const note = rowProgramNote(row);

  return (
    <tr className="transition-colors hover:bg-accent">
      <td className="px-3 py-2.5">
        <span className="flex items-center gap-2.5">
          <StudentAvatar
            url={row.student?.profile_picture_url}
            name={name}
            initials={rowInitials(row)}
            className="h-8 w-8 rounded-none border-2 border-foreground bg-secondary text-micro text-foreground"
            size={32}
          />
          <span className="min-w-0">
            <span className="block truncate font-grotesque text-sm font-bold uppercase leading-tight tracking-tight text-foreground">
              {name}
            </span>
            <span className="mt-0.5 flex min-w-0 items-center gap-1.5 font-teletype text-micro uppercase tracking-label-wide text-muted-foreground">
              <span className="truncate">
                {row.student?.student_id ?? "Unregistered"}
              </span>
              {yearLevel && (
                <>
                  <span aria-hidden="true" className="text-foreground/25">
                    /
                  </span>
                  <span className="shrink-0">{yearLevel}</span>
                </>
              )}
            </span>
          </span>
        </span>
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
  const name = rowName(row);
  const checkedOut = Boolean(row.check_out);
  const yearLevel = row.student?.year_level;
  const note = rowProgramNote(row);

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex items-start gap-2.5">
        <StudentAvatar
          url={row.student?.profile_picture_url}
          name={name}
          initials={rowInitials(row)}
          className="h-8 w-8 rounded-none border-2 border-foreground bg-secondary text-micro text-foreground"
          size={32}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-grotesque text-sm font-bold uppercase leading-tight tracking-tight text-foreground">
            {name}
          </p>
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 font-teletype text-micro uppercase tracking-label-wide text-muted-foreground">
            <span className="truncate">
              {row.student?.student_id ?? "Unregistered"}
            </span>
            {yearLevel && (
              <>
                <span aria-hidden="true" className="text-foreground/25">
                  /
                </span>
                <span className="shrink-0">{yearLevel}</span>
              </>
            )}
          </p>
        </div>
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
    const query = search.trim().toLowerCase();
    return records.filter((row) => {
      if (state === "inside" && row.check_out) return false;
      if (state === "out" && !row.check_out) return false;
      if (!query) return true;
      return matchesQuery(row, query);
    });
  }, [records, state, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const exportCsv = () => {
    const blob = new Blob([toCsv(records)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${eventSlug}-attendance.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const resetPage = () => setPage(1);

  return (
    <section className="min-w-0 border-2 border-foreground bg-card press-shadow">
      {/* PANEL BAND */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-foreground bg-foreground px-4 py-2.5 text-background">
        <div className="min-w-0">
          <h2 className="font-grotesque text-lg font-bold uppercase leading-none tracking-label-wide">
            Attendance Record
          </h2>
          <p className="mt-1 font-teletype text-micro uppercase tracking-label-wide text-background/70">
            Every scan at the gate, newest first
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={records.length === 0}
          className="inline-flex items-center gap-1.5 border-2 border-background/60 px-2.5 py-1 font-teletype text-micro font-bold uppercase tracking-label-wider text-background transition-colors hover:border-background hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-3 w-3" />
          Download CSV
        </button>
      </div>

      <div className="flex flex-col gap-4 p-4">
        {/* QUERY DESK */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              placeholder="SEARCH NAME OR CIT ID..."
              aria-label="Search the attendance record"
              className="w-full border-2 border-foreground bg-background py-1.5 pl-8 pr-14 font-teletype text-xs uppercase tracking-label-wide text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  resetPage();
                }}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 border border-foreground/40 bg-secondary px-1.5 py-0.5 font-teletype text-micro font-bold uppercase tracking-label-wide text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-stretch border-2 border-foreground bg-card font-teletype text-micro uppercase">
            {STATE_FILTERS.map((option, i) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={state === option.value}
                onClick={() => {
                  setState(option.value);
                  resetPage();
                }}
                className={cn(
                  "px-2.5 py-1.5 font-bold tracking-label-wide transition-colors",
                  i > 0 && "border-l border-foreground",
                  state === option.value
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-primary hover:text-primary-foreground",
                )}
              >
                {option.label}
              </button>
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

        {/* PRESS FOLIO FOOTER */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-foreground pt-3">
          <p className="font-teletype text-micro uppercase tracking-label-wide text-muted-foreground">
            {rows.length > 0 ? (
              <>
                Showing{" "}
                <span className="font-bold text-foreground">
                  {(safePage - 1) * PAGE_SIZE + 1}–
                  {(safePage - 1) * PAGE_SIZE + rows.length}
                </span>{" "}
                of{" "}
                <span className="font-bold text-foreground">
                  {filtered.length.toLocaleString()}
                </span>{" "}
                passes — {records.length.toLocaleString()} logged
              </>
            ) : (
              <>
                <span className="font-bold text-foreground">0</span> of{" "}
                {records.length.toLocaleString()} passes shown
              </>
            )}
          </p>
          <nav
            className="flex flex-wrap items-center gap-1 font-teletype text-micro uppercase tracking-label-wide"
            aria-label="Attendance record pages"
          >
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(Math.max(1, safePage - 1))}
              className="inline-flex items-center gap-0.5 border-2 border-foreground px-2 py-1 font-bold transition-colors hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3 w-3" />
              Prev
            </button>
            {pageNumbers(safePage, pageCount).map((n, i) =>
              n === "…" ? (
                <span key={`gap-${i}`} className="px-1 text-muted-foreground/60">
                  …
                </span>
              ) : (
                <button
                  key={n}
                  type="button"
                  aria-label={`Sheet ${n}`}
                  aria-current={n === safePage ? "page" : undefined}
                  onClick={() => setPage(n)}
                  className={cn(
                    "min-w-7 border-2 px-2 py-1 font-bold transition-colors",
                    n === safePage
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-foreground hover:bg-foreground hover:text-background",
                  )}
                >
                  {n}
                </button>
              ),
            )}
            <button
              type="button"
              disabled={safePage >= pageCount}
              onClick={() => setPage(Math.min(pageCount, safePage + 1))}
              className="inline-flex items-center gap-0.5 border-2 border-foreground px-2 py-1 font-bold transition-colors hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3 w-3" />
            </button>
          </nav>
        </div>
      </div>
    </section>
  );
}
