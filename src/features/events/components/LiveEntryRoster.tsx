"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  SearchX,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import type { DeskCheckin } from "../types";
import StudentAvatar from "./StudentAvatar";

interface LiveEntryRosterProps {
  checkins: DeskCheckin[];
  /** Event-wide tap total for the "Showing X of Y" line. */
  totalRecords: number;
  eventSlug: string;
  /** Remove one record; resolves true when the row is gone. */
  onDelete: (recordId: string) => Promise<boolean>;
}

const PAGE_SIZE = 8;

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

function rowName(row: DeskCheckin) {
  return row.student
    ? `${row.student.first_name} ${row.student.last_name}`
    : "Unknown card";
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
    ...rows.map((row) => {
      const state = row.check_out ? "Out" : "Inside";
      return [
        escape(rowName(row)),
        escape(row.student?.student_id ?? "Unregistered"),
        escape(rowProgram(row)),
        escape(row.check_in ?? ""),
        escape(row.check_out ?? ""),
        escape(state),
      ].join(",");
    }),
  ];
  return lines.join("\n");
}

function rowInitials(row: DeskCheckin) {
  if (!row.student) return "?";
  return `${row.student.first_name.charAt(0)}${row.student.last_name.charAt(0)}`.toUpperCase();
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

function filterRoster(checkins: DeskCheckin[], search: string) {
  const query = search.trim().toLowerCase();
  if (!query) return checkins;
  return checkins.filter((row) => matchesQuery(row, query));
}

function RosterStudentCell({ row }: { row: DeskCheckin }) {
  const name = rowName(row);
  const yearLevel = row.student?.year_level;
  return (
    <td className="px-3 py-2.5">
      <span className="flex items-center gap-2.5">
        <StudentAvatar
          url={row.student?.profile_picture_url}
          name={name}
          initials={rowInitials(row)}
          className="h-9 w-9 rounded-none border-2 border-foreground bg-secondary text-xs text-foreground"
          size={36}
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
  );
}

function RosterCourseCell({ row }: { row: DeskCheckin }) {
  const note = rowProgramNote(row);
  return (
    <td className="px-3 py-2.5">
      <span className="block truncate font-teletype text-micro font-bold uppercase tracking-label-wide text-foreground">
        {rowProgram(row)}
      </span>
      {note && (
        <span className="mt-0.5 block truncate font-press-serif text-xs italic leading-relaxed text-muted-foreground">
          {note}
        </span>
      )}
    </td>
  );
}

function RosterTimeCell({ row }: { row: DeskCheckin }) {
  const checkedOut = Boolean(row.check_out);
  return (
    <td className="whitespace-nowrap px-2 py-2.5 font-teletype text-micro uppercase tracking-label-wide text-right">
      <span className="flex items-baseline gap-1">
        <span className="font-bold text-foreground">
          {formatTapTime(checkedOut ? row.check_out : row.check_in)}
        </span>
      </span>
    </td>
  );
}

function RosterDeleteButton({
  name,
  armed,
  deleting,
  onClick,
}: {
  name: string;
  armed: boolean;
  deleting: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={armed ? "Click again to confirm delete" : "Remove record"}
      aria-label={armed ? `Confirm removal of ${name}` : `Remove ${name}`}
      onClick={onClick}
      disabled={deleting}
      className={cn(
        "inline-flex h-6 items-center justify-center border-2 font-teletype text-micro font-bold uppercase tracking-label-wide transition-colors",
        armed
          ? "border-destructive bg-destructive px-1.5 text-destructive-foreground"
          : "border-transparent px-1 text-muted-foreground/50 hover:border-destructive hover:text-destructive",
      )}
    >
      {deleting ? (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : armed ? (
        "Confirm"
      ) : (
        <Trash2 className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

function RosterRow({
  row,
  armed,
  deleting,
  onDelete,
}: {
  row: DeskCheckin;
  armed: boolean;
  deleting: boolean;
  onDelete: (id: string) => Promise<void>;
}) {
  const inside = !row.check_out;
  return (
    <tr className="group transition-colors hover:bg-accent">
      <RosterStudentCell row={row} />
      <RosterCourseCell row={row} />
      <RosterTimeCell row={row} />
      <td className="whitespace-nowrap px-2 py-2.5 text-right">
        <Badge
          variant="outline"
          size="sm"
          className={cn(
            inside
              ? "border-foreground bg-foreground text-background"
              : "border-dashed border-foreground/50 bg-transparent text-muted-foreground",
          )}
        >
          {inside ? "Checked in" : "Checked out"}
        </Badge>
      </td>
      <td className="px-2 py-2.5 text-center">
        <RosterDeleteButton
          name={rowName(row)}
          armed={armed}
          deleting={deleting}
          onClick={() => void onDelete(row.id)}
        />
      </td>
    </tr>
  );
}

function RosterPagination({
  page,
  pageCount,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  onPageChange: Dispatch<SetStateAction<number>>;
}) {
  return (
    <nav
      className="flex flex-wrap items-center gap-1 font-teletype text-micro uppercase tracking-label-wide"
      aria-label="Attendance list pages"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange((p) => Math.max(1, p - 1))}
        className="inline-flex items-center gap-0.5 border-2 border-foreground px-2 py-1 font-teletype text-micro font-bold uppercase tracking-label-wide transition-colors hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft className="h-3 w-3" />
        Prev
      </button>
      {pageNumbers(page, pageCount).map((n, i) =>
        n === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-muted-foreground/60">
            …
          </span>
        ) : (
          <button
            key={n}
            type="button"
            aria-current={n === page ? "page" : undefined}
            onClick={() => onPageChange(n)}
            className={cn(
              "min-w-7 border-2 px-2 py-1 font-teletype text-micro font-bold uppercase tracking-label-wide transition-colors",
              n === page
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
        disabled={page >= pageCount}
        onClick={() => onPageChange((p) => Math.min(pageCount, p + 1))}
        className="inline-flex items-center gap-0.5 border-2 border-foreground px-2 py-1 font-teletype text-micro font-bold uppercase tracking-label-wide transition-colors hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
        <ChevronRight className="h-3 w-3" />
      </button>
    </nav>
  );
}

export default function LiveEntryRoster({
  checkins,
  totalRecords,
  eventSlug,
  onDelete,
}: LiveEntryRosterProps) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [armingId, setArmingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(
    () => filterRoster(checkins, search),
    [checkins, search],
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const insideCount = checkins.filter((row) => !row.check_out).length;
  const leftCount = checkins.length - insideCount;

  /** Two-click delete: first click arms, second click removes the record. */
  const handleDelete = async (id: string) => {
    if (deletingId) return;
    if (armingId !== id) {
      setArmingId(id);
      window.setTimeout(() => {
        setArmingId((current) => (current === id ? null : current));
      }, 3000);
      return;
    }
    setArmingId(null);
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  const exportCsv = () => {
    const blob = new Blob([toCsv(filtered)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${eventSlug}-roster.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="min-w-0 border-2 border-foreground bg-card press-shadow">
      {/* ROSTER HEADER BAND */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-foreground bg-foreground px-4 py-2.5 text-background">
        <div>
          <h2 className="font-grotesque text-lg font-bold uppercase leading-none tracking-label-wide">
            Attendance List
          </h2>
          <p className="mt-1 font-teletype text-micro uppercase tracking-label-wide text-background/70">
            Updates as students scan in
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={filtered.length === 0}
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
                setPage(1);
              }}
              placeholder="SEARCH NAME OR CIT ID..."
              aria-label="Search the attendance list"
              className="w-full border-2 border-foreground bg-background py-1.5 pl-8 pr-16 font-teletype text-xs uppercase tracking-label-wide text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 border border-foreground/40 bg-secondary px-1.5 py-0.5 font-teletype text-micro font-bold uppercase tracking-label-wide text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 font-teletype text-micro uppercase tracking-label-wide">
            <span className="border border-foreground bg-foreground px-1.5 py-0.5 font-bold text-background">
              {insideCount} inside
            </span>
            <span className="border border-dashed border-foreground/50 px-1.5 py-0.5 text-muted-foreground">
              {leftCount} checked out
            </span>
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="w-full">
            <table className="w-full table-fixed border-collapse text-xs">
              <colgroup>
                <col className="w-[30%]" />
                <col className="w-[22%]" />
                <col className="w-[14%]" />
                <col className="w-[16%]" />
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
                  <th scope="col" className="px-2 py-2">
                    Time
                  </th>
                  <th scope="col" className="px-2 py-2 text-right">
                    status
                  </th>
                  <th
                    scope="col"
                    className="px-1 py-2 text-center"
                    aria-label="Record actions"
                  >
                    action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-border">
                {rows.map((row, i) => (
                  <RosterRow
                    key={row.id}
                    row={row}
                    armed={armingId === row.id}
                    deleting={deletingId === row.id}
                    onDelete={handleDelete}
                  />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <CardEmptyState
            icon={<SearchX className="h-4 w-4" />}
            title="No records here"
            description={
              search
                ? "Nobody on this list matches that name or ID. Clear the search to see everyone."
                : "No attendees yet. Scan a student ID at the desk to open the record."
            }
          />
        )}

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
                students — {totalRecords.toLocaleString()} records on the desk
              </>
            ) : (
              <>
                <span className="font-bold text-foreground">0</span> of{" "}
                {totalRecords.toLocaleString()} records shown
              </>
            )}
          </p>
          <RosterPagination
            page={safePage}
            pageCount={pageCount}
            onPageChange={setPage}
          />
        </div>
      </div>
    </section>
  );
}
