"use client";

import { useMemo, useState } from "react";
import { SearchX, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { SearchField } from "@/components/shared/listing/SearchField";
import { downloadCsv } from "@/utils/download";
import { paginate } from "@/utils/listing";
import {
  attendanceCsv,
  filterByQuery,
  formatTapTime,
  rowName,
  rowProgram,
  rowProgramNote,
} from "../lib/attendance-rows";
import type { DeskCheckin } from "../types";
import { AttendanceFooter, AttendancePanel, AttendanceStudent } from "./AttendancePanel";

interface LiveEntryRosterProps {
  checkins: DeskCheckin[];
  /** Event-wide tap total for the "Showing X of Y" line. */
  totalRecords: number;
  eventSlug: string;
  /** Remove one record; resolves true when the row is gone. */
  onDelete: (recordId: string) => Promise<boolean>;
}

const PAGE_SIZE = 8;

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
    <Button
      type="button"
      variant={armed ? "destructive" : "ghost"}
      size={armed || deleting ? "sm" : "icon-sm"}
      title={armed ? "Click again to confirm delete" : "Remove record"}
      aria-label={armed ? `Confirm removal of ${name}` : `Remove ${name}`}
      onClick={onClick}
      disabled={deleting}
      className={cn(
        !armed && "text-muted-foreground/50 hover:text-destructive",
      )}
    >
      {deleting ? (
        <Spinner />
      ) : armed ? (
        "Confirm"
      ) : (
        <Trash2 />
      )}
    </Button>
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
      <td className="px-3 py-2.5">
        <AttendanceStudent row={row} />
      </td>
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
    () => filterByQuery(checkins, search),
    [checkins, search],
  );

  const { rows, page: safePage, pageCount, from, to } = paginate(
    filtered,
    page,
    PAGE_SIZE,
  );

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

  const exportCsv = () =>
    downloadCsv(`${eventSlug}-roster.csv`, attendanceCsv(filtered, "Out"));

  return (
    <AttendancePanel
      title="Attendance List"
      subtitle="Updates as students scan in"
      onExport={exportCsv}
      exportDisabled={filtered.length === 0}
    >
      {/* QUERY DESK */}
      <div className="flex flex-wrap items-center gap-2">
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
          placeholder="SEARCH NAME OR CIT ID..."
          aria-label="Search the attendance list"
          className="min-w-0 flex-1 sm:w-auto"
        />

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
              {rows.map((row) => (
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

      <AttendanceFooter
        from={from}
        to={to}
        filteredCount={filtered.length}
        totalCount={totalRecords}
        noun="students"
        totalSuffix="records on the desk"
        emptySuffix="records shown"
        page={safePage}
        pageCount={pageCount}
        onPageChange={setPage}
        paginationLabel="Attendance list pages"
      />
    </AttendancePanel>
  );
}
