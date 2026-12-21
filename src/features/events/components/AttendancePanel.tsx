"use client";

import type { ReactNode } from "react";
import { Download } from "lucide-react";
import { PanelHeader } from "@/components/shared/PanelHeader";
import { FolioPagination } from "@/components/shared/listing/FolioPagination";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { rowInitials, rowName } from "../lib/attendance-rows";
import type { DeskCheckin } from "../types";
import StudentAvatar from "./StudentAvatar";

interface AttendancePanelProps {
  title: string;
  subtitle: string;
  onExport: () => void;
  exportDisabled: boolean;
  children: ReactNode;
}

/** Frame shared by the gate roster and the event attendance record. */
export function AttendancePanel({
  title,
  subtitle,
  onExport,
  exportDisabled,
  children,
}: AttendancePanelProps) {
  return (
    <Card className="min-w-0 gap-0 py-0">
      <PanelHeader
        title={title}
        subtitle={subtitle}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onExport}
            disabled={exportDisabled}
          >
            <Download />
            Download CSV
          </Button>
        }
      />
      <div className="flex flex-col gap-4 p-4">{children}</div>
    </Card>
  );
}

/** Avatar, name and student ID / year level for an attendance row. */
export function AttendanceStudent({
  row,
  className,
}: {
  row: DeskCheckin;
  className?: string;
}) {
  const name = rowName(row);
  const yearLevel = row.student?.year_level;

  return (
    <span className={cn("flex items-center gap-2.5", className)}>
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
  );
}

interface AttendanceFooterProps {
  from: number;
  to: number;
  filteredCount: number;
  totalCount: number;
  /** What the rows are, e.g. "passes". */
  noun: string;
  /** Tail of the tally, e.g. "logged" → "… of 4 passes — 9 logged". */
  totalSuffix: string;
  /** Tail of the empty tally, e.g. "passes shown" → "0 of 9 passes shown". */
  emptySuffix: string;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  paginationLabel: string;
}

/** Position readout plus paging, ruled off from the table above it. */
export function AttendanceFooter({
  from,
  to,
  filteredCount,
  totalCount,
  noun,
  totalSuffix,
  emptySuffix,
  page,
  pageCount,
  onPageChange,
  paginationLabel,
}: AttendanceFooterProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-foreground pt-3 font-teletype text-xs uppercase">
      <p className="text-micro tracking-label-wide text-muted-foreground">
        {filteredCount > 0 ? (
          <>
            Showing{" "}
            <span className="font-bold text-foreground">
              {from}–{to}
            </span>{" "}
            of{" "}
            <span className="font-bold text-foreground">
              {filteredCount.toLocaleString()}
            </span>{" "}
            {noun} — {totalCount.toLocaleString()} {totalSuffix}
          </>
        ) : (
          <>
            <span className="font-bold text-foreground">0</span> of{" "}
            {totalCount.toLocaleString()} {emptySuffix}
          </>
        )}
      </p>
      <FolioPagination
        page={page}
        pageCount={pageCount}
        ariaLabel={paginationLabel}
        onPageChange={onPageChange}
      />
    </div>
  );
}
